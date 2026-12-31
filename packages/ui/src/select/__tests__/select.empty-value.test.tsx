import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SELECT_EMPTY_LABEL } from '../constants.js';
import { Select } from '../select.js';
import type { SelectItemType } from '../types.js';
import { openSelect } from './select.test-utils.js';

const CHECKOUT: SelectItemType = { type: 'item', value: 'checkout', label: 'checkout' };
const BILLING: SelectItemType = { type: 'item', value: 'billing-worker', label: 'billing-worker' };
const SERVICES: SelectItemType[] = [
	{ type: 'item', value: '', label: 'All services', testId: 'service-all' },
	CHECKOUT,
	BILLING,
];
const NAMED_SERVICES: SelectItemType[] = [CHECKOUT, BILLING];

const FIELD = { 'aria-label': 'Service', placeholder: 'Select a service...' };

function placeholder(): Element | null {
	return document.querySelector('[data-slot="select-placeholder"]');
}

function value(): Element | null {
	return document.querySelector('[data-slot="select-value"]');
}

function chips(): (string | null)[] {
	return [...document.querySelectorAll('[data-slot="select-chip"]')].map(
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

describe('Select row that holds an empty string', () => {
	it.each([
		['controlled', { value: '' }],
		['uncontrolled', { defaultValue: '' }],
	])('shows and marks the row, %s', async (_, selection) => {
		render(<Select {...FIELD} items={SERVICES} {...selection} />);

		expect(value()).toHaveTextContent('All services');
		expect(placeholder()).toBeNull();

		const listbox = await openSelect('Service');
		const row = within(listbox).getByTestId('service-all');

		expect(row).toHaveAttribute('aria-selected', 'true');
		expect(within(listbox).getAllByRole('option', { selected: true })).toEqual([row]);
		await waitFor(() => {
			expect(row).toHaveFocus();
		});
	});

	it('finds the row inside a group, and shows its prefix and displayValue', () => {
		render(
			<Select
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
			const [service, setService] = useState('checkout');

			return (
				<Select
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

		await openSelect('Service');
		await userEvent.click(screen.getByRole('option', { name: 'All services' }));

		expect(onChange).toHaveBeenLastCalledWith('');
		expect(value()).toHaveTextContent('All services');

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
		});
		await openSelect('Service');
		await userEvent.click(screen.getByRole('option', { name: 'billing-worker' }));

		expect(onChange).toHaveBeenLastCalledWith('billing-worker');
		expect(value()).toHaveTextContent('billing-worker');
		expect(onChange).toHaveBeenCalledTimes(2);
	});

	it('is picked with the keyboard, by a letter of its label', async () => {
		const onChange = vi.fn();
		render(<Select {...FIELD} items={SERVICES} defaultValue="checkout" onChange={onChange} />);

		await openSelect('Service');
		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'checkout' })).toHaveFocus();
		});
		await userEvent.keyboard('a');
		await waitFor(() => {
			expect(screen.getByTestId('service-all')).toHaveFocus();
		});
		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenCalledExactlyOnceWith('');
		expect(value()).toHaveTextContent('All services');
	});

	it('shows the placeholder while no row holds it', () => {
		render(<Select {...FIELD} items={NAMED_SERVICES} value="" />);

		expect(placeholder()).toHaveTextContent('Select a service...');
	});

	it('follows the row as it arrives and leaves, without onChange or a warning', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const onChange = vi.fn();
		const { rerender } = render(
			<Select {...FIELD} items={[]} loading value="" onChange={onChange} />,
		);

		expect(placeholder()).toHaveTextContent('Select a service...');

		rerender(<Select {...FIELD} items={SERVICES} value="" onChange={onChange} />);

		expect(value()).toHaveTextContent('All services');

		rerender(<Select {...FIELD} items={NAMED_SERVICES} value="" onChange={onChange} />);

		expect(placeholder()).toHaveTextContent('Select a service...');
		expect(onChange).not.toHaveBeenCalled();
		expect(warn).not.toHaveBeenCalled();
	});

	it('shows an uncontrolled default once its row arrives', () => {
		const { rerender } = render(<Select {...FIELD} items={[]} loading defaultValue="" />);

		expect(placeholder()).toHaveTextContent('Select a service...');

		rerender(<Select {...FIELD} items={SERVICES} defaultValue="" />);

		expect(value()).toHaveTextContent('All services');
	});

	it('keeps null as no selection with nullable', async () => {
		const { rerender } = render(<Select {...FIELD} nullable items={SERVICES} value={null} />);

		expect(placeholder()).toHaveTextContent('Select a service...');

		await openSelect('Service');

		expect(screen.queryByRole('option', { selected: true })).not.toBeInTheDocument();

		rerender(<Select {...FIELD} nullable items={SERVICES} value="" />);

		expect(value()).toHaveTextContent('All services');
		expect(screen.getByTestId('service-all')).toHaveAttribute('aria-selected', 'true');
	});

	it('shows a chip for the row with multiple, and removes it', async () => {
		const onChange = vi.fn();
		render(
			<Select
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
});

describe('Select chip of a row that holds an empty string and a label with no text', () => {
	const OPAQUE: SelectItemType[] = [
		CHECKOUT,
		{ type: 'item', value: '', label: <svg data-testid="opaque" /> },
	];

	it('is named by the empty label', () => {
		render(<Select {...FIELD} multiple items={OPAQUE} defaultValue={['']} />);

		expect(screen.getByRole('button', { name: `Remove ${SELECT_EMPTY_LABEL}` })).toBeVisible();
	});

	it('is listed by the empty label behind the +N chip', async () => {
		render(
			<Select
				{...FIELD}
				multiple
				testId="service"
				items={OPAQUE}
				defaultValue={['checkout', '']}
				maxDisplayedPills={1}
			/>,
		);
		await userEvent.hover(screen.getByTestId('service-chip-overflow'));

		expect(await screen.findByText(SELECT_EMPTY_LABEL)).toBeInTheDocument();
	});
});

describe('Select row that holds an empty string, in a form', () => {
	it('submits an empty string, which does not satisfy required', () => {
		const { rerender } = render(
			<form data-testid="form">
				<Select {...FIELD} name="service" items={SERVICES} value="" />
			</form>,
		);

		expect(submitted()).toEqual(['']);
		expect(form().checkValidity()).toBe(true);

		rerender(
			<form data-testid="form">
				<Select {...FIELD} name="service" items={SERVICES} value="" required />
			</form>,
		);

		expect(form().checkValidity()).toBe(false);
	});

	it('satisfies required with multiple, like any other value', () => {
		render(
			<form data-testid="form">
				<Select {...FIELD} multiple name="service" items={SERVICES} defaultValue={['']} required />
			</form>,
		);

		expect(submitted()).toEqual(['']);
		expect(form().checkValidity()).toBe(true);
	});

	it('goes back to an empty string default on a form reset', async () => {
		render(
			<form data-testid="form">
				<Select {...FIELD} name="service" items={SERVICES} defaultValue="" />
				<button type="reset">Reset</button>
			</form>,
		);

		await openSelect('Service');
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
