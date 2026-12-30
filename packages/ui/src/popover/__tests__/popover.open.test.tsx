import { act, render, screen, waitFor } from '@testing-library/react';
import { type ComponentProps, type ReactNode, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { Dialog } from '../../dialog/index.js';
import { ForceOpenProvider } from '../../lib/force-open.js';
import { Popover } from '../popover.js';
import type { PopoverAnchorType, PopoverCloseReasonType } from '../types.js';

type TimeRangeProps = {
	onClose?: (reason: PopoverCloseReasonType) => void;
	defaultIsOpen?: boolean;
	/**
	 * Whether a close request sets `open` to `false`.
	 */
	closes?: boolean;
	/**
	 * Hands the field over as a getter instead of a ref.
	 */
	asGetter?: boolean;
	focus?: Pick<ComponentProps<typeof Popover>, 'initialFocus' | 'finalFocus'>;
	children?: ReactNode;
};

function TimeRange({
	onClose,
	defaultIsOpen = false,
	closes = true,
	asGetter = false,
	focus = { initialFocus: false, finalFocus: false },
	children = <button type="button">Last hour</button>,
}: TimeRangeProps): JSX.Element {
	const [isOpen, setIsOpen] = useState(defaultIsOpen);
	const field = useRef<HTMLDivElement>(null);
	const anchor: PopoverAnchorType = asGetter ? () => field.current : field;

	return (
		<>
			<Popover
				aria-label="Time ranges"
				open={isOpen}
				anchor={anchor}
				side="bottom"
				align="start"
				{...focus}
				onClose={(reason) => {
					onClose?.(reason);
					if (closes) {
						setIsOpen(false);
					}
				}}
			>
				{children}
			</Popover>
			<div ref={field} style={{ display: 'inline-block', marginInlineStart: 40 }}>
				<input aria-label="Time range" onFocus={() => setIsOpen(true)} />
				<span>Icon</span>
			</div>
			<div style={{ marginBlockStart: 200 }}>
				<button type="button">Elsewhere</button>
			</div>
		</>
	);
}

function popup(): HTMLElement | null {
	return screen.queryByRole('dialog', { name: 'Time ranges' });
}

async function waitForOpen(): Promise<void> {
	await waitFor(() => expect(popup()).toBeVisible());
}

async function openFromField(): Promise<HTMLElement> {
	const field = screen.getByRole('textbox', { name: 'Time range' });
	await browserUser.click(field);
	await waitForOpen();

	return field;
}

describe('Popover with open', () => {
	it('follows `open`, and leaves the focus in the field', async () => {
		render(<TimeRange />);
		expect(popup()).toBeNull();

		const field = await openFromField();
		expect(field).toHaveFocus();

		await browserUser.click(screen.getByRole('button', { name: 'Elsewhere' }));
		await waitFor(() => expect(popup()).toBeNull());
	});

	it('is placed under the anchor when it is open from the first render', async () => {
		render(<TimeRange defaultIsOpen />);
		await waitForOpen();

		const anchor = screen.getByRole('textbox', { name: 'Time range' }).parentElement as Element;
		await waitFor(() => {
			const box = popup()?.getBoundingClientRect();
			expect(box?.top).toBeCloseTo(anchor.getBoundingClientRect().bottom + 4, 0);
			expect(box?.left).toBeCloseTo(anchor.getBoundingClientRect().left, 0);
		});
	});

	it.each([
		['a ref', false],
		['a getter', true],
	])('asks for nothing on a press inside the anchor, passed as %s', async (_, asGetter) => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} asGetter={asGetter} />);
		const field = await openFromField();

		await browserUser.click(field);
		await browserUser.click(screen.getByText('Icon'));

		expect(onClose).not.toHaveBeenCalled();
		expect(popup()).toBeVisible();
	});

	it('asks once to close on a press outside', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} />);
		await openFromField();

		await browserUser.click(screen.getByRole('button', { name: 'Elsewhere' }));

		await waitFor(() => expect(popup()).toBeNull());
		expect(onClose).toHaveBeenCalledExactlyOnceWith('outside-press');
		expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
	});

	it.each(['Time range', 'Last hour'])('asks once to close on Escape in "%s"', async (name) => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} />);
		await openFromField();
		const target = name === 'Last hour' ? screen.getByText(name) : screen.getByLabelText(name);
		act(() => target.focus());

		await browserUser.keyboard('{Escape}');

		await waitFor(() => expect(popup()).toBeNull());
		expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
	});

	it('stays open, with the focus where it was, when the reason is ignored', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} closes={false} />);
		const field = await openFromField();

		await browserUser.keyboard('{Escape}');
		await browserUser.keyboard('{Escape}');

		expect(onClose.mock.calls).toEqual([['escape-key'], ['escape-key']]);
		expect(popup()).toBeVisible();
		expect(field).toHaveFocus();
	});

	it('asks for nothing when Tab leaves the field', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} />);
		const field = await openFromField();

		await browserUser.tab();

		expect(field).not.toHaveFocus();
		expect(onClose).not.toHaveBeenCalled();
		expect(popup()).toBeVisible();
	});

	it('asks once to close when Tab leaves the popup', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} />);
		await openFromField();
		act(() => screen.getByRole('button', { name: 'Last hour' }).focus());

		await browserUser.tab();

		await waitFor(() => expect(popup()).toBeNull());
		expect(onClose).toHaveBeenCalledExactlyOnceWith('focus-out');
	});

	it('leaves the focus on the element of the page it went to', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} focus={{}} />);
		await openFromField();
		await waitFor(() => expect(screen.getByRole('button', { name: 'Last hour' })).toHaveFocus());
		await browserUser.keyboard('a');

		act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());

		await waitFor(() => expect(popup()).toBeNull());
		expect(onClose).toHaveBeenCalledExactlyOnceWith('focus-out');
		expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
	});

	it('asks once, for the press, when a press outside takes the focus out of the popup', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} closes={false} />);
		await openFromField();
		act(() => screen.getByRole('button', { name: 'Last hour' }).focus());

		await browserUser.click(screen.getByRole('button', { name: 'Elsewhere' }));

		expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
		expect(onClose).toHaveBeenCalledExactlyOnceWith('outside-press');
	});

	it('asks for nothing when the focus goes into a popup opened from this one', async () => {
		const onClose = vi.fn();
		render(
			<TimeRange onClose={onClose}>
				<Popover
					nativeButton
					side="right"
					align="start"
					aria-label="Zones"
					trigger={<button type="button">Zone</button>}
				>
					<button type="button">UTC</button>
				</Popover>
			</TimeRange>,
		);
		await openFromField();
		act(() => screen.getByRole('button', { name: 'Zone' }).focus());

		await browserUser.keyboard('{Enter}');
		await waitFor(() => expect(screen.getByRole('button', { name: 'UTC' })).toHaveFocus());
		await browserUser.keyboard('{Escape}');
		await waitFor(() => expect(screen.getByRole('button', { name: 'Zone' })).toHaveFocus());

		expect(onClose).not.toHaveBeenCalled();
		expect(popup()).toBeVisible();
	});

	it('asks for nothing when the focus goes from the popup back to the field', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} />);
		const field = await openFromField();
		act(() => screen.getByRole('button', { name: 'Last hour' }).focus());
		await browserUser.keyboard('a');

		act(() => field.focus());
		await new Promise((resolve) => {
			setTimeout(resolve, 50);
		});

		expect(field).toHaveFocus();
		expect(onClose).not.toHaveBeenCalled();
		expect(popup()).toBeVisible();
	});

	it('moves the focus into the popup by default', async () => {
		render(<TimeRange focus={{}} />);
		const field = screen.getByRole('textbox', { name: 'Time range' });
		await browserUser.click(field);
		await waitFor(() => expect(screen.getByRole('button', { name: 'Last hour' })).toHaveFocus());
	});

	it.each([false, true])(
		'closes before the Dialog around it on Escape in the field, open at mount: %s',
		async (defaultIsOpen) => {
			const onClose = vi.fn();
			const onCloseDialog = vi.fn();
			render(
				<Dialog open title="Panel" onClose={onCloseDialog}>
					<TimeRange onClose={onClose} defaultIsOpen={defaultIsOpen} />
				</Dialog>,
			);
			await waitFor(() => expect(document.body).not.toHaveFocus());
			act(() => screen.getByRole('textbox', { name: 'Time range' }).focus());
			await waitForOpen();

			await browserUser.keyboard('{Escape}');

			await waitFor(() => expect(popup()).toBeNull());
			expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
			expect(onCloseDialog).not.toHaveBeenCalled();

			await browserUser.keyboard('{Escape}');

			expect(onCloseDialog).toHaveBeenCalledExactlyOnceWith('escape-key');
		},
	);

	it('renders nothing while it has no content', async () => {
		render(<TimeRange defaultIsOpen>{null}</TimeRange>);

		expect(document.querySelector('[data-slot="popover-popup"]')).toBeNull();
	});

	it('is held open by a ForceOpenProvider, whatever `open` says', async () => {
		render(
			<ForceOpenProvider>
				<TimeRange />
			</ForceOpenProvider>,
		);

		await waitForOpen();
	});
});
