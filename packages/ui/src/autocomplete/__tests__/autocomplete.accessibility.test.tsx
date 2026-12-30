import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Field } from '../../field/index.js';
import { Autocomplete } from '../index.js';
import { field, METRICS } from './autocomplete.test-utils.js';

describe('Autocomplete roles', () => {
	it('is a combobox with a listbox of the same name', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);
		const input = field();

		expect(input).toHaveAttribute('aria-autocomplete', 'list');
		expect(input).toHaveAttribute('aria-expanded', 'false');
		expect(input).toHaveAttribute('autocomplete', 'off');

		await userEvent.click(input);
		const listbox = screen.getByRole('listbox', { name: 'Metric' });

		expect(input).toHaveAttribute('aria-expanded', 'true');
		expect(input).toHaveAttribute('aria-controls', listbox.id);
		expect(within(listbox).getAllByRole('option')).toHaveLength(3);
	});

	it.each([
		[
			'a label around it',
			<label key="l">
				Metric <Autocomplete items={METRICS} />
			</label>,
		],
		[
			'a label for its id',
			<div key="d">
				<label htmlFor="metric">Metric</label>
				<Autocomplete id="metric" items={METRICS} />
			</div>,
		],
		['its placeholder', <Autocomplete key="p" placeholder="Metric" items={METRICS} />],
	])('names the list with %s', async (_name, element) => {
		render(element);

		await userEvent.click(screen.getByRole('combobox'));

		expect(screen.getByRole('listbox', { name: 'Metric' })).toBeInTheDocument();
	});

	it('points at the highlighted row, the only one selected', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await userEvent.click(field());
		expect(field()).not.toHaveAttribute('aria-activedescendant');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		const row = screen.getByRole('option', { name: 'http.server.requests' });

		expect(field()).toHaveAttribute('aria-activedescendant', row.id);
		expect(screen.getAllByRole('option', { selected: true })).toEqual([row]);
	});

	it('names a row by its label and describes it by its suffix', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				items={[{ type: 'item', value: 'a', label: 'checkout.orders', suffix: <span>Sum</span> }]}
			/>,
		);

		await userEvent.click(field());

		expect(screen.getByRole('option', { name: 'checkout.orders' })).toHaveAccessibleDescription(
			'Sum',
		);
	});

	it('says the list is collapsed while there is nothing to show', async () => {
		render(<Autocomplete aria-label="Metric" items={[]} />);

		await userEvent.click(field());

		expect(field()).toHaveAttribute('aria-expanded', 'false');
		expect(field()).not.toHaveAttribute('aria-controls');
	});

	it('shows the loading and the empty row in a polite live region', async () => {
		const { rerender } = render(<Autocomplete aria-label="Metric" items={[]} loading />);

		await userEvent.click(field());
		expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
		expect(screen.getByRole('status')).toHaveTextContent('Loading suggestions');

		rerender(<Autocomplete aria-label="Metric" items={[]} noContent="Failed to load" />);
		expect(screen.getByRole('status')).toHaveTextContent('Failed to load');
	});

	it('keeps the ARIA it computes whatever the caller spreads', async () => {
		const stray = { 'aria-expanded': true, 'aria-autocomplete': 'none', 'aria-controls': 'x' };
		render(<Autocomplete aria-label="Metric" items={METRICS} {...(stray as object)} />);

		expect(field()).toHaveAttribute('aria-expanded', 'false');
		expect(field()).toHaveAttribute('aria-autocomplete', 'list');
		expect(field()).not.toHaveAttribute('aria-controls');
	});
});

describe('Autocomplete in a Field', () => {
	it('takes the label, the message, the status and required from it', async () => {
		render(
			<Field label="Metric" required error="Pick a metric">
				<Autocomplete items={METRICS} testId="metric" />
			</Field>,
		);
		const input = screen.getByRole('combobox', { name: /Metric/ });

		expect(input).toHaveAccessibleDescription('Pick a metric');
		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(input).toHaveAttribute('aria-required', 'true');
		expect(input).not.toHaveAttribute('required');
		expect(screen.getByTestId('metric')).toHaveAttribute('data-status', 'danger');

		await userEvent.click(input);
		expect(screen.getByRole('listbox', { name: /Metric/ })).toBeInTheDocument();
	});

	it('focuses on a click on the label, without opening', async () => {
		render(
			<Field label="Metric">
				<Autocomplete id="own-id" items={METRICS} />
			</Field>,
		);

		await userEvent.click(screen.getByText('Metric'));

		expect(screen.getByRole('combobox')).toHaveFocus();
		expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
	});

	it('lets its own name and status win', () => {
		render(
			<Field label="Metric" error="Pick a metric">
				<Autocomplete aria-label="Metric name" status="warning" items={METRICS} />
			</Field>,
		);

		expect(screen.getByRole('combobox')).toHaveAccessibleName('Metric name');
		expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-invalid');
	});
});

it('logs no React error while it opens, filters and picks', async () => {
	const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
	render(<Autocomplete aria-label="Metric" items={METRICS} autoHighlight />);

	await userEvent.click(field());
	await userEvent.keyboard('http{Enter}');

	const messages = error.mock.calls.map(([message]) => String(message));
	error.mockRestore();
	expect(messages.filter((message) => !message.includes('act('))).toEqual([]);
});
