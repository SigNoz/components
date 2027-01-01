import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Autocomplete, AutocompleteField } from '../index.js';
import { field, METRICS } from './autocomplete.test-utils.js';

afterEach(() => {
	vi.restoreAllMocks();
});

function Metric({
	onChange,
	onAfterChange,
}: {
	onChange?: (value: string | null) => void;
	onAfterChange?: (value: string | null) => void;
}) {
	const [metric, setMetric] = useState<string | null>('ab');

	return (
		<Autocomplete
			nullable
			aria-label="Metric"
			items={METRICS}
			value={metric}
			onChange={(next) => {
				onChange?.(next);
				setMetric(next);
			}}
			onAfterChange={onAfterChange}
		/>
	);
}

describe('Autocomplete nullable', () => {
	it('shows null as an empty controlled field, with no warning', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const { rerender } = render(
			<Autocomplete nullable aria-label="Metric" items={METRICS} value={null} />,
		);

		expect(field()).toHaveValue('');
		expect(field()).not.toHaveAttribute('nullable');

		rerender(<Autocomplete nullable aria-label="Metric" items={METRICS} value="http" />);
		expect(field()).toHaveValue('http');

		rerender(<Autocomplete nullable aria-label="Metric" items={METRICS} value={null} />);
		expect(field()).toHaveValue('');
		expect(warn).not.toHaveBeenCalled();
		expect(error).not.toHaveBeenCalled();
	});

	it('reports an emptied field as null, to onChange and to onAfterChange', async () => {
		const onChange = vi.fn();
		const onAfterChange = vi.fn();
		render(<Metric onChange={onChange} onAfterChange={onAfterChange} />);

		await userEvent.click(field());
		await userEvent.keyboard('{Backspace}{Backspace}');
		expect(onChange.mock.calls).toEqual([['a'], [null]]);

		await userEvent.tab();
		await waitFor(() => {
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith(null);
		});
	});

	it('still reports a text and a picked row as they are', async () => {
		const onChange = vi.fn();
		const onAfterChange = vi.fn();
		render(<Metric onChange={onChange} onAfterChange={onAfterChange} />);

		await userEvent.clear(field());
		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));

		expect(onChange).toHaveBeenLastCalledWith('checkout.orders');
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('checkout.orders');
	});

	it('reports an empty string without it', async () => {
		const onChange = vi.fn();
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				defaultValue="a"
				onChange={onChange}
				onAfterChange={onAfterChange}
			/>,
		);

		await userEvent.clear(field());
		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenCalledExactlyOnceWith('');
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('');
	});

	it('reaches the control through AutocompleteField', async () => {
		const onChange = vi.fn();
		render(
			<AutocompleteField
				nullable
				label="Metric"
				items={METRICS}
				value="http"
				onChange={onChange}
			/>,
		);

		await userEvent.clear(field());

		expect(onChange).toHaveBeenCalledExactlyOnceWith(null);
	});
});

describe('Autocomplete nullable with a parent that answers late, or not at all', () => {
	it('reports null once the late value is empty, and not before', async () => {
		const onAfterChange = vi.fn();
		let answer = (): void => undefined;

		function Late() {
			const [metric, setMetric] = useState<string | null>('a');

			return (
				<Autocomplete
					nullable
					aria-label="Metric"
					items={METRICS}
					value={metric}
					onChange={(next) => {
						answer = () => setMetric(next);
					}}
					onAfterChange={onAfterChange}
				/>
			);
		}

		render(<Late />);

		await userEvent.clear(field());
		await userEvent.keyboard('{Enter}');
		expect(onAfterChange).not.toHaveBeenCalled();

		act(() => answer());
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith(null);
		expect(field()).toHaveValue('');
	});

	it.each([
		['a text', 'http', '{Backspace}', 'htt'],
		['null', null, 'x', 'x'],
	])('commits nothing when the parent keeps %s', async (_name, value, keys, asked) => {
		const onChange = vi.fn();
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				nullable
				aria-label="Metric"
				items={METRICS}
				value={value}
				onChange={onChange}
				onAfterChange={onAfterChange}
			/>,
		);

		await userEvent.click(field());
		await userEvent.keyboard(`${keys}{Enter}`);
		await userEvent.tab();
		// The blur commits one task after the focus moved.
		await new Promise((resolve) => {
			setTimeout(resolve, 20);
		});

		expect(onChange).toHaveBeenCalledExactlyOnceWith(asked);
		expect(field()).toHaveValue(value ?? '');
		expect(onAfterChange).not.toHaveBeenCalled();
	});
});
