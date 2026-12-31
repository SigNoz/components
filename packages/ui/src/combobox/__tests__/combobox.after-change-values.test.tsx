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

describe('Combobox onAfterChange with an empty string no row holds', () => {
	it('reports nothing for a row ticked and unticked again', async () => {
		render(
			<Combobox
				multiple
				aria-label="Service"
				placeholder="Select a service..."
				searchInputProps={{ placeholder: 'Search' }}
				items={SERVICES.slice(1)}
				defaultValue={['', 'cart']}
				onAfterChange={(next) => calls('after', next)}
			/>,
		);
		await openCombobox('Service');
		await userEvent.click(screen.getByRole('option', { name: 'checkout' }));
		await userEvent.click(screen.getByRole('option', { name: 'checkout' }));
		await userEvent.keyboard('{Escape}');

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		expect(calls).not.toHaveBeenCalled();
	});

	it.each([
		{ nullable: false, disables: false, cleared: undefined },
		{ nullable: true, disables: false, cleared: null },
		{ nullable: false, disables: true, cleared: undefined },
	])(
		'reports $cleared for a clear the parent stores as an empty string, disabled meanwhile: $disables',
		async ({ nullable, disables, cleared }) => {
			function Stored(): ReactElement {
				const [service, setService] = useState('checkout');
				const props = {
					'aria-label': 'Service',
					placeholder: 'Select a service...',
					searchInputProps: { placeholder: 'Search' },
					testId: 'service',
					allowClear: true,
					items: SERVICES.slice(1),
					value: service,
					disabled: disables && service === '',
					onChange: (next: string | null | undefined) => setService(next ?? ''),
					onAfterChange: (next: string | null | undefined) => calls('after', next),
				};

				return nullable ? <Combobox {...props} nullable /> : <Combobox {...props} />;
			}
			render(<Stored />);
			await openCombobox('Service');
			await userEvent.click(screen.getByTestId('service-clear'));
			await userEvent.keyboard('{Escape}');

			await waitFor(() => {
				expect(screen.queryByRole('listbox')).toBeNull();
			});
			expect(calls.mock.calls).toEqual([['after', cleared]]);
		},
	);
});

describe('Combobox onAfterChange with an empty string whose row a server left out', () => {
	it('reports the row the user unticks', async () => {
		const props = {
			multiple: true,
			'aria-label': 'Service',
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search', filter: false },
			defaultValue: [''],
			onAfterChange: (next: string[]) => calls('after', next),
		} as const;
		const { rerender } = render(<Combobox {...props} items={SERVICES} />);
		rerender(<Combobox {...props} items={SERVICES.slice(1)} />);
		await openCombobox('Service');
		await userEvent.click(screen.getByRole('option', { name: 'All services' }));
		await userEvent.keyboard('{Escape}');

		await waitFor(() => {
			expect(calls.mock.calls).toEqual([['after', []]]);
		});
	});

	it.each([
		['nothing for a value the parent never changed', false, []],
		['the picks the parent took', true, [['after', ['checkout']]]],
	])('reports %s once the field is disabled', async (_name, takesPicks, expected) => {
		function Fetching({ items, disabled }: { items: ComboboxItemType[]; disabled: boolean }) {
			const [services, setServices] = useState(['']);

			return (
				<Combobox
					multiple
					aria-label="Service"
					placeholder="Select a service..."
					searchInputProps={{ placeholder: 'Search', filter: false }}
					items={items}
					disabled={disabled}
					value={services}
					onChange={(next) => {
						if (takesPicks) {
							setServices(next);
						}
					}}
					onAfterChange={(next) => calls('after', next)}
				/>
			);
		}
		const { rerender } = render(<Fetching items={SERVICES} disabled={false} />);
		await openCombobox('Service');
		rerender(<Fetching items={SERVICES.slice(1)} disabled={false} />);
		await userEvent.click(screen.getByRole('option', { name: 'All services' }));
		await userEvent.click(screen.getByRole('option', { name: 'checkout' }));
		rerender(<Fetching items={SERVICES.slice(1)} disabled />);

		expect(calls.mock.calls).toEqual(expected);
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
