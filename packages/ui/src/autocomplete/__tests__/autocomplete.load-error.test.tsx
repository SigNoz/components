import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Autocomplete, AutocompleteField, type AutocompleteProps } from '../index.js';
import { expectClosed, field, METRICS } from './autocomplete.test-utils.js';

const MESSAGE = 'Could not load the metrics.';

function Metric(props: Partial<AutocompleteProps>): ReactElement {
	return (
		<Autocomplete aria-label="Metric" items={METRICS} testId="metric" {...(props as object)} />
	);
}

function retry(): HTMLElement {
	return screen.getByRole('button', { name: 'Retry' });
}

function precedes(first: Element, second: Element): boolean {
	return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

function afterBlur(): Promise<void> {
	// The blur is judged one task after the focus moved.
	return act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}

describe('Autocomplete loadError', () => {
	it('keeps the rows and pins the error between the list and the footer action', async () => {
		render(
			<Metric
				loadError={{ message: MESSAGE, onRetry: vi.fn() }}
				footerAction={{ label: 'Show all metrics', onClick: vi.fn() }}
			/>,
		);
		await userEvent.click(field());
		const error = screen.getByTestId('metric-load-error');

		expect(screen.getAllByRole('option')).toHaveLength(3);
		expect(error).not.toHaveAttribute('data-list-empty');
		expect(precedes(screen.getByRole('listbox'), error)).toBe(true);
		expect(precedes(error, screen.getByTestId('metric-footer-action'))).toBe(true);
	});

	it('announces the message as an alert, without the retry button in it', async () => {
		render(<Metric loadError={{ message: MESSAGE, onRetry: vi.fn() }} />);
		await userEvent.click(field());

		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
		expect(screen.getByRole('alert')).not.toContainElement(retry());
	});

	it('shows no button without onRetry', async () => {
		render(<Metric loadError={{ message: MESSAGE }} />);
		await userEvent.click(field());

		expect(screen.getByRole('alert')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
	});

	it('opens the popup with no rows, in the place of noContent', async () => {
		render(<Metric items={[]} noContent="No metrics yet" loadError={{ message: MESSAGE }} />);
		await userEvent.click(field());

		expect(screen.getByTestId('metric-load-error')).toHaveAttribute('data-list-empty');
		expect(screen.queryByTestId('metric-empty')).toBeNull();
	});

	it('says nothing on the closed field, and hides while loading', async () => {
		const { rerender } = render(<Metric loadError={{ message: MESSAGE }} />);
		expect(screen.queryByRole('alert')).toBeNull();
		expect(field()).not.toHaveAttribute('aria-invalid');

		rerender(<Metric loading loadError={{ message: MESSAGE }} />);
		await userEvent.click(field());
		expect(screen.getByTestId('metric-loading')).toBeInTheDocument();
		expect(screen.queryByRole('alert')).toBeNull();
	});

	it.each(['pointer', 'Enter'])(
		'moves the focus to the field before onRetry, by %s, and keeps the popup and the text',
		async (how) => {
			const focused: Array<Element | null> = [];
			const onBlur = vi.fn();
			const onAfterChange = vi.fn();

			function Refreshing() {
				const [loading, setLoading] = useState(false);

				return (
					<Metric
						items={[]}
						loading={loading}
						onBlur={onBlur}
						onAfterChange={onAfterChange}
						loadError={{
							message: MESSAGE,
							onRetry: () => {
								focused.push(document.activeElement);
								setLoading(true);
							},
						}}
					/>
				);
			}

			render(<Refreshing />);
			await userEvent.click(field());
			await userEvent.keyboard('http');

			if (how === 'pointer') {
				await userEvent.click(retry());
			} else {
				await userEvent.tab();
				expect(retry()).toHaveFocus();
				await userEvent.keyboard('{Enter}');
			}

			await afterBlur();
			expect(focused).toEqual([field()]);
			expect(field()).toHaveFocus();
			expect(field()).toHaveValue('http');
			expect(screen.getByTestId('metric-loading')).toBeInTheDocument();
			expect(onBlur).not.toHaveBeenCalled();
			expect(onAfterChange).not.toHaveBeenCalled();
		},
	);

	it('gives the focus of the retry button to the field when the error clears', async () => {
		const { rerender } = render(<Metric loadError={{ message: MESSAGE, onRetry: vi.fn() }} />);
		await userEvent.click(field());
		await userEvent.tab();
		expect(retry()).toHaveFocus();

		rerender(<Metric />);
		await afterBlur();

		expect(field()).toHaveFocus();
		expect(field()).toHaveAttribute('aria-expanded', 'true');
	});

	it.each(['{Enter}', '{Tab}'])('still commits the typed text with %s', async (key) => {
		const onAfterChange = vi.fn();
		render(<Metric items={[]} loadError={{ message: MESSAGE }} onAfterChange={onAfterChange} />);
		await userEvent.click(field());
		await userEvent.keyboard(`payments.new${key}`);
		await afterBlur();

		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('payments.new');
		await expectClosed();
	});

	it('reaches the autocomplete through AutocompleteField', async () => {
		render(<AutocompleteField label="Metric" items={METRICS} loadError={{ message: MESSAGE }} />);
		await userEvent.click(field());

		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
	});
});
