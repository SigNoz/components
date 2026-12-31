import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser, cdp } from 'vitest/browser';
import { Popover } from '../popover.js';
import { usePopoverHandle } from '../use-popover-handle.js';

function renderHoverPopover(): ReturnType<typeof render> {
	return render(
		<Popover
			nativeButton
			openOnHover
			delay={0}
			side="top"
			align="center"
			testId="popover"
			trigger={<button type="button">Usage</button>}
		>
			<div>
				<p>Usage breakdown</p>
				<a href="https://example.com/docs">Open docs</a>
			</div>
		</Popover>,
	);
}

describe('Popover hover mode', () => {
	it('opens while the pointer rests on the trigger', async () => {
		const user = userEvent.setup();
		renderHoverPopover();

		await user.hover(screen.getByRole('button', { name: 'Usage' }));

		expect(await screen.findByRole('dialog')).toHaveTextContent('Usage breakdown');
	});

	it('stays interactive, so the pointer can reach a link inside it', async () => {
		const user = userEvent.setup();
		renderHoverPopover();
		await user.hover(screen.getByRole('button', { name: 'Usage' }));
		const popup = await screen.findByRole('dialog');

		// The whole point of a hover popover over a tooltip: the pointer can travel in.
		expect(getComputedStyle(popup).pointerEvents).not.toBe('none');
		expect(screen.getByRole('link', { name: 'Open docs' })).toBeVisible();
	});

	it('still opens on a press, which is the route a keyboard takes', async () => {
		const user = userEvent.setup();
		renderHoverPopover();

		await user.click(screen.getByRole('button', { name: 'Usage' }));

		expect(await screen.findByRole('dialog')).toBeInTheDocument();
	});

	it('closes again when the pointer leaves', async () => {
		const user = userEvent.setup();
		renderHoverPopover();
		const trigger = screen.getByRole('button', { name: 'Usage' });

		await user.hover(trigger);
		await screen.findByRole('dialog');

		await user.unhover(trigger);

		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
	});

	it('does not open on hover without openOnHover', async () => {
		const user = userEvent.setup();
		render(
			<Popover
				nativeButton
				side="top"
				align="center"
				trigger={<button type="button">Click only</button>}
			>
				<p>Body</p>
			</Popover>,
		);

		await user.hover(screen.getByRole('button', { name: 'Click only' }));

		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
	});
});

/** Long enough for a popup that closed under the resting pointer to open again. */
async function waitPastAReopening(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 100));
}

type SwappingProps = { isLink: boolean; onOpenChange?: (open: boolean) => void };

function OwnTrigger({ isLink, onOpenChange }: SwappingProps): ReactElement {
	return (
		<Popover
			nativeButton={!isLink}
			openOnHover
			delay={0}
			side="bottom"
			align="center"
			trigger={isLink ? <a href="#usage">Usage</a> : <button type="button">Usage</button>}
			onOpenChange={(open) => onOpenChange?.(open)}
		>
			<p>Usage breakdown</p>
		</Popover>
	);
}

function HandleTrigger({ isLink, onOpenChange }: SwappingProps): ReactElement {
	const handle = usePopoverHandle<string>();

	return (
		<>
			<Popover
				handle={handle}
				side="bottom"
				align="center"
				aria-label="Usage"
				onOpenChange={(open) => onOpenChange?.(open)}
			>
				{(text) => <p>{text}</p>}
			</Popover>
			<Popover.Trigger
				handle={handle}
				payload="Usage breakdown"
				nativeButton={!isLink}
				openOnHover
				delay={0}
			>
				{isLink ? <a href="#usage">Usage</a> : <button type="button">Usage</button>}
			</Popover.Trigger>
		</>
	);
}

describe.each([
	['its own trigger', OwnTrigger],
	['Popover.Trigger', HandleTrigger],
])('Popover hover mode with the element of %s replaced', (_name, Usage) => {
	beforeEach(async () => {
		await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 });
	});

	it('opens on hover and closes when the pointer leaves', async () => {
		const { rerender } = render(<Usage isLink={false} />);
		rerender(<Usage isLink />);
		// Base UI gives a trigger that is not a native button the role of one.
		const link = screen.getByRole('button', { name: 'Usage' });
		expect(link).toHaveAttribute('href', '#usage');

		await browserUser.hover(link);
		expect(await screen.findByRole('dialog')).toHaveTextContent('Usage breakdown');

		await browserUser.unhover(link);
		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
	});

	it('keeps an open popup open through the swap', async () => {
		const onOpenChange = vi.fn();
		const { rerender } = render(<Usage isLink={false} onOpenChange={onOpenChange} />);
		await browserUser.hover(screen.getByRole('button', { name: 'Usage' }));
		await screen.findByRole('dialog');

		rerender(<Usage isLink onOpenChange={onOpenChange} />);
		await waitPastAReopening();

		expect(screen.getByRole('dialog')).toHaveTextContent('Usage breakdown');
		expect(onOpenChange.mock.calls).toEqual([[true]]);
	});

	it('closes when the pointer leaves the new element of an open popover', async () => {
		const { rerender } = render(<Usage isLink={false} />);
		await browserUser.hover(screen.getByRole('button', { name: 'Usage' }));
		await screen.findByRole('dialog');

		rerender(<Usage isLink />);
		const link = screen.getByRole('button', { name: 'Usage' });
		await browserUser.hover(link);
		expect(await screen.findByRole('dialog')).toHaveTextContent('Usage breakdown');

		await browserUser.unhover(link);
		await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
	});
});
