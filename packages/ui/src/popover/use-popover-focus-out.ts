import { type FocusEvent, useEffect, useRef } from 'react';
import { isPointerModality } from '../lib/focus-modality.js';
import { isEventInsideAnchor, type PopupAnchorSource } from '../lib/popup-handle.js';

/**
 * @access private
 */
export type PopoverFocusOut = {
	onFocus: () => void;
	onBlur: (event: FocusEvent<HTMLElement>) => void;
};

/**
 * Calls `onFocusOut` when the focus goes from the popup to something that is neither in it nor in
 * its anchor. Base UI reports that only for a popover with a trigger. Pass `undefined` while the
 * popover is closed or is not the one to ask.
 *
 * A press moves the focus before its click lands, and is reported as a press outside, so a focus a
 * pointer moved is not reported here as well. A focus that is lost to the page body went nowhere,
 * such as when the element that had it unmounts.
 *
 * @access private
 */
export function usePopoverFocusOut(
	anchor: PopupAnchorSource,
	onFocusOut: (() => void) | undefined,
): PopoverFocusOut {
	const latest = useRef({ anchor, onFocusOut });
	const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	useEffect(() => {
		latest.current = { anchor, onFocusOut };
	});

	useEffect(() => () => clearTimeout(timeout.current), []);

	return {
		// The focus of a popup opened from this one, such as a `Select`, bubbles here through React
		// and not through the DOM.
		onFocus: () => clearTimeout(timeout.current),
		onBlur: (event) => {
			clearTimeout(timeout.current);

			if (isPointerModality()) {
				return;
			}

			const popup = event.currentTarget;

			// A task later: a pick may close the popover, or give the focus back to the field.
			timeout.current = setTimeout(() => {
				const { activeElement, body } = popup.ownerDocument;

				if (
					activeElement === null ||
					activeElement === body ||
					popup.contains(activeElement) ||
					isEventInsideAnchor(latest.current.anchor, activeElement)
				) {
					return;
				}

				latest.current.onFocusOut?.();
			}, 0);
		},
	};
}
