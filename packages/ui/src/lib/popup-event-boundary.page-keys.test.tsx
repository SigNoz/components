import { act, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, onTestFinished } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { AlertDialog } from '../alert-dialog/index.js';
import { Dialog } from '../dialog/index.js';
import { Drawer } from '../drawer/index.js';
import { Popover } from '../popover/index.js';

const noop = (): void => {};

type WrapperProps = { children: ReactNode };

function InDialog({ children }: WrapperProps): ReactElement {
	return (
		<Dialog open onClose={noop} title="Edit service">
			{children}
		</Dialog>
	);
}

function InAlertDialog({ children }: WrapperProps): ReactElement {
	return (
		<AlertDialog
			open
			title="Delete service"
			color="danger"
			confirmText="Delete"
			onConfirm={noop}
			onCancel={noop}
		>
			{children}
		</AlertDialog>
	);
}

function InTask({ children }: WrapperProps): ReactElement {
	return (
		<Drawer type="task" stack="overlay" open onClose={noop} title="Edit owner">
			{children}
		</Drawer>
	);
}

function InInspector({ children }: WrapperProps): ReactElement {
	return (
		<Drawer type="inspector" stack="overlay" open onClose={noop} title="Service">
			{children}
		</Drawer>
	);
}

function InPopover({ children }: WrapperProps): ReactElement {
	return (
		<Popover
			nativeButton
			side="bottom"
			align="start"
			trigger={<button type="button">Open popover</button>}
		>
			{children}
		</Popover>
	);
}

function InBodyPopover({ children }: WrapperProps): ReactElement {
	return (
		<Popover
			nativeButton
			side="bottom"
			align="start"
			container={document.body}
			trigger={<button type="button">Open popover</button>}
		>
			{children}
		</Popover>
	);
}

const FIELD = <input aria-label="Owner" />;

/** Opens every popover on the way to the field. A dialog in one may hold the next. */
async function openPopovers(): Promise<void> {
	await waitFor(() => {
		for (const trigger of screen.queryAllByRole('button', { name: 'Open popover', hidden: true })) {
			if (trigger.getAttribute('aria-expanded') !== 'true') {
				// Not a real press: the modal over it may cover the trigger.
				act(() => {
					trigger.click();
				});
			}
		}
		expect(screen.getByRole('textbox', { name: 'Owner', hidden: true })).toBeVisible();
	});
}

async function keysAtDocument(): Promise<string[]> {
	const field = screen.getByRole('textbox', { name: 'Owner', hidden: true });
	// A panel takes the focus once it is open.
	await waitFor(() => {
		field.focus();
		expect(field).toHaveFocus();
	});
	const keys: string[] = [];
	const listener = (event: KeyboardEvent): void => {
		keys.push(event.key);
	};
	document.addEventListener('keydown', listener);
	onTestFinished(() => {
		document.removeEventListener('keydown', listener);
	});

	await browserUser.keyboard('{ArrowDown}{Home}');

	return keys;
}

describe('arrow keys and Home in a popup behind a modal', () => {
	it.each([
		[
			'an inspector in a Dialog',
			() => (
				<InDialog>
					<InInspector>{FIELD}</InInspector>
				</InDialog>
			),
		],
		[
			'an inspector in an AlertDialog',
			() => (
				<InAlertDialog>
					<InInspector>{FIELD}</InInspector>
				</InAlertDialog>
			),
		],
		[
			'a Popover in the body from a Dialog',
			() => (
				<InDialog>
					<InBodyPopover>{FIELD}</InBodyPopover>
				</InDialog>
			),
		],
		[
			'a Popover in the body from an AlertDialog',
			() => (
				<InAlertDialog>
					<InBodyPopover>{FIELD}</InBodyPopover>
				</InAlertDialog>
			),
		],
		[
			'a Popover in the body from a task',
			() => (
				<InTask>
					<InBodyPopover>{FIELD}</InBodyPopover>
				</InTask>
			),
		],
		[
			'a Popover in an inspector in a Dialog',
			() => (
				<InDialog>
					<InInspector>
						<InPopover>{FIELD}</InPopover>
					</InInspector>
				</InDialog>
			),
		],
		[
			'an inspector in a task in a Dialog',
			() => (
				<InDialog>
					<InTask>
						<InInspector>{FIELD}</InInspector>
					</InTask>
				</InDialog>
			),
		],
		[
			'a Dialog in a Popover',
			() => (
				<InPopover>
					<InDialog>{FIELD}</InDialog>
				</InPopover>
			),
		],
		[
			'a Popover in a Dialog in a Popover',
			() => (
				<InPopover>
					<InDialog>
						<InBodyPopover>{FIELD}</InBodyPopover>
					</InDialog>
				</InPopover>
			),
		],
		[
			'a Dialog in a Popover in a Dialog',
			() => (
				<InDialog>
					<InBodyPopover>
						<InDialog>{FIELD}</InDialog>
					</InBodyPopover>
				</InDialog>
			),
		],
		[
			'an inspector in a Popover in a Dialog',
			() => (
				<InDialog>
					<InBodyPopover>
						<InInspector>{FIELD}</InInspector>
					</InBodyPopover>
				</InDialog>
			),
		],
	])('stay in %s', async (_name, renderUi) => {
		render(renderUi());
		await openPopovers();

		expect(await keysAtDocument()).toEqual([]);
	});

	it.each([
		['a Popover', () => <InPopover>{FIELD}</InPopover>],
		['an inspector', () => <InInspector>{FIELD}</InInspector>],
		[
			'an inspector in a Popover',
			() => (
				<InPopover>
					<InInspector>{FIELD}</InInspector>
				</InPopover>
			),
		],
		[
			'a Popover in an inspector',
			() => (
				<InInspector>
					<InBodyPopover>{FIELD}</InBodyPopover>
				</InInspector>
			),
		],
		[
			'an inspector in a task',
			() => (
				<InTask>
					<InInspector>{FIELD}</InInspector>
				</InTask>
			),
		],
		[
			'a Popover in an inspector in a task',
			() => (
				<InTask>
					<InInspector>
						<InPopover>{FIELD}</InPopover>
					</InInspector>
				</InTask>
			),
		],
	])('reach document from %s, which leaves the page usable', async (_name, renderUi) => {
		render(renderUi());
		await openPopovers();

		expect(await keysAtDocument()).toEqual(['ArrowDown', 'Home']);
	});
});
