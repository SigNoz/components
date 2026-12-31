import { useEffect, useRef } from 'react';
import { isEventInsideAnchor, type PopupAnchorSource } from '../lib/popup-handle.js';
import type { PopoverCloseReasonType, PopoverProps } from './types.js';
import { type PopoverFocusOut, usePopoverFocusOut } from './use-popover-focus-out.js';

type FinalFocus = PopoverProps['finalFocus'];
type InteractionType = Parameters<Extract<FinalFocus, (...args: never[]) => unknown>>[0];

function interactionType(event: Event): InteractionType {
	if (event instanceof KeyboardEvent) {
		return 'keyboard';
	}

	if (event instanceof PointerEvent) {
		// A click from the keyboard is a `PointerEvent` with no pointer.
		return (event.pointerType || 'keyboard') as InteractionType;
	}

	return 'touches' in event ? 'touch' : 'mouse';
}

/**
 * The close requests of a popover with `open`. Each one is cancelled in Base UI, which then does not
 * know what closed the popup when it returns the focus, so `finalFocus` is told here.
 *
 * Pass `open` as `undefined` for a popover that owns its state, which gets its `finalFocus` back.
 *
 * @access private
 */
export function usePopoverCloseRequest({
	open,
	anchor,
	finalFocus,
	onClose,
}: {
	open: boolean | undefined;
	anchor: PopupAnchorSource;
	finalFocus: FinalFocus;
	onClose: ((reason: PopoverCloseReasonType) => void) | undefined;
}): {
	requestClose: (reason: 'escape-key' | 'outside-press', event: Event) => void;
	finalFocus: FinalFocus;
	popupProps: Partial<PopoverFocusOut>;
} {
	const lastRequest = useRef<{ type: InteractionType; keepsFocus: boolean } | null>(null);
	const focusOut = usePopoverFocusOut(
		anchor,
		open
			? (hasLanded) => {
					lastRequest.current = { type: 'keyboard', keepsFocus: hasLanded };
					onClose?.('focus-out');
				}
			: undefined,
	);

	useEffect(() => {
		if (open) {
			lastRequest.current = null;
		}
	}, [open]);

	// Back in the anchor or in the popup, the focus says that the request it made by leaving was
	// refused, and that request has no say in where the focus goes on a later close.
	useEffect(() => {
		if (!open) {
			return;
		}

		const onFocusIn = (event: Event): void => {
			if (isEventInsideAnchor(anchor, event.target)) {
				lastRequest.current = null;
			}
		};
		document.addEventListener('focusin', onFocusIn);

		return () => document.removeEventListener('focusin', onFocusIn);
	}, [open, anchor]);

	if (open === undefined) {
		return { requestClose: () => {}, finalFocus, popupProps: {} };
	}

	return {
		requestClose: (reason, event) => {
			if (reason === 'escape-key') {
				// Base UI does it only for a close it carries out itself. The browser would clear a
				// search field.
				event.preventDefault();
			}

			lastRequest.current = { type: interactionType(event), keepsFocus: false };
			onClose?.(reason);
		},
		// Base UI returns the focus for a function even when it is elsewhere on the page, which a
		// boolean does not, so only a ref or a function is wrapped.
		finalFocus:
			finalFocus === undefined || typeof finalFocus === 'boolean'
				? finalFocus
				: (closeType) => {
						const request = lastRequest.current;

						if (request?.keepsFocus) {
							return false;
						}

						return typeof finalFocus === 'function'
							? finalFocus(request?.type ?? closeType)
							: finalFocus.current;
					},
		popupProps: {
			...focusOut,
			onFocus: () => {
				lastRequest.current = null;
				focusOut.onFocus();
			},
		},
	};
}
