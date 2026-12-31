import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from '../combobox.js';
import type { ComboboxItemType } from '../types.js';
import { openCombobox, searchInput } from './combobox.test-utils.js';

const CHECKOUT: ComboboxItemType = { type: 'item', value: 'checkout', label: 'checkout' };
const BILLING: ComboboxItemType = {
	type: 'item',
	value: 'billing-worker',
	label: 'billing-worker',
};
const SERVICES: ComboboxItemType[] = [
	{ type: 'item', value: '', label: 'All services', testId: 'service-all' },
	CHECKOUT,
	BILLING,
];
const NAMED_SERVICES: ComboboxItemType[] = [CHECKOUT, BILLING];

const FIELD = {
	'aria-label': 'Service',
	placeholder: 'Select a service...',
	searchInputProps: { placeholder: 'Search' },
};

const SERVER_SEARCH = { placeholder: 'Search', filter: false } as const;

function placeholder(): Element | null {
	return document.querySelector('[data-slot="combobox-placeholder"]');
}

function value(): Element | null {
	return document.querySelector('[data-slot="combobox-value"]');
}

function chips(): (string | null)[] {
	return [...document.querySelectorAll('[data-slot="combobox-chip"]')].map(
		(chip) => chip.textContent,
	);
}

function form(): HTMLFormElement {
	return screen.getByTestId('form') as HTMLFormElement;
}

function submitted(): FormDataEntryValue[] {
	return new FormData(form()).getAll('service');
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('Combobox row that holds an empty string', () => {
	it.each([
		['controlled', { value: '' }],
		['uncontrolled', { defaultValue: '' }],
	])('shows and marks the row, %s', async (_, selection) => {
		render(<Combobox {...FIELD} items={SERVICES} {...selection} />);

		expect(value()).toHaveTextContent('All services');
		expect(placeholder()).toBeNull();

		const listbox = await openCombobox('Service');
		const row = within(listbox).getByTestId('service-all');

		expect(row).toHaveAttribute('aria-selected', 'true');
		expect(within(listbox).getAllByRole('option', { selected: true })).toEqual([row]);
	});

	it('finds the row inside a group, and shows its prefix and displayValue', () => {
		render(
			<Combobox
				{...FIELD}
				items={[
					{
						type: 'group',
						value: 'scope',
						label: 'Scope',
						items: [
							{
								type: 'item',
								value: '',
								label: 'All services',
								displayValue: 'All',
								prefix: <svg data-testid="all-icon" />,
							},
						],
					},
				]}
				value=""
			/>,
		);

		expect(value()).toHaveTextContent('All');
		expect(screen.getByTestId('all-icon')).toBeInTheDocument();
	});

	it('reports the empty string once picked, and gives way to another row', async () => {
		const onChange = vi.fn();
		function Harness() {
			const [service, setService] = useState<string | undefined>('checkout');

			return (
				<Combobox
					{...FIELD}
					items={SERVICES}
					value={service}
					onChange={(next) => {
						onChange(next);
						setService(next);
					}}
				/>
			);
		}
		render(<Harness />);

		await openCombobox('Service');
		await userEvent.click(screen.getByRole('option', { name: 'All services' }));

		expect(onChange).toHaveBeenLastCalledWith('');
		expect(value()).toHaveTextContent('All services');

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
		});
		await openCombobox('Service');
		await userEvent.click(screen.getByRole('option', { name: 'billing-worker' }));

		expect(onChange).toHaveBeenLastCalledWith('billing-worker');
		expect(value()).toHaveTextContent('billing-worker');
		expect(onChange).toHaveBeenCalledTimes(2);
	});

	it('is found by its label and picked with the keyboard', async () => {
		const onChange = vi.fn();
		render(<Combobox {...FIELD} items={SERVICES} defaultValue="checkout" onChange={onChange} />);

		await openCombobox('Service');
		await userEvent.type(searchInput(), 'all');
		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenCalledExactlyOnceWith('');
		expect(value()).toHaveTextContent('All services');
	});

	it('shows the placeholder while no row holds it', () => {
		render(<Combobox {...FIELD} items={NAMED_SERVICES} value="" />);

		expect(placeholder()).toHaveTextContent('Select a service...');
	});

	it('follows the row as it arrives and leaves, without onChange or a warning', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const onChange = vi.fn();
		const { rerender } = render(
			<Combobox {...FIELD} items={[]} loading value="" onChange={onChange} />,
		);

		expect(placeholder()).toHaveTextContent('Select a service...');

		rerender(<Combobox {...FIELD} items={SERVICES} value="" onChange={onChange} />);

		expect(value()).toHaveTextContent('All services');

		rerender(<Combobox {...FIELD} items={NAMED_SERVICES} value="" onChange={onChange} />);

		expect(placeholder()).toHaveTextContent('Select a service...');
		expect(onChange).not.toHaveBeenCalled();
		expect(warn).not.toHaveBeenCalled();
	});

	it('shows an uncontrolled default once its row arrives', () => {
		const { rerender } = render(<Combobox {...FIELD} items={[]} loading defaultValue="" />);

		expect(placeholder()).toHaveTextContent('Select a service...');

		rerender(<Combobox {...FIELD} items={SERVICES} defaultValue="" />);

		expect(value()).toHaveTextContent('All services');
	});

	it('keeps null as no selection with nullable', async () => {
		const { rerender } = render(<Combobox {...FIELD} nullable items={SERVICES} value={null} />);

		expect(placeholder()).toHaveTextContent('Select a service...');

		await openCombobox('Service');

		expect(screen.queryByRole('option', { selected: true })).not.toBeInTheDocument();

		rerender(<Combobox {...FIELD} nullable items={SERVICES} value="" />);

		expect(value()).toHaveTextContent('All services');
		expect(screen.getByTestId('service-all')).toHaveAttribute('aria-selected', 'true');
	});

	it('shows a chip for the row with multiple, and removes it', async () => {
		const onChange = vi.fn();
		render(
			<Combobox
				{...FIELD}
				multiple
				testId="service"
				items={SERVICES}
				defaultValue={['', 'checkout']}
				onChange={onChange}
			/>,
		);

		expect(chips()).toEqual(['All services', 'checkout']);

		await userEvent.click(screen.getByTestId('service-chip--remove'));

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['checkout']);
		expect(chips()).toEqual(['checkout']);
	});

	it.each([
		['with the row', SERVICES],
		['without it', NAMED_SERVICES],
	])('never lists it under Custom, %s', async (_, items) => {
		render(<Combobox {...FIELD} items={items} value="" />);

		await openCombobox('Service');

		expect(screen.queryByText('Custom')).not.toBeInTheDocument();
		expect(screen.getAllByRole('option')).toHaveLength(items.length);
	});

	it('is marked in a virtualized list', async () => {
		render(<Combobox {...FIELD} items={SERVICES} value="" virtualized />);

		await openCombobox('Service');

		expect(await screen.findByTestId('service-all')).toHaveAttribute('aria-selected', 'true');
	});

	it('reports undefined once cleared, and shows the placeholder', async () => {
		const onChange = vi.fn();
		render(
			<Combobox
				{...FIELD}
				testId="service"
				allowClear
				items={SERVICES}
				defaultValue=""
				onChange={onChange}
			/>,
		);

		await userEvent.click(screen.getByTestId('service-clear'));

		expect(onChange).toHaveBeenCalledExactlyOnceWith(undefined);
		expect(placeholder()).toHaveTextContent('Select a service...');
	});

	it('has nothing to clear while no row holds it', () => {
		render(<Combobox {...FIELD} testId="service" allowClear items={NAMED_SERVICES} value="" />);

		expect(screen.queryByTestId('service-clear')).not.toBeInTheDocument();
	});

	it('keeps the row when a server-side query leaves it out', () => {
		const { rerender } = render(
			<Combobox {...FIELD} searchInputProps={SERVER_SEARCH} items={SERVICES} value="" />,
		);

		expect(value()).toHaveTextContent('All services');

		rerender(
			<Combobox {...FIELD} searchInputProps={SERVER_SEARCH} items={NAMED_SERVICES} value="" />,
		);

		expect(value()).toHaveTextContent('All services');
	});

	it('reports it with the next pick after a server-side query leaves its row out', async () => {
		const onChange = vi.fn();
		const props = {
			...FIELD,
			multiple: true,
			searchInputProps: SERVER_SEARCH,
			value: ['', 'checkout'],
			onChange,
		} as const;
		const { rerender } = render(<Combobox {...props} items={SERVICES} />);

		await openCombobox('Service');
		rerender(<Combobox {...props} items={NAMED_SERVICES} />);

		expect(chips()).toEqual(['All services', 'checkout']);
		expect(screen.queryByText('Custom')).not.toBeInTheDocument();

		await userEvent.click(screen.getByRole('option', { name: 'billing-worker' }));

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['', 'checkout', 'billing-worker']);
	});

	it('is no selection with a server-side search while no response held its row', async () => {
		const onChange = vi.fn();
		render(
			<Combobox
				{...FIELD}
				multiple
				searchInputProps={SERVER_SEARCH}
				items={NAMED_SERVICES}
				value={['']}
				onChange={onChange}
			/>,
		);

		expect(placeholder()).toHaveTextContent('Select a service...');

		await openCombobox('Service');
		await userEvent.click(screen.getByRole('option', { name: 'checkout' }));

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['checkout']);
	});

	it('leaves the group of selectedFirst with its row, unlike a custom value', async () => {
		const onChange = vi.fn();
		const props = {
			...FIELD,
			multiple: true,
			selectedFirst: true,
			defaultValue: ['', 'checkout'],
			onChange,
		} as const;
		const { rerender } = render(<Combobox {...props} items={SERVICES} />);
		await openCombobox('Service');
		rerender(<Combobox {...props} items={[BILLING]} />);

		expect(screen.getAllByRole('option').map((row) => row.textContent)).toEqual([
			'checkout',
			'billing-worker',
		]);

		await userEvent.click(screen.getByRole('option', { name: 'checkout' }));
		await userEvent.click(screen.getByRole('option', { name: 'checkout' }));
		expect(onChange.mock.calls).toEqual([[[]], [['checkout']]]);
	});

	it('has no "all" row next to it when allItem holds an empty string too', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const onChange = vi.fn();
		render(
			<Combobox
				{...FIELD}
				multiple
				allItem={{ value: '', label: 'Every service' }}
				items={SERVICES}
				defaultValue={['']}
				onChange={onChange}
			/>,
		);
		await openCombobox('Service');

		expect(screen.queryByRole('option', { name: 'Every service' })).not.toBeInTheDocument();
		expect(screen.getAllByRole('option', { selected: true })).toEqual([
			screen.getByTestId('service-all'),
		]);
		expect(warn).toHaveBeenCalledExactlyOnceWith(
			'Combobox: `allItem.value` is empty, so the row can never be on.',
		);

		await userEvent.click(screen.getByTestId('service-all'));
		await userEvent.click(screen.getByTestId('service-all'));
		expect(onChange.mock.calls).toEqual([[[]], [['']]]);
	});

	it('forgets the row once another one is selected', () => {
		const props = { ...FIELD, searchInputProps: SERVER_SEARCH };
		const { rerender } = render(<Combobox {...props} items={SERVICES} value="" />);

		rerender(<Combobox {...props} items={NAMED_SERVICES} value="checkout" />);
		rerender(<Combobox {...props} items={NAMED_SERVICES} value="" />);

		expect(placeholder()).toHaveTextContent('Select a service...');
	});
});

describe('Combobox row that holds an empty string, in a form', () => {
	it('submits an empty string, which does not satisfy required', () => {
		const { rerender } = render(
			<form data-testid="form">
				<Combobox {...FIELD} name="service" items={SERVICES} value="" />
			</form>,
		);

		expect(submitted()).toEqual(['']);
		expect(form().checkValidity()).toBe(true);

		rerender(
			<form data-testid="form">
				<Combobox {...FIELD} name="service" items={SERVICES} value="" required />
			</form>,
		);

		expect(form().checkValidity()).toBe(false);
	});

	it('satisfies required with multiple, like any other value', () => {
		render(
			<form data-testid="form">
				<Combobox
					{...FIELD}
					multiple
					name="service"
					items={SERVICES}
					defaultValue={['']}
					required
				/>
			</form>,
		);

		expect(submitted()).toEqual(['']);
		expect(form().checkValidity()).toBe(true);
	});

	it('goes back to an empty string default on a form reset', async () => {
		render(
			<form data-testid="form">
				<Combobox {...FIELD} name="service" items={SERVICES} defaultValue="" />
				<button type="reset">Reset</button>
			</form>,
		);

		await openCombobox('Service');
		await userEvent.click(screen.getByRole('option', { name: 'checkout' }));
		await waitFor(() => {
			expect(submitted()).toEqual(['checkout']);
		});

		await userEvent.click(screen.getByRole('button', { name: 'Reset' }));

		await waitFor(() => {
			expect(value()).toHaveTextContent('All services');
		});
		expect(submitted()).toEqual(['']);
	});
});
