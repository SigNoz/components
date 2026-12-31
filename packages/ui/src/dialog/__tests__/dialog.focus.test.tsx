import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { AlertDialog } from '../../alert-dialog/index.js';
import { Dropdown } from '../../dropdown/index.js';
import { Popover, usePopoverHandle } from '../../popover/index.js';
import { Dialog } from '../dialog.js';
import {
	DialogHarness,
	openFromButton,
	opener,
	renderOpenDialog,
	waitForClosed,
	waitForSettled,
} from './dialog.test-utils.js';

const focused: Element[] = [];

function remember(event: FocusEvent): void {
	if (event.target instanceof Element) {
		focused.push(event.target);
	}
}

beforeEach(() => {
	focused.length = 0;
	document.addEventListener('focusin', remember);
});

afterEach(() => {
	document.removeEventListener('focusin', remember);
});

function everFocused(element: Element): boolean {
	return focused.includes(element);
}

describe('Dialog initial focus', () => {
	it('focuses the panel, not the first field of the body, so the title is read first', async () => {
		await renderOpenDialog({
			children: (
				<>
					<p>Intro</p>
					<input aria-label="First" />
					<input aria-label="Second" />
				</>
			),
		});

		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
		expect(everFocused(screen.getByRole('textbox', { name: 'First' }))).toBe(false);
	});

	it('focuses the panel when the dialog is opened from a button', async () => {
		render(<DialogHarness />);

		await userEvent.click(screen.getByRole('button', { name: 'Open dialog' }));

		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
	});

	it('never moves the focus through the close button on the way', async () => {
		await renderOpenDialog();
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});

		expect(everFocused(screen.getByRole('button', { name: 'Close' }))).toBe(false);
	});

	it('reaches the close button, then the body, with Tab from the panel', async () => {
		await renderOpenDialog();
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});

		await userEvent.tab();
		expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();

		await userEvent.tab();
		expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
	});

	it('focuses the element an initialFocus ref names, and goes back to the opener on close', async () => {
		function PicksSecond() {
			const second = useRef<HTMLInputElement>(null);

			return (
				<DialogHarness initialFocus={second}>
					<input aria-label="First" />
					<input aria-label="Second" ref={second} />
				</DialogHarness>
			);
		}
		render(<PicksSecond />);
		await openFromButton();

		await waitFor(() => {
			expect(screen.getByRole('textbox', { name: 'Second' })).toHaveFocus();
		});
		expect(everFocused(screen.getByRole('textbox', { name: 'First' }))).toBe(false);
		expect(everFocused(screen.getByRole('button', { name: 'Close' }))).toBe(false);

		await userEvent.keyboard('{Escape}');
		await waitForClosed();

		expect(opener()).toHaveFocus();
	});

	it('takes the focus from an element on the page', async () => {
		render(
			<>
				<input aria-label="Page field" />
				<DialogHarness />
			</>,
		);
		screen.getByRole('textbox', { name: 'Page field' }).focus();

		await userEvent.click(screen.getByRole('button', { name: 'Open dialog' }));

		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
	});

	it('focuses the panel when the body has nothing to focus, so the title is read', async () => {
		await renderOpenDialog({ children: <p>Nothing to press here</p> });

		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
		expect(everFocused(screen.getByRole('button', { name: 'Close' }))).toBe(false);
	});

	it('does not look in the footer for the initial focus', async () => {
		await renderOpenDialog({
			children: <p>Nothing to press here</p>,
			footerPrefix: <button type="button">Delete view</button>,
			footerSuffix: <button type="button">Save</button>,
		});

		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
		expect(everFocused(screen.getByRole('button', { name: 'Save' }))).toBe(false);
		expect(everFocused(screen.getByRole('button', { name: 'Delete view' }))).toBe(false);
	});
});

describe('Dialog focus return', () => {
	it('goes to finalFocus when it is set', async () => {
		function ReturnsToSearch() {
			const search = useRef<HTMLInputElement>(null);

			return (
				<>
					<input aria-label="Search" ref={search} />
					<DialogHarness finalFocus={search} />
				</>
			);
		}
		render(<ReturnsToSearch />);
		await openFromButton();

		await userEvent.keyboard('{Escape}');
		await waitForClosed();

		await waitFor(() => {
			expect(screen.getByRole('textbox', { name: 'Search' })).toHaveFocus();
		});
	});

	it.each([
		['Esc', async () => userEvent.keyboard('{Escape}')],
		[
			'the close button',
			async () => userEvent.click(screen.getByRole('button', { name: 'Close' })),
		],
	])('goes back to the opener on %s', async (_name, close) => {
		render(<DialogHarness />);
		await openFromButton();

		await close();
		await waitForClosed();

		expect(opener()).toHaveFocus();
	});

	it('goes back to the opener on a press outside the panel', async () => {
		render(<DialogHarness />);
		await openFromButton();

		await userEvent.click(document.elementFromPoint(2, 2) as Element);
		await waitForClosed();

		expect(opener()).toHaveFocus();
	});

	it('goes back to the element that had the focus when it opened, not to the first button', async () => {
		render(
			<>
				<button type="button">Before</button>
				<DialogHarness />
				<button type="button">After</button>
			</>,
		);
		await openFromButton();

		await userEvent.keyboard('{Escape}');
		await waitForClosed();

		expect(opener()).toHaveFocus();
		expect(screen.getByRole('button', { name: 'Before' })).not.toHaveFocus();
	});

	// The Dropdown closes and returns its focus to the trigger as the dialog opens, so the trigger
	// is what holds the focus when the dialog reads where it came from.
	it('goes back to the Dropdown trigger when a Dialog opens from a Dropdown item', async () => {
		function Menu() {
			const [open, setOpen] = useState(false);

			return (
				<>
					<Dropdown
						nativeButton
						items={[
							{
								type: 'item',
								value: 'rename',
								label: 'Rename',
								onClick: () => setOpen(true),
							},
						]}
					>
						<button type="button">Actions</button>
					</Dropdown>
					<Dialog open={open} onClose={() => setOpen(false)} title="Rename view">
						<input aria-label="Name" />
					</Dialog>
				</>
			);
		}
		render(<Menu />);

		await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
		await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));
		await screen.findByRole('dialog');

		await userEvent.keyboard('{Escape}');
		await waitForClosed();

		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus();
		});
	});
});

describe('Dialog focus trap', () => {
	function activeSlot(): string | null {
		return (
			document.activeElement?.closest('[data-slot]')?.getAttribute('data-slot') ??
			document.activeElement?.tagName ??
			null
		);
	}

	it('loops Tab and Shift+Tab through the panel, header button first', async () => {
		await renderOpenDialog({
			footerSuffix: (
				<>
					<button type="button">Cancel</button>
					<button type="button">Save</button>
				</>
			),
		});
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
		const names: string[] = [];

		for (let step = 0; step < 5; step += 1) {
			await browserUser.tab();
			await waitFor(() => {
				expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
			});
			names.push(
				document.activeElement?.getAttribute('aria-label') ??
					document.activeElement?.textContent ??
					'',
			);
		}

		expect(names).toEqual(['Close', 'Name', 'Cancel', 'Save', 'Close']);

		await browserUser.tab({ shift: true });

		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
		});
	});

	it('reaches the footerPrefix before the footerSuffix with Tab', async () => {
		await renderOpenDialog({
			footerPrefix: <button type="button">Delete view</button>,
			footerSuffix: (
				<>
					<button type="button">Cancel</button>
					<button type="button">Save</button>
				</>
			),
		});
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
		const names: string[] = [];

		for (let step = 0; step < 5; step += 1) {
			await browserUser.tab();
			await waitFor(() => {
				expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
			});
			names.push(
				document.activeElement?.getAttribute('aria-label') ??
					document.activeElement?.textContent ??
					'',
			);
		}

		expect(names).toEqual(['Close', 'Name', 'Delete view', 'Cancel', 'Save']);
	});

	it('keeps the focus where it was on a press on the backdrop that does not close it', async () => {
		const onClose = vi.fn();
		await renderOpenDialog({ closes: false, onClose });
		const field = screen.getByRole('textbox', { name: 'Name' });
		act(() => field.focus());

		await browserUser.click(document.body, { position: { x: 2, y: 2 }, force: true });

		expect(onClose).toHaveBeenCalledExactlyOnceWith('outside-press');
		expect(field).toHaveFocus();
	});

	it('never leaves the panel however many times Tab is pressed', async () => {
		await renderOpenDialog();

		for (let step = 0; step < 8; step += 1) {
			await browserUser.tab();
			expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
		}
		for (let step = 0; step < 8; step += 1) {
			await browserUser.tab({ shift: true });
			expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
		}
		expect(activeSlot()).not.toBeNull();
	});

	it('keeps the focus on the panel when it is the only thing to focus and Tab is pressed', async () => {
		await renderOpenDialog({ children: <p>Nothing to press here</p> });

		for (let step = 0; step < 4; step += 1) {
			await browserUser.tab();
			expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
		}
	});

	it('hides everything outside the panel from assistive technology', async () => {
		render(
			<>
				<button type="button">Page button</button>
				<DialogHarness defaultOpen />
			</>,
		);
		await screen.findByRole('dialog');

		expect(screen.queryByRole('button', { name: 'Page button' })).toBeNull();
		expect(screen.queryByRole('button', { name: 'Open dialog' })).toBeNull();
		expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
	});

	it('gives the page back to assistive technology on close', async () => {
		render(
			<>
				<button type="button">Page button</button>
				<DialogHarness />
			</>,
		);
		await openFromButton();

		await userEvent.keyboard('{Escape}');
		await waitForClosed();

		expect(screen.getByRole('button', { name: 'Page button' })).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Open dialog' })).toBeInTheDocument();
	});

	it('locks the scroll of the page while it is open and unlocks it on close', async () => {
		render(
			<>
				<div style={{ height: '300vh' }} />
				<DialogHarness />
			</>,
		);
		const scrolls = (): boolean =>
			[document.documentElement, document.body].every(
				(element) => getComputedStyle(element).overflowY !== 'hidden',
			);

		expect(scrolls()).toBe(true);

		await openFromButton();

		expect(scrolls()).toBe(false);

		await userEvent.keyboard('{Escape}');
		await waitForClosed();

		await waitFor(() => {
			expect(scrolls()).toBe(true);
		});
	});
});

describe('Dialog keys', () => {
	it('adds no Enter handler: a form in the body submits through its own button in the footer', async () => {
		const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
		const onClose = vi.fn();
		await renderOpenDialog({
			onClose,
			children: (
				<form id="rename" onSubmit={onSubmit}>
					<input aria-label="Name" />
				</form>
			),
			footerSuffix: (
				<button type="submit" form="rename">
					Save
				</button>
			),
		});
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
		screen.getByRole('textbox', { name: 'Name' }).focus();

		await userEvent.keyboard('{Enter}');

		expect(onSubmit).toHaveBeenCalledOnce();
		expect(onClose).not.toHaveBeenCalled();
		expect(screen.getByRole('dialog')).toBeInTheDocument();
	});

	it('presses the focused footer button on Enter and on Space, and nothing else', async () => {
		const onClick = vi.fn();
		const onClose = vi.fn();
		await renderOpenDialog({
			onClose,
			footerSuffix: (
				<button type="button" onClick={onClick}>
					Save
				</button>
			),
		});
		screen.getByRole('button', { name: 'Save' }).focus();

		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');

		expect(onClick).toHaveBeenCalledTimes(2);
		expect(onClose).not.toHaveBeenCalled();
	});

	it('presses the close button on Enter and on Space', async () => {
		const onClose = vi.fn();
		await renderOpenDialog({ onClose, closes: false });
		screen.getByRole('button', { name: 'Close' }).focus();

		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');

		expect(onClose).toHaveBeenCalledTimes(2);
		expect(onClose).toHaveBeenCalledWith('close-press');
	});
});

describe('Dialog press on the backdrop with a field focused', () => {
	async function pressBackdrop(): Promise<void> {
		await browserUser.click(document.body, { position: { x: 2, y: 2 }, force: true });
	}

	/** A field that saves its text on blur, in a dialog that reads what was saved as it closes. */
	function SavesOnBlur({ onClose }: { onClose: (saved: string) => void }) {
		const [open, setOpen] = useState(true);
		const [saved, setSaved] = useState('');

		return (
			<Dialog
				open={open}
				title="Edit"
				onClose={() => {
					onClose(saved);
					setOpen(false);
				}}
			>
				<input aria-label="Name" onBlur={(event) => setSaved(event.currentTarget.value)} />
			</Dialog>
		);
	}

	it('blurs the field before it asks to close, and does not focus it again', async () => {
		const onClose = vi.fn();
		render(<SavesOnBlur onClose={onClose} />);
		await waitForSettled();
		const field = screen.getByRole('textbox', { name: 'Name' });
		await browserUser.fill(field, 'New name');
		focused.length = 0;

		await pressBackdrop();

		expect(onClose).toHaveBeenCalledExactlyOnceWith('New name');
		await waitForClosed();
		expect(everFocused(field)).toBe(false);
	});

	it('gives the focus to the panel when the blur removes the field', async () => {
		function Inline() {
			const [editing, setEditing] = useState(true);

			return editing ? (
				<input aria-label="Inline" onBlur={() => setEditing(false)} />
			) : (
				<p>Saved</p>
			);
		}
		await renderOpenDialog({ closes: false, children: <Inline /> });
		act(() => screen.getByRole('textbox', { name: 'Inline' }).focus());

		await pressBackdrop();

		expect(screen.getByText('Saved')).toBeInTheDocument();
		await waitFor(() => {
			expect(screen.getByRole('dialog')).toHaveFocus();
		});
	});

	it('keeps the focus on a press of another button', async () => {
		const onBlur = vi.fn();
		await renderOpenDialog({ children: <input aria-label="Name" onBlur={onBlur} /> });
		const field = screen.getByRole('textbox', { name: 'Name' });
		act(() => field.focus());

		await browserUser.click(document.body, {
			position: { x: 2, y: 2 },
			force: true,
			button: 'right',
		});

		expect(field).toHaveFocus();
		expect(onBlur).not.toHaveBeenCalled();
	});

	it('blurs a field in a popover before the press closes the popover', async () => {
		const onBlur = vi.fn();
		await renderOpenDialog({
			closes: false,
			children: (
				<Popover trigger={<button type="button">Color</button>} nativeButton aria-label="Color">
					<input aria-label="Hex" onBlur={onBlur} />
				</Popover>
			),
		});
		await browserUser.click(screen.getByRole('button', { name: 'Color' }));
		const hex = await screen.findByRole('textbox', { name: 'Hex' });
		await waitFor(() => {
			expect(hex).toHaveFocus();
		});

		await pressBackdrop();

		expect(onBlur).toHaveBeenCalled();
		await waitFor(() => {
			expect(hex).not.toBeInTheDocument();
		});
		await waitFor(() => {
			expect(screen.getByRole('button', { name: 'Color' })).toHaveFocus();
		});
	});

	it('blurs a field with suggestions that open on focus, and leaves them closed', async () => {
		const onBlur = vi.fn();
		function Suggests() {
			const suggestions = usePopoverHandle();

			return (
				<>
					<input
						aria-label="URL"
						onFocus={(event) => suggestions.showAt(event.currentTarget)}
						onBlur={onBlur}
					/>
					<Popover handle={suggestions} initialFocus={false} aria-label="Suggestions">
						Choices
					</Popover>
				</>
			);
		}
		await renderOpenDialog({ closes: false, children: <Suggests /> });
		const field = screen.getByRole('textbox', { name: 'URL' });
		act(() => field.focus());
		await screen.findByText('Choices');

		await pressBackdrop();

		expect(onBlur).toHaveBeenCalledOnce();
		await waitFor(() => {
			expect(screen.queryByText('Choices')).toBeNull();
		});
		expect(field).toHaveFocus();
	});

	it('goes back to the field after a confirmation the press opened', async () => {
		function Confirms() {
			const [asking, setAsking] = useState(false);

			return (
				<>
					<Dialog open title="Edit" onClose={() => setAsking(true)}>
						<input aria-label="Name" />
					</Dialog>
					<AlertDialog
						open={asking}
						title="Discard?"
						color="danger"
						confirmText="Discard"
						onConfirm={() => {}}
						onCancel={() => setAsking(false)}
					>
						The edits are lost.
					</AlertDialog>
				</>
			);
		}
		render(<Confirms />);
		await waitForSettled();
		const field = screen.getByRole('textbox', { name: 'Name' });
		act(() => field.focus());
		focused.length = 0;

		await pressBackdrop();
		await waitFor(() => {
			expect(screen.getByRole('alertdialog')).toHaveFocus();
		});
		expect(everFocused(field)).toBe(false);

		await userEvent.keyboard('{Escape}');

		await waitFor(() => {
			expect(field).toHaveFocus();
		});
	});
});
