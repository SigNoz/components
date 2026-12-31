import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { Dropdown } from '../../dropdown/index.js';
import { Select } from '../../select/index.js';
import { Dialog } from '../dialog.js';
import { DialogHandle } from '../dialog-handle.js';
import {
	DialogHarness,
	openFromButton,
	opener,
	renderOpenDialog,
	slot,
	waitForClosed,
	waitForSettled,
} from './dialog.test-utils.js';

async function pressBackdrop(): Promise<void> {
	await userEvent.click(document.elementFromPoint(2, 2) as Element);
}

function closeButton(): HTMLElement | null {
	return screen.queryByRole('button', { name: 'Close' });
}

function panel(name: string): HTMLElement {
	return screen.getByRole('dialog', { name, hidden: true });
}

describe('Dialog blocking', () => {
	it('renders the close button and no data-blocking by default', async () => {
		await renderOpenDialog();

		expect(closeButton()).toBeInTheDocument();
		expect(screen.getByRole('dialog')).not.toHaveAttribute('data-blocking');
	});

	it('renders no close button, while loading too', async () => {
		const { rerender } = await renderOpenDialog({ blocking: true });

		expect(closeButton()).toBeNull();
		expect(slot('dialog-close')).toBeNull();
		expect(screen.getByRole('dialog')).toHaveAttribute('data-blocking', 'true');

		rerender(<DialogHarness defaultOpen blocking loading />);

		expect(closeButton()).toBeNull();
	});

	it('ignores Esc and a press on the backdrop, and never calls onClose', async () => {
		const onClose = vi.fn();
		await renderOpenDialog({ blocking: true, onClose });

		await userEvent.keyboard('{Escape}');
		await pressBackdrop();
		await userEvent.click(screen.getByTestId('dialog-backdrop'));

		expect(onClose).not.toHaveBeenCalled();
		expect(screen.getByRole('dialog')).toHaveAttribute('data-open');
	});

	it('closes when open becomes false', async () => {
		const { rerender } = render(
			<Dialog open blocking title="Suspended">
				Body
			</Dialog>,
		);
		await screen.findByRole('dialog');

		rerender(
			<Dialog open={false} blocking title="Suspended">
				Body
			</Dialog>,
		);
		await waitForClosed();
	});

	it('keeps its look while it closes when blocking turns off in the same render', async () => {
		const { rerender } = render(
			<Dialog open blocking title="Suspended">
				Body
			</Dialog>,
		);
		await screen.findByRole('dialog');
		await waitForSettled();

		rerender(
			<Dialog open={false} blocking={false} onClose={() => {}} title="Suspended">
				Body
			</Dialog>,
		);

		expect(slot('dialog-popup')).toHaveAttribute('data-blocking');
		expect(slot('dialog-close')).toBeNull();
		await waitForClosed();
	});

	it('does not count a refused Esc as what closed it', async () => {
		const finalFocus = vi.fn();
		const { rerender } = render(
			<Dialog open blocking title="Suspended" finalFocus={finalFocus}>
				Body
			</Dialog>,
		);
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
		await userEvent.keyboard('{Escape}');

		rerender(
			<Dialog open={false} blocking title="Suspended" finalFocus={finalFocus}>
				Body
			</Dialog>,
		);
		await waitForClosed();

		expect(finalFocus).toHaveBeenCalledExactlyOnceWith('');
	});

	it('stays open on a handle until handle.close()', async () => {
		const handle = new DialogHandle();
		render(
			<Dialog handle={handle} blocking title="Suspended">
				Body
			</Dialog>,
		);
		act(() => handle.open());
		await screen.findByRole('dialog');
		await waitForSettled();

		await userEvent.keyboard('{Escape}');
		await pressBackdrop();

		expect(handle.isOpen).toBe(true);
		expect(screen.getByRole('dialog')).toHaveAttribute('data-open');

		act(() => handle.close());
		await waitForClosed();
	});

	it('does not let a data-blocking from the call site take over its own', async () => {
		await renderOpenDialog({ blocking: true, 'data-blocking': 'no' });

		expect(screen.getByRole('dialog')).toHaveAttribute('data-blocking', 'true');
	});

	it('gives the header the same space at both ends, and back when it is turned off', async () => {
		// The design tokens are not loaded here.
		const tokens = document.createElement('style');
		tokens.textContent = ':root { --spacing-4: 8px; --spacing-8: 16px; }';
		document.head.append(tokens);

		try {
			const { rerender } = await renderOpenDialog({ blocking: true });
			const header = getComputedStyle(screen.getByTestId('dialog-header'));

			expect(header.paddingInlineStart).toBe('16px');
			expect(header.paddingInlineEnd).toBe('16px');

			rerender(<DialogHarness defaultOpen />);

			expect(header.paddingInlineEnd).toBe('48px');
		} finally {
			tokens.remove();
		}
	});

	it('takes the start padding and the close size set on the header into its end padding', async () => {
		const tokens = document.createElement('style');
		tokens.textContent = `:root { --spacing-4: 8px; }
			[data-slot='dialog-header'] {
				--dialog-header-padding-inline-start: 32px;
				--dialog-close-size: 20px;
			}`;
		document.head.append(tokens);

		try {
			const { rerender } = await renderOpenDialog();
			const header = getComputedStyle(screen.getByTestId('dialog-header'));

			expect(header.paddingInlineEnd).toBe('60px');

			rerender(<DialogHarness defaultOpen blocking />);

			expect(header.paddingInlineEnd).toBe('32px');
		} finally {
			tokens.remove();
		}
	});
});

describe('Dialog blocking turned on and off while open', () => {
	it('adds and removes the button, and closes again once it is off', async () => {
		const onClose = vi.fn();
		const { rerender } = await renderOpenDialog({ onClose });

		rerender(<DialogHarness defaultOpen onClose={onClose} blocking />);
		await userEvent.keyboard('{Escape}');

		expect(closeButton()).toBeNull();
		expect(onClose).not.toHaveBeenCalled();

		rerender(<DialogHarness defaultOpen onClose={onClose} />);

		expect(closeButton()).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
	});

	it('leaves the focus on a field of the body', async () => {
		const { rerender } = await renderOpenDialog();
		const field = screen.getByRole('textbox', { name: 'Name' });
		act(() => field.focus());

		rerender(<DialogHarness defaultOpen blocking />);

		expect(field).toHaveFocus();
	});
});

describe('Dialog blocking focus', () => {
	it('starts on the panel and goes back to the opener on close', async () => {
		function Suspended(): ReactNode {
			const [open, setOpen] = useState(false);

			return (
				<>
					<button type="button" onClick={() => setOpen(true)}>
						Open dialog
					</button>
					<Dialog open={open} blocking title="Suspended">
						<button type="button" onClick={() => setOpen(false)}>
							Sign out
						</button>
					</Dialog>
				</>
			);
		}
		render(<Suspended />);
		await openFromButton();

		expect(screen.getByRole('dialog')).toHaveFocus();

		await browserUser.keyboard('{Tab}');

		expect(screen.getByRole('button', { name: 'Sign out' })).toHaveFocus();

		await browserUser.keyboard('{Enter}');
		await waitForClosed();
		await waitFor(() => {
			expect(opener()).toHaveFocus();
		});
	});

	it('keeps the focus in a panel with nothing to focus, after a press on the backdrop too', async () => {
		render(
			<>
				<button type="button">Before</button>
				<Dialog open blocking title="Suspended">
					Contact your administrator.
				</Dialog>
				<button type="button">After</button>
			</>,
		);
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
		await waitForSettled();

		await browserUser.keyboard('{Tab}');
		expect(screen.getByRole('dialog')).toHaveFocus();
		await browserUser.keyboard('{Shift>}{Tab}{/Shift}');
		expect(screen.getByRole('dialog')).toHaveFocus();

		await browserUser.click(document.body, { position: { x: 2, y: 2 }, force: true });
		for (const key of ['{Tab}', '{Tab}', '{Shift>}{Tab}{/Shift}']) {
			await browserUser.keyboard(key);
			expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
		}
	});

	it('hides the page behind it and locks its scroll', async () => {
		await renderOpenDialog({ blocking: true });

		expect(opener().closest('[aria-hidden="true"]')).not.toBeNull();
		expect(
			[document.documentElement, document.body].some(
				(element) => getComputedStyle(element).overflowY === 'hidden',
			),
		).toBe(true);
	});
});

/**
 * Firefox fires no `focusout` for a focused element that is removed, so Base UI, which moves the
 * focus back from that event, never hears of it.
 */
function dropFocusOut(event: FocusEvent): void {
	event.stopImmediatePropagation();
}

describe('Dialog blocking when the focused element is removed, in a browser that fires no focusout', () => {
	beforeEach(() => {
		document.addEventListener('focusout', dropFocusOut, true);
	});

	afterEach(() => {
		document.removeEventListener('focusout', dropFocusOut, true);
	});

	function StepButton(): ReactNode {
		const [pressed, setPressed] = useState(false);

		return pressed ? (
			<p>Sent</p>
		) : (
			<button type="button" onClick={() => setPressed(true)}>
				Send
			</button>
		);
	}

	it('moves the focus to the panel when loading replaces the footer', async () => {
		const footerSuffix = <button type="button">Sign out</button>;
		const { rerender } = await renderOpenDialog({ blocking: true, footerSuffix });
		act(() => screen.getByRole('button', { name: 'Sign out' }).focus());

		rerender(<DialogHarness defaultOpen blocking footerSuffix={footerSuffix} loading />);

		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
	});

	it('moves the focus to the panel when the content removes it without rendering the dialog', async () => {
		await renderOpenDialog({ blocking: true, children: <StepButton /> });
		act(() => screen.getByRole('button', { name: 'Send' }).focus());

		await browserUser.keyboard('{Enter}');

		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
	});

	it('moves the focus from the removed close button to the panel at once', async () => {
		const { rerender } = await renderOpenDialog();
		act(() => closeButton()?.focus());

		rerender(<DialogHarness defaultOpen blocking />);
		// One microtask, so before the next paint and the next key.
		await Promise.resolve();

		expect(screen.getByRole('dialog')).toHaveFocus();
	});

	it('leaves the focus in a dialog nested in it', async () => {
		function Parent({ step }: { step: number }): ReactNode {
			return (
				<Dialog open blocking title="Parent">
					{step === 0 ? <button type="button">Remove me</button> : null}
					<Dialog open={step > 0} blocking title="Child">
						<input aria-label="Child field" />
						{step === 1 ? <button type="button">Child button</button> : null}
					</Dialog>
				</Dialog>
			);
		}
		const { rerender } = render(<Parent step={0} />);
		await waitFor(() => {
			expect(panel('Parent')).toHaveFocus();
		});
		act(() => screen.getByRole('button', { name: 'Remove me' }).focus());

		rerender(<Parent step={1} />);
		await waitFor(() => {
			expect(panel('Child')).toHaveFocus();
		});
		act(() => screen.getByRole('button', { name: 'Child button' }).focus());

		rerender(<Parent step={2} />);
		await waitFor(() => {
			expect(panel('Child')).toHaveFocus();
		});
	});

	it('leaves the opening focus to initialFocus when the content changes as it opens', async () => {
		function Form(): ReactNode {
			const [ready, setReady] = useState(false);
			const field = useRef<HTMLInputElement>(null);
			useEffect(() => setReady(true), []);

			return (
				<Dialog open blocking title="Suspended" initialFocus={field}>
					{ready ? null : <button type="button">Placeholder</button>}
					<input ref={field} aria-label="Code" />
				</Dialog>
			);
		}
		render(<Form />);

		await waitFor(() => {
			expect(screen.getByRole('textbox', { name: 'Code' })).toHaveFocus();
		});
	});
});

describe('Dialog blocking and popups', () => {
	it.each([
		[
			'Select',
			'combobox',
			'listbox',
			<Select
				key="s"
				placeholder="Pick"
				aria-label="Open popup"
				items={[{ value: 'a', label: 'A' }]}
			/>,
		],
		[
			'Dropdown',
			'button',
			'menu',
			<Dropdown key="d" nativeButton items={[{ type: 'item', value: 'a', label: 'A' }]}>
				<button type="button">Open popup</button>
			</Dropdown>,
		],
	])(
		'closes only a %s inside it on Esc and on a press on the backdrop',
		async (_name, trigger, role, children) => {
			await renderOpenDialog({ blocking: true, children });
			await userEvent.click(screen.getByRole(trigger, { name: 'Open popup' }));
			await screen.findByRole(role);

			await userEvent.keyboard('{Escape}');
			await waitFor(() => {
				expect(screen.queryByRole(role)).toBeNull();
			});
			await userEvent.keyboard('{Escape}');

			expect(screen.getByRole('dialog')).toHaveAttribute('data-open');

			await userEvent.click(screen.getByRole(trigger, { name: 'Open popup' }));
			await screen.findByRole(role);
			await browserUser.click(document.body, { position: { x: 2, y: 2 }, force: true });
			await waitFor(() => {
				expect(screen.queryByRole(role)).toBeNull();
			});

			expect(screen.getByRole('dialog')).toHaveAttribute('data-open');
		},
	);
});

describe('Dialog blocking and nesting', () => {
	function Nested({
		blocking,
		onClose,
	}: {
		blocking: 'parent' | 'child';
		onClose: (which: string) => void;
	}): ReactNode {
		const [parentOpen, setParentOpen] = useState(true);
		const [childOpen, setChildOpen] = useState(true);

		return (
			<Dialog
				open={parentOpen}
				blocking={blocking === 'parent'}
				title="Parent"
				onClose={() => {
					onClose('parent');
					setParentOpen(false);
				}}
			>
				<Dialog
					open={childOpen}
					blocking={blocking === 'child'}
					title="Child"
					onClose={() => {
						onClose('child');
						setChildOpen(false);
					}}
				>
					Body
				</Dialog>
			</Dialog>
		);
	}

	it('closes a normal dialog nested in it on Esc, and stays open', async () => {
		const onClose = vi.fn();
		render(<Nested blocking="parent" onClose={onClose} />);
		await screen.findByRole('dialog', { name: 'Child' });
		await waitForSettled();

		await userEvent.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByRole('dialog', { name: 'Child', hidden: true })).toBeNull();
		});
		await userEvent.keyboard('{Escape}');
		await pressBackdrop();

		expect(onClose).toHaveBeenCalledExactlyOnceWith('child');
		expect(panel('Parent')).toHaveAttribute('data-open');
		expect(panel('Parent')).toHaveAttribute('data-blocking');
	});

	it('does not close a normal parent on Esc or a press outside it', async () => {
		const onClose = vi.fn();
		render(<Nested blocking="child" onClose={onClose} />);
		await screen.findByRole('dialog', { name: 'Child' });
		await waitForSettled();

		await userEvent.keyboard('{Escape}');
		await pressBackdrop();

		expect(onClose).not.toHaveBeenCalled();
		expect(panel('Child')).toHaveAttribute('data-open');
		expect(panel('Parent')).toHaveAttribute('data-open');
		expect(slot('dialog-close', panel('Parent'))).not.toBeNull();
		expect(slot('dialog-close', panel('Child'))).toBeNull();
	});
});
