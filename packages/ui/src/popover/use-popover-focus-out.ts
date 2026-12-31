import { type FocusEvent, type PointerEvent, useEffect, useRef } from 'react';
import { isPointerModality } from '../lib/focus-modality.js';
import {
	isEventInsideAnchor,
	type PopupAnchorSource,
	resolveAnchorElement,
} from '../lib/popup-handle.js';
import { lastPressTarget } from '../lib/press-start.js';
import { tabbableIn } from '../lib/tabbable.js';

const FOCUS_GUARD = '[data-base-ui-focus-guard]';

/**
 * @access private
 */
export type PopoverFocusOut = {
	onPointerDownCapture: (event: PointerEvent) => void;
	onFocus: () => void;
	onBlur: (event: FocusEvent<HTMLElement>) => void;
};

/**
 * Which way `Tab` left the popup, or `undefined` for any other focus move. Base UI puts a guard on
 * each side of the popup, and `Tab` past the last or the first element lands on one.
 */
function tabDirection(event: FocusEvent<HTMLElement>): 'forward' | 'backward' | undefined {
	const popup = event.currentTarget;
	const next = event.relatedTarget;

	if (
		!(next instanceof Element) ||
		!next.matches(FOCUS_GUARD) ||
		popup.contains(next) ||
		!popup.contains(event.target)
	) {
		return undefined;
	}

	return popup.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING
		? 'forward'
		: 'backward';
}

/**
 * Where `Tab` goes from the popup, which stands right after its anchor whatever its place in the
 * document. Past the last element of the page it starts over, since the page cannot hand the focus
 * to the browser.
 */
function tabTarget(
	anchor: Element,
	popup: Element,
	direction: 'forward' | 'backward',
): HTMLElement | undefined {
	const portal = popup.closest('[data-base-ui-portal]') ?? popup;
	const stops = tabbableIn(anchor.ownerDocument).filter(
		// An outer guard marks the place of a portal, and sends the focus into it.
		(element) =>
			!portal.contains(element) && !element.matches(`${FOCUS_GUARD}[data-type="outside"]`),
	);
	const isAfterAnchor = (element: Element): boolean =>
		!anchor.contains(element) &&
		(anchor.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

	return direction === 'forward'
		? (stops.find(isAfterAnchor) ?? stops[0])
		: stops.filter((element) => !isAfterAnchor(element)).pop();
}

/**
 * Calls `onFocusOut` when the focus goes from the popup to something that is neither in it nor in
 * its anchor. Base UI reports that only for a popover with a trigger, and there `Tab` also moves on
 * from the trigger. Here it moves on from the anchor, and `Shift+Tab` goes back to it.
 *
 * Pass `undefined` while the popover is closed or is not the one to ask.
 *
 * A press outside moves the focus before its click lands, and is reported as a press, so it is not
 * reported here as well. A press inside the popup, such as on a button that focuses a field of the
 * page, is no press outside, so the focus it moves is reported. A focus that is lost to the page
 * body went nowhere, such as when the element that had it unmounts.
 *
 * @access private
 */
export function usePopoverFocusOut(
	anchor: PopupAnchorSource,
	/**
	 * `hasLanded` is `false` when the focus is on a guard, which goes away with the popup: `Tab` out
	 * of a popover whose anchor is a point has nowhere to move on from.
	 */
	onFocusOut: ((hasLanded: boolean) => void) | undefined,
): PopoverFocusOut {
	const latest = useRef({ anchor, onFocusOut });
	const lastPressInside = useRef<EventTarget | null>(null);
	const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	useEffect(() => {
		latest.current = { anchor, onFocusOut };
	});

	useEffect(() => () => clearTimeout(timeout.current), []);

	return {
		// React hands over the presses in a popup opened from this one as well.
		onPointerDownCapture: (event) => {
			lastPressInside.current = event.target;
		},
		// The focus of a popup opened from this one, such as a `Select`, bubbles here through React
		// and not through the DOM.
		onFocus: () => clearTimeout(timeout.current),
		onBlur: (event) => {
			clearTimeout(timeout.current);

			if (isPointerModality() && lastPressInside.current !== lastPressTarget()) {
				return;
			}

			const popup = event.currentTarget;
			const direction = tabDirection(event);

			if (direction === 'forward') {
				// Base UI takes the focus on this guard for a close, and would not return the focus on a
				// later one when this one is refused. The guard has the focus next, and does not hear it.
				event.relatedTarget?.addEventListener('focusin', (focus) => focus.stopPropagation(), {
					once: true,
				});
			}

			// A task later: a pick may close the popover, or give the focus back to the field, and the
			// guard before the popup has moved the focus on by then.
			timeout.current = setTimeout(() => {
				const { anchor: currentAnchor, onFocusOut: report } = latest.current;

				if (report === undefined) {
					return;
				}

				const anchorElement = resolveAnchorElement(currentAnchor);

				if (direction !== undefined && anchorElement !== null) {
					tabTarget(anchorElement, popup, direction)?.focus();
				}

				const { activeElement, body } = popup.ownerDocument;

				if (
					activeElement === null ||
					activeElement === body ||
					popup.contains(activeElement) ||
					isEventInsideAnchor(currentAnchor, activeElement)
				) {
					return;
				}

				report(!activeElement.matches(FOCUS_GUARD));
			}, 0);
		},
	};
}
