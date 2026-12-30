import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from '../index.js';
import type { ComboboxItemType, ComboboxProps } from '../types.js';
import { openCombobox } from './combobox.test-utils.js';

const SERVICES: ComboboxItemType[] = [
	{ type: 'item', value: '', label: 'All services', testId: 'all-services' },
	{ type: 'item', value: 'checkout', label: 'checkout' },
	{ type: 'item', value: 'cart', label: 'cart' },
];
const calls = vi.fn<(name: string, value: unknown) => void>();

type SingleProps = Extract<ComboboxProps, { multiple?: false; nullable?: false }>;

/**
 * A parent that updates `value` in `onAfterChange` only.
 */
function Service({
	initial,
	...rest
}: { initial: string } & Partial<
	Omit<SingleProps, 'value' | 'onChange' | 'disabled' | 'readOnly'>
>): ReactElement {
	const [value, setValue] = useState<string | undefined>(initial);

	return (
		<>
			<Combobox
				aria-label="Service"
				placeholder="Select a service..."
				searchInputProps={{ placeholder: 'Search' }}
				items={SERVICES}
				{...rest}
				value={value}
				onChange={(next) => calls('change', next)}
				onAfterChange={(next) => {
					calls('after', next);
					setValue(next);
				}}
				onBlur={() => calls('blur', undefined)}
			/>
			<button type="button">After</button>
		</>
	);
}

function trigger(): HTMLElement {
	return screen.getByRole('combobox', { name: 'Service' });
}

async function pick(name: string): Promise<void> {
	await openCombobox('Service');
	await userEvent.click(screen.getByRole('option', { name }));
	await waitFor(() => {
		expect(screen.queryByRole('listbox')).toBeNull();
	});
}

beforeEach(() => {
	calls.mockClear();
});

describe('Combobox onAfterChange with a row that holds an empty string', () => {
	it('reports a pick of the row, and a pick away from it, once', async () => {
		render(<Service initial="checkout" />);

		await pick('All services');

		expect(calls.mock.calls).toEqual([
			['change', ''],
			['after', ''],
		]);
		expect(trigger()).toHaveTextContent('All services');

		calls.mockClear();
		await pick('cart');

		expect(calls.mock.calls).toEqual([
			['change', 'cart'],
			['after', 'cart'],
		]);
		expect(trigger()).toHaveTextContent('cart');
	});
});

describe('Combobox onAfterChange with createOnBlur, single', () => {
	it('reports the typed text once, before onBlur', async () => {
		render(<Service initial="checkout" allowCreate createOnBlur />);
		await openCombobox('Service');
		await userEvent.keyboard('returns');
		await userEvent.tab();

		await waitFor(() => {
			expect(calls.mock.calls).toEqual([
				['change', 'returns'],
				['after', 'returns'],
				['blur', undefined],
			]);
		});
		expect(trigger()).toHaveTextContent('returns');
	});

	it('reports only the pick when a query is left in the search row', async () => {
		render(<Service initial="checkout" allowCreate createOnBlur />);
		await openCombobox('Service');
		await userEvent.keyboard('car');
		await userEvent.click(screen.getByRole('option', { name: 'cart' }));

		expect(calls.mock.calls).toEqual([
			['change', 'cart'],
			['after', 'cart'],
		]);
	});

	it('reports nothing for text discarded with Escape', async () => {
		render(<Service initial="checkout" allowCreate createOnBlur />);
		await openCombobox('Service');
		await userEvent.keyboard('returns{Escape}');

		expect(calls).not.toHaveBeenCalled();
		expect(trigger()).toHaveTextContent('checkout');
	});
});
