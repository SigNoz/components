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
	/**
	 * Returns the focus to the field through a ref.
	 */
	returnsToField?: boolean;
	/**
	 * Declares the popover before its field, not after it.
	 */
	isFirst?: boolean;
	children?: ReactNode;
};

function TimeRange({
	onClose,
	defaultIsOpen = false,
	closes = true,
	asGetter = false,
	focus = { initialFocus: false, finalFocus: false },
	returnsToField = false,
	isFirst = true,
	children = <button type="button">Last hour</button>,
}: TimeRangeProps): JSX.Element {
	const [isOpen, setIsOpen] = useState(defaultIsOpen);
	const field = useRef<HTMLDivElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const anchor: PopoverAnchorType = asGetter ? () => field.current : field;

	const popover = (
		<Popover
			aria-label="Time ranges"
			open={isOpen}
			anchor={anchor}
			side="bottom"
			align="start"
			{...focus}
			{...(returnsToField && { finalFocus: input })}
			onClose={(reason) => {
				onClose?.(reason);
				if (closes) {
					setIsOpen(false);
				}
			}}
		>
			{children}
		</Popover>
	);

	return (
		<>
			<button type="button">Before</button>
			{isFirst && popover}
			<div ref={field} style={{ display: 'inline-block', marginInlineStart: 40 }}>
				<input ref={input} aria-label="Time range" onFocus={() => setIsOpen(true)} />
				<span>Icon</span>
			</div>
			{!isFirst && popover}
			<button type="button">After</button>
			<div style={{ marginBlockStart: 200 }}>
				<button type="button">Elsewhere</button>
			</div>
		</>
	);
}

/**
 * A search that refuses every close request: only a pick, or `Enter` in the field, closes it.
 */
function Search({
	onClose,
	finalFocus,
	autoFocus = false,
	children,
}: {
	onClose: (reason: PopoverCloseReasonType) => void;
	finalFocus?: ComponentProps<typeof Popover>['finalFocus'];
	/**
	 * Focuses the field as it mounts, so the popover opens from it.
	 */
	autoFocus?: boolean;
	/**
	 * Between the field and the button that follows it.
	 */
	children?: ReactNode;
}): JSX.Element {
	const [isOpen, setIsOpen] = useState(true);
	const field = useRef<HTMLInputElement>(null);
	const run = useRef<HTMLButtonElement>(null);

	return (
		<>
			<input
				ref={field}
				autoFocus={autoFocus}
				type="search"
				aria-label="Search"
				defaultValue="cart"
				onKeyDown={(event) => {
					if (event.key === 'Enter') {
						setIsOpen(false);
					}
				}}
			/>
			{children}
			<button ref={run} type="button">
				Run
			</button>
			<div style={{ marginBlockStart: 200 }}>
				<button type="button">Elsewhere</button>
			</div>
			<Popover
				aria-label="Time ranges"
				open={isOpen}
				anchor={field}
				side="bottom"
				align="start"
				finalFocus={finalFocus ?? run}
				onClose={onClose}
			>
				<button type="button" tabIndex={-1} onClick={() => run.current?.focus()}>
					Go to Run
				</button>
				<button type="button" onClick={() => setIsOpen(false)}>
					Pick
				</button>
			</Popover>
		</>
	);
}

/**
 * A closed popover next to a field that never opens it.
 */
function PlainField({
	onClose,
}: {
	onClose: (reason: PopoverCloseReasonType) => void;
}): JSX.Element {
	const field = useRef<HTMLInputElement>(null);

	return (
		<>
			<input ref={field} aria-label="Time range" />
			<Popover
				aria-label="Time ranges"
				open={false}
				anchor={field}
				side="bottom"
				align="start"
				initialFocus={false}
				finalFocus={false}
				onClose={onClose}
			>
				<p>Last hour</p>
			</Popover>
		</>
	);
}

function popup(): HTMLElement | null {
	return screen.queryByRole('dialog', { name: 'Time ranges' });
}

async function waitForOpen(): Promise<void> {
	await waitFor(() => expect(popup()).toBeVisible());
}

// Past the task a focus move is judged in, and the exit of the popup.
async function settle(): Promise<void> {
	await act(async () => {
		await new Promise((resolve) => {
			setTimeout(resolve, 100);
		});
	});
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

	it.each([
		['before', true, true],
		['after', false, true],
		['before', true, false],
		['after', false, false],
	])(
		'moves on to what follows the field when Tab leaves the popup, declared %s it, closes: %#',
		async (_, isFirst, closes) => {
			const onClose = vi.fn();
			render(<TimeRange onClose={onClose} isFirst={isFirst} closes={closes} />);
			await openFromField();
			act(() => screen.getByRole('button', { name: 'Last hour' }).focus());

			await browserUser.tab();

			await waitFor(() => expect(onClose).toHaveBeenCalledExactlyOnceWith('focus-out'));
			await waitFor(() => expect(popup() === null).toBe(closes));
			await settle();
			expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
		},
	);

	it('stays in the Dialog around it when Tab leaves the popup', async () => {
		render(
			<Dialog open title="Panel" onClose={() => {}}>
				<div>
					<TimeRange />
				</div>
			</Dialog>,
		);
		await waitFor(() => expect(document.body).not.toHaveFocus());
		act(() => screen.getByRole('textbox', { name: 'Time range' }).focus());
		await waitForOpen();
		act(() => screen.getByRole('button', { name: 'Last hour' }).focus());

		await browserUser.tab();

		await waitFor(() => expect(popup()).toBeNull());
		await settle();
		expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it.each([
		['before', true],
		['after', false],
	])('goes back to the field on Shift+Tab, declared %s it', async (_, isFirst) => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} isFirst={isFirst} />);
		const field = await openFromField();
		act(() => screen.getByRole('button', { name: 'Last hour' }).focus());

		await browserUser.tab({ shift: true });
		await settle();

		expect(field).toHaveFocus();
		expect(onClose).not.toHaveBeenCalled();
		expect(popup()).toBeVisible();
	});

	it('starts over from the top of the page when nothing follows the field', async () => {
		function Last(): JSX.Element {
			const [isOpen, setIsOpen] = useState(true);
			const field = useRef<HTMLInputElement>(null);

			return (
				<>
					<button type="button">First</button>
					<Popover
						aria-label="Time ranges"
						open={isOpen}
						anchor={field}
						side="bottom"
						align="start"
						finalFocus={false}
						onClose={() => setIsOpen(false)}
					>
						<button type="button">Last hour</button>
					</Popover>
					<input ref={field} aria-label="Time range" />
				</>
			);
		}
		render(<Last />);
		await waitFor(() => expect(screen.getByRole('button', { name: 'Last hour' })).toHaveFocus());

		await browserUser.tab();

		await waitFor(() => expect(popup()).toBeNull());
		await settle();
		expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
	});

	it('does not pull the focus back to `finalFocus` after it left', async () => {
		render(<TimeRange returnsToField />);
		await openFromField();
		act(() => screen.getByRole('button', { name: 'Last hour' }).focus());
		await browserUser.keyboard('a');

		act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());

		await waitFor(() => expect(popup()).toBeNull());
		await settle();
		expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
	});

	it.each([
		['a focus that left', () => act(() => screen.getByRole('button', { name: 'Run' }).focus())],
		['Tab', () => browserUser.tab()],
	])('returns the focus to `finalFocus` on a pick, after %s was refused', async (_, leave) => {
		const onClose = vi.fn();
		render(<Search onClose={onClose} />);
		const option = await screen.findByRole('button', { name: 'Pick' });
		await waitFor(() => expect(option).toHaveFocus());
		await leave();
		await waitFor(() => expect(onClose).toHaveBeenCalledExactlyOnceWith('focus-out'));
		act(() => option.focus());

		await browserUser.keyboard('{Enter}');

		await waitFor(() => expect(popup()).toBeNull());
		await waitFor(() => expect(screen.getByRole('button', { name: 'Run' })).toHaveFocus());
	});

	it('returns the focus to `finalFocus` when the field closes it, after a focus that left was refused', async () => {
		const onClose = vi.fn();
		render(<Search onClose={onClose} />);
		await waitFor(() => expect(screen.getByRole('button', { name: 'Pick' })).toHaveFocus());
		await browserUser.keyboard('a');
		act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
		await waitFor(() => expect(onClose).toHaveBeenCalledExactlyOnceWith('focus-out'));
		act(() => screen.getByRole('searchbox', { name: 'Search' }).focus());

		await browserUser.keyboard('{Enter}');

		await waitFor(() => expect(popup()).toBeNull());
		await waitFor(() => expect(screen.getByRole('button', { name: 'Run' })).toHaveFocus());
	});

	it('forgets how a refused press asked, once the focus is back in the field', async () => {
		const finalFocus = vi.fn(() => false);
		const onClose = vi.fn();
		render(<Search onClose={onClose} finalFocus={finalFocus} />);
		await waitFor(() => expect(screen.getByRole('button', { name: 'Pick' })).toHaveFocus());
		await browserUser.click(screen.getByRole('button', { name: 'Elsewhere' }));
		expect(onClose).toHaveBeenCalledExactlyOnceWith('outside-press');
		act(() => screen.getByRole('searchbox', { name: 'Search' }).focus());

		await browserUser.keyboard('{Enter}');

		await waitFor(() => expect(finalFocus).toHaveBeenCalledOnce());
		expect(finalFocus).not.toHaveBeenCalledWith('mouse');
	});

	it.each([
		['a ref', true],
		['its default', false],
	])(
		'does not pull the focus back after Tab, with `finalFocus` as %s',
		async (_, returnsToField) => {
			render(<TimeRange returnsToField={returnsToField} focus={{ initialFocus: false }} />);
			await openFromField();
			act(() => screen.getByRole('button', { name: 'Last hour' }).focus());

			await browserUser.tab();

			await waitFor(() => expect(popup()).toBeNull());
			await settle();
			expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
		},
	);

	it.each([
		['stops at an editor', undefined, 'textbox', 'Query'],
		['skips an editor taken out of the tab order', -1, 'button', 'Run'],
	])('%s that follows the field when Tab leaves the popup', async (_, tabIndex, role, name) => {
		render(
			<Search onClose={() => {}}>
				<div
					contentEditable
					suppressContentEditableWarning
					role="textbox"
					aria-label="Query"
					tabIndex={tabIndex}
				>
					service.name
				</div>
			</Search>,
		);
		await waitFor(() => expect(screen.getByRole('button', { name: 'Pick' })).toHaveFocus());

		await browserUser.tab();
		await settle();

		expect(screen.getByRole(role, { name })).toHaveFocus();
	});

	it('asks to close when a click inside the popup moves the focus out', async () => {
		const onClose = vi.fn();
		render(<Search onClose={onClose} />);

		await browserUser.click(await screen.findByRole('button', { name: 'Go to Run' }));

		await waitFor(() => expect(onClose).toHaveBeenCalledExactlyOnceWith('focus-out'));
		expect(screen.getByRole('button', { name: 'Run' })).toHaveFocus();
	});

	it('keeps the text of a search field when Escape closes it', async () => {
		const onClose = vi.fn();
		render(<Search onClose={onClose} />);
		await waitFor(() => expect(screen.getByRole('button', { name: 'Pick' })).toHaveFocus());
		const field = screen.getByRole('searchbox', { name: 'Search' });
		act(() => field.focus());

		await browserUser.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
		expect(field).toHaveValue('cart');
	});

	it('asks to close on Escape anywhere on the page', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} />);
		await openFromField();
		act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());

		await browserUser.keyboard('{Escape}');

		expect(onClose).toHaveBeenCalledExactlyOnceWith('escape-key');
	});

	it.each([
		['keyboard', 'Escape'],
		['mouse', 'a press outside'],
	])('tells `finalFocus` it was the %s on %s', async (type) => {
		const finalFocus = vi.fn(() => false);
		render(<TimeRange focus={{ initialFocus: false, finalFocus }} />);
		await openFromField();

		if (type === 'keyboard') {
			await browserUser.keyboard('{Escape}');
		} else {
			await browserUser.click(screen.getByRole('button', { name: 'Elsewhere' }));
		}

		await waitFor(() => expect(popup()).toBeNull());
		await waitFor(() => expect(finalFocus).toHaveBeenCalledExactlyOnceWith(type));
	});

	it('asks for nothing when a drag that selects the text of the field ends outside', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} />);
		const field = await openFromField();

		await browserUser.dragAndDrop(field, screen.getByRole('button', { name: 'Elsewhere' }));
		await settle();

		expect(onClose).not.toHaveBeenCalled();
		expect(popup()).toBeVisible();

		act(() => screen.getByRole('button', { name: 'Elsewhere' }).focus());
		await browserUser.keyboard('{Enter}');
		expect(onClose).toHaveBeenCalledExactlyOnceWith('outside-press');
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
		await settle();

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

	it('asks for nothing while a ForceOpenProvider holds a closed one open', async () => {
		const onClose = vi.fn();
		render(
			<ForceOpenProvider>
				<TimeRange onClose={onClose} />
			</ForceOpenProvider>,
		);
		await waitForOpen();

		await browserUser.keyboard('{Escape}');
		await browserUser.click(screen.getByRole('button', { name: 'Elsewhere' }));
		await settle();

		expect(onClose).not.toHaveBeenCalled();
	});

	it.each([
		['`finalFocus`', undefined, 'button', 'Run'],
		['the element it opened from', true, 'searchbox', 'Search'],
	])(
		'returns the focus to %s on a pick, after a press outside was refused',
		async (_, finalFocus, role, name) => {
			const onClose = vi.fn();
			render(<Search onClose={onClose} finalFocus={finalFocus} autoFocus />);
			const option = await screen.findByRole('button', { name: 'Pick' });
			await waitFor(() => expect(option).toHaveFocus());
			await browserUser.click(screen.getByRole('button', { name: 'Elsewhere' }));
			expect(onClose).toHaveBeenCalledExactlyOnceWith('outside-press');

			await browserUser.click(option);

			await waitFor(() => expect(popup()).toBeNull());
			await waitFor(() => expect(screen.getByRole(role, { name })).toHaveFocus());
		},
	);

	it('returns the focus to `finalFocus` on a pick, after a press on the field took it', async () => {
		render(<Search onClose={() => {}} />);
		const option = await screen.findByRole('button', { name: 'Pick' });
		await waitFor(() => expect(option).toHaveFocus());
		await browserUser.click(screen.getByRole('searchbox', { name: 'Search' }));

		await browserUser.click(option);

		await waitFor(() => expect(popup()).toBeNull());
		await waitFor(() => expect(screen.getByRole('button', { name: 'Run' })).toHaveFocus());
	});

	it('leaves the focus alone with `finalFocus` as false, after a press outside was refused', async () => {
		const onFocus = vi.fn();
		render(<Search onClose={() => {}} finalFocus={false} />);
		const option = await screen.findByRole('button', { name: 'Pick' });
		await waitFor(() => expect(option).toHaveFocus());
		await browserUser.click(screen.getByRole('button', { name: 'Elsewhere' }));
		await browserUser.click(option);
		screen.getByRole('button', { name: 'Run' }).addEventListener('focus', onFocus);
		screen.getByRole('searchbox', { name: 'Search' }).addEventListener('focus', onFocus);

		await waitFor(() => expect(popup()).toBeNull());
		await settle();

		expect(onFocus).not.toHaveBeenCalled();
	});

	it.each([
		['before', true],
		['after', false],
	])(
		'focuses nothing on the way back to the field on Shift+Tab, declared %s it',
		async (_, isFirst) => {
			render(<TimeRange isFirst={isFirst} />);
			const field = await openFromField();
			act(() => screen.getByRole('button', { name: 'Last hour' }).focus());
			const focused: EventTarget[] = [];
			const remember = (event: FocusEvent): void => {
				if (event.target instanceof Element && event.target.matches('button, input')) {
					focused.push(event.target);
				}
			};
			document.addEventListener('focusin', remember);

			await browserUser.tab({ shift: true });
			await settle();
			document.removeEventListener('focusin', remember);

			expect(focused).toEqual([field]);
		},
	);

	it('asks to close when a shortcut moves the focus out, after a press opened it', async () => {
		const onClose = vi.fn();
		render(<TimeRange onClose={onClose} focus={{}} />);
		await openFromField();
		await waitFor(() => expect(screen.getByRole('button', { name: 'Last hour' })).toHaveFocus());
		const openPalette = (event: KeyboardEvent): void => {
			if (event.ctrlKey && event.key === 'k') {
				event.preventDefault();
				screen.getByRole('button', { name: 'Elsewhere' }).focus();
			}
		};
		document.addEventListener('keydown', openPalette);

		await browserUser.keyboard('{Control>}k{/Control}');
		document.removeEventListener('keydown', openPalette);

		await waitFor(() => expect(onClose).toHaveBeenCalledExactlyOnceWith('focus-out'));
	});

	it('tells `finalFocus` it was a touch on a tap outside, and the mouse on a click after it', async () => {
		const finalFocus = vi.fn(() => false);
		render(<TimeRange focus={{ initialFocus: false, finalFocus }} />);
		await openFromField();
		const outside = screen.getByRole('button', { name: 'Elsewhere' });

		act(() => {
			for (const type of ['pointerdown', 'pointerup']) {
				outside.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', bubbles: true }));
			}
			// The mouse events a browser sends after a tap name no pointer.
			for (const type of ['mousedown', 'mouseup', 'click']) {
				outside.dispatchEvent(new MouseEvent(type, { bubbles: true, detail: 1 }));
			}
		});

		await waitFor(() => expect(popup()).toBeNull());
		await waitFor(() => expect(finalFocus).toHaveBeenCalledExactlyOnceWith('touch'));

		// A field that kept the focus gets no new focus event.
		act(() => screen.getByRole('button', { name: 'Before' }).focus());
		await openFromField();
		await browserUser.click(outside);

		await waitFor(() => expect(finalFocus).toHaveBeenCalledTimes(2));
		expect(finalFocus).toHaveBeenLastCalledWith('mouse');
	});

	it('leaves Escape to the Dialog while a ForceOpenProvider holds a closed one open', async () => {
		const onClose = vi.fn();
		const onCloseDialog = vi.fn();
		render(
			<ForceOpenProvider>
				<Dialog open title="Panel" onClose={onCloseDialog}>
					<PlainField onClose={onClose} />
				</Dialog>
			</ForceOpenProvider>,
		);
		await waitForOpen();
		await waitFor(() => expect(document.body).not.toHaveFocus());
		act(() => screen.getByRole('textbox', { name: 'Time range' }).focus());

		await browserUser.keyboard('{Escape}');

		expect(onCloseDialog).toHaveBeenCalledExactlyOnceWith('escape-key');
		expect(onClose).not.toHaveBeenCalled();
	});
});
