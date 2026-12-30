import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type HTMLAttributes, type ReactElement, useState } from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { AlertDialog } from '../alert-dialog/index.js';
import { Autocomplete } from '../autocomplete/index.js';
import { ColorPicker } from '../color-picker/index.js';
import { Combobox } from '../combobox/index.js';
import { Command } from '../command/index.js';
import { DatePicker } from '../date-picker/index.js';
import { Dialog } from '../dialog/index.js';
import { Drawer } from '../drawer/index.js';
import { Dropdown } from '../dropdown/index.js';
import { Popover } from '../popover/index.js';
import { Select } from '../select/index.js';
import { Tooltip } from '../tooltip/index.js';

const noop = (): void => {};

const SERVICES = [
	{ type: 'item', value: 'checkout', label: 'checkout' },
	{ type: 'item', value: 'billing', label: 'billing' },
] as const;

const ACTIONS = [
	{
		type: 'submenu',
		value: 'move',
		label: 'Move',
		items: [{ type: 'item', value: 'archive', label: 'Archive' }],
	},
	{ type: 'item', value: 'rename', label: 'Rename' },
] as const;

/** A popup the call site controls, open until it asks to close. */
function OpenAtFirst({
	children,
}: {
	children: (open: boolean, close: () => void) => ReactElement;
}): ReactElement {
	const [open, setOpen] = useState(true);

	return children(open, () => {
		setOpen(false);
	});
}

type PopupCase = {
	name: string;
	ui: ReactElement;
	/** Opens the popup. Left out for the ones rendered open. */
	open?: () => Promise<void>;
	/** An element inside the popup. */
	inside: () => HTMLElement;
	/** What tells the popup is on screen. */
	popup: () => HTMLElement | null;
};

async function pressTrigger(): Promise<void> {
	await browserUser.click(screen.getByTestId('trigger'));
}

const POPUPS: PopupCase[] = [
	{
		name: 'Popover',
		ui: (
			<Popover
				nativeButton
				side="bottom"
				align="start"
				testId="trigger"
				aria-label="Owners"
				trigger={<button type="button">Owners</button>}
			>
				<button type="button">Alex Example</button>
			</Popover>
		),
		open: pressTrigger,
		inside: () => screen.getByRole('button', { name: 'Alex Example' }),
		popup: () => screen.queryByText('Alex Example'),
	},
	{
		name: 'Dropdown',
		ui: (
			<Dropdown nativeButton side="bottom" align="start" testId="trigger" items={[...ACTIONS]}>
				<button type="button">Actions</button>
			</Dropdown>
		),
		open: pressTrigger,
		inside: () => screen.getByRole('menuitem', { name: 'Rename' }),
		popup: () => screen.queryByRole('menu'),
	},
	{
		name: 'Dropdown submenu',
		ui: (
			<Dropdown nativeButton side="bottom" align="start" testId="trigger" items={[...ACTIONS]}>
				<button type="button">Actions</button>
			</Dropdown>
		),
		open: async () => {
			await pressTrigger();
			await browserUser.click(await screen.findByRole('menuitem', { name: 'Move' }));
		},
		inside: () => screen.getByRole('menuitem', { name: 'Archive' }),
		popup: () => screen.queryByRole('menuitem', { name: 'Archive' }),
	},
	{
		name: 'Select',
		ui: <Select aria-label="Service" placeholder="Pick" testId="trigger" items={[...SERVICES]} />,
		open: pressTrigger,
		inside: () => screen.getByRole('option', { name: 'billing' }),
		popup: () => screen.queryByRole('listbox'),
	},
	{
		name: 'Combobox',
		ui: (
			<Combobox
				aria-label="Service"
				placeholder="Pick"
				testId="trigger"
				searchInputProps={{ placeholder: 'Search' }}
				items={[...SERVICES]}
			/>
		),
		open: pressTrigger,
		inside: () => screen.getByRole('option', { name: 'billing' }),
		popup: () => screen.queryByRole('listbox'),
	},
	{
		name: 'Autocomplete',
		ui: <Autocomplete aria-label="Service" testId="trigger" items={[...SERVICES]} />,
		open: pressTrigger,
		inside: () => screen.getByRole('option', { name: 'billing' }),
		popup: () => screen.queryByRole('listbox'),
	},
	{
		name: 'DatePicker',
		ui: <DatePicker aria-label="Day" placeholder="Pick" testId="trigger" />,
		open: pressTrigger,
		// Not a day: `react-day-picker` stops the click on one natively.
		inside: () => screen.getByRole('button', { name: /next month/i }),
		popup: () => screen.queryByRole('button', { name: /next month/i }),
	},
	{
		name: 'ColorPicker',
		ui: (
			<ColorPicker value="#ff0000" onChange={noop} testId="trigger">
				<button type="button">Color</button>
			</ColorPicker>
		),
		open: pressTrigger,
		inside: () => screen.getAllByRole('textbox')[0] as HTMLElement,
		popup: () => screen.queryByTestId('trigger-popup'),
	},
	{
		name: 'Tooltip',
		ui: (
			<Tooltip title="Owned by Alex Example">
				<button type="button" data-testid="trigger">
					checkout
				</button>
			</Tooltip>
		),
		open: async () => {
			await browserUser.hover(screen.getByTestId('trigger'));
		},
		inside: () => screen.getByRole('tooltip'),
		popup: () => screen.queryByRole('tooltip'),
	},
	{
		name: 'Dialog',
		ui: (
			<OpenAtFirst>
				{(open, close) => (
					<Dialog open={open} onClose={close} title="Edit owner">
						<button type="button">Alex Example</button>
					</Dialog>
				)}
			</OpenAtFirst>
		),
		inside: () => screen.getByRole('button', { name: 'Alex Example' }),
		popup: () => screen.queryByRole('dialog'),
	},
	{
		name: 'AlertDialog',
		ui: (
			<OpenAtFirst>
				{(open, close) => (
					<AlertDialog
						open={open}
						title="Delete owner"
						color="danger"
						confirmText="Delete"
						onConfirm={noop}
						onCancel={close}
					>
						This cannot be undone.
					</AlertDialog>
				)}
			</OpenAtFirst>
		),
		inside: () => screen.getByText('This cannot be undone.'),
		popup: () => screen.queryByRole('alertdialog'),
	},
	{
		name: 'Drawer',
		ui: (
			<OpenAtFirst>
				{(open, close) => (
					<Drawer type="task" stack="overlay" open={open} onClose={close} title="Edit owner">
						<button type="button">Alex Example</button>
					</Drawer>
				)}
			</OpenAtFirst>
		),
		inside: () => screen.getByRole('button', { name: 'Alex Example' }),
		popup: () => screen.queryByRole('dialog'),
	},
	{
		name: 'Command',
		ui: (
			<OpenAtFirst>
				{(open, close) => (
					<Command
						label="Command palette"
						open={open}
						onOpenChange={close}
						searchInputProps={{ placeholder: 'Search' }}
						items={[{ type: 'item', value: 'open', label: 'Open checkout', onClick: noop }]}
					/>
				)}
			</OpenAtFirst>
		),
		inside: () => screen.getByRole('option', { name: 'Open checkout' }),
		popup: () => screen.queryByRole('dialog'),
	},
];

const STOPPED = [
	['onClick', 'click'],
	['onAuxClick', 'auxclick'],
	['onDoubleClick', 'dblclick'],
	['onContextMenu', 'contextmenu'],
	['onPointerDown', 'pointerdown'],
	['onPointerMove', 'pointermove'],
	['onPointerUp', 'pointerup'],
	['onPointerCancel', 'pointercancel'],
	['onMouseDown', 'mousedown'],
	['onMouseUp', 'mouseup'],
	['onTouchStart', 'touchstart'],
	['onTouchMove', 'touchmove'],
	['onTouchEnd', 'touchend'],
	['onTouchCancel', 'touchcancel'],
	['onKeyDown', 'keydown'],
	['onKeyUp', 'keyup'],
	['onDragStart', 'dragstart'],
	['onDrag', 'drag'],
	['onDragEnd', 'dragend'],
] as const;

function createEventOf(type: string, target: HTMLElement): Event {
	const init = { bubbles: true, cancelable: true };

	if (type.startsWith('key')) {
		// Not a character: Base UI stops typeahead natively in a menu and a list.
		return new KeyboardEvent(type, { ...init, key: 'F2' });
	}
	if (type.startsWith('touch')) {
		const touch = new Touch({ identifier: 0, target });

		return new TouchEvent(type, { ...init, touches: [touch], changedTouches: [touch] });
	}

	return new MouseEvent(type, init);
}

async function openIn(
	{ ui, open, inside }: PopupCase,
	handlers: HTMLAttributes<HTMLDivElement>,
): Promise<void> {
	render(
		<div role="presentation" style={{ padding: 80 }} {...handlers}>
			{ui}
		</div>,
	);
	await open?.();
	await waitFor(() => {
		expect(inside()).toBeVisible();
	});
}

function listenOnDocument(type: string): ReturnType<typeof vi.fn> {
	const listener = vi.fn();
	document.addEventListener(type, listener);
	onTestFinished(() => {
		document.removeEventListener(type, listener);
	});

	return listener;
}

describe.each(POPUPS)('popup event boundary of $name', (popupCase) => {
	it('keeps a real press from the element around the trigger', async () => {
		const parent = { onClick: vi.fn(), onPointerDown: vi.fn(), onMouseDown: vi.fn() };
		await openIn(popupCase, parent);
		const onDocumentClick = listenOnDocument('click');
		vi.clearAllMocks();

		await browserUser.click(popupCase.inside());

		expect(onDocumentClick).toHaveBeenCalledTimes(1);
		expect(parent.onPointerDown).not.toHaveBeenCalled();
		expect(parent.onMouseDown).not.toHaveBeenCalled();
		expect(parent.onClick).not.toHaveBeenCalled();
	});

	it.each(STOPPED)('keeps %s from the parent and lets %s reach document', async (prop, type) => {
		const parent = vi.fn();
		await openIn(popupCase, { [prop]: parent });
		const onDocument = listenOnDocument(type);
		parent.mockClear();

		fireEvent(popupCase.inside(), createEventOf(type, popupCase.inside()));

		expect(onDocument).toHaveBeenCalledTimes(1);
		expect(parent).not.toHaveBeenCalled();
	});

	it('still lets focus and blur reach the parent', async () => {
		const parent = { onFocus: vi.fn(), onBlur: vi.fn() };
		await openIn(popupCase, parent);
		vi.clearAllMocks();

		fireEvent.focus(popupCase.inside());
		fireEvent.blur(popupCase.inside());

		expect(parent.onFocus).toHaveBeenCalled();
		expect(parent.onBlur).toHaveBeenCalled();
	});

	it('still closes on Esc', async () => {
		await openIn(popupCase, {});

		await browserUser.keyboard('{Escape}');

		await waitFor(() => {
			expect(popupCase.popup()).toBeNull();
		});
	});
});

describe('popup event boundary around a trigger', () => {
	it('lets a press on the trigger reach the parent', async () => {
		const onClick = vi.fn();
		render(
			<div role="presentation" onClick={onClick}>
				<Popover
					nativeButton
					side="bottom"
					align="start"
					trigger={<button type="button">Owners</button>}
				>
					Alex Example
				</Popover>
			</div>,
		);

		await browserUser.click(screen.getByRole('button', { name: 'Owners' }));

		expect(onClick).toHaveBeenCalledTimes(1);
	});

	it.each(['touchend', 'touchcancel'])(
		'keeps a swipe that ends in %s whole from the parent',
		async (lastType) => {
			const row = {
				onTouchStart: vi.fn(),
				onTouchMove: vi.fn(),
				onTouchEnd: vi.fn(),
				onTouchCancel: vi.fn(),
			};
			await openIn(POPUPS[0] as PopupCase, row);
			const inside = screen.getByRole('button', { name: 'Alex Example' });

			for (const type of ['touchstart', 'touchmove', 'touchmove', lastType]) {
				fireEvent(inside, createEventOf(type, inside));
			}

			for (const handler of Object.values(row)) {
				expect(handler).not.toHaveBeenCalled();
			}
		},
	);

	it('lets the mouse hovering the popup reach the parent', async () => {
		const row = { onMouseOver: vi.fn(), onMouseMove: vi.fn() };
		await openIn(POPUPS[0] as PopupCase, row);
		vi.clearAllMocks();

		await browserUser.hover(screen.getByRole('button', { name: 'Alex Example' }));

		expect(row.onMouseOver).toHaveBeenCalled();
		expect(row.onMouseMove).toHaveBeenCalled();
	});

	it('lets a press in the popup reach a capture handler of the parent', async () => {
		const row = { onClickCapture: vi.fn(), onClick: vi.fn() };
		await openIn(POPUPS[0] as PopupCase, row);
		vi.clearAllMocks();

		await browserUser.click(screen.getByRole('button', { name: 'Alex Example' }));

		expect(row.onClickCapture).toHaveBeenCalled();
		expect(row.onClick).not.toHaveBeenCalled();
	});

	it('keeps a drag that starts in the popup from the parent, and still drops outside', async () => {
		const row = { onDragStart: vi.fn(), onDrag: vi.fn(), onDragEnd: vi.fn() };
		const onDrop = vi.fn();
		render(
			<>
				<div role="presentation" {...row}>
					<Popover
						nativeButton
						side="bottom"
						align="start"
						testId="trigger"
						trigger={<button type="button">Owners</button>}
					>
						<a href="#alex">Alex Example</a>
					</Popover>
				</div>
				<div
					role="presentation"
					data-testid="drop-target"
					style={{ marginTop: 200, height: 80 }}
					onDragOver={(event) => {
						event.preventDefault();
					}}
					onDrop={(event) => {
						event.preventDefault();
						onDrop();
					}}
				/>
			</>,
		);
		await pressTrigger();
		const link = await screen.findByRole('link', { name: 'Alex Example' });
		const onDocumentDragEnd = listenOnDocument('dragend');

		await browserUser.dragAndDrop(link, screen.getByTestId('drop-target'));

		expect(onDrop).toHaveBeenCalledTimes(1);
		expect(onDocumentDragEnd).toHaveBeenCalledTimes(1);
		expect(row.onDragStart).not.toHaveBeenCalled();
		expect(row.onDrag).not.toHaveBeenCalled();
		expect(row.onDragEnd).not.toHaveBeenCalled();
	});

	it('lets a drop on the popup reach the parent', async () => {
		const onDrop = vi.fn();
		await openIn(POPUPS[0] as PopupCase, { onDrop });

		fireEvent.drop(screen.getByRole('button', { name: 'Alex Example' }));

		expect(onDrop).toHaveBeenCalled();
	});
});

describe('popup event boundary in a Dialog', () => {
	// The ones that take the focus. With a tooltip open the Dialog takes the `Esc`, and a submenu
	// closes before its menu does.
	const inner = POPUPS.filter(({ name }) =>
		[
			'Popover',
			'Dropdown',
			'Select',
			'Combobox',
			'Autocomplete',
			'DatePicker',
			'ColorPicker',
		].includes(name),
	);

	it.each(inner)('Esc closes the $name and leaves the Dialog open', async (popupCase) => {
		const onClose = vi.fn();
		await openIn(
			{
				...popupCase,
				ui: (
					<Dialog open onClose={onClose} title="Edit service" testId="outer">
						{popupCase.ui}
					</Dialog>
				),
			},
			{},
		);
		await browserUser.keyboard('{Escape}');

		await waitFor(() => {
			expect(popupCase.popup()).toBeNull();
		});
		expect(onClose).not.toHaveBeenCalled();
		expect(screen.getByTestId('outer')).toBeInTheDocument();
	});

	it.each([
		['Dialog', 0],
		['page', 1],
	])('an arrow key in a Popover reaches document from the %s %i times', async (place, times) => {
		const popover = (
			<Popover
				nativeButton
				side="bottom"
				align="start"
				testId="trigger"
				trigger={<button type="button">Owners</button>}
			>
				<input aria-label="Search owners" />
			</Popover>
		);
		render(
			place === 'Dialog' ? (
				<Dialog open onClose={noop} title="Edit service">
					{popover}
				</Dialog>
			) : (
				popover
			),
		);
		await pressTrigger();
		await waitFor(() => {
			expect(screen.getByRole('textbox', { name: 'Search owners' })).toHaveFocus();
		});
		const onDocument = listenOnDocument('keydown');

		await browserUser.keyboard('{ArrowDown}');

		expect(onDocument).toHaveBeenCalledTimes(times);
	});

	it.each([
		['Dialog', 0],
		['page', 1],
	])(
		'an arrow key in an Autocomplete popup reaches document from the %s %i times',
		async (place, times) => {
			const autocomplete = (
				<Autocomplete
					aria-label="Service"
					testId="trigger"
					items={[...SERVICES]}
					footerAction={{ label: 'New service', onClick: noop }}
				/>
			);
			render(
				place === 'Dialog' ? (
					<Dialog open onClose={noop} title="Edit service">
						{autocomplete}
					</Dialog>
				) : (
					autocomplete
				),
			);
			await pressTrigger();
			const action = await screen.findByRole('button', { name: 'New service' });
			action.focus();
			expect(action).toHaveFocus();
			const onDocument = listenOnDocument('keydown');

			await browserUser.keyboard('{ArrowDown}');

			expect(onDocument).toHaveBeenCalledTimes(times);
		},
	);

	it('a press in a Popover does not reach a handler in the Dialog content', async () => {
		const onClick = vi.fn();
		render(
			<Dialog open onClose={noop} title="Edit service">
				<div role="presentation" onClick={onClick}>
					<Popover
						nativeButton
						side="bottom"
						align="start"
						testId="trigger"
						trigger={<button type="button">Owners</button>}
					>
						<button type="button">Alex Example</button>
					</Popover>
				</div>
			</Dialog>,
		);
		await pressTrigger();
		const name = await screen.findByRole('button', { name: 'Alex Example' });
		onClick.mockClear();

		await browserUser.click(name);

		expect(onClick).not.toHaveBeenCalled();
	});
});
