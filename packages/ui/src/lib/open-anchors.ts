import { type KeyboardEvent, type RefObject, useEffect, useRef } from 'react';
import { isEventInsideAnchor, type PopupAnchorTarget } from './popup-handle.js';

// A popover shown at a field leaves the focus in that field, so `Escape` starts in the `Dialog`,
// `Drawer` or outer popover the field is in, which is asked to close before the popover hears the
// key. Open popovers are kept here, for a layer to tell that the key is not its own.

type OpenPopover = { target: PopupAnchorTarget | null; popup: RefObject<HTMLElement | null> };

type CloseDetails = {
	reason: string;
	event: Event;
	cancel: () => void;
	allowPropagation: () => void;
};

const openPopovers = new Set<OpenPopover>();

// One key press reaches a layer twice, through React and through `document`. The popover may have
// closed in between, and the key it closed on is still its own.
const claimsByEvent = new WeakMap<Event, OpenPopover[]>();

/**
 * The popovers `event` belongs to: the ones shown at an element the key was pressed in. A rectangle
 * or a point has no inside, so no key comes from it. An open popup between that element and the key
 * is in front of it, and closes on the key by itself.
 */
function popoversClaiming(event: Event): OpenPopover[] {
	const known = claimsByEvent.get(event);

	if (known !== undefined) {
		return known;
	}

	const popups = [...openPopovers]
		.map(({ popup }) => popup.current)
		.filter((popup) => popup?.contains(event.target as Node));
	const claims = [...openPopovers].filter(
		({ target }) =>
			isEventInsideAnchor(target, event.target) &&
			!popups.some((popup) => isEventInsideAnchor(target, popup?.parentNode)),
	);

	claimsByEvent.set(event, claims);

	return claims;
}

function letThrough(details: CloseDetails): void {
	details.cancel();
	// Base UI stops the key otherwise, and the popover it belongs to listens on `document`.
	details.allowPropagation();
}

/**
 * Refuses the close of a panel, such as a `Dialog`, when its `Escape` belongs to a popover shown at
 * an element in it. Returns whether it did.
 *
 * @access private
 */
export function yieldEscapeToPopover(details: CloseDetails): boolean {
	if (details.reason !== 'escape-key' || popoversClaiming(details.event).length === 0) {
		return false;
	}

	letThrough(details);

	return true;
}

/**
 * Registers a popover while it is open. `yieldEscape` is `yieldEscapeToPopover` for the popover
 * itself, which gives up a key pressed in its popup, or in a `Dialog` declared there, to another
 * popover and never to itself.
 *
 * @access private
 */
export function useOpenAnchor(
	target: PopupAnchorTarget | null,
	popup: RefObject<HTMLElement | null>,
	open: boolean,
): {
	onKeyDownCapture: (event: KeyboardEvent) => void;
	yieldEscape: (details: CloseDetails) => boolean;
} {
	// React hands the popup the keys of what is declared in it, wherever that is in the document.
	const lastKeyInside = useRef<Event | null>(null);

	useEffect(() => {
		if (!open) {
			return;
		}

		const popover = { target, popup };
		openPopovers.add(popover);

		return () => {
			openPopovers.delete(popover);
		};
	}, [target, popup, open]);

	return {
		onKeyDownCapture: (event) => {
			lastKeyInside.current = event.nativeEvent;
		},
		yieldEscape: (details) => {
			if (details.reason !== 'escape-key') {
				return false;
			}

			// Read even for a key from elsewhere: this popover may be the one that closes on it.
			const claims = popoversClaiming(details.event);

			if (
				lastKeyInside.current !== details.event ||
				!claims.some((claim) => claim.popup !== popup)
			) {
				return false;
			}

			letThrough(details);

			return true;
		},
	};
}
