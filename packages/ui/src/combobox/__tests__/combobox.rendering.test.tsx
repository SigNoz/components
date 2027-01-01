import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page } from 'vitest/browser';
import { Dialog } from '../../dialog/index.js';
import { Popover } from '../../popover/index.js';
import { Combobox } from '../index.js';
import type { ComboboxItemType, ComboboxOptionItemType, ComboboxProps } from '../types.js';
import { FRAMEWORKS, findCutChip, openCombobox } from './combobox.test-utils.js';

describe('Combobox rendering', () => {
	it('names the trigger with the placeholder when nothing else names it', () => {
		render(
			<Combobox
				searchInputProps={{ placeholder: 'Search' }}
				items={FRAMEWORKS}
				placeholder="Select a framework"
			/>,
		);

		expect(screen.getByRole('combobox', { name: 'Select a framework' })).toBeInTheDocument();
	});

	it.each([false, true])(
		'is named by a label that points at its id, and so is its popup (multiple: %s)',
		async (multiple) => {
			render(
				<>
					<label htmlFor="framework">Framework</label>
					<Combobox
						id="framework"
						searchInputProps={{ placeholder: 'Search' }}
						items={FRAMEWORKS}
						placeholder="Select a framework"
						multiple={multiple}
					/>
				</>,
			);

			expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveAttribute(
				'id',
				'framework',
			);

			await openCombobox();

			expect(screen.getByRole('dialog')).toHaveAccessibleName('Framework');
		},
	);

	it('focuses a multiple trigger when its label is clicked', async () => {
		render(
			<>
				<label htmlFor="framework">Framework</label>
				<Combobox
					id="framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
					placeholder="Select a framework"
					multiple
				/>
			</>,
		);

		await userEvent.click(screen.getByText('Framework'));

		expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveFocus();
	});

	it('keeps an aria-label over a label that points at its id', () => {
		render(
			<>
				<label htmlFor="framework">Framework</label>
				<Combobox
					id="framework"
					aria-label="UI framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
					placeholder="Select a framework"
				/>
			</>,
		);

		expect(screen.getByRole('combobox', { name: 'UI framework' })).toBeInTheDocument();
	});

	it('forwards id, aria-* and data-* to the trigger', () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				id="framework"
				aria-label="Framework"
				aria-describedby="hint"
				aria-invalid
				data-track="framework-select"
				items={FRAMEWORKS}
				testId="cb"
			/>,
		);
		const trigger = screen.getByTestId('cb');

		expect(trigger).toHaveAttribute('id', 'framework');
		expect(trigger).toHaveAttribute('aria-describedby', 'hint');
		expect(trigger).toHaveAttribute('aria-invalid', 'true');
		expect(trigger).toHaveAttribute('data-track', 'framework-select');
		expect(trigger).toHaveAttribute('data-slot', 'combobox-trigger');
		expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
	});

	it('writes width and maxWidth as custom properties on the root', () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				width={240}
				maxWidth="50%"
			/>,
		);
		const root = document.querySelector<HTMLElement>('[data-slot="combobox"]');

		expect(root?.style.getPropertyValue('--combobox-internal-width')).toBe('240px');
		expect(root?.style.getPropertyValue('--combobox-internal-max-width')).toBe('50%');
	});

	it('writes contentMaxWidth and contentMaxHeight on the popup', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				contentMaxWidth={280}
				contentMaxHeight="10rem"
			/>,
		);
		await openCombobox();
		const popup = document.querySelector<HTMLElement>('[data-slot="combobox-popup"]');

		expect(popup?.style.getPropertyValue('--combobox-internal-max-inline-size')).toBe('280px');
		expect(popup?.style.getPropertyValue('--combobox-internal-max-block-size')).toBe('10rem');
	});

	it('makes the popup at least as wide as the trigger', async () => {
		render(
			<div style={{ width: 400 }}>
				<Combobox
					placeholder="Select a framework..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Framework"
					items={FRAMEWORKS}
				/>
			</div>,
		);
		await openCombobox();
		const trigger = screen.getByRole('combobox', { name: 'Framework' });
		const popup = document.querySelector('[data-slot="combobox-popup"]') as HTMLElement;

		expect(popup.getBoundingClientRect().width).toBeCloseTo(
			trigger.getBoundingClientRect().width,
			0,
		);
	});

	it('marks the root with its state', () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				aria-label="Framework"
				items={FRAMEWORKS}
				loading
				disabled
				disabledTooltip={undefined}
			/>,
		);
		const root = document.querySelector('[data-slot="combobox"]');

		expect(root).toHaveAttribute('data-multiple');
		expect(root).toHaveAttribute('data-loading');
		expect(root).toHaveAttribute('data-disabled');
	});

	it('marks the edge of the rows that is clipping something, from the first open', async () => {
		render(
			<Combobox
				placeholder="Select a host..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				contentMaxHeight={120}
				items={Array.from({ length: 30 }, (_, index) => ({
					type: 'item' as const,
					value: `host-${index}`,
					label: `host-${index}`,
				}))}
			/>,
		);
		await openCombobox();
		const viewport = document.querySelector('[data-slot="combobox-viewport"]');

		await waitFor(() => {
			expect(viewport).toHaveAttribute('data-scroll-end');
		});
		expect(viewport).not.toHaveAttribute('data-scroll-start');
	});

	it('names the search row after its placeholder', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search frameworks' }}
				aria-label="Framework"
				items={FRAMEWORKS}
			/>,
		);
		await userEvent.click(screen.getByRole('combobox', { name: 'Framework' }));

		expect(await screen.findByRole('combobox', { name: 'Search frameworks' })).toHaveAttribute(
			'placeholder',
			'Search frameworks',
		);
	});

	it('names every row from testId, and lets a row name itself', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[
					{ type: 'item', value: 'react', label: 'React' },
					{ type: 'item', value: 'vue', label: 'Vue', testId: 'my-vue' },
				]}
				testId="cb"
			/>,
		);
		await openCombobox();

		expect(screen.getByTestId('cb-item-react')).toHaveAttribute('data-kind', 'item');
		expect(screen.getByTestId('my-vue')).toBeInTheDocument();
		expect(screen.getByTestId('cb-search')).toBeInTheDocument();
	});

	it('renders prefix and suffix around the label', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[
					{
						type: 'item',
						value: 'react',
						label: 'React',
						prefix: <span>P</span>,
						suffix: <span>S</span>,
					},
				]}
				testId="cb"
			/>,
		);
		await openCombobox();

		expect(screen.getByTestId('cb-item-react-prefix')).toHaveTextContent('P');
		expect(screen.getByTestId('cb-item-react-suffix')).toHaveTextContent('S');
	});
});

type ComboboxMultipleProps = Extract<ComboboxProps, { multiple: true }>;

describe('Combobox chip tooltips', () => {
	const LONG_LABEL = 'checkout-worker-production-with-a-long-name';
	const SERVICES: ComboboxItemType[] = [
		{ type: 'item', value: 'checkout', label: LONG_LABEL },
		{ type: 'item', value: 'cart', label: 'cart' },
		...Array.from({ length: 7 }, (_, index): ComboboxItemType => {
			const name = `billing-${index + 1}`;

			return { type: 'item', value: name, label: name };
		}),
	];

	function renderServices(count: number, props?: Partial<ComboboxMultipleProps>): void {
		const merged = {
			multiple: true,
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search' },
			'aria-label': 'Services',
			items: SERVICES,
			defaultValue: SERVICES.slice(0, count).map((item) => item.value),
			testId: 'cb',
			...props,
		} as ComboboxMultipleProps;

		render(<Combobox {...merged} />);
	}

	const REASON = 'Pick a project first';

	function manyServices(count: number, prefix = 'service'): ComboboxOptionItemType[] {
		return Array.from({ length: count }, (_, index) => {
			const name = `${prefix}-${index + 1}`;

			return { type: 'item', value: name, label: name };
		});
	}

	async function hoverOverflow(): Promise<HTMLElement[]> {
		await userEvent.hover(screen.getByTestId('cb-chip-overflow'));
		const tooltip = await screen.findByRole('tooltip');

		return [...tooltip.querySelectorAll<HTMLElement>('[data-slot="combobox-chip-overflow-item"]')];
	}

	it('shows the full label of a cut chip on hover', async () => {
		renderServices(1);

		await userEvent.hover(await findCutChip('cb-chip-checkout'));

		expect((await screen.findByRole('tooltip')).textContent).toBe(LONG_LABEL);
	});

	it('has no tooltip on a chip that fits', async () => {
		// One pointer, so the first chip gets the leave event.
		const user = userEvent.setup();
		renderServices(2);

		await user.hover(await findCutChip('cb-chip-checkout'));
		await screen.findByRole('tooltip');
		await user.hover(screen.getByTestId('cb-chip-cart'));

		await waitFor(() => {
			expect(screen.queryByRole('tooltip')).toBeNull();
		});
		expect(screen.getByTestId('cb-chip-cart')).not.toHaveAttribute('aria-describedby');
	});

	it('names every hidden value on its own line, up to six', async () => {
		renderServices(7, { maxDisplayedPills: 1 });

		const lines = await hoverOverflow();

		expect(lines.map((line) => line.textContent)).toEqual([
			'cart',
			'billing-1',
			'billing-2',
			'billing-3',
			'billing-4',
			'billing-5',
		]);
		expect(new Set(lines.map((line) => line.getBoundingClientRect().top)).size).toBe(6);
	});

	it('names five hidden values and counts the rest past six', async () => {
		renderServices(8, { maxDisplayedPills: 1 });

		const lines = await hoverOverflow();

		expect(lines.map((line) => line.textContent)).toEqual([
			'cart',
			'billing-1',
			'billing-2',
			'billing-3',
			'billing-4',
			'and 2 more',
		]);
	});

	it('tells a screen reader how many values the overflow chip stands for', () => {
		renderServices(8, { maxDisplayedPills: 1 });

		expect(screen.getByLabelText('7 more selected')).toHaveTextContent('+7');
	});

	it.each<[string, Partial<ComboboxMultipleProps>]>([
		['disabled', { disabled: true, disabledTooltip: 'Pick a project first' }],
		['readOnly', { readOnly: true, readOnlyTooltip: 'Pick a project first' }],
	])(
		'shows the reason of a %s combobox, then the hidden names, on hover and on focus',
		async (_name, state) => {
			const user = userEvent.setup();
			renderServices(4, { ...state, maxDisplayedPills: 1 });
			const expected = 'Pick a project firstcartbilling-1billing-2';

			await user.hover(screen.getByTestId('cb-chip-overflow'));
			expect((await screen.findByRole('tooltip')).textContent).toBe(expected);

			await user.unhover(screen.getByRole('combobox', { name: 'Services' }));
			await waitFor(() => {
				expect(screen.queryByRole('tooltip')).toBeNull();
			});

			await user.tab();
			expect((await screen.findByRole('tooltip')).textContent).toBe(expected);
		},
	);

	it.each<[string, string, Partial<ComboboxMultipleProps>]>([
		['disabled, with a reason', REASON, { disabled: true, disabledTooltip: REASON }],
		['disabled, with no reason', '', { disabled: true, disabledTooltip: undefined }],
		['readOnly, with a reason', REASON, { readOnly: true, readOnlyTooltip: REASON }],
		['readOnly, with no reason', '', { readOnly: true, readOnlyTooltip: undefined }],
	])('names every hidden value on hover and on focus: %s', async (_name, reason, state) => {
		const user = userEvent.setup();
		const items = manyServices(10);
		renderServices(0, {
			...state,
			items,
			defaultValue: items.map((item) => item.value),
			maxDisplayedPills: 1,
		});
		const expected = `${reason}${items
			.slice(1)
			.map((item) => item.value)
			.join('')}`;

		await user.hover(screen.getByTestId('cb-chip-overflow'));
		expect((await screen.findByRole('tooltip')).textContent).toBe(expected);

		await user.unhover(screen.getByRole('combobox', { name: 'Services' }));
		await waitFor(() => {
			expect(screen.queryByRole('tooltip')).toBeNull();
		});

		await user.tab();
		expect((await screen.findByRole('tooltip')).textContent).toBe(expected);
	});

	it.each([
		['short', 40, 'service'],
		['long', 40, 'checkout-worker-production-us-east'],
		['more than fit', 400, 'checkout-worker-production-us-east'],
	])('keeps a list of hidden names inside the screen: %s', async (_name, count, prefix) => {
		await page.viewport(1280, 720);
		onTestFinished(() => page.viewport(414, 896));
		const items = manyServices(count, prefix);
		renderServices(0, {
			items,
			defaultValue: items.map((item) => item.value),
			maxDisplayedPills: 0,
			readOnly: true,
			readOnlyTooltip: undefined,
		});

		const lines = await hoverOverflow();
		const tooltip = screen.getByRole('tooltip');
		const box = tooltip.getBoundingClientRect();

		expect(lines).toHaveLength(count);
		expect(box.top).toBeGreaterThanOrEqual(0);
		expect(box.left).toBeGreaterThanOrEqual(0);
		expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
		expect(box.right).toBeLessThanOrEqual(window.innerWidth);

		// What does not fit is reached by scrolling, and a list that fits has nothing cut.
		tooltip.scrollTop = tooltip.scrollHeight;
		expect(lines.at(-1)?.getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom);
		expect(tooltip.scrollTop > 0).toBe(count === 400);
	});

	it('shows only the reason on a cut chip of a disabled combobox', async () => {
		renderServices(1, { disabled: true, disabledTooltip: 'Pick a project first' });

		await userEvent.hover(screen.getByTestId('cb-chip-checkout'));

		expect((await screen.findByRole('tooltip')).textContent).toBe('Pick a project first');
	});

	function longServices(count: number): ComboboxItemType[] {
		return Array.from({ length: count }, (_, index): ComboboxItemType => {
			const name = `${index}_${'checkout_worker_'.repeat(5)}`;

			return { type: 'item', value: name, label: name };
		});
	}

	// WebKit clamps through the list where Chromium does not, so this reads the clamp itself.
	it.each<[string, Partial<ComboboxMultipleProps>]>([
		['no reason', {}],
		['a disabled reason', { disabled: true, disabledTooltip: 'Pick a project first' }],
		['a read-only reason', { readOnly: true, readOnlyTooltip: 'Pick a project first' }],
	])('does not clamp the hidden names with %s', async (_name, state) => {
		renderServices(4, { ...state, maxDisplayedPills: 1 });

		await hoverOverflow();

		expect(getComputedStyle(screen.getByRole('tooltip')).webkitLineClamp).toBe('none');
	});

	it('keeps the clamp on a tooltip that names no hidden value', async () => {
		renderServices(1);

		await userEvent.hover(await findCutChip('cb-chip-checkout'));

		expect(getComputedStyle(await screen.findByRole('tooltip')).webkitLineClamp).toBe('6');
	});

	it.each([2, 6, 7])(
		'wraps the long names of %s hidden values and shows each in full',
		async (count) => {
			const items = longServices(count);
			renderServices(0, {
				items,
				defaultValue: items.map((item) => item.value),
				maxDisplayedPills: 0,
			});

			const lines = await hoverOverflow();
			const tooltip = screen.getByRole('tooltip');

			expect(lines).toHaveLength(Math.min(count, 6));
			for (const line of lines) {
				expect(line.scrollWidth).toBeLessThanOrEqual(line.clientWidth);
				expect(line.getBoundingClientRect().bottom).toBeLessThanOrEqual(
					tooltip.getBoundingClientRect().bottom,
				);
			}
		},
	);

	it('keeps the names reachable while disabled with no reason to show', async () => {
		const user = userEvent.setup();
		renderServices(3, { disabled: true, disabledTooltip: undefined, maxDisplayedPills: 1 });

		await user.hover(await findCutChip('cb-chip-checkout'));
		expect(await screen.findByText(LONG_LABEL, { selector: '[role="tooltip"]' })).toBeVisible();

		await user.hover(screen.getByTestId('cb-chip-overflow'));
		expect(await screen.findByText('billing-1')).toBeVisible();
		await waitFor(() => {
			expect(screen.getAllByRole('tooltip')).toHaveLength(1);
		});
	});

	it.each<[string, Partial<ComboboxMultipleProps>]>([
		['disabled', { disabled: true, disabledTooltip: undefined }],
		['readOnly', { readOnly: true, readOnlyTooltip: undefined }],
		[
			'readOnly with allItem',
			{ readOnly: true, readOnlyTooltip: undefined, allItem: { value: '*', label: 'All' } },
		],
	])('names the hidden values on focus with no reason to show: %s', async (_name, state) => {
		renderServices(4, { ...state, maxDisplayedPills: 1 });

		await userEvent.tab();

		expect(screen.getByRole('combobox', { name: 'Services' })).toHaveFocus();
		expect((await screen.findByRole('tooltip')).textContent).toBe('cartbilling-1billing-2');
	});

	it.each([
		['a cut chip', () => findCutChip('cb-chip-checkout')],
		['the overflow chip', () => screen.findByTestId('cb-chip-overflow')],
	])('stays closed on a press in the tooltip of %s, to select its text', async (_, findChip) => {
		const user = userEvent.setup();
		renderServices(3, { maxDisplayedPills: 1 });
		await user.hover(await findChip());

		await user.pointer({ target: await screen.findByRole('tooltip'), keys: '[MouseLeft>]' });
		// The trigger opens a frame after the press.
		await new Promise((resolve) => {
			setTimeout(resolve, 100);
		});

		expect(screen.queryByRole('listbox')).toBeNull();

		await user.pointer('[/MouseLeft]');

		expect(screen.queryByRole('listbox')).toBeNull();
	});

	it('shows no tooltip on the focus of a combobox the user can open', async () => {
		renderServices(4, { maxDisplayedPills: 1 });

		await userEvent.tab();
		await new Promise((resolve) => {
			setTimeout(resolve, 300);
		});

		expect(screen.queryByRole('tooltip')).toBeNull();
	});

	it('keeps the focus when allItem or readOnly turns on', async () => {
		const props = {
			multiple: true,
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search' },
			'aria-label': 'Services',
			items: SERVICES,
			defaultValue: ['cart'],
		} as const;
		const { rerender } = render(<Combobox {...props} />);
		await userEvent.tab();

		rerender(<Combobox {...props} allItem={{ value: '*', label: 'All' }} />);
		expect(screen.getByRole('combobox', { name: 'Services' })).toHaveFocus();

		rerender(<Combobox {...props} readOnly readOnlyTooltip={undefined} />);
		expect(screen.getByRole('combobox', { name: 'Services' })).toHaveFocus();
	});

	it('keeps each tooltip on its own chip when the trigger can carry a reason', async () => {
		renderServices(3, {
			disabled: false,
			disabledTooltip: 'Pick a project first',
			maxDisplayedPills: 1,
		});

		await userEvent.hover(await findCutChip('cb-chip-checkout'));

		expect((await screen.findByRole('tooltip')).textContent).toBe(LONG_LABEL);
	});

	it('keeps the chips out of the tab order', async () => {
		renderServices(4, { maxDisplayedPills: 1 });
		render(<button type="button">After</button>);

		await userEvent.tab();
		expect(screen.getByRole('combobox', { name: 'Services' })).toHaveFocus();
		await userEvent.tab();
		expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
	});
});

describe('Combobox inside a dialog', () => {
	function renderInDialog(onClose = vi.fn()) {
		render(
			<Dialog open onClose={onClose} title="Settings">
				<Combobox
					placeholder="Select a framework..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Framework"
					items={FRAMEWORKS}
				/>
			</Dialog>,
		);

		return onClose;
	}

	it('portals into the dialog panel and keeps the rows clickable', async () => {
		renderInDialog();
		const listbox = await openCombobox();
		const panel = document.querySelector('[data-slot="dialog-popup"]') as HTMLElement;

		expect(panel.contains(listbox)).toBe(true);

		await userEvent.click(screen.getByRole('option', { name: 'Vue' }));

		expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveTextContent('Vue');
	});

	it('closes only the popup on Escape', async () => {
		const onClose = renderInDialog();
		await openCombobox();

		await userEvent.keyboard('{Escape}');

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		expect(onClose).not.toHaveBeenCalled();
		expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
	});
});

// The popup stays in the body. Base UI counts a nested popup as part of the popover, so a press in
// the list is not a press outside it and no `container` is needed.
describe('Combobox inside a popover', () => {
	async function renderInPopover() {
		render(
			<Popover
				nativeButton
				side="bottom"
				align="start"
				trigger={<button type="button">Filters</button>}
				testId="popover"
			>
				<Combobox
					placeholder="Select a framework..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Framework"
					items={FRAMEWORKS}
				/>
			</Popover>,
		);
		await userEvent.click(screen.getByRole('button', { name: 'Filters' }));
		await screen.findByTestId('popover-popup');
	}

	it('keeps the popover open on a pick', async () => {
		await renderInPopover();
		await openCombobox();

		await userEvent.click(screen.getByRole('option', { name: 'Vue' }));

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveTextContent('Vue');
		expect(screen.getByTestId('popover-popup')).toBeInTheDocument();
	});

	it('closes only the popup on Escape', async () => {
		await renderInPopover();
		await openCombobox();

		await userEvent.keyboard('{Escape}');

		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		expect(screen.getByTestId('popover-popup')).toBeInTheDocument();
	});

	it('closes both on a press outside the popover', async () => {
		await renderInPopover();
		await openCombobox();

		await userEvent.click(document.body);

		await waitFor(() => {
			expect(screen.queryByTestId('popover-popup')).toBeNull();
		});
		expect(screen.queryByRole('listbox')).toBeNull();
	});
});

// A modal from another library, such as antd's, has no panel to portal into. The popup goes to the
// body and has to stack above the layer its trigger sits in.
describe('Combobox inside a layer from another library', () => {
	it('stacks the popup above the layer', async () => {
		render(
			<div style={{ position: 'fixed', inset: 0, zIndex: 1000 }}>
				<Combobox
					placeholder="Select a framework..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Framework"
					items={FRAMEWORKS}
				/>
			</div>,
		);
		await openCombobox();
		const row = screen.getByRole('option', { name: 'Vue' });
		const { left, top, width, height } = row.getBoundingClientRect();

		expect(row.contains(document.elementFromPoint(left + width / 2, top + height / 2))).toBe(true);
	});
});
