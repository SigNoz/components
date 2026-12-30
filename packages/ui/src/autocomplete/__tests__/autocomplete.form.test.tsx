import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type FormEvent, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AutocompleteField } from '../index.js';
import { field, METRICS } from './autocomplete.test-utils.js';

/**
 * What react-hook-form does around a `Controller`: `field` is spread on the control, a failed submit
 * calls `focus()` on the `ref` of the first invalid field, and `reset` writes the value.
 */
function MetricForm({
	onSubmit,
	onBlur,
}: {
	onSubmit: (metric: string) => void;
	onBlur?: () => void;
}) {
	const [metric, setMetric] = useState('');
	const [error, setError] = useState<string>();
	const controlRef = useRef<{ focus: () => void } | null>(null);
	const controllerField = {
		value: metric,
		onChange: setMetric,
		onBlur: () => onBlur?.(),
		name: 'metric',
		ref: (instance: { focus: () => void } | null) => {
			controlRef.current = instance;
		},
	};

	function submit(event: FormEvent): void {
		event.preventDefault();

		if (metric === '') {
			setError('Pick a metric');
			controlRef.current?.focus();
			return;
		}

		setError(undefined);
		onSubmit(metric);
	}

	return (
		<form data-testid="form" onSubmit={submit}>
			<AutocompleteField label="Metric" items={METRICS} {...controllerField} error={error} />
			<button type="submit">Save</button>
			<button type="button" onClick={() => setMetric('')}>
				Clear
			</button>
		</form>
	);
}

describe('AutocompleteField with the field of a Controller', () => {
	it('follows the value, submits it and carries the name', async () => {
		const onSubmit = vi.fn();
		render(<MetricForm onSubmit={onSubmit} />);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));

		const data = new FormData(screen.getByTestId<HTMLFormElement>('form'));
		expect(data.getAll('metric')).toEqual(['checkout.orders']);

		await userEvent.click(screen.getByRole('button', { name: 'Save' }));
		expect(onSubmit).toHaveBeenCalledExactlyOnceWith('checkout.orders');
	});

	it('submits the typed text on Enter', async () => {
		const onSubmit = vi.fn();
		render(<MetricForm onSubmit={onSubmit} />);

		await userEvent.click(field());
		await userEvent.keyboard('payments.new_metric{Enter}');

		expect(onSubmit).toHaveBeenCalledExactlyOnceWith('payments.new_metric');
	});

	it('is emptied by a reset of the value', async () => {
		render(<MetricForm onSubmit={() => undefined} />);

		await userEvent.click(field());
		await userEvent.keyboard('http');
		await userEvent.click(screen.getByText('Clear'));

		expect(field()).toHaveValue('');
	});

	it('takes the focus of a failed submit, with the list closed', async () => {
		render(<MetricForm onSubmit={() => undefined} />);

		await userEvent.click(screen.getByRole('button', { name: 'Save' }));

		expect(field()).toHaveFocus();
		expect(field()).toHaveAttribute('aria-expanded', 'false');
		expect(field()).toHaveAccessibleDescription('Pick a metric');
	});

	it('reports the blur once, on leaving the field', async () => {
		const onBlur = vi.fn();
		render(<MetricForm onSubmit={() => undefined} onBlur={onBlur} />);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));
		expect(onBlur).not.toHaveBeenCalled();

		await userEvent.tab();
		await waitFor(() => {
			expect(onBlur).toHaveBeenCalledOnce();
		});
	});
});
