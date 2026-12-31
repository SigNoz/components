import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type FormEvent, startTransition, useState } from 'react';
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

	it.each([
		['a timeout', (update: () => void) => window.setTimeout(update, 20)],
		['a transition', (update: () => void) => startTransition(update)],
	])('commits a pick once the parent shows it, after %s', async (_name, later) => {
		const onAfterChange = vi.fn();

		function Late() {
			const [text, setText] = useState('');

			return (
				<Autocomplete
					aria-label="Metric"
					items={METRICS}
					value={text}
					onChange={(next) => void later(() => setText(next))}
					onAfterChange={onAfterChange}
				/>
			);
		}

		render(<Late />);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));
		await userEvent.tab();

		await waitFor(() => {
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('checkout.orders');
		});
		await nextTask();
		expect(onAfterChange).toHaveBeenCalledOnce();
	});

	it('reports only the row when a late parent had a typed text', async () => {
		const onAfterChange = vi.fn();
		const props = { 'aria-label': 'Metric', items: METRICS, onAfterChange };
		const { rerender } = render(<Autocomplete {...props} value="" />);

		await userEvent.click(field());
		await userEvent.keyboard('c');
		rerender(<Autocomplete {...props} value="c" />);
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));
		expect(onAfterChange).not.toHaveBeenCalled();

		rerender(<Autocomplete {...props} value="checkout.orders" />);
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('checkout.orders');
	});

	it('commits a typed text the parent shows late, on Enter and on blur', async () => {
		const onAfterChange = vi.fn();
		const props = { 'aria-label': 'Metric', items: METRICS, onAfterChange };
		const { rerender } = render(<Autocomplete {...props} value="" />);

		await userEvent.click(field());
		await userEvent.keyboard('a{Enter}');
		rerender(<Autocomplete {...props} value="a" />);
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('a');

		await userEvent.keyboard('b');
		await nextTask();
		rerender(<Autocomplete {...props} value="ab" />);
		await userEvent.tab();
		await waitFor(() => {
			expect(onAfterChange.mock.calls).toEqual([['a'], ['ab']]);
		});
	});

	it('keeps the caret after a letter typed in the middle of a text the parent shows late', async () => {
		const props = { 'aria-label': 'Metric', items: METRICS };
		const { rerender } = render(<Autocomplete {...props} value="htp" />);

		await browserUser.click(field());
		await browserUser.keyboard('{Home}{ArrowRight}t');
		expect(field()).toHaveValue('htp');

		rerender(<Autocomplete {...props} value="http" />);
		expect(field()).toHaveValue('http');
		expect([field().selectionStart, field().selectionEnd]).toEqual([2, 2]);
	});

	it('does not commit a text the parent sets after it refused an edit', async () => {
		const onAfterChange = vi.fn();
		const props = { 'aria-label': 'Metric', items: METRICS, onAfterChange };
		const { rerender } = render(<Autocomplete {...props} value="" />);

		await userEvent.click(field());
		await userEvent.keyboard('x');
		rerender(<Autocomplete {...props} value="from.server" />);
		await userEvent.tab();
		await nextTask();

		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('runs the callback of the render that shows the pick', async () => {
		const save = vi.fn();

		function Controlled() {
			const [text, setText] = useState('');

			return (
				<Autocomplete
					aria-label="Metric"
					items={METRICS}
					value={text}
					onChange={setText}
					onAfterChange={() => save(text)}
				/>
			);
		}

		render(<Controlled />);

		await userEvent.click(field());
		await userEvent.keyboard('che');
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));

		expect(save).toHaveBeenCalledExactlyOnceWith('checkout.orders');
	});

	it('ends on a pick of the shown text when a keystroke before it lands late', async () => {
		const onAfterChange = vi.fn();
		const updates: Array<() => void> = [];

		function Late() {
			const [text, setText] = useState('http');

			return (
				<Autocomplete
					aria-label="Metric"
					items={['http', 'http.server'].map((value) => ({ type: 'item', value, label: value }))}
					value={text}
					onChange={(next) => updates.push(() => setText(next))}
					onAfterChange={onAfterChange}
				/>
			);
		}

		render(<Late />);

		await userEvent.click(field());
		await userEvent.keyboard('.');
		await userEvent.click(screen.getByRole('option', { name: 'http' }));

		for (const update of updates) {
			act(update);
		}
		expect(field()).toHaveValue('http');

		await userEvent.tab();
		await nextTask();
		// The field ends with the text it started with.
		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('commits a pick of the text shown after the parent refused a keystroke', async () => {
		const onAfterChange = vi.fn();

		function NoSpaces() {
			const [text, setText] = useState('');

			return (
				<Autocomplete
					aria-label="Metric"
					items={METRICS}
					value={text}
					onChange={(next) => setText(next.replaceAll(' ', ''))}
					onAfterChange={onAfterChange}
				/>
			);
		}

		render(<NoSpaces />);

		await userEvent.click(field());
		await userEvent.keyboard('checkout.orders ');
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('checkout.orders');

		await userEvent.tab();
		await nextTask();
		expect(onAfterChange).toHaveBeenCalledOnce();
	});

	it('does not commit a text the parent sets after it took an edit and refused the next', async () => {
		const onAfterChange = vi.fn();
		const props = { 'aria-label': 'Metric', items: METRICS, onAfterChange };
		const { rerender } = render(<Autocomplete {...props} value="" />);

		await userEvent.click(field());
		await userEvent.keyboard('h');
		rerender(<Autocomplete {...props} value="h" />);
		await userEvent.keyboard('x');
		rerender(<Autocomplete {...props} value="from.server" />);
		await userEvent.tab();
		await nextTask();

		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('commits a typed text the parent rewrites', async () => {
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

		await browserUser.click(field());
		await browserUser.keyboard('ab{Tab}');
		await waitFor(() => {
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('AB');
		});
	});

	it('does not commit a text the parent sets after it took an edit', async () => {
		const onAfterChange = vi.fn();
		const props = { 'aria-label': 'Metric', items: METRICS, onAfterChange };
		const { rerender } = render(<Autocomplete {...props} value="" />);

		await userEvent.click(field());
		await userEvent.keyboard('h');
		rerender(<Autocomplete {...props} value="h" />);
		rerender(<Autocomplete {...props} value="from.server" />);
		await userEvent.tab();
		await nextTask();
		expect(onAfterChange).not.toHaveBeenCalled();

		await userEvent.click(field());
		await userEvent.keyboard('{End}x');
		rerender(<Autocomplete {...props} value="from.serverx" />);
		await userEvent.tab();
		await nextTask();
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('from.serverx');
	});

	// A late text that is not the user's looks the same as one the parent sets on its own.
	it('does not commit a text the parent both rewrites and shows late', async () => {
		const onAfterChange = vi.fn();

		function LateUpper() {
			const [text, setText] = useState('');

			return (
				<Autocomplete
					aria-label="Metric"
					items={METRICS}
					value={text}
					onChange={(next) => void window.setTimeout(() => setText(next.toUpperCase()), 20)}
					onAfterChange={onAfterChange}
				/>
			);
		}

		render(<LateUpper />);

		await userEvent.click(field());
		await userEvent.keyboard('a');
		await waitFor(() => {
			expect(field()).toHaveValue('A');
		});
		await userEvent.tab();
		await nextTask();

		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it.each([
		['the user', 'x{Backspace}'],
		['the caller', 'x{Escape}'],
	])('does not commit a text the parent sets after %s undid the edit', async (_name, keys) => {
		const onAfterChange = vi.fn();

		function Restoring({ saved }: { saved: string }) {
			const [text, setText] = useState(saved);
			const [previous, setPrevious] = useState(saved);

			if (previous !== saved) {
				setPrevious(saved);
				setText(saved);
			}

			return (
				<Autocomplete
					aria-label="Metric"
					items={METRICS}
					value={text}
					onChange={setText}
					onAfterChange={onAfterChange}
					onKeyDown={(event) => {
						if (event.key === 'Escape') {
							setText(saved);
						}
					}}
				/>
			);
		}

		const { rerender } = render(<Restoring saved="old" />);

		await userEvent.click(field());
		await userEvent.keyboard(keys);
		expect(field()).toHaveValue('old');

		rerender(<Restoring saved="from.server" />);
		await userEvent.tab();
		await nextTask();

		expect(onAfterChange).not.toHaveBeenCalled();
	});

	it('commits when the control that takes the focus unmounts the field', async () => {
		const onAfterChange = vi.fn();

		function InlineEditor() {
			const [isEditing, setIsEditing] = useState(true);

			return (
				<>
					{isEditing && (
						<Autocomplete aria-label="Metric" items={METRICS} onAfterChange={onAfterChange} />
					)}
					<button type="button" onFocus={() => setIsEditing(false)}>
						Next
					</button>
				</>
			);
		}

		render(<InlineEditor />);

		await browserUser.click(field());
		await browserUser.keyboard('http{Tab}');

		expect(screen.queryByRole('combobox')).toBeNull();
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
	});

	it('commits nothing while the focus moves to a button in the popup', async () => {
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Metric"
				items={[]}
				noContent={<button type="button">Create a metric</button>}
				onAfterChange={onAfterChange}
			/>,
		);

		await browserUser.click(field());
		await browserUser.keyboard('new');
		await browserUser.click(await screen.findByRole('button', { name: 'Create a metric' }));
		await nextTask();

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
