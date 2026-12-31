import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { required } from '../../__tests__/test-utils.js';
import { Combobox, COMBOBOX_EMPTY_LABEL } from '../index.js';
import type { ComboboxAllItemType, ComboboxItemType, ComboboxProps } from '../types.js';
import { openCombobox } from './combobox.test-utils.js';

const ALL: ComboboxAllItemType = { value: '__all__', label: 'All services', displayValue: 'All' };
const SERVICES: ComboboxItemType[] = [
	{ type: 'item', value: '', label: 'No service', testId: 'no-service' },
	...['checkout', 'cart', 'billing'].map((name): ComboboxItemType => ({
		type: 'item',
		value: name,
		label: name,
	})),
];
const onChange = vi.fn<(values: string[]) => void>();
const onAfterChange = vi.fn<(values: string[]) => void>();

type MultipleProps = Extract<ComboboxProps, { multiple: true; nullable?: false }>;

function Services({
	initial,
	replacement = [],
	...rest
}: { initial: string[]; replacement?: string[] } & Partial<
	Omit<MultipleProps, 'multiple' | 'value' | 'onChange' | 'disabled' | 'readOnly'>
>): ReactElement {
	const [values, setValues] = useState(initial);

	return (
		<>
			<Combobox
				multiple
				allItem={ALL}
				aria-label="Service"
				placeholder="Select services..."
				searchInputProps={{ placeholder: 'Search' }}
				testId="cb"
				items={SERVICES}
				{...rest}
				value={values}
				onChange={(next) => {
					onChange(next);
					setValues(next);
				}}
				onAfterChange={onAfterChange}
			/>
			<button type="button" data-testid="replace" onClick={() => setValues(replacement)} />
		</>
	);
}

function OpaqueLabel(): ReactElement {
	return <svg />;
}

function trigger(): HTMLElement {
	return screen.getByRole('combobox', { name: 'Service' });
}

function announcement(): string {
	return required(document.querySelector('[data-slot="combobox-announcer"]')).textContent ?? '';
}

function clipboardText(type: 'copy' | 'cut'): string {
	const event = new ClipboardEvent(type, {
		clipboardData: new DataTransfer(),
		bubbles: true,
		cancelable: true,
	});
	act(() => {
		trigger().dispatchEvent(event);
	});

	return event.clipboardData?.getData('text/plain') ?? '';
}

function focusTrigger(): void {
	act(() => {
		trigger().focus();
	});
}

beforeEach(() => {
	onChange.mockClear();
	onAfterChange.mockClear();
});

describe('Combobox chip keys while the "all" row is on', () => {
	it('walks, selects, copies, cuts and removes nothing', async () => {
		render(<Services initial={[ALL.value]} />);
		focusTrigger();

		await userEvent.keyboard('{ArrowLeft}{Backspace}{Control>}a{/Control}{Delete}');

		expect(clipboardText('copy')).toBe('');
		expect(clipboardText('cut')).toBe('');
		expect(announcement()).toBe('');
		expect(onChange).not.toHaveBeenCalled();
		expect(trigger()).toHaveTextContent(/^All$/);
	});

	it('leaves Delete to allowClear', async () => {
		render(<Services initial={[ALL.value]} allowClear />);
		focusTrigger();

		await userEvent.keyboard('{Delete}');

		expect(onChange).toHaveBeenCalledExactlyOnceWith([]);
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith([]);
	});
});

describe('Combobox onAfterChange with the chip keys', () => {
	it('runs once for each removal, after onChange', async () => {
		render(<Services initial={['checkout', 'cart', 'billing']} />);
		focusTrigger();

		await userEvent.keyboard('{ArrowLeft}{Backspace}');

		expect(onAfterChange.mock.calls).toEqual([[['checkout', 'cart']]]);

		await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}{Delete}');

		expect(onAfterChange.mock.calls).toEqual([[['checkout', 'cart']], [[]]]);
		expect(onChange.mock.calls).toEqual(onAfterChange.mock.calls);
	});

	it('runs once for a cut', () => {
		render(<Services initial={['checkout', 'cart']} />);
		focusTrigger();
		fireEvent.keyDown(trigger(), { key: 'a', ctrlKey: true });

		expect(clipboardText('cut')).toBe('checkout, cart');
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith([]);
	});
});

describe('Combobox chip of a row that holds an empty string', () => {
	it('is walked to, named and removed like any other', async () => {
		render(<Services initial={['checkout', '']} />);
		focusTrigger();

		await userEvent.keyboard('{ArrowLeft}');

		expect(announcement()).toBe('No service, 2 of 2');

		await userEvent.keyboard('{Backspace}');

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['checkout']);
		expect(announcement()).toBe('No service removed');
	});

	it('is left out of a copy and a cut, which cannot bring it back', () => {
		// Text selected on the page is copied in place of the values.
		document.getSelection()?.removeAllRanges();
		render(<Services initial={['checkout', '', 'cart']} />);
		focusTrigger();

		expect(clipboardText('copy')).toBe('checkout, cart');
		expect(announcement()).toBe('2 values copied');

		fireEvent.keyDown(trigger(), { key: 'a', ctrlKey: true });

		expect(clipboardText('cut')).toBe('checkout, cart');
		expect(onChange).toHaveBeenCalledExactlyOnceWith(['']);
		expect(announcement()).toBe('2 values removed');
	});

	it('comes back whole from a cut and a paste next to other values', async () => {
		render(<Services initial={['checkout', '']} allowCreate createSeparators={[',']} />);
		focusTrigger();
		fireEvent.keyDown(trigger(), { key: 'a', ctrlKey: true });
		const text = clipboardText('cut');
		await openCombobox('Service');
		await userEvent.paste(`${text},`);

		expect(onChange).toHaveBeenLastCalledWith(['', 'checkout']);
	});

	it.each(['copy', 'cut'] as const)('leaves a %s of it alone to the browser', (type) => {
		render(<Services initial={['']} />);
		focusTrigger();
		fireEvent.keyDown(trigger(), { key: 'a', ctrlKey: true });
		const event = new ClipboardEvent(type, {
			clipboardData: new DataTransfer(),
			bubbles: true,
			cancelable: true,
		});
		act(() => {
			trigger().dispatchEvent(event);
		});

		expect(event.defaultPrevented).toBe(false);
		expect(onChange).not.toHaveBeenCalled();
		expect(announcement()).toBe('1 selected');
	});

	it('is named by the empty label when its label has no text', async () => {
		render(
			<Services initial={['']} items={[{ type: 'item', value: '', label: <OpaqueLabel /> }]} />,
		);
		focusTrigger();

		expect(screen.getByRole('button', { name: `Remove ${COMBOBOX_EMPTY_LABEL}` })).toBeVisible();

		await userEvent.keyboard('{ArrowLeft}');

		expect(announcement()).toBe(`${COMBOBOX_EMPTY_LABEL}, 1 of 1`);
	});

	it('does not become active when the value changes under a selection', async () => {
		render(<Services initial={['checkout', 'cart']} replacement={['billing', '']} />);
		focusTrigger();
		await userEvent.keyboard('{Control>}a{/Control}');

		fireEvent.click(screen.getByTestId('replace'));

		expect(trigger()).toHaveTextContent('billingNo service');
		expect(document.querySelector('[data-slot="combobox-chip"][data-active]')).toBeNull();

		await userEvent.keyboard('{Backspace}');

		expect(onChange).not.toHaveBeenCalled();
	});
});

it('Combobox with allItem shows the +N list from the +N chip only', async () => {
	render(<Services initial={['checkout', 'cart', 'billing']} maxDisplayedPills={1} />);

	await userEvent.hover(screen.getByTestId('cb-chip-checkout'));
	await new Promise((resolve) => {
		setTimeout(resolve, 600);
	});

	expect(document.querySelector('[data-slot="combobox-chip-overflow-item"]')).toBeNull();

	await userEvent.hover(screen.getByTestId('cb-chip-overflow'));

	await waitFor(() => {
		expect(document.querySelectorAll('[data-slot="combobox-chip-overflow-item"]')).toHaveLength(2);
	});
});

it('Combobox keeps the other values next to an empty one when allItem.value is empty too', () => {
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	render(
		<Services
			initial={['', 'cart']}
			items={SERVICES.slice(1)}
			allItem={{ value: '', label: 'All services' }}
		/>,
	);

	expect(trigger()).toHaveTextContent(/^cart$/);
	warn.mockRestore();
});

describe('Combobox with an empty allItem.value and a row that holds an empty string', () => {
	const EMPTY_ALL: ComboboxAllItemType = { value: '', label: 'Every service' };

	beforeEach(() => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('adds a pressed row to the selection', async () => {
		render(<Services initial={['']} allItem={EMPTY_ALL} />);
		await openCombobox('Service');
		await userEvent.click(screen.getByRole('option', { name: 'checkout' }));

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['', 'checkout']);
	});

	it('adds a typed value to the selection', async () => {
		render(<Services initial={['']} allItem={EMPTY_ALL} allowCreate createSeparators={[',']} />);
		await openCombobox('Service');
		await userEvent.paste('checkout,');

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['', 'checkout']);
	});

	it.each(['Every service,', 'every SERVICE,'])('drops the typed name %s', async (text) => {
		render(
			<Services initial={['cart']} allItem={EMPTY_ALL} allowCreate createSeparators={[',']} />,
		);
		await openCombobox('Service');
		await userEvent.paste(text);

		expect(onChange).not.toHaveBeenCalled();
	});

	it('changes nothing on a press of the all row when no row holds an empty string', async () => {
		render(<Services initial={['cart']} items={SERVICES.slice(1)} allItem={EMPTY_ALL} />);
		await openCombobox('Service');
		await userEvent.click(screen.getByRole('option', { name: 'Every service' }));

		expect(onChange).not.toHaveBeenCalled();
	});

	it('keeps an only press on the row that is selected alone already', async () => {
		render(<Services initial={['cart']} allItem={EMPTY_ALL} allowOnly />);
		await openCombobox('Service');
		fireEvent.click(screen.getByRole('option', { name: 'cart' }), { altKey: true });

		expect(onChange).not.toHaveBeenCalled();
	});
});
