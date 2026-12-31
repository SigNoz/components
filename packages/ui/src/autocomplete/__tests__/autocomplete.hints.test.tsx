import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import {
	Autocomplete,
	type AutocompleteHintItemType,
	type AutocompleteItemType,
} from '../index.js';
import { expectClosed, field, highlightedRow, rowNames } from './autocomplete.test-utils.js';

const HINTS: AutocompleteHintItemType[] = [
	{ type: 'hint', value: 'service', label: 'service.name', insertValue: 'service.name = ' },
	{ type: 'hint', value: 'status', label: 'http.status', insertValue: 'http.status = ' },
];

/**
 * The rows of the step the text is at, as a parser of the caller would give them.
 */
function stepRows(text: string): AutocompleteItemType[] {
	if (text.startsWith('service.name = ')) {
		return ['checkout', 'payments', 'search']
			.filter((name) => name.startsWith(text.slice('service.name = '.length)))
			.map((name) => ({ type: 'item', value: `service.name = ${name}`, label: name }));
	}

	if (text.startsWith('service.name ')) {
		return [{ type: 'hint', value: '=', label: '=', insertValue: 'service.name = ' }];
	}

	return [
		{ type: 'hint', value: 'service', label: 'service.name', insertValue: 'service.name ' },
		{ type: 'hint', value: 'unknown', label: 'unknown', insertValue: 'unknown ' },
	].filter((row) => row.insertValue.startsWith(text)) as AutocompleteItemType[];
}

function Steps({
	autoHighlight,
	onAfterChange,
}: {
	autoHighlight?: boolean;
	onAfterChange?: (text: string) => void;
}) {
	const [text, setText] = useState('');

	return (
		<Autocomplete
			aria-label="Filter"
			items={stepRows(text)}
			filter={false}
			autoHighlight={autoHighlight}
			value={text}
			onChange={setText}
			onAfterChange={(next) => {
				onAfterChange?.(next);
				setText('');
			}}
			testId="filter"
		/>
	);
}

function afterBlur(): Promise<void> {
	// The blur is judged one task after the focus moved.
	return act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}

describe('Autocomplete hint rows', () => {
	it.each(['pointer', 'Enter'])(
		'writes the text, keeps the list open and commits nothing, by %s',
		async (how) => {
			const onAfterChange = vi.fn();
			render(<Steps onAfterChange={onAfterChange} />);
			await userEvent.click(field('Filter'));

			if (how === 'pointer') {
				await userEvent.click(screen.getByRole('option', { name: 'service.name' }));
			} else {
				await userEvent.keyboard('{ArrowDown}{Enter}');
			}

			expect(field('Filter')).toHaveValue('service.name ');
			expect(field('Filter')).toHaveFocus();
			expect(field('Filter').selectionStart).toBe('service.name '.length);
			expect(field('Filter')).toHaveAttribute('aria-expanded', 'true');
			expect(rowNames()).toEqual(['=']);
			expect(onAfterChange).not.toHaveBeenCalled();
		},
	);

	it('highlights no row after a hint, so Enter commits the text', async () => {
		const onAfterChange = vi.fn();
		render(<Steps onAfterChange={onAfterChange} />);
		await userEvent.click(field('Filter'));
		await userEvent.keyboard('{ArrowDown}{Enter}');

		expect(highlightedRow()).toBeNull();

		await userEvent.keyboard('{Enter}');
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('service.name ');
	});

	it('highlights the first of the new rows with autoHighlight, whichever hint was picked', async () => {
		render(
			<Autocomplete
				aria-label="Filter"
				autoHighlight
				items={[...HINTS, { type: 'item', value: 'http.status = 200', label: '200' }]}
			/>,
		);
		await userEvent.click(field('Filter'));
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		expect(highlightedRow()).toBe('http.status');

		await userEvent.keyboard('{Enter}');
		expect(rowNames()).toEqual(['200']);
		expect(highlightedRow()).toBe('200');
	});

	it('builds a value in three steps by keyboard, then the parent clears the field', async () => {
		const onAfterChange = vi.fn();
		render(<Steps autoHighlight onAfterChange={onAfterChange} />);
		await userEvent.click(field('Filter'));

		await userEvent.keyboard('{ArrowDown}{Enter}');
		expect(highlightedRow()).toBe('=');
		await userEvent.keyboard('{Enter}');
		expect(field('Filter')).toHaveValue('service.name = ');
		await userEvent.keyboard('pay');
		expect(field('Filter')).toHaveValue('service.name = pay');
		expect(rowNames()).toEqual(['payments']);
		await userEvent.keyboard('{Enter}');

		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('service.name = payments');
		expect(field('Filter')).toHaveValue('');
		expect(field('Filter')).toHaveFocus();
		await expectClosed();

		await userEvent.keyboard('s');
		expect(rowNames()).toEqual(['service.name']);
	});

	it('closes when no row follows, and opens again when one does', async () => {
		const { rerender } = render(<Autocomplete aria-label="Filter" items={HINTS} />);
		await userEvent.click(field('Filter'));
		await userEvent.click(screen.getByRole('option', { name: 'http.status' }));
		await expectClosed();

		rerender(
			<Autocomplete
				aria-label="Filter"
				items={[...HINTS, { type: 'item', value: 'http.status = 200', label: '200' }]}
			/>,
		);
		expect(rowNames()).toEqual(['200']);
	});

	it('stays closed when the parent clears a value that left no rows', async () => {
		function Chips() {
			const [text, setText] = useState('');

			return (
				<Autocomplete
					aria-label="Filter"
					filter={false}
					items={
						text === ''
							? [...HINTS, { type: 'item', value: 'env = prod', label: 'env = prod' }]
							: []
					}
					value={text}
					onChange={setText}
					onAfterChange={() => setText('')}
				/>
			);
		}

		render(<Chips />);
		await userEvent.click(field('Filter'));
		await userEvent.click(screen.getByRole('option', { name: 'env = prod' }));

		expect(field('Filter')).toHaveValue('');
		await expectClosed();
	});

	it('commits the text of a hint on blur', async () => {
		const onAfterChange = vi.fn();
		render(<Autocomplete aria-label="Filter" items={HINTS} onAfterChange={onAfterChange} />);
		await userEvent.click(field('Filter'));
		await userEvent.click(screen.getByRole('option', { name: 'http.status' }));
		await userEvent.tab();
		await afterBlur();

		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http.status = ');
	});

	it('commits nothing with a parent that updates late', async () => {
		const onAfterChange = vi.fn();
		let answer = (): void => undefined;

		function Late() {
			const [text, setText] = useState('');

			return (
				<Autocomplete
					aria-label="Filter"
					items={HINTS}
					value={text}
					onChange={(next) => {
						answer = () => setText(next);
					}}
					onAfterChange={onAfterChange}
				/>
			);
		}

		render(<Late />);
		await userEvent.click(field('Filter'));
		await userEvent.click(screen.getByRole('option', { name: 'http.status' }));
		expect(field('Filter')).toHaveAttribute('aria-expanded', 'true');

		act(() => answer());
		await afterBlur();
		expect(field('Filter')).toHaveValue('http.status = ');
		expect(onAfterChange).not.toHaveBeenCalled();

		await userEvent.tab();
		await afterBlur();
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http.status = ');
	});

	it('replaces the token only, with getToken', async () => {
		render(
			<Autocomplete
				aria-label="Filter"
				defaultValue="a = 1 AND "
				getToken={(text, caret) => ({ start: text.lastIndexOf('AND ') + 4, end: caret })}
				items={[...HINTS, { type: 'item', value: 'http.status = 200', label: '200' }]}
			/>,
		);
		await userEvent.click(field('Filter'));
		await userEvent.keyboard('{End}h');
		await userEvent.click(screen.getByRole('option', { name: 'http.status' }));

		expect(field('Filter')).toHaveValue('a = 1 AND http.status = ');
		expect(rowNames()).toEqual(['200']);
	});

	it.each([
		['no token', () => null],
		['another token', (text: string) => ({ start: 8, end: text.length })],
	])(
		'stays on the token at the caret after a refused hint that ends in %s',
		async (_name, after) => {
			const onChange = vi.fn();
			render(
				<Autocomplete
					aria-label="Filter"
					value="sta AND env = prod"
					getToken={(text, caret) => (caret <= 3 ? { start: 0, end: 3 } : after(text))}
					items={[
						{ type: 'hint', value: 'status', label: 'status', insertValue: 'status = ' },
						{ type: 'item', value: 'start', label: 'start' },
						{ type: 'item', value: 'env = staging', label: 'env = staging' },
					]}
					onChange={onChange}
				/>,
			);
			act(() => {
				field('Filter').focus();
				field('Filter').setSelectionRange(3, 3);
			});
			await browserUser.keyboard('{ArrowDown}');
			await browserUser.click(screen.getByRole('option', { name: 'status' }));

			expect(onChange).toHaveBeenLastCalledWith('status =  AND env = prod');
			expect(field('Filter').selectionStart).toBe(3);
			expect(field('Filter')).toHaveAttribute('aria-expanded', 'true');
			expect(rowNames()).toEqual(['status', 'start', 'env = staging']);

			await browserUser.click(screen.getByRole('option', { name: 'start' }));
			expect(onChange).toHaveBeenLastCalledWith('start AND env = prod');
		},
	);
});

describe('Autocomplete hint rows in the list', () => {
	it.each([
		['the label', 'http.s', ['http.status']],
		['the insertValue', 'name =', ['service.name']],
		['searchMetadata', 'code', ['http.status']],
		['nothing once the text starts with a hint', ' HTTP.status = 2', []],
	])('matches %s', async (_name, text, expected) => {
		render(
			<Autocomplete
				aria-label="Filter"
				items={HINTS.map((hint) =>
					hint.value === 'status' ? { ...hint, searchMetadata: 'code' } : hint,
				)}
			/>,
		);
		await userEvent.click(field('Filter'));
		await userEvent.keyboard(text);

		await waitFor(() => {
			expect(rowNames()).toEqual(expected);
		});
	});

	it('names a hint apart from an item, also in a group', async () => {
		render(
			<Autocomplete
				aria-label="Filter"
				items={[{ type: 'group', value: 'fields', label: 'Fields', items: HINTS }]}
				testId="filter"
			/>,
		);
		await userEvent.click(field('Filter'));

		expect(screen.getByTestId('filter-hint-status')).toHaveAttribute('data-kind', 'hint');
	});
});
