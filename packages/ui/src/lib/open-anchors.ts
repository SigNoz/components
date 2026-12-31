import { type KeyboardEvent, type Ref, type RefObject, useEffect, useRef } from 'react';
import { isEventInsideAnchor, type PopupAnchorTarget } from './popup-handle.js';

// A popover shown at a field leaves the focus in that field, so `Escape` starts in the `Dialog`,
// `Drawer` or outer popover the field is in, which is asked to close before the popover hears the
// key. Open popovers are kept here, for a layer to tell that the key is not its own.

const PANEL =
	'[data-slot="dialog-popup"], [data-slot="alert-dialog-popup"], [data-slot="drawer-popup"]';

type OpenPopover = {
	target: PopupAnchorTarget | null;
	popup: RefObject<HTMLElement | null>;
	/**
	 * Asks the popover to close on a key it does not hear itself, once per key. Returns `false` when
	 * a popup opened from it is in front, which closes first.
	 */
	requestClose: (event: Event) => boolean;
};

type CloseDetails = {
	reason: string;
	event: Event;
	cancel: () => void;
	allowPropagation: () => void;
};

/**
 * @access private
 */
export type PopupKeyDown = ((event: KeyboardEvent<HTMLDivElement>) => void) | undefined;

const openPopovers = new Set<OpenPopover>();

// One key press reaches a layer twice, through React and through `document`. The popover may have
// closed in between, and the key it closed on is still its own.
const claimsByEvent = new WeakMap<Event, OpenPopover[]>();

/**
 * The popovers `event` belongs to: the ones shown at an element the key was pressed in. A rectangle
 * or a point has no inside, so no key comes from it. An open popup or panel between that element and
 * the key is in front of the popover, and closes on the key by itself.
 */
function popoversClaiming(event: Event): OpenPopover[] {
	const known = claimsByEvent.get(event);

	if (known !== undefined) {
		return known;
	}

	const inFront = [...openPopovers]
		.map(({ popup }) => popup.current)
		.filter((popup) => popup?.contains(event.target as Node));

	if (event.target instanceof Element) {
		inFront.push(event.target.closest<HTMLElement>(PANEL));
	}

	const claims = [...openPopovers].filter(
		({ target }) =>
			isEventInsideAnchor(target, event.target) &&
			!inFront.some((layer) => isEventInsideAnchor(target, layer?.parentNode)),
	);

	claimsByEvent.set(event, claims);

	return claims;
}

/**
 * Refuses a close and asks `popovers` instead. The key stops at the layer that refused, so nothing
 * around it, such as a table row that cancels its edit on `Escape`, acts on it as well.
 */
function handOver(details: CloseDetails, popovers: OpenPopover[]): void {
	details.cancel();

	const taken = popovers.map((popover) => popover.requestClose(details.event));

	if (taken.includes(false)) {
		// Base UI stops the key otherwise, and the popup in front listens on `document`.
		details.allowPropagation();
	}
}

/**
 * Refuses the close of a panel, such as a `Dialog`, when its `Escape` belongs to a popover shown at
 * an element in it. Returns whether it did.
 *
 * @access private
 */
export function yieldEscapeToPopover(details: CloseDetails): boolean {
	if (details.reason !== 'escape-key') {
		return false;
	}

	const claims = popoversClaiming(details.event);

	if (claims.length === 0) {
		return false;
	}

	handOver(details, claims);

	return true;
}

/**
 * Registers a popover while it is open. `yieldEscape` is `yieldEscapeToPopover` for the popover
 * itself, which gives up a key pressed in its popup, or in a `Dialog` declared there, to another
 * popover and never to itself. `escapeRef` takes the `onKeyDown` Base UI gives the popup, which is
 * its way to close on the key.
 *
 * @access private
 */
export function useOpenAnchor(
	target: PopupAnchorTarget | null,
	popup: RefObject<HTMLElement | null>,
	open: boolean,
): {
	onKeyDownCapture: (event: KeyboardEvent) => void;
	escapeRef: Ref<PopupKeyDown>;
	yieldEscape: (details: CloseDetails) => boolean;
} {
	// React hands the popup the keys of what is declared in it, wherever that is in the document.
	const lastKeyInside = useRef<Event | null>(null);
	// The key this popover was last asked to close on, which may still reach it on `document`.
	const lastEscape = useRef<Event | null>(null);
	const escapeRef = useRef<PopupKeyDown>(undefined);

	useEffect(() => {
		if (!open) {
			return;
		}

		const popover: OpenPopover = {
			target,
			popup,
			requestClose: (event) => {
				if (lastEscape.current !== event) {
					// The popup is not on the path of the key, so it is given the parts Base UI reads.
					escapeRef.current?.({
						key: 'Escape',
						nativeEvent: event,
						preventDefault: () => event.preventDefault(),
						stopPropagation: () => {},
					} as KeyboardEvent<HTMLDivElement>);
				}

				return lastEscape.current === event;
			},
		};
		openPopovers.add(popover);

		return () => {
			openPopovers.delete(popover);
		};
	}, [target, popup, open]);

	return {
		onKeyDownCapture: (event) => {
			lastKeyInside.current = event.nativeEvent;
		},
		escapeRef,
		yieldEscape: (details) => {
			if (details.reason !== 'escape-key') {
				return false;
			}

			if (lastEscape.current === details.event) {
				details.cancel();

				return true;
			}

			lastEscape.current = details.event;

			// Read even for a key from elsewhere: this popover may be the one that closes on it.
			const others = popoversClaiming(details.event).filter((claim) => claim.popup !== popup);

			if (lastKeyInside.current !== details.event || others.length === 0) {
				return false;
			}

			handOver(details, others);

			return true;
		},
	};
}
