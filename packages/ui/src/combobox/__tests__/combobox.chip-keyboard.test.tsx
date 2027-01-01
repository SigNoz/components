import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cdp, userEvent as browserUser } from 'vitest/browser';
import { required } from '../../__tests__/test-utils.js';
import { Dialog } from '../../dialog/index.js';
import { Combobox } from '../combobox.js';
import type { ComboboxItemType } from '../types.js';
import { formatCopiedValues, splitTypedText } from '../utils.js';
import { searchInput } from './combobox.test-utils.js';

const SERVICES: ComboboxItemType[] = [
	...['cart', 'billing', 'shipping', 'search'].map((value): ComboboxItemType => ({
		type: 'item',
		value,
		label: value,
	})),
	{ type: 'item', value: 'checkout', label: 'Checkout service' },
	{ type: 'item', value: 'core', label: 'core', removeDisabled: true },
	{ type: 'item', value: 'web-eu', label: 'web' },
	{ type: 'item', value: 'web-us', label: 'web' },
];
const FIVE = ['checkout', 'cart', 'billing', 'shipping', 'search'];

type HarnessProps = {
	initial?: string[];
	onChange?: (values: string[]) => void;
	maxDisplayedPills?: number;
	allowClear?: boolean;
	disabled?: boolean;
	readOnly?: boolean;
	/**
	 * `never` is a parent that refuses every change, `late` one that applies it on a press, and
	 * `sorted` one that keeps its values in reverse order.
	 */
	answers?: 'now' | 'late' | 'never' | 'sorted';
};

function Harness({
	initial = FIVE,
	onChange,
	maxDisplayedPills,
	allowClear = false,
	disabled = false,
	readOnly = false,
	answers = 'now',
}: HarnessProps): ReactElement {
	const [values, setValues] = useState(initial);
	const [pending, setPending] = useState(initial);

	return (
		<div>
			<Combobox
				multiple
				aria-label="Services"
				placeholder="Pick some"
				testId="cb"
				items={SERVICES}
				searchInputProps={{ placeholder: 'Search' }}
				// A new array on every render, as from a URL or a form.
				value={[...values]}
				onChange={(next) => {
					onChange?.(next);
					setPending(next);

					if (answers === 'now') {
						setValues(next);
					} else if (answers === 'sorted') {
						setValues([...next].sort().reverse());
					}
				}}
				maxDisplayedPills={maxDisplayedPills}
				allowClear={allowClear}
				disabled={disabled}
				disabledTooltip={undefined}
				readOnly={readOnly}
				readOnlyTooltip={undefined}
			/>
			<button type="button" onClick={() => setValues(pending)}>
				Apply
			</button>
			<button type="button" onClick={() => setValues(initial)}>
				Undo
			</button>
			<button type="button" onClick={() => setValues([...values].reverse())}>
				Reverse
			</button>
			<button type="button" onClick={() => setValues(['cart', 'search'])}>
				Replace
			</button>
		</div>
	);
}

function trigger(): HTMLElement {
	return screen.getByRole('combobox', { name: 'Services' });
}

function chipsWith(attribute: string): string[] {
	return [...document.querySelectorAll(`[data-slot="combobox-chip"][${attribute}]`)].map((chip) =>
		String(chip.getAttribute('data-testid')).replace('cb-chip-', ''),
	);
}

const activeChips = (): string[] => chipsWith('data-active');
const selectedChips = (): string[] => chipsWith('data-selected');

function announcement(): string {
	return required(document.querySelector('[data-slot="combobox-announcer"]')).textContent ?? '';
}

function focusTrigger(): void {
	act(() => trigger().focus());
}

async function press(keys: string): Promise<void> {
	focusTrigger();
	await userEvent.keyboard(keys);
}

function clipboard(type: 'copy' | 'cut'): string | null {
	// Dispatched by hand: `fireEvent` hands the component a copy of the `DataTransfer`.
	const event = new ClipboardEvent(type, {
		clipboardData: new DataTransfer(),
		bubbles: true,
		cancelable: true,
	});
	act(() => {
		trigger().dispatchEvent(event);
	});

	return event.defaultPrevented ? (event.clipboardData?.getData('text/plain') ?? '') : null;
}

afterEach(() => {
	vi.restoreAllMocks();
	document.getSelection()?.removeAllRanges();
});

describe('Combobox chips, walking', () => {
	it.each([
		['ArrowLeft', '{ArrowLeft}', ['search']],
		['ArrowLeft twice', '{ArrowLeft}{ArrowLeft}', ['shipping']],
		['ArrowLeft past the first', '{ArrowLeft>7/}', ['checkout']],
		['ArrowRight', '{ArrowLeft>3/}{ArrowRight}', ['shipping']],
		['ArrowRight past the last', '{ArrowLeft}{ArrowRight}', []],
		['ArrowRight with none active', '{ArrowRight}', []],
		['Home', '{ArrowLeft}{Home}', ['checkout']],
		['End', '{ArrowLeft}{Home}{End}', ['search']],
		['Home with none active', '{Home}', []],
		['Ctrl and an arrow', '{Control>}{ArrowLeft}{/Control}', []],
		['Alt and an arrow', '{Alt>}{ArrowLeft}{/Alt}', []],
	])('%s', async (_name, keys, expected) => {
		render(<Harness />);
		await press(keys);

		expect(activeChips()).toEqual(expected);
		expect(selectedChips()).toEqual([]);
		expect(trigger()).toHaveFocus();
		expect(screen.queryByRole('listbox')).toBeNull();
	});

	it('reaches only the shown chips', async () => {
		render(<Harness maxDisplayedPills={2} />);
		await press('{ArrowLeft}');

		expect(activeChips()).toEqual(['cart']);
		expect(announcement()).toBe('cart, 2 of 5');
	});

	it('does nothing with no shown chip', async () => {
		render(<Harness maxDisplayedPills={0} />);
		await press('{ArrowLeft}');

		expect(announcement()).toBe('');
	});

	it('swaps the arrows right to left', async () => {
		render(
			<div dir="rtl">
				<Harness />
			</div>,
		);
		await press('{ArrowRight}{ArrowRight}');
		expect(activeChips()).toEqual(['shipping']);

		await press('{ArrowLeft}');
		expect(activeChips()).toEqual(['search']);
	});

	it('announces the label and the position', async () => {
		render(<Harness />);
		await press('{ArrowLeft}{Home}');

		expect(announcement()).toBe('Checkout service, 1 of 5');
	});
});

describe('Combobox chips, selecting', () => {
	it.each([
		['Shift+ArrowLeft', '{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}', ['shipping', 'search']],
		[
			'back over the start',
			'{ArrowLeft>3/}{Shift>}{ArrowLeft}{ArrowRight}{ArrowRight}{/Shift}',
			['billing', 'shipping'],
		],
		['Shift+Home', '{ArrowLeft>3/}{Shift>}{Home}{/Shift}', ['checkout', 'cart', 'billing']],
		['Shift+End', '{ArrowLeft>3/}{Shift>}{End}{/Shift}', ['billing', 'shipping', 'search']],
		['an arrow after', '{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}{ArrowLeft}', []],
	])('%s', async (_name, keys, expected) => {
		render(<Harness />);
		await press(keys);

		expect(selectedChips()).toEqual(expected);
	});

	it('announces the chip the selection reached and how many are selected', async () => {
		render(<Harness />);
		await press('{Shift>}{ArrowLeft>3/}{/Shift}');
		expect(announcement()).toBe('billing, 3 selected');

		await press('{Shift>}{ArrowRight}{/Shift}');
		expect(announcement()).toBe('shipping, 2 selected');
	});

	it.each(['Control', 'Meta'])('%s+A selects every value, the hidden ones too', async (key) => {
		render(<Harness maxDisplayedPills={2} />);
		await press(`{${key}>}a{/${key}}`);

		expect(selectedChips()).toEqual(['checkout', 'cart']);
		expect(screen.getByTestId('cb-chip-overflow')).toHaveAttribute('data-selected');
		expect(announcement()).toBe('5 selected');
		expect(clipboard('copy')).toBe('checkout, cart, billing, shipping, search');
	});
});

describe('Combobox chips, removing', () => {
	it.each(['Backspace', 'Delete'])('%s removes the active chip', async (key) => {
		const onChange = vi.fn();
		render(<Harness allowClear onChange={onChange} />);
		await press(`{ArrowLeft>3/}{${key}}`);

		expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'shipping', 'search']]]);
		expect(activeChips()).toEqual(['cart']);
		expect(announcement()).toBe('billing removed');
		expect(trigger()).toHaveFocus();
	});

	it('removes the selected chips in one change, and keeps the locked ones', async () => {
		const onChange = vi.fn();
		render(<Harness initial={['cart', 'billing', 'core', 'search']} onChange={onChange} />);
		await press('{Shift>}{ArrowLeft>3/}{/Shift}{Backspace}');

		expect(onChange.mock.calls).toEqual([[['cart', 'core']]]);
		expect(activeChips()).toEqual(['cart']);
		expect(announcement()).toBe('2 values removed');
	});

	it('says a locked chip cannot be removed, once per press, with allowClear too', async () => {
		const onChange = vi.fn();
		render(<Harness allowClear initial={['cart', 'core']} onChange={onChange} />);
		await press('{ArrowLeft}{Backspace}');

		expect(onChange).not.toHaveBeenCalled();
		expect(activeChips()).toEqual(['core']);
		expect(announcement()).toBe('core cannot be removed');

		fireEvent.keyDown(trigger(), { key: 'Backspace', repeat: true });
		expect(announcement()).toBe('core cannot be removed');

		await press('{Backspace}');
		expect(announcement()).toBe('core cannot be removed\u00a0');
	});

	it('stays on the first chip when the first one goes, down to none', async () => {
		const onChange = vi.fn();
		render(<Harness initial={['cart', 'billing']} onChange={onChange} />);
		await press('{ArrowLeft}{Home}{Backspace}');
		expect(activeChips()).toEqual(['billing']);

		await press('{Backspace}{Backspace}');
		expect(onChange).toHaveBeenCalledTimes(2);
		expect(screen.getByText('Pick some')).toBeInTheDocument();
	});

	it.each([
		[true, [[[]]]],
		[false, []],
	])('with none active and allowClear %s', async (allowClear, expected) => {
		const onChange = vi.fn();
		render(<Harness allowClear={allowClear} onChange={onChange} />);
		await press('{Backspace}');

		expect(onChange.mock.calls).toEqual(expected);
	});

	it.each([
		['part of a selection', 3, ['billing'], [['checkout', 'cart', 'shipping', 'search']]],
		['every chip', 0, [], []],
	])(
		'removes no value that went behind +N with %s',
		async (_name, maxDisplayedPills, active, expected) => {
			const onChange = vi.fn();
			const { rerender } = render(<Harness allowClear maxDisplayedPills={5} onChange={onChange} />);
			await press('{ArrowLeft}{Shift>}{ArrowLeft>2/}{/Shift}');
			expect(selectedChips()).toEqual(['billing', 'shipping', 'search']);

			rerender(<Harness allowClear maxDisplayedPills={maxDisplayedPills} onChange={onChange} />);

			expect(selectedChips()).toEqual([]);
			expect(activeChips()).toEqual(active);
			expect(announcement()).toBe('');

			await press('{Delete}');

			expect(onChange.mock.calls).toEqual(expected.map((values) => [values]));
		},
	);

	it('keeps Ctrl+A over the values that go behind +N', async () => {
		const onChange = vi.fn();
		const { rerender } = render(<Harness onChange={onChange} />);
		await press('{Control>}a{/Control}');

		rerender(<Harness maxDisplayedPills={2} onChange={onChange} />);
		await press('{Delete}');

		expect(onChange.mock.calls).toEqual([[[]]]);
	});

	it('claims nothing while a parent has not applied the change', async () => {
		const onChange = vi.fn();
		render(<Harness allowClear answers="never" onChange={onChange} />);
		await press('{ArrowLeft}{Backspace}{Backspace}{Delete}');

		expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing', 'shipping']]]);
		expect(announcement()).toBe('');
		expect(activeChips()).toEqual(['search']);

		await press('{ArrowLeft}{ArrowRight}{Backspace}');
		expect(onChange).toHaveBeenCalledTimes(2);
		expect(onChange).toHaveBeenLastCalledWith(['checkout', 'cart', 'billing', 'shipping']);
	});

	it('never clears the field while a late parent holds the removal', async () => {
		const onChange = vi.fn();
		render(<Harness allowClear answers="late" onChange={onChange} />);
		await press('{ArrowLeft}{Backspace}{Backspace}');
		expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing', 'shipping']]]);

		fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
		await press('{Backspace}');
		expect(onChange).toHaveBeenLastCalledWith(['checkout', 'cart', 'billing']);
	});

	it('follows the chip by value when the parent sorts', async () => {
		const onChange = vi.fn();
		render(<Harness allowClear answers="sorted" onChange={onChange} />);
		await press('{ArrowLeft>3/}{Backspace}');
		expect(announcement()).toBe('billing removed');
		expect(activeChips()).toEqual(['cart']);

		await press('{Backspace}');
		expect(onChange).toHaveBeenLastCalledWith(['shipping', 'search', 'checkout']);
	});

	it('follows the active chip when the values are only reordered', async () => {
		render(<Harness />);
		await press('{ArrowLeft}');
		fireEvent.click(screen.getByRole('button', { name: 'Reverse' }));

		expect(activeChips()).toEqual(['search']);
	});

	it.each([
		['one is active', '{ArrowLeft}{Backspace}'],
		['none is left', '{Control>}a{/Control}{Backspace}'],
	])('never clears after a parent undoes a removal, when %s', async (_name, keys) => {
		const onChange = vi.fn();
		render(<Harness allowClear onChange={onChange} />);
		await press(keys);
		fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
		await press('{Backspace}');

		expect(onChange.mock.calls.slice(1)).not.toContainEqual([[]]);
	});

	it('never clears after a parent disabled the field to save', async () => {
		const onChange = vi.fn();
		const { rerender } = render(<Harness allowClear onChange={onChange} />);
		await press('{ArrowLeft}{Backspace}');
		rerender(<Harness allowClear disabled onChange={onChange} />);
		rerender(<Harness allowClear onChange={onChange} />);
		await press('{Backspace}');

		expect(onChange).toHaveBeenLastCalledWith(['checkout', 'cart', 'billing']);
	});

	it.each([
		['Escape', '{Escape}'],
		['walking past the last chip', '{ArrowRight}'],
	])('clears again after %s', async (_name, leave) => {
		const onChange = vi.fn();
		render(<Harness allowClear onChange={onChange} />);
		await press(`{ArrowLeft}{Backspace}${leave}{Backspace}`);

		expect(onChange).toHaveBeenLastCalledWith([]);
	});

	it('keeps removing chips after a switch to another window and back', async () => {
		const onChange = vi.fn();
		render(<Harness allowClear onChange={onChange} />);
		await press('{ArrowLeft}{Backspace}');
		// The window loses the focus, and the trigger stays the active element.
		fireEvent.blur(trigger());
		await press('{Backspace}');

		expect(onChange).toHaveBeenLastCalledWith(['checkout', 'cart', 'billing']);
		expect(activeChips()).toEqual(['billing']);
	});

	it('announces the removal of two chips with the same label one after the other', async () => {
		render(<Harness initial={['cart', 'web-eu', 'web-us']} />);
		await press('{ArrowLeft}{Backspace}');
		expect(announcement()).toBe('web removed');

		await press('{Backspace}');
		expect(announcement()).toBe('web removed\u00a0');
	});

	it('picks up again once a late parent applies the change', async () => {
		render(<Harness answers="late" />);
		await press('{ArrowLeft}{Backspace}');
		// Only a click, so the focus stays on the trigger.
		fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

		expect(announcement()).toBe('search removed');
		expect(activeChips()).toEqual(['shipping']);
	});
});

describe('Combobox chips, clipboard', () => {
	it('copies every value when none is selected, an active one included', async () => {
		render(<Harness />);
		await press('{ArrowLeft}');

		expect(clipboard('copy')).toBe('checkout, cart, billing, shipping, search');
		expect(announcement()).toBe('5 values copied');
		expect(activeChips()).toEqual(['search']);
	});

	it('changes the announcement on a second copy, so it is read again', () => {
		render(<Harness />);
		clipboard('copy');
		const first = announcement();
		clipboard('copy');

		expect(announcement()).not.toBe(first);
		expect(announcement().trim()).toBe(first);
	});

	it('copies only the selected values', async () => {
		render(<Harness />);
		await press('{Shift>}{ArrowLeft}{/Shift}');

		expect(clipboard('copy')).toBe('search');
		expect(announcement()).toBe('1 value copied');
		expect(selectedChips()).toEqual(['search']);
	});

	it('leaves text selected on the page to the browser', () => {
		render(
			<div>
				<p>Page text</p>
				<Harness />
			</div>,
		);
		focusTrigger();
		document.getSelection()?.selectAllChildren(screen.getByText('Page text'));

		expect(clipboard('copy')).toBeNull();
	});

	it('cuts the selected values in one change, and copies the locked one too', async () => {
		const onChange = vi.fn();
		render(<Harness initial={['cart', 'core', 'search']} onChange={onChange} />);
		await press('{Shift>}{ArrowLeft>2/}{/Shift}');

		expect(clipboard('cut')).toBe('core, search');
		expect(onChange.mock.calls).toEqual([[['cart', 'core']]]);
		expect(announcement()).toBe('search removed');
	});

	it('cuts once while a parent has not applied it, and again after it has', async () => {
		const onChange = vi.fn();
		render(<Harness answers="late" onChange={onChange} />);
		await press('{Shift>}{ArrowLeft}{/Shift}');

		clipboard('cut');
		clipboard('cut');

		expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing', 'shipping']]]);

		fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
		await press('{Shift>}{ArrowLeft}{/Shift}');
		clipboard('cut');

		expect(onChange).toHaveBeenCalledTimes(2);
	});

	it('cuts nothing without a selection', async () => {
		const onChange = vi.fn();
		render(<Harness onChange={onChange} />);
		await press('{ArrowLeft}');

		expect(clipboard('cut')).toBeNull();
		expect(onChange).not.toHaveBeenCalled();
	});

	it('answers the real shortcut of the browser', async () => {
		const copied: string[] = [];
		const listen = (event: ClipboardEvent): void => {
			copied.push(event.clipboardData?.getData('text/plain') ?? '');
		};
		const writeText = vi.spyOn(navigator.clipboard, 'writeText');
		document.addEventListener('copy', listen);
		render(<Harness initial={['cart', 'search']} />);
		focusTrigger();
		await browserUser.keyboard('{Control>}c{/Control}');
		await waitFor(() => expect(announcement()).toBe('2 values copied'));
		document.removeEventListener('copy', listen);

		expect(copied).toEqual(['cart, search']);
		expect(writeText).not.toHaveBeenCalled();
	});

	it('cuts with Shift+Delete, in one change', async () => {
		const cut: string[] = [];
		const listen = (event: ClipboardEvent): void => {
			cut.push(event.clipboardData?.getData('text/plain') ?? '');
		};
		const onChange = vi.fn();
		document.addEventListener('cut', listen);
		render(<Harness allowClear onChange={onChange} />);
		await press('{Shift>}{ArrowLeft>2/}{/Shift}');

		await browserUser.keyboard('{Shift>}{Delete}{/Shift}');
		await waitFor(() => expect(announcement()).toBe('2 values removed'));
		document.removeEventListener('cut', listen);

		expect(cut).toEqual(['shipping, search']);
		expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing']]]);
	});

	it('leaves the Shift+Delete keydown to the browser, and removes nothing before the copy', async () => {
		const onChange = vi.fn();
		render(<Harness onChange={onChange} />);
		await press('{Control>}a{/Control}');

		expect(fireEvent.keyDown(trigger(), { key: 'Delete', shiftKey: true })).toBe(true);
		expect(onChange).not.toHaveBeenCalled();
		expect(clipboard('cut')).toBe('checkout, cart, billing, shipping, search');
		expect(onChange.mock.calls).toEqual([[[]]]);
	});

	// Testing Library sends the keys and no clipboard event, which is what WebKit does.
	describe('in a browser that fires no clipboard event', () => {
		it('copies and cuts through the clipboard API', async () => {
			const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
			const onChange = vi.fn();
			render(<Harness onChange={onChange} />);
			await press('{Shift>}{ArrowLeft}{/Shift}{Control>}c{/Control}');
			await waitFor(() => expect(announcement()).toBe('1 value copied'));

			await press('{Control>}x{/Control}');
			await waitFor(() => expect(announcement()).toBe('search removed'));

			expect(writeText.mock.calls).toEqual([['search'], ['search']]);
			expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing', 'shipping']]]);
		});

		it('cuts through the clipboard API with Shift+Delete', async () => {
			const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
			const onChange = vi.fn();
			render(<Harness onChange={onChange} />);
			await press('{Shift>}{ArrowLeft}{Delete}{/Shift}');
			await waitFor(() => expect(announcement()).toBe('search removed'));

			expect(writeText.mock.calls).toEqual([['search']]);
			expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing', 'shipping']]]);
		});

		it('reads the shortcuts off the key on a layout with no Latin letters', async () => {
			const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
			const onChange = vi.fn();
			render(<Harness onChange={onChange} />);
			focusTrigger();

			fireEvent.keyDown(trigger(), { key: 'ф', code: 'KeyA', ctrlKey: true });
			expect(selectedChips()).toEqual(FIVE);

			fireEvent.keyDown(trigger(), { key: 'с', code: 'KeyC', ctrlKey: true });
			await waitFor(() => expect(announcement()).toBe('5 values copied'));

			fireEvent.keyDown(trigger(), { key: 'ч', code: 'KeyX', ctrlKey: true });
			await waitFor(() => expect(onChange.mock.calls).toEqual([[[]]]));

			expect(writeText).toHaveBeenCalledTimes(2);
		});

		it('reads them off a key that types a vowel sign', async () => {
			vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
			const onChange = vi.fn();
			render(<Harness onChange={onChange} />);
			focusTrigger();

			// The Hindi layout.
			fireEvent.keyDown(trigger(), { key: '\u094b', code: 'KeyA', ctrlKey: true });
			expect(selectedChips()).toEqual(FIVE);

			fireEvent.keyDown(trigger(), { key: '\u0902', code: 'KeyX', ctrlKey: true });
			await waitFor(() => expect(onChange.mock.calls).toEqual([[[]]]));
		});

		it('takes the letter of a Latin layout over the place of the key', () => {
			render(<Harness />);
			focusTrigger();

			// AZERTY, where `q` sits on the key of `a`.
			fireEvent.keyDown(trigger(), { key: 'q', code: 'KeyA', ctrlKey: true });
			expect(selectedChips()).toEqual([]);

			fireEvent.keyDown(trigger(), { key: 'a', code: 'KeyQ', ctrlKey: true });
			expect(selectedChips()).toEqual(FIVE);
		});

		it('ignores the event of the same press when it lands after the fallback', async () => {
			const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
			render(<Harness />);
			await press('{Control>}c{/Control}');
			await waitFor(() => expect(announcement()).toBe('5 values copied'));

			expect(clipboard('copy')).toBeNull();
			expect(writeText).toHaveBeenCalledTimes(1);
			expect(announcement()).toBe('5 values copied');

			// The next one is a copy of its own, as from the browser's menu.
			expect(clipboard('copy')).toBe('checkout, cart, billing, shipping, search');
		});

		describe('when the clipboard answers late', () => {
			async function cutLate(
				onChange: () => void,
			): Promise<{ answer: () => Promise<void>; disable: () => void }> {
				let resolve = (): void => {};
				const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockReturnValue(
					new Promise((done) => {
						resolve = done;
					}),
				);
				const { rerender } = render(<Harness allowClear onChange={onChange} />);
				await press('{Shift>}{ArrowLeft>2/}{/Shift}{Control>}x{/Control}');
				await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));

				return {
					answer: () => act(async () => resolve()),
					disable: () => rerender(<Harness allowClear disabled onChange={onChange} />),
				};
			}

			it('cuts after the user left the field, and makes no chip active', async () => {
				const onChange = vi.fn();
				const { answer } = await cutLate(onChange);
				await userEvent.tab();
				expect(trigger()).not.toHaveFocus();
				await answer();

				expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing']]]);
				expect(activeChips()).toEqual([]);

				await press('{Backspace}');
				expect(onChange).toHaveBeenLastCalledWith([]);
			});

			it('cuts after the user opened the popup, and makes no chip active', async () => {
				const onChange = vi.fn();
				const { answer } = await cutLate(onChange);
				await press('{ArrowDown}');
				await waitFor(() => expect(searchInput()).toHaveFocus());
				await answer();

				expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing']]]);
				await userEvent.keyboard('{Escape}');
				await waitFor(() => expect(trigger()).toHaveFocus());
				expect(activeChips()).toEqual([]);
			});

			it('cuts after the user walked on, and stays on the chip they reached', async () => {
				const onChange = vi.fn();
				const { answer } = await cutLate(onChange);
				await press('{Home}');
				await answer();

				expect(onChange.mock.calls).toEqual([[['checkout', 'cart', 'billing']]]);
				expect(activeChips()).toEqual(['checkout']);
				expect(announcement()).toBe('2 values removed');
			});

			it('removes nothing from a field disabled meanwhile', async () => {
				const onChange = vi.fn();
				const { answer, disable } = await cutLate(onChange);
				disable();
				await answer();

				expect(onChange).not.toHaveBeenCalled();
				expect(announcement()).toBe('2 values copied');
			});
		});

		it('removes nothing when the browser refuses', async () => {
			const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error());
			const onChange = vi.fn();
			render(<Harness onChange={onChange} />);
			await press('{Control>}a{/Control}{Control>}x{/Control}');
			await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
			await act(() => Promise.resolve());

			expect(onChange).not.toHaveBeenCalled();
			expect(announcement()).toBe('5 selected');
		});
	});

	it.each([
		['plain values', ['cart', 'search'], 'cart, search'],
		['a comma', ['GET /cart, v2', 'cart'], '"GET /cart, v2", cart'],
		['a leading quote', ['"cart', 'search'], '"""cart", search'],
		['a comma and quotes', ['say "hi, you"', 'x'], '"say ""hi, you""", x'],
		['a quote inside', ['5" pipe', 'x'], '5" pipe, x'],
		['only a quote', ['"', 'x'], '"""", x'],
	])('writes %s so that a paste gives the same values', (_name, values, text) => {
		expect(formatCopiedValues(values)).toBe(text);
		expect(splitTypedText(text, [','], false).map((part) => part.trim())).toEqual(values);
	});
});

describe('Combobox chips, dropping the state', () => {
	it('drops it on Escape and leaves the dialog around it open', async () => {
		const onClose = vi.fn();
		render(
			<Dialog open onClose={onClose} title="Edit">
				<Harness />
			</Dialog>,
		);
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
		});
		await press('{ArrowLeft}');
		expect(activeChips()).toEqual(['search']);
		await press('{Escape}');

		expect(activeChips()).toEqual([]);
		expect(onClose).not.toHaveBeenCalled();

		await press('{Escape}');
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it.each(['{ArrowDown}', '{ArrowUp}', '{Enter}', ' '])('opens the popup on "%s"', async (key) => {
		render(<Harness />);
		await press(`{ArrowLeft}${key}`);
		await waitFor(() => expect(searchInput()).toHaveFocus());

		expect(activeChips()).toEqual([]);
	});

	it('drops it on blur', async () => {
		render(<Harness />);
		await press('{ArrowLeft}');
		await userEvent.tab();

		expect(activeChips()).toEqual([]);
	});

	it('drops it on a press on the field, read-only too', async () => {
		render(<Harness readOnly />);
		await press('{ArrowLeft}');
		fireEvent.pointerDown(trigger());

		expect(activeChips()).toEqual([]);
	});

	it('drops what a copy announced on a new value', () => {
		render(<Harness />);
		focusTrigger();
		clipboard('copy');
		fireEvent.click(screen.getByRole('button', { name: 'Replace' }));

		expect(announcement()).toBe('');
	});
});

describe('Combobox chips, a parent that changes the value while one is active', () => {
	function Changing({
		values,
		onChange,
	}: {
		values: string[];
		onChange: () => void;
	}): ReactElement {
		return (
			<Combobox
				multiple
				allowClear
				aria-label="Services"
				placeholder="Pick some"
				testId="cb"
				items={SERVICES}
				searchInputProps={{ placeholder: 'Search' }}
				value={values}
				onChange={onChange}
			/>
		);
	}

	it.each([
		['adds others', ['core', 'cart', 'billing', 'search'], ['core', 'cart', 'search']],
		['removes others', ['billing'], []],
		['reorders', ['search', 'billing', 'cart'], ['search', 'cart']],
	])('keeps the chip when it %s', async (_name, next, expected) => {
		const onChange = vi.fn();
		const { rerender } = render(
			<Changing values={['cart', 'billing', 'search']} onChange={onChange} />,
		);
		await press('{ArrowLeft}{ArrowLeft}');
		rerender(<Changing values={next} onChange={onChange} />);
		expect(activeChips()).toEqual(['billing']);

		await press('{Backspace}');
		expect(onChange.mock.calls).toEqual([[expected]]);
	});

	it.each([
		['the active chip', '{ArrowLeft}', ['cart', 'billing']],
		['one of every value selected', '{Control>}a{/Control}', ['cart', 'billing']],
	])('removes nothing when it takes %s, until another chip key', async (_name, keys, next) => {
		const onChange = vi.fn();
		const { rerender } = render(
			<Changing values={['cart', 'billing', 'search']} onChange={onChange} />,
		);
		await press(keys);
		rerender(<Changing values={next} onChange={onChange} />);
		await press('{Backspace}{Delete}');
		expect(onChange).not.toHaveBeenCalled();

		await press('{ArrowLeft}{Backspace}');
		expect(onChange.mock.calls).toEqual([[['cart']]]);
	});

	it('clears again after Escape once it dropped the selection, and leaves Escape alone', async () => {
		const onChange = vi.fn();
		const onKeyDown = vi.fn();
		const field = (values: string[]): ReactElement => (
			<div role="presentation" onKeyDown={(event) => onKeyDown(event.key)}>
				<Changing values={values} onChange={onChange} />
			</div>
		);
		const { rerender } = render(field(['cart', 'billing']));
		await press('{Control>}a{/Control}');
		rerender(field(['cart', 'billing', 'search']));
		await press('{Backspace>3/}');
		expect(onChange).not.toHaveBeenCalled();

		await press('{Escape}');
		expect(onKeyDown).toHaveBeenLastCalledWith('Escape');
		await press('{Backspace}');
		expect(onChange.mock.calls).toEqual([[[]]]);
	});
});

describe('Combobox chips, disabled, read-only and single', () => {
	it('does nothing while disabled', async () => {
		render(<Harness disabled />);
		await press('{ArrowLeft}{Control>}a{/Control}');

		expect(activeChips()).toEqual([]);
		expect(selectedChips()).toEqual([]);
		expect(clipboard('copy')).toBeNull();
	});

	it('walks and copies while read-only, and removes nothing', async () => {
		const onChange = vi.fn();
		render(<Harness readOnly onChange={onChange} />);
		await press('{Shift>}{ArrowLeft>2/}{/Shift}{Backspace}');

		expect(selectedChips()).toEqual(['shipping', 'search']);
		expect(clipboard('cut')).toBe('shipping, search');
		expect(announcement()).toBe('2 values copied');
		expect(onChange).not.toHaveBeenCalled();
	});

	it('leaves a single combobox alone', async () => {
		render(
			<Combobox
				aria-label="Services"
				placeholder="Pick one"
				items={SERVICES}
				searchInputProps={{ placeholder: 'Search' }}
				defaultValue="cart"
			/>,
		);
		await press('{ArrowLeft}');

		expect(document.querySelector('[data-slot="combobox-announcer"]')).toBeNull();
		expect(clipboard('copy')).toBeNull();
	});
});

describe('Combobox chips, in a DOM with less than a browser', () => {
	it('walks the chips without scrollIntoView, which jsdom does not have', async () => {
		const { scrollIntoView } = Element.prototype;
		Object.assign(Element.prototype, { scrollIntoView: undefined });

		try {
			render(<Harness />);
			await press('{ArrowLeft}');
			expect(activeChips()).toEqual(['search']);
		} finally {
			Object.assign(Element.prototype, { scrollIntoView });
		}
	});

	it.each(['copy', 'cut'] as const)(
		'leaves a %s event with no clipboardData alone',
		async (type) => {
			const onChange = vi.fn();
			render(<Harness onChange={onChange} />);
			await press('{Shift>}{ArrowLeft}{/Shift}');
			const event = new ClipboardEvent(type, { bubbles: true, cancelable: true });
			act(() => {
				trigger().dispatchEvent(event);
			});

			expect(event.defaultPrevented).toBe(false);
			expect(onChange).not.toHaveBeenCalled();
		},
	);
});

describe('Combobox chips, look', () => {
	it('draws the active ring inside the chip and fills a selected one', async () => {
		render(
			<div
				style={
					{
						'--combobox-trigger-focus-ring': 'rgb(1, 2, 3)',
						'--primary-background-hover': 'rgb(4, 5, 6)',
						'--primary-foreground': 'rgb(7, 8, 9)',
					} as never
				}
			>
				<Harness />
			</div>,
		);
		await press('{ArrowLeft}');
		const chip = screen.getByTestId('cb-chip-search');

		expect(getComputedStyle(chip).outline).toBe('rgb(1, 2, 3) solid 1px');
		expect(getComputedStyle(chip).outlineOffset).toBe('-1px');

		await press('{Shift>}{ArrowLeft}{/Shift}');

		expect(getComputedStyle(chip).backgroundColor).toBe('rgb(4, 5, 6)');
		expect(getComputedStyle(chip).color).toBe('rgb(7, 8, 9)');
		expect(getComputedStyle(screen.getByTestId('cb-chip-shipping')).outlineColor).toBe(
			'rgb(7, 8, 9)',
		);
	});

	it('dashes a chip that is only active in forced colors, where the fill is gone', async () => {
		const setForcedColors = (value: string): Promise<unknown> =>
			cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value }] });
		render(<Harness />);
		await press('{ArrowLeft}');
		await setForcedColors('active');

		try {
			const chip = screen.getByTestId('cb-chip-search');
			expect(getComputedStyle(chip).outlineStyle).toBe('dashed');

			await press('{ArrowRight}{Shift>}{ArrowLeft}{/Shift}');
			expect(getComputedStyle(chip).outlineStyle).toBe('solid');
		} finally {
			await setForcedColors('');
		}
	});

	it('scrolls the active chip into view, and stays put when it is already there', async () => {
		render(
			<div data-testid="box" style={{ height: 60, width: 120, overflow: 'auto' }}>
				<Harness />
			</div>,
		);
		const box = screen.getByTestId('box');
		focusTrigger();
		box.scrollTop = 0;
		await userEvent.keyboard('{ArrowLeft}');

		const chip = screen.getByTestId('cb-chip-search').getBoundingClientRect();
		expect(box.scrollTop).toBeGreaterThan(0);
		expect(chip.bottom).toBeLessThanOrEqual(box.getBoundingClientRect().bottom + 1);

		const before = box.scrollTop;
		await userEvent.keyboard('{ArrowRight}{ArrowLeft}');
		expect(box.scrollTop).toBe(before);
	});
});
