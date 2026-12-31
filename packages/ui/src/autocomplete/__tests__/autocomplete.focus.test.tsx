import { act, fireEvent, render, screen } from '@testing-library/react';
import { type FormEvent, type ReactElement, type ReactNode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { Dialog } from '../../dialog/index.js';
import { Autocomplete, type AutocompleteItemType, type AutocompleteProps } from '../index.js';
import { expectClosed, field, highlightedRow, METRICS } from './autocomplete.test-utils.js';

// Real keys throughout: where `Tab` goes from the edge of the page is up to the browser.

const WITH_BUTTONS: AutocompleteItemType[] = [
	{
		type: 'item',
		value: 'http.server.duration',
		label: 'http.server.duration',
		suffix: <button type="button">Details</button>,
	},
];

function Metric(props: Partial<AutocompleteProps>): ReactElement {
	return <Autocomplete aria-label="Metric" items={METRICS} {...(props as object)} />;
}

function button(name: string): HTMLElement {
	return screen.getByRole('button', { name });
}

function settle(): Promise<void> {
	// The blur is judged one task after the focus moved.
	return act(() => new Promise((resolve) => setTimeout(resolve, 40)));
}

const PAGES: Array<[string, (metric: ReactNode) => ReactElement]> = [
	['alone on the page', (metric) => <>{metric}</>],
	[
		'after a control',
		(metric) => (
			<>
				<button type="button">Before</button>
				{metric}
			</>
		),
	],
	[
		'before a control',
		(metric) => (
			<>
				{metric}
				<button type="button">After</button>
			</>
		),
	],
	[
		'between two controls',
		(metric) => (
			<>
				<button type="button">Before</button>
				{metric}
				<button type="button">After</button>
			</>
		),
	],
	[
		'last in a dialog',
		(metric) => (
			<Dialog open title="Edit" onClose={() => undefined}>
				{metric}
			</Dialog>
		),
	],
	[
		'between two controls in a dialog',
		(metric) => (
			<Dialog open title="Edit" onClose={() => undefined}>
				<button type="button">Before</button>
				{metric}
				<button type="button">After</button>
			</Dialog>
		),
	],
];

const POPUPS: Array<[string, Partial<AutocompleteProps>, string]> = [
	['a footer action', { footerAction: { label: 'All', onClick: () => undefined } }, 'All'],
	['a retry button', { loadError: { message: 'Failed', onRetry: () => undefined } }, 'Retry'],
];

describe.each(PAGES)('Autocomplete Tab, %s', (_page, wrap) => {
	it.each(POPUPS)('leaves forwards through %s', async (_popup, props, name) => {
		const onAfterChange = vi.fn();
		const onBlur = vi.fn();
		render(wrap(<Metric {...props} onAfterChange={onAfterChange} onBlur={onBlur} />));
		await userEvent.click(field());
		await userEvent.keyboard('http');

		await userEvent.keyboard('{Tab}');
		expect(button(name)).toHaveFocus();
		await userEvent.keyboard('{Tab}');
		await settle();

		expect(onBlur).toHaveBeenCalledOnce();
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
		expect(screen.queryByRole('listbox')).toBeNull();
	});

	it.each([...POPUPS, ['a button in a row', { items: WITH_BUTTONS }, ''] as const])(
		'leaves backwards past %s',
		async (_popup, props) => {
			const onAfterChange = vi.fn();
			render(wrap(<Metric {...props} onAfterChange={onAfterChange} />));
			await userEvent.click(field());
			await userEvent.keyboard('http');
			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
			await settle();

			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
			expect(screen.queryByRole('listbox')).toBeNull();
		},
	);

	it('leaves forwards past a button in a row', async () => {
		const onAfterChange = vi.fn();
		render(wrap(<Metric items={WITH_BUTTONS} onAfterChange={onAfterChange} />));
		await userEvent.click(field());
		await userEvent.keyboard('http');
		await userEvent.keyboard('{Tab}');
		await settle();

		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
		expect(screen.queryByRole('listbox')).toBeNull();
	});
});

describe('Autocomplete focus', () => {
	it.each([
		['the action stays', { loading: false, items: [] }],
		['the action goes', { loading: false, footerAction: undefined }],
	])('returns to the field when loading ends under the footer and %s', async (_name, next) => {
		const onAfterChange = vi.fn();
		const onBlur = vi.fn();
		const props = {
			loading: true,
			footerAction: { label: 'All', onClick: () => undefined },
			onAfterChange,
			onBlur,
		};
		const { rerender } = render(<Metric {...props} />);
		await userEvent.click(field());
		await userEvent.keyboard('new{Tab}');
		expect(button('All')).toHaveFocus();

		rerender(<Metric {...props} {...next} />);
		await expect.poll(() => document.activeElement).toBe(field());
		await settle();
		expect(onBlur).not.toHaveBeenCalled();

		await userEvent.keyboard('{Enter}');
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('new');
		await expectClosed();
	});

	it('counts the field and its popup as one for onFocus too', async () => {
		const events: string[] = [];
		render(
			<>
				<Metric
					footerAction={{ label: 'All', onClick: () => undefined }}
					onFocus={() => events.push('focus')}
					onBlur={() => events.push('blur')}
				/>
				<button type="button">After</button>
			</>,
		);
		await userEvent.click(field());
		await userEvent.keyboard('{Tab}{Shift>}{Tab}{/Shift}{Tab}{Enter}');
		await settle();
		expect(field()).toHaveFocus();
		expect(events).toEqual(['focus']);

		await userEvent.keyboard('{Tab}');
		await settle();
		expect(button('After')).toHaveFocus();
		expect(events).toEqual(['focus', 'blur']);

		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		expect(events).toEqual(['focus', 'blur', 'focus']);
	});

	it.each([
		['hidden', <input key="a" type="file" hidden />],
		[
			'invisible',
			<button key="a" type="button" style={{ visibility: 'hidden' }}>
				Hidden
			</button>,
		],
		[
			'disabled',
			<button key="a" type="button" disabled tabIndex={0}>
				Off
			</button>,
		],
	])('is not trapped by a control in the popup that is %s', async (_name, blocked) => {
		const { rerender } = render(
			<>
				<Metric items={[]} noContent={blocked} />
				<button type="button">After</button>
			</>,
		);
		await userEvent.click(field());
		expect(field()).toHaveAttribute('aria-expanded', 'true');
		await userEvent.keyboard('{Tab}');
		expect(button('After')).toHaveFocus();

		rerender(
			<>
				<Metric
					items={[]}
					noContent={
						<>
							{blocked}
							<select aria-label="Unit">
								<option>ms</option>
							</select>
							<div>{blocked}</div>
						</>
					}
				/>
				<button type="button">After</button>
			</>,
		);
		await userEvent.click(field());
		await userEvent.keyboard('{Tab}');
		expect(screen.getByRole('combobox', { name: 'Unit' })).toHaveFocus();
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		expect(field()).toHaveFocus();
		await userEvent.keyboard('{Tab}{Tab}');
		expect(button('After')).toHaveFocus();
	});

	it('leaves one row marked at a time when Tab goes to the footer action', async () => {
		const onClick = vi.fn();
		render(<Metric autoHighlight footerAction={{ label: 'All', onClick }} />);
		await userEvent.click(field());
		await userEvent.keyboard('http{ArrowDown}');
		expect(highlightedRow()).toBe('http.server.requests');

		await userEvent.keyboard('{Tab}');
		expect(button('All')).toHaveFocus();
		expect(highlightedRow()).toBeNull();
		for (const row of screen.getAllByRole('option')) {
			expect(row).toHaveAttribute('aria-selected', 'false');
		}

		await userEvent.keyboard('{Enter}');
		expect(onClick).toHaveBeenCalledOnce();
		expect(field()).toHaveValue('http');
	});

	it('reports the next focus after a fieldset was disabled with the focus in it', async () => {
		const onFocus = vi.fn();
		const onBlur = vi.fn();
		const ui = (disabled: boolean): ReactElement => (
			<fieldset disabled={disabled}>
				<Metric
					onFocus={onFocus}
					onBlur={onBlur}
					footerAction={{ label: 'All', onClick: () => undefined }}
				/>
			</fieldset>
		);
		const { rerender } = render(ui(false));
		await userEvent.click(field());

		rerender(ui(true));
		await settle();
		expect(field()).not.toHaveFocus();
		rerender(ui(false));
		await userEvent.click(field());
		expect(onFocus).toHaveBeenCalledTimes(2);

		await userEvent.keyboard('{Tab}{Shift>}{Tab}{/Shift}');
		await settle();
		expect(field()).toHaveFocus();
		expect(onFocus).toHaveBeenCalledTimes(2);
		expect(onBlur).not.toHaveBeenCalled();
	});

	it('reports no focus again when the window gets it back', async () => {
		const onFocus = vi.fn();
		render(<Metric onFocus={onFocus} />);
		await userEvent.click(field());

		// The active element does not change when the window does.
		fireEvent.focusOut(field());
		await settle();
		fireEvent.focusIn(field());

		expect(onFocus).toHaveBeenCalledOnce();
	});

	it('reports the next focus after the field was disabled with the focus in it', async () => {
		const onFocus = vi.fn();
		const { rerender } = render(<Metric onFocus={onFocus} />);
		await userEvent.click(field());

		rerender(<Metric onFocus={onFocus} disabled disabledTooltip="Saving" />);
		await settle();
		rerender(<Metric onFocus={onFocus} />);
		await userEvent.click(field());

		expect(onFocus).toHaveBeenCalledTimes(2);
	});
});

describe('Autocomplete Enter while the parent has yet to show a hint', () => {
	function setup(answerWith: (next: string) => string) {
		const onAfterChange = vi.fn();
		const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
		let answer = (): void => undefined;

		function Late() {
			const [text, setText] = useState('');

			return (
				<form onSubmit={onSubmit}>
					<Autocomplete
						aria-label="Metric"
						autoHighlight
						items={[{ type: 'hint', value: 'status', label: 'status', insertValue: 'status = ' }]}
						value={text}
						onChange={(next) => {
							answer = () => setText(answerWith(next));
						}}
						onAfterChange={onAfterChange}
					/>
				</form>
			);
		}

		render(<Late />);

		return { onAfterChange, onSubmit, answer: () => act(() => answer()) };
	}

	it.each(['{Enter}', '{Control>}{Enter}{/Control}'])(
		'commits and submits nothing on %s',
		async (enter) => {
			const { onAfterChange, onSubmit, answer } = setup((next) => next);
			await userEvent.click(field());
			await userEvent.keyboard(`{ArrowDown}{Enter}${enter}`);
			answer();
			await settle();

			expect(field()).toHaveValue('status = ');
			expect(onAfterChange).not.toHaveBeenCalled();
			expect(onSubmit).not.toHaveBeenCalled();

			await userEvent.keyboard('{Enter}');
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('status = ');
			expect(onSubmit).toHaveBeenCalledOnce();
		},
	);

	it('takes one Enter only, for a parent that refuses the hint', async () => {
		const { onSubmit } = setup(() => '');
		await userEvent.click(field());
		await userEvent.keyboard('{ArrowDown}{Enter}{Enter}');
		expect(onSubmit).not.toHaveBeenCalled();

		await userEvent.keyboard('{Enter}');
		expect(onSubmit).toHaveBeenCalledOnce();
	});

	describe('after the parent refused the hint', () => {
		const BUTTONS: Partial<AutocompleteProps> = {
			loadError: { message: 'Could not load every status', onRetry: () => undefined },
			footerAction: { label: 'Browse all', onClick: () => undefined },
		};

		function setupRefused(props: Partial<AutocompleteProps> = {}) {
			const onChange = vi.fn();
			const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
			render(
				<form onSubmit={onSubmit}>
					<Autocomplete
						aria-label="Metric"
						value=""
						items={[
							{ type: 'hint', value: 'status', label: 'status', insertValue: 'status = ' },
							{ type: 'item', value: 'ok', label: 'ok' },
						]}
						onChange={onChange}
						{...props}
					/>
					<button type="submit">Save</button>
				</form>,
			);

			return { onChange, onSubmit };
		}

		it.each(['keyboard', 'pointer'])('picks the row the %s moves to', async (how) => {
			const { onChange, onSubmit } = setupRefused();
			await userEvent.click(field());
			await userEvent.keyboard('{ArrowDown}{Enter}');
			expect(onChange).toHaveBeenLastCalledWith('status = ');

			if (how === 'keyboard') {
				await userEvent.keyboard('{ArrowUp}');
			} else {
				await userEvent.hover(screen.getByRole('option', { name: 'ok' }));
			}

			await expect.poll(highlightedRow).toBe('ok');
			await userEvent.keyboard('{Enter}');
			expect(onChange).toHaveBeenLastCalledWith('ok');
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it('submits on the Enter after Escape closed the list', async () => {
			const { onSubmit } = setupRefused();
			await userEvent.click(field());
			await userEvent.keyboard('{ArrowDown}{Enter}{Escape}{Enter}');

			expect(onSubmit).toHaveBeenCalledOnce();
		});

		it('submits on Enter once the user left the field and came back', async () => {
			const { onSubmit } = setupRefused();
			await userEvent.click(field());
			await userEvent.keyboard('{ArrowDown}{Enter}{Tab}');
			await settle();
			await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Enter}');

			expect(onSubmit).toHaveBeenCalledOnce();
		});

		it.each(['Browse all', 'Retry'])('submits on the Enter after a press on %s', async (name) => {
			const { onSubmit } = setupRefused(BUTTONS);
			await userEvent.click(field());
			await userEvent.keyboard('{ArrowDown}{Enter}');
			await userEvent.click(button(name));
			expect(field()).toHaveFocus();
			expect(onSubmit).not.toHaveBeenCalled();

			await userEvent.keyboard('{Enter}');
			expect(onSubmit).toHaveBeenCalledOnce();
		});

		it('submits on Enter once Tab went into the popup and back', async () => {
			const { onSubmit } = setupRefused(BUTTONS);
			await userEvent.click(field());
			await userEvent.keyboard('{ArrowDown}{Enter}{Tab}');
			expect(button('Retry')).toHaveFocus();

			await userEvent.keyboard('{Shift>}{Tab}{/Shift}{Enter}');
			expect(onSubmit).toHaveBeenCalledOnce();
		});
	});
});
