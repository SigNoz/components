import { type RefCallback, useCallback, useEffect, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect.js';

/**
 * `scrollWidth`/`clientWidth` are rounded to integers, so a strip that fits can still report a one
 * pixel overflow on fractional layouts. Same number as `lib/useIsLabelTruncated.tsx`.
 */
const SCROLL_OVERFLOW_TOLERANCE_PX = 1;

/**
 * How much of the visible strip one press of an arrow moves. Short of a full page on purpose: the
 * sliver left behind is what tells the user the strip moved rather than jumped.
 */
const SCROLL_STEP_RATIO = 0.8;

/**
 * A tab panel turns `inert` in the update that closes it, and `hidden` only after its transition.
 */
const CLOSING_PANEL_SELECTOR = '[role="tabpanel"][inert]';

/**
 * How far the viewport has scrolled along its inline axis, and how much is left.
 *
 * @access private
 */
export type OverflowAxis = {
	scrollSize: number;
	clientSize: number;
	/** How far the strip has already travelled from its start, on either writing direction. */
	travelled: number;
	/** How much is left before the far end. */
	remaining: number;
};

/**
 * Measures the scroll viewport along its inline axis.
 *
 * An RTL viewport counts `scrollLeft` down from zero, so `travelled` is the absolute value and
 * neither end flag has to know which direction it is on.
 *
 * @access private
 */
export function readOverflowAxis(viewport: HTMLElement): OverflowAxis {
	const scrollSize = viewport.scrollWidth;
	const clientSize = viewport.clientWidth;
	const travelled = Math.abs(viewport.scrollLeft);

	return { scrollSize, clientSize, travelled, remaining: scrollSize - clientSize - travelled };
}

/**
 * @access private
 */
export type UseOverflowScrollOptions = {
	/**
	 * The active item's key. A change scrolls that item back into view.
	 */
	activeKey: string | undefined;
	/**
	 * Finds the active item inside the viewport, so it can be brought back into view. A tab bar
	 * passes `[data-slot="tabs-item"][data-active]`, a toggle group its own pressed button.
	 */
	activeItemSelector: string;
};

/**
 * @access private
 */
export type UseOverflowScrollReturn = {
	/**
	 * Attach to the scroll viewport.
	 */
	viewportRef: RefCallback<HTMLDivElement>;
	/**
	 * True while the strip is wider than the viewport.
	 */
	isOverflowing: boolean;
	/**
	 * False once the strip is scrolled all the way to that end, which disables the matching arrow.
	 */
	canScrollToStart: boolean;
	canScrollToEnd: boolean;
	/**
	 * Move the strip one step towards that end.
	 */
	scrollTowardsStart: () => void;
	scrollTowardsEnd: () => void;
};

/**
 * Keeps an overflowing horizontal strip scrollable: reports whether it overflows and how far it can
 * still travel, moves it a step at a time, and brings the active item back into view.
 *
 * Shared by `Tabs` and `ToggleGroup`, which scroll the same way and differ only in what marks the
 * active item.
 *
 * The active item is brought into view when it changes and when the arrows appear. A strip that is
 * hidden at that point, or about to be, does it once it shows. Any other time the strip stays where
 * the user scrolled it.
 *
 * Nothing here listens for the strip moving on its own. Base UI's tab indicator measures an item
 * against the list and both live inside the viewport, so that delta is already scroll invariant, and
 * the browser scrolls a newly focused item into view by itself.
 *
 * Motion is not decided here either: `scrollBy` without a `behavior` follows the element's CSS
 * `scroll-behavior`, which each stylesheet drops to `auto` under `prefers-reduced-motion`.
 *
 * @access private
 */
export function useOverflowScroll({
	activeKey,
	activeItemSelector,
}: UseOverflowScrollOptions): UseOverflowScrollReturn {
	const viewportNode = useRef<HTMLDivElement | null>(null);
	const observer = useRef<ResizeObserver | null>(null);
	const hasAligned = useRef(false);
	const isAlignPending = useRef(false);

	const [isOverflowing, setIsOverflowing] = useState(false);
	const [canScrollToStart, setCanScrollToStart] = useState(false);
	const [canScrollToEnd, setCanScrollToEnd] = useState(false);

	const measure = useCallback((): void => {
		const viewport = viewportNode.current;

		// A hidden strip has no size to compare. Dropping the arrows there would show it again with a
		// wider viewport, which clamps a strip scrolled to its end before the arrows are back.
		if (!viewport || viewport.clientWidth === 0) {
			return;
		}

		const { scrollSize, clientSize, travelled, remaining } = readOverflowAxis(viewport);
		const overflows = scrollSize - clientSize > SCROLL_OVERFLOW_TOLERANCE_PX;

		setIsOverflowing(overflows);
		setCanScrollToStart(travelled > SCROLL_OVERFLOW_TOLERANCE_PX);
		setCanScrollToEnd(remaining > SCROLL_OVERFLOW_TOLERANCE_PX);
	}, []);

	// Identity: the effects below depend on it. A new function each render would scroll the active item
	// back into view every time the user scrolls the strip far enough to update an arrow.
	const align = useCallback(
		(canAnimate: boolean): void => {
			const viewport = viewportNode.current;

			if (!viewport) {
				return;
			}

			// Inside a hidden panel every rect is zero, which would read as already in view.
			if (viewport.clientWidth === 0) {
				isAlignPending.current = true;
				return;
			}

			// The first alignment is the strip arriving already scrolled, and so is one that waited for a
			// hidden panel to show, so neither animates.
			const shouldAnimate = canAnimate && hasAligned.current && !isAlignPending.current;

			// A panel that is closing still has its size, and hiding it cuts the animation short.
			isAlignPending.current = viewport.closest(CLOSING_PANEL_SELECTOR) !== null;

			const item = viewport.querySelector<HTMLElement>(activeItemSelector);

			if (!item) {
				return;
			}

			hasAligned.current = true;

			const viewportRect = viewport.getBoundingClientRect();
			const itemRect = item.getBoundingClientRect();
			const before = itemRect.left - viewportRect.left;
			const after = itemRect.right - viewportRect.right;

			// Rect deltas rather than `Element.scrollIntoView`, which walks every scrollable ancestor and
			// would scroll the page whenever the strip sits below the fold.
			const delta = before < 0 ? before : after > 0 ? after : 0;

			if (delta === 0) {
				return;
			}

			const previousBehavior = viewport.style.scrollBehavior;

			if (!shouldAnimate) {
				viewport.style.scrollBehavior = 'auto';
			}

			viewport.scrollBy({ left: delta });
			viewport.style.scrollBehavior = previousBehavior;
		},
		[activeItemSelector],
	);

	// Identity: `viewportRef` depends on it, and React detaches and attaches a ref callback that
	// changed. A new function each render would replace the `ResizeObserver` on every commit.
	const handleResize = useCallback((): void => {
		measure();

		if (isAlignPending.current) {
			align(false);
		}
	}, [measure, align]);

	const viewportRef = useCallback<RefCallback<HTMLDivElement>>(
		(node) => {
			observer.current?.disconnect();
			observer.current = null;
			viewportNode.current?.removeEventListener('scroll', measure);
			viewportNode.current = node;

			if (!node) {
				return;
			}

			node.addEventListener('scroll', measure, { passive: true });
			measure();

			if (typeof ResizeObserver === 'undefined') {
				return;
			}

			// The viewport changes with the window or the bar's extra content, the list with an item
			// added, removed or relabelled. Watching both covers every way the two sizes move.
			const resizeObserver = new ResizeObserver(handleResize);
			resizeObserver.observe(node);

			if (node.firstElementChild) {
				resizeObserver.observe(node.firstElementChild);
			}

			observer.current = resizeObserver;
		},
		[measure, handleResize],
	);

	useEffect(
		() => () => {
			observer.current?.disconnect();
			viewportNode.current?.removeEventListener('scroll', measure);
		},
		[measure],
	);

	const scrollByStep = useCallback((sign: 1 | -1): void => {
		const viewport = viewportNode.current;

		if (!viewport) {
			return;
		}

		const { clientSize } = readOverflowAxis(viewport);
		const step = Math.round(clientSize * SCROLL_STEP_RATIO) * sign;

		// An RTL viewport scrolls towards negative `scrollLeft`, and `scrollBy` takes physical
		// deltas on both directions.
		const directionSign = getComputedStyle(viewport).direction === 'rtl' ? -1 : 1;

		viewport.scrollBy({ left: step * directionSign });
	}, []);

	const scrollTowardsStart = useCallback((): void => scrollByStep(-1), [scrollByStep]);
	const scrollTowardsEnd = useCallback((): void => scrollByStep(1), [scrollByStep]);

	useEffect(() => {
		align(true);
	}, [activeKey, align]);

	// The arrows take their width from the viewport, so they can cover an item that was in view.
	useIsomorphicLayoutEffect(() => {
		if (isOverflowing) {
			align(false);
		}
	}, [isOverflowing, align]);

	return {
		viewportRef,
		isOverflowing,
		canScrollToStart,
		canScrollToEnd,
		scrollTowardsStart,
		scrollTowardsEnd,
	};
}
