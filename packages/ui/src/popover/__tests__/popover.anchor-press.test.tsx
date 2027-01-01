import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { Popover } from '../popover.js';
import { usePopoverHandle } from '../use-popover-handle.js';

/**
 * The element a handle was shown at is neither the trigger nor the popup, so Base UI reports a
 * press on it as a press outside. For the field a typeahead belongs to that is the surface the
 * popup is for, and dismissing there would close it on the very press that opened it.
 */
function Suggestions({ onOpenChange }: { onOpenChange?: () => void } = {}): React.JSX.Element {
	const suggestions = usePopoverHandle();

	return (
		<div>
			<input aria-label="Query" onFocus={(event) => suggestions.showAt(event.currentTarget)} />
			<button type="button">Elsewhere</button>
			{/* Not focusable, so closing cannot hand focus to it: the anchor gets it back. */}
			<p>Somewhere else entirely</p>
			<Popover
				side="bottom"
				align="start"
				handle={suggestions}
				initialFocus={false}
				finalFocus={false}
				aria-label="Variables"
				onOpenChange={onOpenChange}
			>
				<p>service.name</p>
			</Popover>
		</div>
	);
}

describe('Popover anchored to something that is not its trigger', () => {
	it('stays open when the press that opened it lands on the anchor', async () => {
		const user = userEvent.setup();
		render(<Suggestions />);

		await user.click(screen.getByRole('textbox', { name: 'Query' }));

		expect(await screen.findByRole('dialog')).toBeVisible();
	});

	it('stays open while the caret moves inside the anchor', async () => {
		const user = userEvent.setup();
		render(<Suggestions />);
		const field = screen.getByRole('textbox', { name: 'Query' });

		await user.click(field);
		await screen.findByRole('dialog');
		await user.type(field, 'latency');

		expect(screen.getByRole('dialog')).toBeVisible();
		expect(field).toHaveFocus();
	});

	it('stays open when a drag that selects the text of the anchor ends outside', async () => {
		const user = userEvent.setup();
		render(<Suggestions />);
		const field = screen.getByRole('textbox', { name: 'Query' });
		await user.click(field);
		await screen.findByRole('dialog');

		await browserUser.dragAndDrop(field, screen.getByRole('button', { name: 'Elsewhere' }));

		expect(screen.getByRole('dialog')).toBeVisible();
	});

	it('still closes on a press that is genuinely outside', async () => {
		const user = userEvent.setup();
		render(<Suggestions />);

		await user.click(screen.getByRole('textbox', { name: 'Query' }));
		await screen.findByRole('dialog');
		await user.click(screen.getByRole('button', { name: 'Elsewhere' }));

		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
	});

	// A dismissal that restores focus to the anchor re-fires whatever opened it there. A
	// typeahead opened on focus then reopens itself the moment an outside press dismisses it,
	// which reads as an outside press that does nothing at all.
	it('does not reopen itself when focus returns to the anchor on close', async () => {
		const user = userEvent.setup();
		render(<Suggestions />);

		await user.click(screen.getByRole('textbox', { name: 'Query' }));
		await screen.findByRole('dialog');
		await user.click(screen.getByText('Somewhere else entirely'));

		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
		// Settled, not merely closed for a frame.
		await new Promise((resolve) => {
			setTimeout(resolve, 150);
		});
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('still closes on Escape', async () => {
		const user = userEvent.setup();
		render(<Suggestions />);

		await user.click(screen.getByRole('textbox', { name: 'Query' }));
		await screen.findByRole('dialog');
		await user.keyboard('{Escape}');

		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
	});

	it('reports the cancelled dismissal, so a call site can still see it', async () => {
		const onOpenChange = vi.fn();
		const user = userEvent.setup();
		render(<Suggestions onOpenChange={onOpenChange} />);
		const field = screen.getByRole('textbox', { name: 'Query' });

		await user.click(field);
		await screen.findByRole('dialog');
		// Base UI ignores the press that opened the popup, so it is a second press on the anchor
		// that reaches `onOpenChange`.
		await user.click(field);

		const cancelled = onOpenChange.mock.calls.find(([open]) => open === false);
		expect(cancelled?.[1].isCanceled).toBe(true);
	});
});
