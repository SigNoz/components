import { useEffect } from 'react';
import { isEventInsideAnchor, type PopupAnchorTarget } from './popup-handle.js';

// A popover shown at a field leaves the focus in that field, so `Escape` starts in the `Dialog` or
// `Drawer` the field is in, which is asked to close before the popover hears the key. The elements
// open popovers hang from are kept here, for a layer to tell that the key is not its own.

const openAnchors = new Set<{ target: PopupAnchorTarget }>();

// One key press reaches a layer twice, through React and through `document`. The popover may have
// closed in between, and the key it closed on is still its own.
const ownedEscapes = new WeakSet<Event>();

/**
 * Marks `target` as the anchor of an open popover until it closes or unmounts. A rectangle or a
 * point has no inside, so no key comes from it.
 *
 * @access private
 */
export function useOpenAnchor(target: PopupAnchorTarget | null, open: boolean): void {
	useEffect(() => {
		if (!open || target === null) {
			return;
		}

		const anchor = { target };
		openAnchors.add(anchor);

		return () => {
			openAnchors.delete(anchor);
		};
	}, [target, open]);
}

/**
 * Whether an `Escape` came from inside such an anchor, so the popover in front owns it.
 *
 * @access private
 */
export function isEscapeForOpenAnchor(details: {
	reason?: string | undefined;
	event?: Event | undefined;
}): boolean {
	const { reason, event } = details;

	if (reason !== 'escape-key' || event === undefined) {
		return false;
	}

	if (ownedEscapes.has(event)) {
		return true;
	}

	const isOwned = [...openAnchors].some((anchor) =>
		isEventInsideAnchor(anchor.target, event.target),
	);

	if (isOwned) {
		ownedEscapes.add(event);
	}

	return isOwned;
}
