import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cdp } from 'vitest/browser';
import { Autocomplete } from '../index.js';
import type { AutocompleteProps } from '../types.js';
import { field, highlightedRow, METRICS } from './autocomplete.test-utils.js';

function serverField(props: Partial<AutocompleteProps> = {}) {
	return (names: string[]) => (
		<Autocomplete
			aria-label="Metric"
			filter={false}
			items={names.map((name) => ({ type: 'item', value: name, label: name }))}
			{...props}
		/>
	);
}

describe.each([
	{ autoHighlight: false, reach: 'http{ArrowDown}{ArrowDown}' },
	{ autoHighlight: true, reach: 'http{ArrowDown}' },
])(
	'Autocomplete rows that change under the highlight, autoHighlight=$autoHighlight',
	({ autoHighlight, reach }) => {
		it.each([
			['a row arrives above it', ['http.0', 'http.a', 'http.b', 'http.c']],
			['its row is gone', ['http.a', 'http.c']],
			['the list ends before it', ['http.a']],
			['no row is left for a while', []],
		])('never picks another row when %s', async (_name, next) => {
			const onAfterChange = vi.fn();
			const ui = serverField({ autoHighlight, onAfterChange });
			const { rerender } = render(ui(['http.a', 'http.b', 'http.c']));

			await userEvent.click(field());
			await userEvent.keyboard(reach);
			expect(highlightedRow()).toBe('http.b');

			rerender(ui(next));
			if (next.length === 0) {
				rerender(ui(['http.x', 'http.y']));
			}

			expect(highlightedRow()).toBeNull();

			await userEvent.keyboard('{Enter}');
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
		});

		it('keeps the highlight when the rows around it change and it does not move', async () => {
			const ui = serverField({ autoHighlight });
			const { rerender } = render(ui(['http.a', 'http.b', 'http.c']));

			await userEvent.click(field());
			await userEvent.keyboard(reach);
			rerender(ui(['http.z', 'http.b']));

			expect(highlightedRow()).toBe('http.b');
		});
	},
);

describe('Autocomplete highlight', () => {
	it('drops the row the user reached when the filter puts another one in its place', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				items={['ab', 'a', 'abc'].map((name) => ({ type: 'item', value: name, label: name }))}
			/>,
		);

		await userEvent.click(field());
		await userEvent.keyboard('a{ArrowDown}{ArrowDown}');
		expect(highlightedRow()).toBe('a');

		await userEvent.keyboard('b');
		expect(highlightedRow()).toBeNull();
	});

	it('follows the first row with autoHighlight, and takes it back on the next keystroke', async () => {
		const ui = serverField({ autoHighlight: true });
		const { rerender } = render(ui(['http.a', 'http.b']));

		await userEvent.click(field());
		await userEvent.keyboard('h');
		expect(highlightedRow()).toBe('http.a');

		rerender(ui(['http.0', 'http.a', 'http.b']));
		expect(highlightedRow()).toBe('http.0');

		await userEvent.keyboard('{ArrowDown}');
		rerender(ui(['http.b', 'http.0', 'http.a']));
		expect(highlightedRow()).toBeNull();

		await userEvent.keyboard('t');
		expect(highlightedRow()).toBe('http.b');
	});

	it.each([
		['no inputType', undefined],
		['insertReplacementText', 'insertReplacementText'],
	])('keeps an autofilled text on Enter with autoHighlight, with %s', async (_name, inputType) => {
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				autoHighlight
				onAfterChange={onAfterChange}
			/>,
		);

		field().focus();
		fireEvent.input(field(), { target: { value: 'http' }, inputType });
		await userEvent.click(field());

		expect(screen.getAllByRole('option')).toHaveLength(2);
		expect(highlightedRow()).toBeNull();

		await userEvent.keyboard('{Enter}');
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
	});

	it('drops the default row when an autofill replaces the typed text', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} autoHighlight />);

		await userEvent.click(field());
		await userEvent.keyboard('h');
		expect(highlightedRow()).toBe('http.server.duration');

		fireEvent.input(field(), { target: { value: 'http' } });
		expect(highlightedRow()).toBeNull();
	});

	it('highlights the first row once a composition ends, with autoHighlight', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				items={[{ type: 'item', value: '日本', label: '日本' }]}
				autoHighlight
			/>,
		);

		await userEvent.click(field());
		await (cdp() as unknown as { send: (method: string, params: object) => Promise<unknown> }).send(
			'Input.imeSetComposition',
			{ text: 'に', selectionStart: 1, selectionEnd: 1 },
		);
		await (cdp() as unknown as { send: (method: string, params: object) => Promise<unknown> }).send(
			'Input.insertText',
			{ text: '日' },
		);

		await expect.poll(() => field().value).toBe('日');
		await expect.poll(highlightedRow).toBe('日本');
	});
});

describe('Autocomplete in forced colors', () => {
	function emulate(value: 'active' | ''): Promise<unknown> {
		return (
			cdp() as unknown as { send: (method: string, params: object) => Promise<unknown> }
		).send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value }] });
	}

	afterEach(async () => {
		await emulate('');
	});

	it('outlines the highlighted row, and only that one', async () => {
		await emulate('active');
		expect(matchMedia('(forced-colors: active)').matches).toBe(true);

		render(<Autocomplete aria-label="Metric" items={METRICS} />);
		await userEvent.click(field());
		await userEvent.keyboard('{ArrowDown}');

		const [first, second] = screen.getAllByRole('option').map((row) => getComputedStyle(row));

		expect(first?.outlineStyle).toBe('solid');
		expect(second?.outlineStyle).toBe('none');
	});
});
