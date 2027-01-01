import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Field } from '../../field/index.js';
import { Autocomplete, AutocompleteField } from '../index.js';
import { field, METRICS } from './autocomplete.test-utils.js';

describe('AutocompleteField label', () => {
	it('names the input and the list', async () => {
		render(<AutocompleteField label="Metric" items={METRICS} />);

		await userEvent.click(field());

		expect(screen.getByRole('listbox', { name: 'Metric' })).toBeInTheDocument();
	});

	it('focuses the input on a click, without opening the list', async () => {
		render(<AutocompleteField label="Metric" items={METRICS} />);

		await userEvent.click(screen.getByText('Metric'));

		expect(field()).toHaveFocus();
		expect(field()).toHaveAttribute('aria-expanded', 'false');
	});

	it('gives way to an own aria-label, on the input and on the list', async () => {
		render(<AutocompleteField label="Metric" aria-label="Metric name" items={METRICS} />);

		await userEvent.click(field('Metric name'));

		expect(screen.getByRole('listbox', { name: 'Metric name' })).toBeInTheDocument();
	});

	it('points at an own id', () => {
		render(<AutocompleteField label="Metric" id="metric" items={METRICS} />);

		expect(field()).toHaveAttribute('id', 'metric');
	});
});

describe('AutocompleteField description and status', () => {
	it('describes the input with the description and the label tooltip', () => {
		render(
			<AutocompleteField
				label="Metric"
				description="What the panel draws"
				labelTooltip="Picked once"
				items={METRICS}
			/>,
		);

		expect(field()).toHaveAccessibleDescription('What the panel draws Picked once');
		expect(field()).not.toHaveAttribute('aria-invalid');
	});

	it('shows an error in place of the description, tints the frame and marks the input', () => {
		const { rerender } = render(
			<AutocompleteField
				label="Metric"
				description="What the panel draws"
				error="Pick a metric"
				items={METRICS}
				testId="metric"
			/>,
		);

		expect(field()).toHaveAccessibleDescription('Pick a metric');
		expect(field()).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('metric')).toHaveAttribute('data-status', 'danger');

		rerender(
			<AutocompleteField
				label="Metric"
				description="What the panel draws"
				error={undefined}
				items={METRICS}
				testId="metric"
			/>,
		);

		expect(field()).toHaveAccessibleDescription('What the panel draws');
		expect(field()).not.toHaveAttribute('aria-invalid');
		expect(screen.getByTestId('metric')).not.toHaveAttribute('data-status');
	});

	it.each(['warning', 'success'] as const)('tints the frame for %s and stays valid', (status) => {
		render(
			<AutocompleteField
				label="Metric"
				status={status}
				message="Seen last week"
				items={METRICS}
				testId="metric"
			/>,
		);

		expect(screen.getByTestId('metric')).toHaveAttribute('data-status', status);
		expect(field()).not.toHaveAttribute('aria-invalid');
		expect(field()).toHaveAccessibleDescription('Seen last week');
	});
});

describe('AutocompleteField required', () => {
	it('sets aria-required and the marker, and no native required', () => {
		render(<AutocompleteField label="Metric" required items={METRICS} testId="metric" />);

		expect(field()).toHaveAttribute('aria-required', 'true');
		expect(field()).not.toHaveAttribute('required');
		expect(
			screen.getByTestId('metric-label').querySelector('[data-slot="field-required-marker"]'),
		).toBeInTheDocument();
	});
});

describe('AutocompleteField parts', () => {
	it('names every part from the test id, and keeps the test id on the frame', () => {
		render(
			<AutocompleteField
				label="Metric"
				description="What the panel draws"
				items={METRICS}
				testId="metric"
			/>,
		);

		expect(screen.getByTestId('metric')).toHaveAttribute('data-member', 'autocomplete');
		expect(screen.getByTestId('metric-field')).toBe(field());
		expect(screen.getByTestId('metric-label')).toHaveTextContent('Metric');
		expect(screen.getByTestId('metric-description')).toHaveTextContent('What the panel draws');
	});

	it('hands the ref the input', () => {
		const ref = createRef<HTMLInputElement>();
		render(<AutocompleteField label="Metric" items={METRICS} ref={ref} />);

		expect(ref.current).toBe(field());
	});
});

describe('Autocomplete in a Field.Group', () => {
	it('takes the description and danger from the group, and keeps its own name', () => {
		render(
			<Field.Group label="Query" error="Pick a metric">
				<Autocomplete aria-label="Metric" items={METRICS} />
			</Field.Group>,
		);

		expect(screen.getByRole('group', { name: 'Query' })).toContainElement(field());
		expect(field()).toHaveAccessibleDescription('Pick a metric');
		expect(field()).toHaveAttribute('aria-invalid', 'true');
	});
});
