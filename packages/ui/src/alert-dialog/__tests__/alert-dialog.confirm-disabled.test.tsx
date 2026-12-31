import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { queryOpenTooltip } from '../../__tests__/test-utils.js';
import { OPENER_NAME, opener } from '../../dialog/__tests__/dialog.test-utils.js';
import { useDialogHandle } from '../../dialog/index.js';
import { TOOLTIP_DEFAULT_DELAY } from '../../tooltip/constants.js';
import { AlertDialog } from '../index.js';
import {
	AlertHarness,
	cancelButton,
	confirmButton,
	defer,
	isDisabled,
	isLoading,
	openFromButton,
	renderOpenAlert,
	waitForClosed,
	waitForLoading,
	waitForSettled,
} from './alert-dialog.test-utils.js';

const REASON = 'Type staging to confirm';
const BLOCKED = { confirmDisabled: true, confirmDisabledTooltip: REASON } as const;

/**
 * An alert that asks for a word before it can be confirmed. The word is cleared as it closes, the
 * way a consumer resets a form.
 */
function TypedAlert({
	onConfirm = () => {},
}: {
	onConfirm?: () => Promise<void> | void;
}): ReactNode {
	const [open, setOpen] = useState(true);
	const [typed, setTyped] = useState('');
	const inputRef = useRef<HTMLInputElement>(null);

	const close = (): void => {
		setTyped('');
		setOpen(false);
	};

	return (
		<>
			<button type="button" onClick={() => setOpen(true)}>
				{OPENER_NAME}
			</button>
			<AlertDialog
				open={open}
				title="Delete the staging workspace?"
				color="danger"
				confirmText="Delete view"
				confirmDisabled={typed !== 'staging'}
				confirmDisabledTooltip={REASON}
				initialFocus={inputRef}
				testId="alert"
				onConfirm={async () => {
					await onConfirm();
					close();
				}}
				onCancel={close}
			>
				<input
					ref={inputRef}
					aria-label="Workspace name"
					value={typed}
					onChange={(event) => setTyped(event.target.value)}
				/>
			</AlertDialog>
		</>
	);
}

async function renderTypedAlert(onConfirm?: () => Promise<void> | void): Promise<HTMLElement> {
	render(<TypedAlert onConfirm={onConfirm} />);

	const input = await screen.findByRole('textbox', { name: 'Workspace name' });

	await waitFor(() => expect(input).toHaveFocus());
	await waitForSettled();

	return input;
}

/** Hovers for longer than a tooltip takes to open, and leaves the pointer there. */
async function hoverPastDelay(element: HTMLElement): Promise<void> {
	await userEvent.hover(element);
	await act(() => new Promise((resolve) => setTimeout(resolve, TOOLTIP_DEFAULT_DELAY + 150)));
}

describe('AlertDialog confirmDisabled', () => {
	it('never calls onConfirm on a press, Enter or Space', async () => {
		const onConfirm = vi.fn();
		await renderOpenAlert({ ...BLOCKED, onConfirm });

		await userEvent.click(confirmButton());
		confirmButton().focus();
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');

		expect(onConfirm).not.toHaveBeenCalled();
		expect(screen.getByRole('alertdialog')).toBeInTheDocument();
	});

	it('is aria-disabled, never natively disabled', async () => {
		await renderOpenAlert(BLOCKED);

		expect(confirmButton()).toHaveAttribute('aria-disabled', 'true');
		expect(confirmButton()).not.toHaveAttribute('disabled');
		expect(isLoading(confirmButton())).toBe(false);
		expect(isDisabled(cancelButton())).toBe(false);
	});

	it('shows the reason on hover, inside the panel', async () => {
		await renderOpenAlert(BLOCKED);

		await userEvent.hover(confirmButton());

		const tooltip = await screen.findByRole('tooltip');

		expect(tooltip).toHaveTextContent(REASON);
		expect(screen.getByRole('alertdialog')).toContainElement(tooltip);
		expect(confirmButton()).toHaveAttribute('aria-describedby', tooltip.id);
	});

	it('stays a tab stop and shows the reason on keyboard focus', async () => {
		await renderOpenAlert(BLOCKED);

		await userEvent.tab();
		expect(cancelButton()).toHaveFocus();
		await userEvent.tab();

		expect(confirmButton()).toHaveFocus();
		expect(await screen.findByRole('tooltip')).toHaveTextContent(REASON);
	});

	it.each([
		['undefined', undefined],
		['an empty string', ''],
	])('blocks with no tooltip when the reason is %s', async (_name, reason) => {
		const onConfirm = vi.fn();
		await renderOpenAlert({ confirmDisabled: true, confirmDisabledTooltip: reason, onConfirm });

		await hoverPastDelay(confirmButton());
		expect(screen.queryByRole('tooltip')).toBeNull();
		await userEvent.click(confirmButton());

		expect(isDisabled(confirmButton())).toBe(true);
		expect(onConfirm).not.toHaveBeenCalled();
	});

	it('says nothing and confirms while confirmDisabled is false', async () => {
		const onConfirm = vi.fn();
		await renderOpenAlert({ ...BLOCKED, confirmDisabled: false, onConfirm });

		await hoverPastDelay(confirmButton());
		expect(screen.queryByRole('tooltip')).toBeNull();
		await userEvent.click(confirmButton());

		expect(onConfirm).toHaveBeenCalledOnce();
	});
});

describe('AlertDialog cancel while the confirm button is blocked', () => {
	it('answers the cancel button', async () => {
		const onCancel = vi.fn();
		await renderOpenAlert({ ...BLOCKED, onCancel });

		await userEvent.click(cancelButton());

		expect(onCancel).toHaveBeenCalledOnce();
		await waitForClosed();
	});

	it('answers Esc', async () => {
		const onCancel = vi.fn();
		await renderOpenAlert({ ...BLOCKED, onCancel });

		await userEvent.keyboard('{Escape}');

		expect(onCancel).toHaveBeenCalledOnce();
		await waitForClosed();
	});

	it('answers one Esc from the confirm button while its reason is shown', async () => {
		const onCancel = vi.fn();
		await renderOpenAlert({ ...BLOCKED, onCancel });
		await userEvent.tab();
		await userEvent.tab();
		await screen.findByRole('tooltip');

		await userEvent.keyboard('{Escape}');

		expect(onCancel).toHaveBeenCalledOnce();
		await waitForClosed();
	});
});

describe('AlertDialog confirmDisabled that changes while it is open', () => {
	it('enables the button without moving the focus from the input', async () => {
		const onConfirm = vi.fn();
		const input = await renderTypedAlert(onConfirm);

		await userEvent.type(input, 'stag');
		expect(isDisabled(confirmButton())).toBe(true);
		await userEvent.type(input, 'ing');

		expect(isDisabled(confirmButton())).toBe(false);
		expect(input).toHaveFocus();

		await userEvent.click(confirmButton());

		expect(onConfirm).toHaveBeenCalledOnce();
		await waitForClosed();
	});

	it.each([
		['with a reason set all along', REASON],
		['with a reason that comes and goes', undefined],
	])('keeps the focus on the button, %s', async (_name, idleReason) => {
		const { rerender } = render(
			<AlertHarness defaultOpen confirmDisabled={false} confirmDisabledTooltip={idleReason} />,
		);
		await screen.findByRole('alertdialog');
		await waitForSettled();
		const button = confirmButton();
		act(() => button.focus());

		rerender(<AlertHarness defaultOpen {...BLOCKED} />);

		expect(isDisabled(confirmButton())).toBe(true);
		expect(confirmButton()).toBe(button);
		expect(button).toHaveFocus();

		rerender(
			<AlertHarness defaultOpen confirmDisabled={false} confirmDisabledTooltip={idleReason} />,
		);

		expect(isDisabled(confirmButton())).toBe(false);
		expect(confirmButton()).toBe(button);
		expect(button).toHaveFocus();
	});
});

describe('AlertDialog confirmDisabled while onConfirm is pending', () => {
	it('shows the loading state and not the reason, then blocks again once it rejects', async () => {
		const pending = defer();
		const onConfirm = vi.fn(() => pending.promise);
		const { rerender } = render(
			<AlertHarness defaultOpen {...BLOCKED} confirmDisabled={false} onConfirm={onConfirm} />,
		);
		await screen.findByRole('alertdialog');
		await waitForSettled();
		await userEvent.click(confirmButton());
		await waitForLoading();

		rerender(<AlertHarness defaultOpen {...BLOCKED} onConfirm={onConfirm} />);
		await userEvent.unhover(confirmButton());
		await hoverPastDelay(confirmButton());

		expect(isLoading(confirmButton())).toBe(true);
		expect(queryOpenTooltip()).toBeNull();

		pending.reject(new Error('The server said no'));
		await waitFor(() => expect(isLoading(confirmButton())).toBe(false));

		expect(isDisabled(confirmButton())).toBe(true);
		await userEvent.click(confirmButton());
		expect(onConfirm).toHaveBeenCalledOnce();
		await userEvent.unhover(confirmButton());
		await userEvent.hover(confirmButton());
		expect(await screen.findByRole('tooltip')).toHaveTextContent(REASON);
	});
});

describe('AlertDialog confirmDisabled during the exit', () => {
	it('keeps an enabled button enabled when the typed word is cleared on close', async () => {
		const input = await renderTypedAlert();
		await userEvent.type(input, 'staging');
		const panel = screen.getByRole('alertdialog');

		await userEvent.click(cancelButton());

		expect(panel).toHaveAttribute('data-closed');
		expect(isDisabled(screen.getByTestId('alert-confirm'))).toBe(false);
		await waitForClosed();
	});

	it('keeps a blocked button blocked, with its reason, when both change on close', async () => {
		const props = {
			title: 'Delete this view?',
			color: 'danger',
			confirmText: 'Delete view',
			testId: 'alert',
			onConfirm: () => {},
			onCancel: () => {},
			children: 'Gone for good.',
		} as const;
		const { rerender } = render(<AlertDialog {...props} {...BLOCKED} open />);
		const panel = await screen.findByRole('alertdialog');
		await waitForSettled();
		await userEvent.hover(confirmButton());
		const tooltip = await screen.findByRole('tooltip');

		rerender(
			<AlertDialog
				{...props}
				open={false}
				confirmDisabled={false}
				confirmDisabledTooltip={undefined}
			/>,
		);

		expect(panel).toHaveAttribute('data-closed');
		expect(isDisabled(screen.getByTestId('alert-confirm'))).toBe(true);
		expect(tooltip).toBeInTheDocument();
		expect(tooltip).toHaveTextContent(REASON);
		await waitForClosed();
	});

	it.each([
		['cancel', cancelButton],
		['confirm', confirmButton],
	])('starts empty and blocked again after %s closed it', async (_name, button) => {
		await userEvent.type(await renderTypedAlert(), 'staging');
		await userEvent.click(button());
		await waitForClosed();

		await openFromButton();

		expect(screen.getByRole('textbox', { name: 'Workspace name' })).toHaveValue('');
		expect(isDisabled(confirmButton())).toBe(true);
	});

	it('reads the props again when it opens again', async () => {
		const { rerender } = render(<AlertHarness {...BLOCKED} />);
		await openFromButton();
		await userEvent.click(cancelButton());
		await waitForClosed();

		rerender(<AlertHarness {...BLOCKED} confirmDisabled={false} />);
		await openFromButton();

		expect(isDisabled(confirmButton())).toBe(false);
	});
});

describe('AlertDialog confirmDisabled with a handle', () => {
	function HandleAlert({
		confirmDisabled,
		onConfirm,
	}: {
		confirmDisabled: boolean;
		onConfirm: (name: string) => void;
	}): ReactNode {
		const handle = useDialogHandle<string>();

		return (
			<>
				<button type="button" onClick={() => handle.open('build-bot')}>
					Open dialog
				</button>
				<AlertDialog
					handle={handle}
					title="Delete this key?"
					color="danger"
					confirmText="Delete view"
					confirmDisabled={confirmDisabled}
					confirmDisabledTooltip="Ask an admin for access"
					onConfirm={onConfirm}
				>
					{(name) => name}
				</AlertDialog>
			</>
		);
	}

	it('blocks the answer, still cancels, and confirms once it is unblocked', async () => {
		const onConfirm = vi.fn();
		const { rerender } = render(<HandleAlert confirmDisabled onConfirm={onConfirm} />);
		await userEvent.click(opener());
		await screen.findByRole('alertdialog');
		await waitForSettled();

		await userEvent.click(confirmButton());

		expect(onConfirm).not.toHaveBeenCalled();
		expect(screen.getByRole('alertdialog')).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');
		await waitForClosed();

		rerender(<HandleAlert confirmDisabled={false} onConfirm={onConfirm} />);
		await userEvent.click(opener());
		await screen.findByRole('alertdialog');
		await userEvent.click(confirmButton());

		expect(onConfirm).toHaveBeenCalledExactlyOnceWith('build-bot');
		await waitForClosed();
	});
});
