import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ForceOpenProvider } from '../../testing/index.js';
import { Autocomplete } from '../index.js';
import { expectClosed, field, METRICS, rowNames } from './autocomplete.test-utils.js';

describe('Autocomplete disabled', () => {
	it('is natively disabled, never opens, and says why on hover', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				testId="metric"
				items={METRICS}
				disabled
				disabledTooltip="Pick a source first"
			/>,
			{ wrapper: ForceOpenProvider },
		);

		expect(field()).toBeDisabled();
		await expectClosed();

		await userEvent.hover(screen.getByTestId('metric'));
		expect((await screen.findAllByText('Pick a source first')).length).toBeGreaterThan(0);
	});
});

describe('Autocomplete readOnly', () => {
	it('keeps the focus and the text, and never opens', async () => {
		const onChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				defaultValue="http"
				onChange={onChange}
				readOnly
				readOnlyTooltip={undefined}
			/>,
			{ wrapper: ForceOpenProvider },
		);

		await userEvent.click(field());
		await userEvent.keyboard('{ArrowDown}x{Enter}{Escape}');

		expect(field()).toHaveFocus();
		expect(field()).toHaveValue('http');
		expect(field()).toHaveAttribute('readonly');
		expect(onChange).not.toHaveBeenCalled();
		await expectClosed();
	});

	it('outranks disabled', () => {
		render(
			<Autocomplete
				aria-label="Metric"
				testId="metric"
				items={METRICS}
				disabled
				disabledTooltip={undefined}
				readOnly
				readOnlyTooltip={undefined}
			/>,
		);

		expect(field()).toBeEnabled();
		expect(field()).toHaveAttribute('readonly');
		expect(screen.getByTestId('metric')).toHaveAttribute('data-readonly', 'true');
		expect(screen.getByTestId('metric')).not.toHaveAttribute('data-disabled');
	});
});

it.each([
	['disabled', { disabled: true, disabledTooltip: undefined }],
	['readOnly', { readOnly: true, readOnlyTooltip: undefined }],
])('closes an open list when %s turns on, and leaves it closed after', async (_name, locked) => {
	const { rerender } = render(<Autocomplete aria-label="Metric" items={METRICS} />);

	await userEvent.click(field());
	expect(rowNames()).toHaveLength(3);

	rerender(<Autocomplete aria-label="Metric" items={METRICS} {...locked} />);
	await waitFor(expectClosed);

	rerender(<Autocomplete aria-label="Metric" items={METRICS} />);
	await expectClosed();
});
