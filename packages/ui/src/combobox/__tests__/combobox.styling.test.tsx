import { render, type RenderResult, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CSSProperties } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cdp, userEvent as browserUser } from 'vitest/browser';
import { Combobox, ComboboxField, type ComboboxProps } from '../index.js';
import type { ComboboxItemType } from '../types.js';
import { required } from '../../__tests__/test-utils.js';
import { FRAMEWORKS, openCombobox } from './combobox.test-utils.js';

/**
 * The text style tokens live in `@signozhq/design-tokens` and are not loaded here, so they are
 * declared in the test to keep the subject on the rules in `combobox.module.scss`.
 */
let tokens: HTMLStyleElement;

beforeEach(() => {
	tokens = document.createElement('style');
	tokens.textContent = `:root {
		--label-small-400-font-size: 11px;
		--label-small-400-line-height: 1;
		--label-base-400-font-size: 13px;
		--label-base-400-line-height: 1;
		--uppercase-small-600-font-size: 11px;
		--uppercase-small-600-line-height: 1;
		--paragraph-base-400-line-height: 20px;
		--spacing-10: 20px;
	}`;
	document.head.append(tokens);
});

/**
 * The spacing steps the row padding and the row floors are built from.
 */
const ROW_SPACING = `:root {
	--spacing-1: 2px;
	--spacing-3: 6px;
	--spacing-4: 8px;
	--spacing-5: 10px;
	--spacing-6: 12px;
	--spacing-12: 24px;
	--spacing-16: 32px;
	--spacing-20: 40px;
}`;

afterEach(() => {
	tokens.remove();
});

function centerY(element: Element): number {
	const { top, height } = element.getBoundingClientRect();

	return top + height / 2;
}

describe('Combobox chips layout', () => {
	it('keeps the chips as far from the left edge as from the top and bottom ones', () => {
		render(
			<div style={{ width: 300 }}>
				<Combobox
					multiple
					placeholder="Select frameworks..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Frameworks"
					items={FRAMEWORKS}
					defaultValue={['react']}
				/>
			</div>,
		);
		const trigger = screen.getByRole('combobox', { name: 'Frameworks' }).getBoundingClientRect();
		const chip = required(
			document.querySelector('[data-slot="combobox-chip"]'),
		).getBoundingClientRect();

		expect(trigger.height).toBe(32);
		expect(chip.top - trigger.top).toBe(6);
		expect(trigger.bottom - chip.bottom).toBe(6);
		expect(chip.left - trigger.left).toBe(6);
	});

	it('keeps the chevron and the clear button on the first row while the chips wrap', () => {
		render(
			<div style={{ width: 160 }}>
				<Combobox
					multiple
					allowClear
					placeholder="Select frameworks..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Frameworks"
					items={FRAMEWORKS}
					defaultValue={['react', 'vue', 'angular', 'svelte']}
				/>
			</div>,
		);
		const trigger = screen.getByRole('combobox', { name: 'Frameworks' }).getBoundingClientRect();
		const firstChip = required(document.querySelector('[data-slot="combobox-chip"]'));
		const icon = required(document.querySelector('[data-slot="combobox-icon"] svg'));
		const clear = required(document.querySelector('[data-slot="combobox-clear"] svg'));

		// Guards the subject: one row of chips would centre the icon either way.
		expect(trigger.height).toBeGreaterThan(32);
		expect(centerY(icon)).toBe(centerY(firstChip));
		expect(centerY(clear)).toBe(centerY(firstChip));
		expect(firstChip.getBoundingClientRect().top - trigger.top).toBe(6);
	});
});

describe('Combobox with one displayed chip', () => {
	const SERVICES: ComboboxItemType[] = [
		{ type: 'item', value: 'checkout', label: 'checkout-worker-production' },
		...Array.from({ length: 12 }, (_, index): ComboboxItemType => {
			const name = `billing-${index + 1}`;

			return { type: 'item', value: name, label: name };
		}),
	];

	function renderNarrow(maxDisplayedPills: number | undefined): void {
		render(
			<div style={{ width: 140 }}>
				<Combobox
					multiple
					placeholder="Select services..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Services"
					items={SERVICES}
					defaultValue={SERVICES.map((item) => item.value)}
					{...(maxDisplayedPills === undefined ? {} : { maxDisplayedPills })}
					testId="cb"
				/>
			</div>,
		);
	}

	it('stays one line high in a narrow field, and only the label gives way', () => {
		renderNarrow(1);
		const trigger = screen.getByRole('combobox', { name: 'Services' }).getBoundingClientRect();
		const chip = screen.getByTestId('cb-chip-checkout').getBoundingClientRect();
		const remove = screen.getByTestId('cb-chip-checkout-remove').getBoundingClientRect();
		const overflowChip = screen.getByTestId('cb-chip-overflow');
		const overflow = overflowChip.getBoundingClientRect();
		const icon = required(
			document.querySelector('[data-slot="combobox-icon"]'),
		).getBoundingClientRect();

		expect(trigger.height).toBe(32);
		expect(overflow.top).toBe(chip.top);
		expect(remove.right).toBeLessThanOrEqual(chip.right);
		expect(overflow.left).toBeGreaterThanOrEqual(chip.right);
		expect(overflowChip.scrollWidth).toBeLessThanOrEqual(overflowChip.clientWidth);
		expect(overflow.right).toBeLessThanOrEqual(icon.left);
		expect(icon.width).toBe(14);
		expect(icon.right).toBeLessThanOrEqual(trigger.right);
	});

	it.each([2, undefined])('still wraps with maxDisplayedPills=%s', (maxDisplayedPills) => {
		renderNarrow(maxDisplayedPills);

		expect(
			screen.getByRole('combobox', { name: 'Services' }).getBoundingClientRect().height,
		).toBeGreaterThan(32);
		expect(document.querySelector('[data-single-line]')).toBeNull();
	});
});

describe('Combobox rows type', () => {
	beforeEach(() => {
		tokens.textContent += ROW_SPACING;
	});

	it('keeps a row at 34px on the label line', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
			/>,
		);
		const listbox = await openCombobox();
		const row = required(listbox.querySelector('[data-slot="combobox-item"]'));

		expect(row.getBoundingClientRect().height).toBe(34);
	});

	// As tall as an `lg` Input and the Dropdown search row, its divider included.
	it.each([
		['no box-sizing reset', ''],
		['a box-sizing reset', '*, *::before, *::after { box-sizing: border-box; }'],
	])('keeps the search row at 40px, with %s on the page', async (_name, css) => {
		tokens.textContent += css;
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
			/>,
		);
		await openCombobox();
		const search = required(document.querySelector('[data-slot="combobox-search"]'));
		const input = required(search.querySelector('input'));

		expect(input.getBoundingClientRect().height).toBe(24);
		expect(search.getBoundingClientRect().height).toBe(40);
	});

	it('keeps a group label at 30px on the uppercase line', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[
					{
						type: 'group',
						value: 'web',
						label: 'Web',
						items: [{ type: 'item', value: 'react', label: 'React' }],
					},
				]}
			/>,
		);
		const listbox = await openCombobox();
		const label = required(listbox.querySelector('[data-slot="combobox-group-label"]'));

		expect(label.getBoundingClientRect().height).toBe(30);
	});

	it('keeps the empty row on its paragraph line when the rows take another', async () => {
		tokens.textContent += `:root { --combobox-item-line-height: 16px; }`;
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[]}
			/>,
		);
		await openCombobox();
		const empty = required(document.querySelector('[data-slot="combobox-empty"]'));

		expect(getComputedStyle(empty).lineHeight).toBe('20px');
		expect(empty.getBoundingClientRect().height).toBe(36);
	});
});

describe('Combobox list scroll', () => {
	it('scrolls the row the keyboard reaches clear of the bottom fade', async () => {
		render(
			<Combobox
				placeholder="Select a row..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				contentMaxHeight={120}
				items={Array.from({ length: 20 }, (_, index) => ({
					type: 'item' as const,
					value: `row-${index}`,
					label: `Row ${index}`,
				}))}
			/>,
		);
		const listbox = await openCombobox();
		const viewport = required(
			document.querySelector<HTMLElement>('[data-slot="combobox-viewport"]'),
		);

		for (let step = 0; step < 8; step += 1) {
			await userEvent.keyboard('{ArrowDown}');
		}

		const row = required(listbox.querySelector('[data-slot="combobox-item"][data-highlighted]'));

		// Guards the subject: a row that fits from the start needs no scroll at all.
		expect(viewport.scrollTop).toBeGreaterThan(0);
		expect(viewport).toHaveAttribute('data-scroll-end');
		expect(
			viewport.getBoundingClientRect().bottom - row.getBoundingClientRect().bottom,
		).toBeGreaterThanOrEqual(20);
	});
});

describe('Combobox trigger opacity', () => {
	function trigger(): HTMLElement {
		return screen.getByRole('combobox', { name: 'Framework' });
	}

	it('fades a disabled trigger like a disabled Input', () => {
		render(
			<Combobox
				aria-label="Framework"
				placeholder="Pick a framework"
				searchInputProps={{ placeholder: 'Search' }}
				items={FRAMEWORKS}
				disabled
				disabledTooltip={undefined}
			/>,
		);

		expect(getComputedStyle(trigger()).opacity).toBe('0.6');
	});

	it('leaves an enabled trigger opaque', () => {
		render(
			<Combobox
				aria-label="Framework"
				placeholder="Pick a framework"
				searchInputProps={{ placeholder: 'Search' }}
				items={FRAMEWORKS}
			/>,
		);

		expect(getComputedStyle(trigger()).opacity).toBe('1');
	});

	it('does not stack the read-only fade on a disabled trigger', () => {
		render(
			<Combobox
				aria-label="Framework"
				placeholder="Pick a framework"
				searchInputProps={{ placeholder: 'Search' }}
				items={FRAMEWORKS}
				readOnly
				readOnlyTooltip={undefined}
				disabled
				disabledTooltip={undefined}
			/>,
		);

		expect(getComputedStyle(trigger()).opacity).toBe('0.6');
	});

	it('keeps the label colour, so the fade is the only dimming', () => {
		render(
			<div style={{ ['--combobox-trigger-color' as string]: 'rgb(10, 20, 30)' }}>
				<Combobox
					aria-label="Framework"
					placeholder="Pick a framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
					disabled
					disabledTooltip={undefined}
				/>
			</div>,
		);

		expect(getComputedStyle(trigger()).color).toBe('rgb(10, 20, 30)');
	});

	it('keeps the placeholder colour, so the fade is the only dimming', () => {
		render(
			<div
				style={{
					['--combobox-trigger-color' as string]: 'rgb(10, 20, 30)',
					['--combobox-placeholder-color' as string]: 'rgb(40, 50, 60)',
				}}
			>
				<Combobox
					aria-label="Framework"
					placeholder="Pick a framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
					disabled
					disabledTooltip={undefined}
				/>
			</div>,
		);

		expect(getComputedStyle(screen.getByText('Pick a framework')).color).toBe('rgb(40, 50, 60)');
	});

	it('takes the disabled opacity from its variable', () => {
		render(
			<div style={{ ['--combobox-trigger-disabled-opacity' as string]: '0.25' }}>
				<Combobox
					aria-label="Framework"
					placeholder="Pick a framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
					disabled
					disabledTooltip={undefined}
				/>
			</div>,
		);

		expect(getComputedStyle(trigger()).opacity).toBe('0.25');
	});
});

const RING = 'rgb(10, 20, 30)';
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

// The ring fades, so the outline is read once every running transition has ended.
async function settleTransitions(element: HTMLElement): Promise<void> {
	await Promise.all(element.getAnimations().map((animation) => animation.finished));
}

describe('Combobox trigger focus ring', () => {
	function trigger(): HTMLElement {
		return screen.getByRole('combobox', { name: 'Framework' });
	}

	it('keeps the ring drawn in a transparent color at rest', () => {
		render(
			<div style={{ ['--combobox-trigger-focus-ring-color' as string]: RING }}>
				<Combobox
					aria-label="Framework"
					placeholder="Pick a framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
				/>
			</div>,
		);

		expect(getComputedStyle(trigger()).outlineStyle).toBe('solid');
		expect(getComputedStyle(trigger()).outlineColor).toBe(TRANSPARENT);
	});

	it('fades the ring in on keyboard focus by changing only its color', async () => {
		const user = userEvent.setup();
		render(
			<div style={{ ['--combobox-trigger-focus-ring-color' as string]: RING }}>
				<Combobox
					aria-label="Framework"
					placeholder="Pick a framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
				/>
			</div>,
		);

		await user.tab();

		expect(trigger()).toHaveFocus();
		expect(
			trigger()
				.getAnimations()
				.map((animation) => (animation as CSSTransition).transitionProperty),
		).toContain('outline-color');

		await settleTransitions(trigger());

		expect(getComputedStyle(trigger()).outlineStyle).toBe('solid');
		expect(getComputedStyle(trigger()).outlineColor).toBe(RING);
	});
});

const BORDER = 'rgb(1, 2, 3)';
const BORDER_HOVER = 'rgb(4, 5, 6)';
const BACKGROUND = 'rgb(7, 8, 9)';
const INVALID = 'rgb(200, 0, 0)';

describe('Combobox variant', () => {
	beforeEach(() => {
		tokens.textContent += `:root {
			--combobox-trigger-border: ${BORDER};
			--combobox-trigger-border-hover: ${BORDER_HOVER};
			--combobox-trigger-background: ${BACKGROUND};
			--combobox-trigger-focus-ring: ${RING};
			--destructive: ${INVALID};
		}`;
	});

	// A real pointer stays where the last test left it, over the trigger of the next one.
	afterEach(async () => {
		await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
	});

	function trigger(): HTMLElement {
		return screen.getByRole('combobox', { name: 'Framework' });
	}

	function root(): Element {
		return required(document.querySelector('[data-slot="combobox"]'));
	}

	function renderCombobox(props: Partial<ComboboxProps> = {}): RenderResult {
		const comboboxProps = {
			'aria-label': 'Framework',
			placeholder: 'Pick a framework',
			searchInputProps: { placeholder: 'Search' },
			items: FRAMEWORKS,
			...props,
		} as ComboboxProps;

		return render(<Combobox {...comboboxProps} />);
	}

	it('draws the border and the background, and marks nothing, without the prop', () => {
		renderCombobox();

		expect(root()).not.toHaveAttribute('data-variant');
		expect(getComputedStyle(trigger()).borderTopColor).toBe(BORDER);
		expect(getComputedStyle(trigger()).backgroundColor).toBe(BACKGROUND);
	});

	it('marks nothing for the default variant', () => {
		renderCombobox({ variant: 'default' });

		expect(root()).not.toHaveAttribute('data-variant');
		expect(getComputedStyle(trigger()).borderTopColor).toBe(BORDER);
	});

	it.each([
		['single', { defaultValue: 'react' }],
		['multiple', { multiple: true, defaultValue: ['react', 'vue'] }],
	] as [string, Partial<ComboboxProps>][])(
		'drops only the paint of an unstyled trigger, %s',
		(_mode, props) => {
			const { unmount } = renderCombobox(props);
			const { height, width } = trigger().getBoundingClientRect();
			const { padding, color } = getComputedStyle(trigger());

			unmount();
			renderCombobox({ ...props, variant: 'unstyled' });

			expect(root()).toHaveAttribute('data-variant', 'unstyled');
			expect(getComputedStyle(trigger()).borderTopColor).toBe(TRANSPARENT);
			expect(getComputedStyle(trigger()).backgroundColor).toBe(TRANSPARENT);
			expect(getComputedStyle(trigger()).padding).toBe(padding);
			expect(getComputedStyle(trigger()).color).toBe(color);
			expect(trigger().getBoundingClientRect().height).toBe(height);
			expect(trigger().getBoundingClientRect().width).toBe(width);
		},
	);

	it('changes the border of a hovered default trigger', async () => {
		renderCombobox();

		await browserUser.hover(trigger());
		await settleTransitions(trigger());

		expect(getComputedStyle(trigger()).borderTopColor).toBe(BORDER_HOVER);
	});

	it('draws no border while an unstyled trigger is hovered or open', async () => {
		renderCombobox({ variant: 'unstyled' });

		await browserUser.hover(trigger());
		await settleTransitions(trigger());

		expect(getComputedStyle(trigger()).borderTopColor).toBe(TRANSPARENT);

		await openCombobox();
		await settleTransitions(trigger());

		expect(trigger()).toHaveAttribute('data-popup-open');
		expect(getComputedStyle(trigger()).borderTopColor).toBe(TRANSPARENT);
	});

	it('keeps the destructive border of an invalid unstyled trigger, hovered or not', async () => {
		renderCombobox({ variant: 'unstyled', 'aria-invalid': true });

		expect(getComputedStyle(trigger()).borderTopColor).toBe(INVALID);

		await browserUser.hover(trigger());
		await settleTransitions(trigger());

		expect(getComputedStyle(trigger()).borderTopColor).toBe(INVALID);
	});

	it('takes the variant through ComboboxField, and a danger field still draws the border', () => {
		render(
			<ComboboxField
				label="Framework"
				variant="unstyled"
				error="Pick a framework"
				placeholder="Pick a framework"
				searchInputProps={{ placeholder: 'Search' }}
				items={FRAMEWORKS}
			/>,
		);

		expect(root()).toHaveAttribute('data-variant', 'unstyled');
		expect(getComputedStyle(trigger()).borderTopColor).toBe(INVALID);
	});

	it('keeps the focus ring of an unstyled trigger', async () => {
		renderCombobox({ variant: 'unstyled' });

		await userEvent.tab();
		await settleTransitions(trigger());

		expect(trigger()).toHaveFocus();
		expect(getComputedStyle(trigger()).outlineColor).toBe(RING);
	});

	it.each([
		['disabled', { disabled: true, disabledTooltip: undefined }, '0.6'],
		['read-only', { readOnly: true, readOnlyTooltip: undefined }, '0.8'],
	] as [string, Partial<ComboboxProps>, string][])(
		'fades a %s trigger, unstyled or not, and leaves its border alone on hover',
		async (_state, props, opacity) => {
			const { unmount } = renderCombobox(props);

			await browserUser.hover(trigger());
			await settleTransitions(trigger());

			expect(getComputedStyle(trigger()).opacity).toBe(opacity);
			expect(getComputedStyle(trigger()).borderTopColor).toBe(BORDER);

			unmount();
			renderCombobox({ ...props, variant: 'unstyled' });

			await browserUser.hover(trigger());
			await settleTransitions(trigger());

			expect(getComputedStyle(trigger()).opacity).toBe(opacity);
			expect(getComputedStyle(trigger()).borderTopColor).toBe(TRANSPARENT);
		},
	);

	it('hides the border of an unstyled trigger in forced colors, unless it is invalid', async () => {
		await cdp().send('Emulation.setEmulatedMedia', {
			features: [{ name: 'forced-colors', value: 'active' }],
		});

		try {
			const { unmount } = render(
				<div data-testid="canvas" style={{ backgroundColor: 'Canvas' }}>
					<Combobox
						variant="unstyled"
						aria-label="Framework"
						placeholder="Pick a framework"
						searchInputProps={{ placeholder: 'Search' }}
						items={FRAMEWORKS}
					/>
				</div>,
			);
			const canvas = getComputedStyle(screen.getByTestId('canvas')).backgroundColor;

			expect(getComputedStyle(trigger()).borderTopColor).toBe(canvas);

			await browserUser.hover(trigger());
			await settleTransitions(trigger());

			expect(getComputedStyle(trigger()).borderTopColor).toBe(canvas);

			unmount();
			renderCombobox({ variant: 'unstyled', 'aria-invalid': true });

			expect(getComputedStyle(trigger()).borderTopStyle).toBe('solid');
			expect(getComputedStyle(trigger()).borderTopColor).not.toBe(canvas);
		} finally {
			await cdp().send('Emulation.setEmulatedMedia', {
				features: [{ name: 'forced-colors', value: 'none' }],
			});
		}
	});

	it.each<[string, Partial<ComboboxProps>]>([
		[
			'selected label',
			{
				items: [{ type: 'item', value: 'a', label: 'a-long-name-'.repeat(20) }],
				defaultValue: 'a',
			},
		],
		['placeholder', { placeholder: 'A long placeholder '.repeat(20) }],
	])('keeps an unstyled trigger with a long %s inside its frame', (_, props) => {
		const comboboxProps = {
			'aria-label': 'Framework',
			placeholder: 'Pick a framework',
			searchInputProps: { placeholder: 'Search' },
			items: FRAMEWORKS,
			variant: 'unstyled',
			...props,
		} as ComboboxProps;
		render(
			<div data-testid="frame" style={{ display: 'flex', inlineSize: 256 }}>
				<span data-testid="label">service</span>
				<Combobox {...comboboxProps} />
			</div>,
		);
		const frame = screen.getByTestId('frame').getBoundingClientRect();
		const label = screen.getByTestId('label').getBoundingClientRect();
		const text = required(
			trigger().querySelector('[data-slot="combobox-value"], [data-slot="combobox-placeholder"]'),
		);
		const icon = required(trigger().querySelector('[data-slot="combobox-icon"]'));

		expect(trigger().getBoundingClientRect().left).toBe(label.right);
		expect(trigger().getBoundingClientRect().right).toBe(frame.right);
		expect(getComputedStyle(text).textOverflow).toBe('ellipsis');
		expect(text.scrollWidth).toBeGreaterThan(text.clientWidth);
		expect(text.getBoundingClientRect().right).toBeLessThanOrEqual(
			icon.getBoundingClientRect().left,
		);
	});

	it.each([
		['shrinks below its width', undefined, 56],
		['stops at --combobox-min-inline-size', '120px', 120],
	])('in a flex row with no room, a default combobox %s', (_name, minInlineSize, expected) => {
		render(
			<div
				style={
					{
						display: 'flex',
						inlineSize: 256,
						'--combobox-min-inline-size': minInlineSize,
					} as CSSProperties
				}
			>
				<span style={{ flex: '0 0 200px' }}>service</span>
				<Combobox
					aria-label="Framework"
					placeholder="Pick a framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
					defaultValue="react"
					width={200}
				/>
			</div>,
		);

		expect(root().getBoundingClientRect().width).toBe(expected);
		expect(trigger().getBoundingClientRect().width).toBe(expected);
	});

	it('opens a popup at least as wide as the trigger, not as the frame around it', async () => {
		render(
			<div style={{ display: 'flex', width: 600 }}>
				<span style={{ flex: '0 0 200px' }}>service</span>
				<Combobox
					variant="unstyled"
					aria-label="Framework"
					placeholder="Pick a framework"
					searchInputProps={{ placeholder: 'Search' }}
					items={FRAMEWORKS}
				/>
			</div>,
		);
		await openCombobox();
		const popup = required(document.querySelector<HTMLElement>('[data-slot="combobox-popup"]'));

		// `offsetWidth` skips the scale of an opening animation.
		expect(trigger().offsetWidth).toBe(400);
		expect(popup.offsetWidth).toBe(400);
	});

	it('takes the unstyled colours from their variables', () => {
		tokens.textContent += `:root {
			--combobox-unstyled-border-color: rgb(11, 12, 13);
			--combobox-unstyled-background: rgb(14, 15, 16);
		}`;
		renderCombobox({ variant: 'unstyled' });

		expect(getComputedStyle(trigger()).borderTopColor).toBe('rgb(11, 12, 13)');
		expect(getComputedStyle(trigger()).backgroundColor).toBe('rgb(14, 15, 16)');
	});

	it.each([undefined, 'unstyled'] as const)(
		'does not let a data-variant of the caller replace the variant %s',
		(variant) => {
			renderCombobox({
				variant,
				'data-variant': variant === 'unstyled' ? 'default' : 'unstyled',
			});

			expect(root().getAttribute('data-variant')).toBe(variant ?? null);
			expect(getComputedStyle(trigger()).borderTopColor).toBe(
				variant === 'unstyled' ? TRANSPARENT : BORDER,
			);
		},
	);
});
