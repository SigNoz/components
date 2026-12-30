import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type FormEvent, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { Autocomplete } from '../index.js';
import { field, METRICS } from './autocomplete.test-utils.js';

/**
 * A blur is judged one task later, so the test waits for one too before it says nothing ran.
 */
function nextTask(): Promise<void> {
	return new Promise((resolve) => {
		window.setTimeout(resolve, 10);
	});
}

describe('Autocomplete onAfterChange', () => {
	it('commits a pick once, and nothing more on the blur after it', async () => {
		const onAfterChange = vi.fn();
		render(<Autocomplete aria-label="Metric" items={METRICS} onAfterChange={onAfterChange} />);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('checkout.orders');

		await userEvent.tab();
		await nextTask();
		expect(onAfterChange).toHaveBeenCalledOnce();
	});

	it('commits an unlisted text on Enter', async () => {
		const onAfterChange = vi.fn();
		render(<Autocomplete aria-label="Metric" items={METRICS} onAfterChange={onAfterChange} />);

		await userEvent.click(field());
		await userEvent.keyboard('payments{Enter}');

		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('payments');
	});

	it('commits on leaving the field, after onChange and before onBlur', async () => {
		const calls: string[] = [];
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				onChange={(next) => calls.push(`change ${next}`)}
				onAfterChange={(next) => calls.push(`commit ${next}`)}
				onBlur={(event) => calls.push(`blur ${event.currentTarget.tagName}`)}
			/>,
		);

		await userEvent.click(field());
		await userEvent.keyboard('h');
		await userEvent.tab();

		await waitFor(() => {
			expect(calls).toEqual(['change h', 'commit h', 'blur INPUT']);
		});
	});

	it('stays quiet when the text ends where it started', async () => {
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				defaultValue="http"
				onAfterChange={onAfterChange}
			/>,
		);

		await userEvent.click(field());
		await userEvent.keyboard('x{Backspace}{Enter}');
		await userEvent.tab();
		await nextTask();

		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('does not commit on Escape', async () => {
		const onAfterChange = vi.fn();
		render(<Autocomplete aria-label="Metric" items={METRICS} onAfterChange={onAfterChange} />);

		await userEvent.click(field());
		await userEvent.keyboard('http{Escape}{Escape}');
		await nextTask();

		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('does not commit a text the parent put in the field', async () => {
		const onAfterChange = vi.fn();
		const props = { 'aria-label': 'Metric', items: METRICS, onAfterChange };
		const { rerender } = render(<Autocomplete {...props} value="" />);

		await userEvent.click(field());
		rerender(<Autocomplete {...props} value="http" />);
		await userEvent.tab();
		await nextTask();

		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('commits an empty field again after the parent restored the old text', async () => {
		const onAfterChange = vi.fn();

		function MetricName() {
			const [text, setText] = useState('http');

			return (
				<Autocomplete
					aria-label="Metric"
					items={METRICS}
					value={text}
					onChange={setText}
					onAfterChange={(next) => {
						onAfterChange(next);
						setText('http');
					}}
				/>
			);
		}

		render(<MetricName />);

		for (let round = 1; round <= 2; round += 1) {
			await userEvent.clear(field());
			await userEvent.keyboard('{Enter}');

			expect(onAfterChange).toHaveBeenCalledTimes(round);
			expect(field()).toHaveValue('http');
		}
	});

	it('reports the text the parent settled on', async () => {
		const onAfterChange = vi.fn();

		function Upper() {
			const [text, setText] = useState('');

			return (
				<Autocomplete
					aria-label="Metric"
					items={METRICS}
					value={text}
					onChange={(next) => setText(next.toUpperCase())}
					onAfterChange={onAfterChange}
				/>
			);
		}

		render(<Upper />);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));

		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('CHECKOUT.ORDERS');
	});

	it('commits nothing when the parent refuses the pick', async () => {
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				value=""
				onChange={() => undefined}
				onAfterChange={onAfterChange}
			/>,
		);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));

		expect(field()).toHaveValue('');
		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('keeps an edit pending while the window loses the focus and gets it back', async () => {
		const onAfterChange = vi.fn();
		render(<Autocomplete aria-label="Metric" items={METRICS} onAfterChange={onAfterChange} />);

		await userEvent.click(field());
		await userEvent.keyboard('http');
		// The active element does not change when the window does.
		fireEvent.focusOut(field());
		await nextTask();
		fireEvent.focusIn(field());
		expect(onAfterChange).not.toHaveBeenCalled();

		await userEvent.tab();
		await waitFor(() => {
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
		});
	});
});

describe('Autocomplete Enter in a form', () => {
	function renderForm(hasButton = true) {
		const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
		render(
			<form onSubmit={onSubmit}>
				<Autocomplete aria-label="Metric" items={METRICS} />
				{hasButton && <button type="submit">Save</button>}
			</form>,
		);

		return onSubmit;
	}

	it.each([true, false])(
		'submits without a highlighted row, submit button: %s',
		async (hasButton) => {
			const onSubmit = renderForm(hasButton);

			// Real keys: `user-event` counts the fields of a form in its own way.
			await browserUser.click(field());
			await browserUser.keyboard('http{Enter}');

			expect(onSubmit).toHaveBeenCalledOnce();
		},
	);

	it('picks without submitting with one', async () => {
		const onSubmit = renderForm();

		await userEvent.click(field());
		await userEvent.keyboard('{ArrowDown}{Enter}');

		expect(field()).toHaveValue('http.server.duration');
		expect(onSubmit).not.toHaveBeenCalled();
	});
});
