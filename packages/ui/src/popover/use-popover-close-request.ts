import { type RefObject, useEffect, useRef } from 'react';
import { isEventInsideAnchor, type PopupAnchorSource } from '../lib/popup-handle.js';
import { lastPointerType } from '../lib/press-start.js';
import { tabbableIn } from '../lib/tabbable.js';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';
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

	if ('touches' in event) {
		return 'touch';
	}

	// A browser may send the click of a key as a plain `MouseEvent` too.
	if (event.type === 'click' && (event as MouseEvent).detail === 0) {
		return 'keyboard';
	}

	// The mouse events a tap sends are plain ones.
	return (lastPointerType() || 'mouse') as InteractionType;
}

function returnTarget(
	finalFocus: FinalFocus = true,
	type: InteractionType,
	openedFrom: HTMLElement | null,
): HTMLElement | null {
	let target: ReturnType<Extract<FinalFocus, (...args: never[]) => unknown>>;

	if (typeof finalFocus === 'function') {
		target = finalFocus(type);
	} else {
		target = typeof finalFocus === 'boolean' ? finalFocus : finalFocus.current;
	}

	if (target === undefined || target === false) {
		return null;
	}

	return target === true || target === null ? openedFrom : target;
}

function returnFocusTo(target: HTMLElement, type: InteractionType): void {
	const element = target.tabIndex >= 0 ? target : (tabbableIn(target)[0] ?? target);
	const options: FocusOptions & { focusVisible?: boolean } = { preventScroll: true };

	if (type === 'keyboard') {
		options.focusVisible = true;
	}

	element.focus(options);
}

/**
 * The close requests of a popover with `open`, and the return of the focus once it closes. Each
 * request is cancelled in Base UI, which then does not know what closed the popup. It also takes the
 * focus that leaves on a press as a close of its own, and returns no focus after that even when the
 * request was refused. So Base UI only says when to return the focus, and it is done here.
 *
 * Pass `open` as `undefined` for a popover that owns its state, which gets its `finalFocus` back.
 *
 * @access private
 */
export function usePopoverCloseRequest({
	open,
	anchor,
	popup,
	finalFocus,
	onClose,
}: {
	open: boolean | undefined;
	anchor: PopupAnchorSource;
	popup: RefObject<HTMLElement | null>;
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

	const openedFrom = useRef<HTMLElement | null>(null);

	useEffect(() => {
		if (open) {
			lastRequest.current = null;
		}
	}, [open]);

	// A layout effect: Base UI moves the focus into the popup right after it.
	useIsomorphicLayoutEffect(() => {
		const focused = document.activeElement;

		// Opened again while it closes, the popup may still have the focus.
		if (
			open &&
			focused instanceof HTMLElement &&
			focused !== document.body &&
			!popup.current?.contains(focused)
		) {
			openedFrom.current = focused;
		}
	}, [open, popup]);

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
		finalFocus: (closeType) => {
			const request = lastRequest.current;

			if (request?.keepsFocus) {
				return false;
			}

			const type = request?.type ?? closeType;
			const target = returnTarget(finalFocus, type, openedFrom.current);
			// As in Base UI, only an element the call site named takes a focus that is elsewhere.
			const isNamed = finalFocus !== undefined && typeof finalFocus !== 'boolean';

			// The popup is gone in the microtask, and a focus that was in it is on the page body.
			queueMicrotask(() => {
				if (target?.isConnected && (isNamed || document.activeElement === document.body)) {
					returnFocusTo(target, type);
				}
			});

			return false;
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
