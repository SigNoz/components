import { act, render, screen, waitFor } from '@testing-library/react';
import { type KeyboardEvent, type ReactNode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { AlertDialog } from '../../alert-dialog/index.js';
import { Dialog } from '../../dialog/index.js';
import { Drawer } from '../../drawer/index.js';
import { Popover } from '../popover.js';
import { usePopoverHandle } from '../use-popover-handle.js';

type FieldProps = {
	/**
	 * Shows the suggestions at the corner of the field instead of at the field.
	 */
	atPoint?: boolean;
	refuses?: boolean;
	isEmpty?: boolean;
	onReason?: (reason: string) => void;
	onKeyDown?: (event: KeyboardEvent) => void;
};

function SuggestedField({
	atPoint = false,
	refuses = false,
	isEmpty = false,
	onReason,
	onKeyDown,
}: FieldProps): JSX.Element {
	const suggestions = usePopoverHandle();

	return (
		<>
			<input
				aria-label="URL"
				onKeyDown={onKeyDown}
				onFocus={(event) => {
					const { left, bottom } = event.currentTarget.getBoundingClientRect();
					suggestions.showAt(atPoint ? { x: left, y: bottom } : event.currentTarget);
				}}
			/>
			<Popover
				side="bottom"
				align="start"
				handle={suggestions}
				initialFocus={false}
				finalFocus={false}
				aria-label="Variables"
				onOpenChange={(_, eventDetails) => {
					onReason?.(eventDetails.reason);
					if (refuses) {
						eventDetails.cancel();
					}
				}}
			>
				{isEmpty ? null : <p>service.name</p>}
			</Popover>
		</>
	);
}

type LayerProps = { onClose: (reason: string) => void; children: ReactNode };

type EditProps = LayerProps & { open: boolean; container: HTMLElement | null };

function EditDialog(props: EditProps): JSX.Element {
	return <Dialog title="Edit link" {...props} />;
}

function EditDrawer(props: EditProps): JSX.Element {
	return <Drawer type="task" title="Edit link" {...props} />;
}

function InDialog({ onClose, children }: LayerProps): JSX.Element {
	return (
		<Dialog open title="Add link" onClose={onClose}>
			{children}
			<button type="button">Elsewhere</button>
		</Dialog>
	);
}

function InAlertDialog({ onClose, children }: LayerProps): JSX.Element {
	return (
		<AlertDialog
			open
			title="Delete link"
			color="danger"
			confirmText="Delete"
			onConfirm={() => {}}
			onCancel={() => onClose('escape-key')}
		>
			{children}
		</AlertDialog>
	);
}

function InDrawer({ onClose, children }: LayerProps): JSX.Element {
	return (
		<Drawer type="task" open title="Add link" onClose={onClose}>
			{children}
		</Drawer>
	);
}

function InInspector({ onClose, children }: LayerProps): JSX.Element {
	return (
		<Drawer type="inspector" open title="Add link" onClose={onClose}>
			{children}
		</Drawer>
	);
}

function BesideInspector({ onClose, children }: LayerProps): JSX.Element {
	return (
		<>
			{children}
			<Drawer type="inspector" open title="Link" onClose={onClose}>
				Body
			</Drawer>
		</>
	);
}

async function openSuggestions(): Promise<HTMLElement> {
	const field = screen.getByRole('textbox', { name: 'URL' });
	// The layer takes the focus as it opens, and would take it back from the field.
	await waitFor(() => expect(document.body).not.toHaveFocus());
	act(() => field.focus());
	await waitFor(() => expect(screen.getByRole('dialog', { name: 'Variables' })).toBeVisible());
	expect(field).toHaveFocus();

	return field;
}

async function waitForSuggestionsClosed(): Promise<void> {
	await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Variables' })).toBeNull());
}

describe('Popover and Escape in the element it hangs from', () => {
	it.each([
		['a Dialog', InDialog],
		['an AlertDialog', InAlertDialog],
		['a task Drawer', InDrawer],
		['an inspector Drawer', InInspector],
	])('closes the popover first and %s on the next press', async (_, Layer) => {
		const onClose = vi.fn();
		const onReason = vi.fn();
		render(
			<Layer onClose={onClose}>
				<SuggestedField onReason={onReason} />
			</Layer>,
		);
		const field = await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(onReason).toHaveBeenCalledExactlyOnceWith('escape-key');
		expect(onClose).not.toHaveBeenCalled();
		expect(field).toHaveFocus();

		await browserUser.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledOnce();
		expect(onClose.mock.calls[0]?.[0]).toBe('escape-key');
	});

	it('closes the popover first when the field is in the page and an inspector Drawer is open', async () => {
		const onClose = vi.fn();
		render(
			<BesideInspector onClose={onClose}>
				<SuggestedField />
			</BesideInspector>,
		);
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(onClose).not.toHaveBeenCalled();
	});

	// The popover hears the key first here, and is closed by the time the drawer does.
	it('closes only the popover when the inspector Drawer opened after it', async () => {
		const onClose = vi.fn();
		function Page({ open }: { open: boolean }): JSX.Element {
			return (
				<>
					<SuggestedField />
					<Drawer type="inspector" open={open} title="Link" onClose={onClose}>
						Body
					</Drawer>
				</>
			);
		}
		const { rerender } = render(<Page open={false} />);
		act(() => screen.getByRole('textbox', { name: 'URL' }).focus());
		await screen.findByRole('dialog', { name: 'Variables' });
		rerender(<Page open />);
		await waitFor(() => expect(screen.getByRole('dialog', { name: 'Link' })).toHaveFocus());
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(onClose).not.toHaveBeenCalled();
	});

	it('goes back a step of a Drawer trail only once the popover is closed', async () => {
		const onCloseCluster = vi.fn();
		const onCloseNode = vi.fn();
		render(
			<Drawer type="inspector" stack="breadcrumb" open title="Cluster" onClose={onCloseCluster}>
				<Drawer type="inspector" stack="breadcrumb" open title="Node" onClose={onCloseNode}>
					<SuggestedField />
				</Drawer>
			</Drawer>,
		);
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(onCloseNode).not.toHaveBeenCalled();

		await browserUser.keyboard('{Escape}');

		expect(onCloseNode).toHaveBeenCalledOnce();
		expect(onCloseCluster).not.toHaveBeenCalled();
	});

	it('closes the popover in a blocking Dialog, which stays', async () => {
		render(
			<Dialog open blocking title="Add link">
				<SuggestedField />
			</Dialog>,
		);
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(screen.getByRole('dialog', { name: 'Add link' })).toBeVisible();
	});

	it('keeps both open when the call site refuses the close', async () => {
		const onClose = vi.fn();
		render(
			<InDialog onClose={onClose}>
				<SuggestedField refuses />
			</InDialog>,
		);
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		expect(screen.getByRole('dialog', { name: 'Variables' })).toBeVisible();
		expect(onClose).not.toHaveBeenCalled();
	});

	it('still hands the key to the field', async () => {
		const onKeyDown = vi.fn();
		render(
			<InDialog onClose={() => {}}>
				<SuggestedField onKeyDown={onKeyDown} />
			</InDialog>,
		);
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		expect(onKeyDown).toHaveBeenCalledOnce();
	});

	it.each([
		['accepts', false],
		['refuses', true],
	])('keeps the key from what is around the Dialog when the popover %s it', async (_, refuses) => {
		const onRowKeyDown = vi.fn();
		const onDocumentKeyDown = vi.fn();
		const onReason = vi.fn();
		const onClose = vi.fn();
		render(
			<div role="presentation" onKeyDown={onRowKeyDown}>
				<InDialog onClose={onClose}>
					<SuggestedField refuses={refuses} onReason={onReason} />
				</InDialog>
			</div>,
		);
		await openSuggestions();
		document.addEventListener('keydown', onDocumentKeyDown);

		try {
			await browserUser.keyboard('{Escape}');
		} finally {
			document.removeEventListener('keydown', onDocumentKeyDown);
		}

		expect(onReason).toHaveBeenCalledExactlyOnceWith('escape-key');
		expect(onRowKeyDown).not.toHaveBeenCalled();
		expect(onDocumentKeyDown).not.toHaveBeenCalled();
		expect(onClose).not.toHaveBeenCalled();
	});

	it('tells finalFocus that the keyboard closed it', async () => {
		const finalFocus = vi.fn(() => false as const);
		function Field(): JSX.Element {
			const suggestions = usePopoverHandle();

			return (
				<>
					<input aria-label="URL" onFocus={(event) => suggestions.showAt(event.currentTarget)} />
					<Popover
						side="bottom"
						align="start"
						handle={suggestions}
						initialFocus={false}
						finalFocus={finalFocus}
						aria-label="Variables"
					>
						<p>service.name</p>
					</Popover>
				</>
			);
		}
		render(
			<InDialog onClose={() => {}}>
				<Field />
			</InDialog>,
		);
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith('keyboard');
	});

	it.each([
		['a Dialog', EditDialog],
		['a Drawer', EditDrawer],
	])('closes %s in front of a popover shown at the region that holds both', async (_, Panel) => {
		const onClose = vi.fn();
		function Region(): JSX.Element {
			const behind = usePopoverHandle();
			const [region, setRegion] = useState<HTMLElement | null>(null);
			const [open, setOpen] = useState(false);

			return (
				<div ref={setRegion}>
					<button type="button" onClick={() => region && behind.showAt(region)}>
						Show
					</button>
					<Popover side="bottom" align="start" handle={behind} aria-label="Behind">
						<button type="button" onClick={() => setOpen(true)}>
							Edit
						</button>
					</Popover>
					<Panel
						container={region}
						open={open}
						onClose={(reason) => {
							onClose(reason);
							setOpen(false);
						}}
					>
						<SuggestedField />
					</Panel>
				</div>
			);
		}
		render(<Region />);
		await browserUser.click(screen.getByRole('button', { name: 'Show' }));
		await browserUser.click(await screen.findByRole('button', { name: 'Edit' }));
		await waitFor(() => expect(screen.getByRole('dialog', { name: 'Edit link' })).toHaveFocus());
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(onClose).not.toHaveBeenCalled();

		await browserUser.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
		expect(screen.getByRole('dialog', { name: 'Behind', hidden: true })).toBeInTheDocument();
	});

	it('closes a popover opened from the popup first, in a Dialog too', async () => {
		const onClose = vi.fn();
		function Suggestions(): JSX.Element {
			const suggestions = usePopoverHandle();

			return (
				<>
					<input aria-label="URL" onFocus={(event) => suggestions.showAt(event.currentTarget)} />
					<Popover
						side="bottom"
						align="start"
						handle={suggestions}
						initialFocus={false}
						finalFocus={false}
						aria-label="Variables"
					>
						<Popover
							nativeButton
							openOnHover
							delay={0}
							initialFocus={false}
							side="right"
							align="start"
							aria-label="Details"
							trigger={<button type="button">service.name</button>}
						>
							<p>The name of the service</p>
						</Popover>
					</Popover>
				</>
			);
		}
		render(
			<InDialog onClose={onClose}>
				<Suggestions />
			</InDialog>,
		);
		await openSuggestions();
		await browserUser.hover(screen.getByRole('button', { name: 'service.name' }));
		await screen.findByRole('dialog', { name: 'Details' });

		await browserUser.keyboard('{Escape}');

		await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull());
		expect(screen.getByRole('dialog', { name: 'Variables' })).toBeVisible();
		expect(onClose).not.toHaveBeenCalled();
	});

	it('closes the Dialog when the focus is elsewhere in it', async () => {
		const onClose = vi.fn();
		render(
			<InDialog onClose={onClose}>
				<SuggestedField refuses />
			</InDialog>,
		);
		await openSuggestions();
		act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());

		await browserUser.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
	});

	it.each<[string, FieldProps]>([
		['is shown at a point', { atPoint: true }],
		['has nothing to show', { isEmpty: true }],
	])('closes the Dialog when the popover %s', async (_, props) => {
		const onClose = vi.fn();
		render(
			<InDialog onClose={onClose}>
				<SuggestedField {...props} />
			</InDialog>,
		);
		await waitFor(() => expect(document.body).not.toHaveFocus());
		act(() => screen.getByRole('textbox', { name: 'URL' }).focus());

		await browserUser.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
	});

	it('closes the popover in front when its field is in the popup of another', async () => {
		render(
			<Popover
				nativeButton
				side="bottom"
				align="start"
				aria-label="Filters"
				trigger={<button type="button">Open</button>}
			>
				<SuggestedField />
			</Popover>,
		);
		await browserUser.click(screen.getByRole('button', { name: 'Open' }));
		await screen.findByRole('dialog', { name: 'Filters' });
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(screen.getByRole('dialog', { name: 'Filters' })).toBeVisible();

		await browserUser.keyboard('{Escape}');

		await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull());
	});

	it('closes the popover in front when it is declared outside the popup its field is in', async () => {
		function FiltersWithSuggestions(): JSX.Element {
			const suggestions = usePopoverHandle();

			return (
				<>
					<Popover
						nativeButton
						side="bottom"
						align="start"
						aria-label="Filters"
						trigger={<button type="button">Open</button>}
					>
						<input aria-label="URL" onFocus={(event) => suggestions.showAt(event.currentTarget)} />
					</Popover>
					<Popover
						side="right"
						align="start"
						handle={suggestions}
						initialFocus={false}
						finalFocus={false}
						aria-label="Variables"
					>
						<p>service.name</p>
					</Popover>
				</>
			);
		}
		render(<FiltersWithSuggestions />);
		await browserUser.click(screen.getByRole('button', { name: 'Open' }));
		await screen.findByRole('dialog', { name: 'Filters' });
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(screen.getByRole('dialog', { name: 'Filters' })).toBeVisible();

		await browserUser.keyboard('{Escape}');

		await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull());
	});

	it('leaves a popover open that holds the Dialog the field is in', async () => {
		function LinksWithDialog(): JSX.Element {
			const [open, setOpen] = useState(false);

			return (
				<Popover
					nativeButton
					side="bottom"
					align="start"
					aria-label="Links"
					trigger={<button type="button">Open</button>}
				>
					<button type="button" onClick={() => setOpen(true)}>
						Add
					</button>
					<Dialog open={open} title="Add link" onClose={() => setOpen(false)}>
						<SuggestedField />
					</Dialog>
				</Popover>
			);
		}
		render(<LinksWithDialog />);
		await browserUser.click(screen.getByRole('button', { name: 'Open' }));
		await browserUser.click(await screen.findByRole('button', { name: 'Add' }));
		await screen.findByRole('dialog', { name: 'Add link' });
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(screen.getByRole('dialog', { name: 'Add link' })).toBeVisible();
		expect(screen.getByRole('dialog', { name: 'Links', hidden: true })).toBeInTheDocument();
	});

	it('leaves a popover open when the one in front is declared next to it, not in its Dialog', async () => {
		function LinksWithDialog(): JSX.Element {
			const [open, setOpen] = useState(false);
			const suggestions = usePopoverHandle();

			return (
				<>
					<Popover
						nativeButton
						side="bottom"
						align="start"
						aria-label="Links"
						trigger={<button type="button">Open</button>}
					>
						<button type="button" onClick={() => setOpen(true)}>
							Add
						</button>
						<Dialog open={open} title="Add link" onClose={() => setOpen(false)}>
							<input
								aria-label="URL"
								onFocus={(event) => suggestions.showAt(event.currentTarget)}
							/>
						</Dialog>
					</Popover>
					<Popover
						side="bottom"
						align="start"
						handle={suggestions}
						initialFocus={false}
						finalFocus={false}
						aria-label="Variables"
					>
						<p>service.name</p>
					</Popover>
				</>
			);
		}
		render(<LinksWithDialog />);
		await browserUser.click(screen.getByRole('button', { name: 'Open' }));
		await browserUser.click(await screen.findByRole('button', { name: 'Add' }));
		await waitFor(() => expect(screen.getByRole('dialog', { name: 'Add link' })).toBeVisible());
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(screen.getByRole('dialog', { name: 'Add link' })).toBeVisible();
		expect(screen.getByRole('dialog', { name: 'Links', hidden: true })).toBeInTheDocument();
	});

	it('closes the popover inside the popup before the one shown at the field', async () => {
		function Suggestions(): JSX.Element {
			const suggestions = usePopoverHandle();

			return (
				<>
					<input aria-label="URL" onFocus={(event) => suggestions.showAt(event.currentTarget)} />
					<Popover
						side="bottom"
						align="start"
						handle={suggestions}
						initialFocus={false}
						finalFocus={false}
						aria-label="Variables"
					>
						<Popover
							nativeButton
							openOnHover
							delay={0}
							initialFocus={false}
							side="right"
							align="start"
							aria-label="Details"
							trigger={<button type="button">service.name</button>}
						>
							<p>The name of the service</p>
						</Popover>
					</Popover>
				</>
			);
		}
		render(<Suggestions />);
		act(() => screen.getByRole('textbox', { name: 'URL' }).focus());
		await browserUser.hover(await screen.findByRole('button', { name: 'service.name' }));
		await screen.findByRole('dialog', { name: 'Details' });

		await browserUser.keyboard('{Escape}');

		await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull());
		expect(screen.getByRole('dialog', { name: 'Variables' })).toBeVisible();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
	});
});

describe('Popover and Escape in a popup that is inside the element it hangs from', () => {
	function Row({ children }: { children?: ReactNode }): JSX.Element {
		const details = usePopoverHandle();
		const [row, setRow] = useState<HTMLElement | null>(null);

		return (
			<div ref={setRow}>
				<button type="button" onClick={() => row && details.showAt(row)}>
					Show
				</button>
				<Popover side="bottom" align="start" handle={details} container={row} aria-label="Details">
					<button type="button">Copy</button>
					{children}
				</Popover>
			</div>
		);
	}

	async function openDetails(): Promise<void> {
		await browserUser.click(await screen.findByRole('button', { name: 'Show' }));
		await waitFor(() => expect(screen.getByRole('button', { name: 'Copy' })).toHaveFocus());
	}

	async function waitForDetailsClosed(): Promise<void> {
		await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull());
	}

	it('closes the popover', async () => {
		render(<Row />);
		await openDetails();

		await browserUser.keyboard('{Escape}');

		await waitForDetailsClosed();
	});

	it('closes the popover and then the Dialog around it', async () => {
		const onClose = vi.fn();
		render(
			<InDialog onClose={onClose}>
				<Row />
			</InDialog>,
		);
		await openDetails();

		await browserUser.keyboard('{Escape}');

		await waitForDetailsClosed();
		expect(onClose).not.toHaveBeenCalled();

		await browserUser.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
	});

	it('closes a popover shown at a field of the popup first', async () => {
		render(
			<Row>
				<SuggestedField />
			</Row>,
		);
		await openDetails();
		await openSuggestions();

		await browserUser.keyboard('{Escape}');

		await waitForSuggestionsClosed();
		expect(screen.getByRole('dialog', { name: 'Details' })).toBeVisible();

		await browserUser.keyboard('{Escape}');

		await waitForDetailsClosed();
	});

	it('closes a popover opened from the popup first', async () => {
		function Zones(): JSX.Element {
			const [host, setHost] = useState<HTMLElement | null>(null);

			return (
				<div ref={setHost}>
					<Popover
						nativeButton
						side="right"
						align="start"
						container={host}
						aria-label="Zones"
						trigger={<button type="button">Zone</button>}
					>
						<button type="button">UTC</button>
					</Popover>
				</div>
			);
		}
		render(
			<Row>
				<Zones />
			</Row>,
		);
		await openDetails();
		await browserUser.click(screen.getByRole('button', { name: 'Zone' }));
		await waitFor(() => expect(screen.getByRole('button', { name: 'UTC' })).toHaveFocus());

		await browserUser.keyboard('{Escape}');

		await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Zones' })).toBeNull());
		expect(screen.getByRole('dialog', { name: 'Details' })).toBeVisible();

		await browserUser.keyboard('{Escape}');

		await waitForDetailsClosed();
	});
});
