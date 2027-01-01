import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import {
	type CSSProperties,
	forwardRef,
	type MouseEventHandler,
	type ReactElement,
	type RefAttributes,
	useRef,
	useState,
} from 'react';
import { toCssLength } from '../lib/css-length.js';
import { useOverflowScroll } from '../lib/use-overflow-scroll.js';
import { cn, type RejectedProps } from '../lib/utils.js';
import { TooltipProviderIfMissing } from '../tooltip/subcomponents/tooltip-provider.js';
import { TabsScrollButton } from './subcomponents/tabs-scroll-button.js';
import { TabsTrigger } from './subcomponents/tabs-trigger.js';
import styles from './tabs.module.scss';
import { TabsScrollDirection, TabsVariant } from './constants.js';
import type { TabsProps, ValidateTabsProps } from './types.js';
import { usePanelFocusReturn } from './use-panel-focus-return.js';
import { hideHoverSlider, moveHoverSlider } from './utils.js';

const TabsImpl = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
	{
		children,
		items,
		variant,
		orientation,
		alignment,
		value,
		defaultValue,
		onChange,
		tabBarStartContent,
		tabBarEndContent,
		noTabContentPadding = false,
		testId,
		width,
		maxWidth,
		className: _className,
		style: _style,
		...props
	}: TabsProps & RejectedProps,
	ref,
) {
	const listRef = useRef<HTMLDivElement>(null);
	const hoverSliderRef = useRef<HTMLDivElement>(null);

	const initialKey = defaultValue ?? items[0]?.key;

	// A copy of the state Base UI keeps for an uncontrolled bar. It is never passed back as `value`,
	// so Base UI still moves the selection off a tab that turns disabled or leaves the bar.
	const [ownKey, setOwnKey] = useState<string | undefined>(initialKey);
	const activeKey = value ?? ownKey;

	const panelFocusProps = usePanelFocusReturn(activeKey, listRef);

	const onValueChange = (next: unknown): void => {
		// Base UI reports `null` once every tab is disabled or gone.
		const nextKey = typeof next === 'string' ? next : undefined;

		setOwnKey(nextKey);

		if (nextKey !== undefined) {
			onChange?.(nextKey);
		}
	};

	const isPrimary = variant === TabsVariant.Primary;

	const {
		viewportRef,
		isOverflowing,
		canScrollToStart,
		canScrollToEnd,
		scrollTowardsStart,
		scrollTowardsEnd,
	} = useOverflowScroll({
		activeKey,
		activeItemSelector: '[data-slot="tabs-item"][data-active]',
	});

	const handleMouseOver: MouseEventHandler<HTMLDivElement> = (event) => {
		const trigger = (event.target as HTMLElement).closest<HTMLElement>('[data-slot="tabs-item"]');
		moveHoverSlider(hoverSliderRef.current, listRef.current, trigger);
	};

	const handleMouseLeave: MouseEventHandler<HTMLDivElement> = () => {
		hideHoverSlider(hoverSliderRef.current);
	};

	const tabsStyle = {
		...(width != null && { '--tabs-internal-inline-size': toCssLength(width) }),
		...(maxWidth != null && { '--tabs-internal-max-inline-size': toCssLength(maxWidth) }),
	} as CSSProperties;

	return (
		<TabsPrimitive.Root
			{...props}
			{...(testId === undefined ? {} : { 'data-testid': testId })}
			ref={ref}
			data-slot="tabs"
			data-orientation={orientation}
			className={styles.tabs}
			style={tabsStyle}
			value={value}
			defaultValue={initialKey}
			onValueChange={onValueChange}
			orientation={orientation}
		>
			<TooltipProviderIfMissing>
				<div
					data-slot="tabs-list-wrapper"
					className={styles['tabs__list-wrapper']}
					data-variant={variant}
					data-alignment={alignment}
					data-no-content-padding={noTabContentPadding || undefined}
					data-has-start-content={tabBarStartContent ? '' : undefined}
					data-has-end-content={tabBarEndContent ? '' : undefined}
				>
					<div data-slot="tab-spacer-start" className={styles['tabs__border-spacer']} />

					{tabBarStartContent != null && (
						<div data-slot="tab-extra-content-start" className={styles['tabs__extra-content']}>
							{tabBarStartContent}
						</div>
					)}

					{isOverflowing && (
						<TabsScrollButton
							direction={TabsScrollDirection.Start}
							variant={variant}
							disabled={!canScrollToStart}
							onScroll={scrollTowardsStart}
							groupTestId={testId}
						/>
					)}

					<div
						ref={viewportRef}
						data-slot="tabs-list-viewport"
						className={styles['tabs__list-inner']}
					>
						<TabsPrimitive.List
							ref={listRef}
							className={styles.tabs__list}
							data-variant={variant}
							onMouseOver={isPrimary ? handleMouseOver : undefined}
							onMouseLeave={isPrimary ? handleMouseLeave : undefined}
						>
							{items.map((item) => (
								<TabsTrigger key={item.key} item={item} variant={variant} groupTestId={testId} />
							))}

							{isPrimary && (
								<TabsPrimitive.Indicator
									data-slot="tabs-active-slider"
									className={styles['tabs__active-slider']}
									renderBeforeHydration
								/>
							)}

							{/*
							 * Inside the list, so the delta is measured against the box the hovered tab is
							 * and the mark travels with the strip. `role="presentation"` because a tablist
							 * takes no other role among its children.
							 */}
							{isPrimary && (
								<div
									ref={hoverSliderRef}
									role="presentation"
									data-slot="tabs-hover-slider"
									className={styles['tabs__hover-slider']}
									style={{ opacity: 0 }}
								/>
							)}
						</TabsPrimitive.List>
					</div>

					{isOverflowing && (
						<TabsScrollButton
							direction={TabsScrollDirection.End}
							variant={variant}
							disabled={!canScrollToEnd}
							onScroll={scrollTowardsEnd}
							groupTestId={testId}
						/>
					)}

					{tabBarEndContent != null && (
						<div data-slot="tab-extra-content-end" className={styles['tabs__extra-content']}>
							{tabBarEndContent}
						</div>
					)}

					<div
						data-slot="tab-spacer-end"
						className={cn(styles['tabs__border-spacer'], styles['tabs__border-spacer--grow'])}
					/>
				</div>

				{items.map((item) => {
					// An item that navigates has no content of its own and shows the bar's panel instead.
					// One panel per item rather than one keyed on the active value: without `keepMounted`
					// Base UI mounts only the open one, so the router still renders once and an
					// `aria-controls` always points at a mounted panel.
					const hasOwnPanel = item.children !== undefined;
					const panelContent = hasOwnPanel ? item.children : children;
					// The bar's `children` never stay mounted, or an `Outlet` would render twice.
					const isKept = hasOwnPanel && item.keepMounted === true;

					return panelContent === undefined ? null : (
						<TabsPrimitive.Panel
							key={item.key}
							value={item.key}
							keepMounted={isKept}
							{...(isKept ? panelFocusProps(item.key) : {})}
							data-slot="tabs-panel"
							data-no-content-padding={noTabContentPadding || undefined}
							className={styles.tabs__content}
						>
							{panelContent}
						</TabsPrimitive.Panel>
					);
				})}
			</TooltipProviderIfMissing>
		</TabsPrimitive.Root>
	);
});

/**
 * Renders a tab bar and its panels from `items` (Base UI `Tabs`).
 *
 * The bar owns its markup: there is no `TabsTrigger`/`TabsContent` to import. Every `aria-*` and
 * any `data-*` are forwarded to the root.
 *
 * Visual values are `--tabs-*` custom properties, defaults in the `css-tokens` region of
 * [./index.ts](./index.ts).
 *
 * ### Items
 *
 * Each item is `{ key, label, children }`, plus optional `prefixIcon`/`suffixIcon`, `keepMounted`
 * and `testId`. `key` is what `value`/`onChange` carry and what associates a tab with its panel.
 *
 * `disabled` + `disabledTooltip` block that tab alone. Base UI keeps a disabled tab focusable and
 * hoverable (`aria-disabled`, not the native attribute), so its tooltip stays reachable, the same
 * guarantee `Button` relies on.
 *
 * A label that renders nothing falls back to the text `<No label>` and carries `data-empty-label`.
 * The tab is never dropped: a view that disappears from the bar leaves the group without saying so.
 *
 * ### Navigation tabs
 *
 * An item carrying `render` instead of `children` renders as whatever the call site hands over, a
 * router `Link` in practice, while keeping `role="tab"`, the arrow keys and every `data-*` the bar
 * stamps. So the tab is a real anchor: middle click, "open in new tab" and the URL in the status
 * bar all work.
 *
 * Those items have no panel of their own. The panel is the bar's `children` instead, an `Outlet`,
 * rendered for whichever tab is active. Leave it out when the `Outlet` lives elsewhere in the tree.
 *
 * Such a bar is controlled: `value` comes from the router, so back and forward move it too.
 * `defaultValue` is refused, and so is mixing the bar's `children` with items that bring their own.
 *
 * A `disabled` item ignores `render` and falls back to the plain `<button>`. An anchor is still
 * followed by a middle click, so rendering one would be a lock anybody can walk around.
 *
 * ### Selection
 *
 * Arrow keys move focus between tabs without activating them. A focused tab is activated by
 * `Enter`/`Space`, or by click. Base UI's default (`activateOnFocus={false}`), left as is.
 *
 * ### Orientation
 *
 * `orientation="horizontal"` is the only value, and it is required rather than defaulted so the
 * bar states its axis. There is no vertical rail.
 *
 * `alignment` and the two bar content props are still named start and end, because each mirrors
 * under RTL.
 *
 * ### Truncation and overflow
 *
 * A label is capped at `--tabs-label-max-inline-size` (120px), so one long label cannot take the
 * whole bar. Raise or lower it per call site, or set it to `none` to let a tab size to its label.
 *
 * Every label is measured and re-measured on resize. While it does not fit, the label carries
 * `data-truncated` and shows the full text in a tooltip. There is no `textOverflow` prop, unlike
 * `Button`/`RadioGroup`: truncation is always on.
 *
 * More tabs than the bar can hold is a different problem with a different answer: the strip
 * scrolls, and two arrows appear at its ends. A tab is only truncated when it alone is wider than
 * the visible strip. There is no prop for this either.
 *
 * Every tab stays a real `role="tab"` while the strip scrolls, so the arrow keys reach all of them
 * and selecting a tab that is out of view scrolls it back. The arrows are named buttons for the
 * pointer and switch users who never send an arrow key to the tablist.
 *
 * A disabled tab's `disabledTooltip` stacks above the truncated label, reason first.
 *
 * ### Tab bar layout
 *
 * `alignment` positions the tab list within its container. `tabBarStartContent`/`tabBarEndContent`
 * render extra content in the same row or column, pinned to the bar's outer edges rather than to
 * the list, and they keep their size while the list scrolls.
 *
 * The room between the list and a content block belongs to a spacer, and `alignment` only picks
 * which spacer takes it.
 *
 * | to | set |
 * |---|---|
 * | keep a content block beside the list | `--tabs-bar-content-start-order`/`--tabs-bar-content-end-order: 2` |
 * | hand the free room to the content block | `--tabs-extra-content-flex-grow: 1` with `--tabs-border-spacer-grow-flex-grow: 0` |
 * | let that block give room back | `--tabs-extra-content-flex-shrink: 1` with `--tabs-extra-content-min-inline-size: 0` |
 *
 * ### Content padding
 *
 * `noTabContentPadding` removes the padding around the active panel, for a panel that manages its
 * own spacing. On `variant="primary"` it also drops the bar's inline padding, so the first and last
 * tab line up with the panel's edge.
 *
 * ### Asserting on it
 *
 * `testId` is `data-testid` and also names every tab: an item with no `testId` of its own is
 * addressable as `` `${testId}-item-${key}` ``. The two scroll arrows are
 * `` `${testId}-scroll-start` `` and `` `${testId}-scroll-end` ``. Otherwise use the data
 * attributes, never the hashed class names.
 *
 * | root attribute | value |
 * |---|---|
 * | `data-slot` | `"tabs"` |
 *
 * | `data-slot` | rendered |
 * |---|---|
 * | `tabs-list-wrapper` | always, the row holding the list and any extra content, `data-no-content-padding` while `noTabContentPadding` is set |
 * | `tabs-list-viewport` | always, the box the tab strip scrolls inside |
 * | `tabs-scroll-button` | one per end while the strip overflows, `data-direction` is `start` or `end` |
 * | `tabs-item` | one per item, the tab button, carries the item's `testId` |
 * | `tabs-label` | the measured label, `data-empty-label` while it is the fallback |
 * | `tabs-active-slider` | `variant="primary"` only, tracks the active tab (Base UI `Tabs.Indicator`) |
 * | `tabs-hover-slider` | `variant="primary"` only, tracks the hovered tab |
 * | `tabs-panel` | the active tab's panel, and one per item with `keepMounted`, `hidden` while another tab is active. `data-no-content-padding` while `noTabContentPadding` is set |
 *
 * @example
 * ```tsx
 * <Tabs
 *   variant="primary"
 *   orientation="horizontal"
 *   alignment="start"
 *   defaultValue="overview"
 *   items={[
 *     { key: 'overview', label: 'Overview', children: <div>Overview content</div> },
 *     { key: 'settings', label: 'Settings', children: <div>Settings content</div> },
 *   ]}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Tabs that navigate: each one is a real link, the panel is the router's
 * const { pathname } = useLocation();
 * <Tabs
 *   variant="primary"
 *   orientation="horizontal"
 *   alignment="start"
 *   value={pathname.split('/').at(-1)}
 *   items={[
 *     { key: 'overview', label: 'Overview', render: <Link to="overview" /> },
 *     { key: 'logs', label: 'Logs', render: <Link to="logs" /> },
 *   ]}
 * >
 *   <Outlet />
 * </Tabs>
 * ```
 *
 * @example
 * ```tsx
 * // Disabled tab with its reason, controlled state
 * const [active, setActive] = useState('overview');
 * <Tabs
 *   variant="secondary"
 *   orientation="horizontal"
 *   alignment="start"
 *   value={active}
 *   onChange={setActive}
 *   items={[
 *     { key: 'overview', label: 'Overview', children: 'Overview content' },
 *     {
 *       key: 'billing',
 *       label: 'Billing',
 *       children: 'Billing content',
 *       disabled: true,
 *       disabledTooltip: 'Ask an admin for access',
 *     },
 *   ]}
 * />
 * ```
 */
export const Tabs = TabsImpl as <T extends TabsProps>(
	props: T &
		ValidateTabsProps<T> &
		// `T` is inferred from the call site, so `T extends TabsProps` alone never runs excess
		// property checks. Every key outside the props is pinned to `never` instead.
		Record<Exclude<keyof T, keyof TabsProps | keyof RefAttributes<HTMLDivElement>>, never> &
		RefAttributes<HTMLDivElement>,
) => ReactElement;
