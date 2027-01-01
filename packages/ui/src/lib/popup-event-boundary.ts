import type { KeyboardEvent, SyntheticEvent } from 'react';
import { usePageKeysKept } from './page-keys-keeper.js';
import { PAGE_KEYS } from './page-keys.js';

function stopInReact(event: SyntheticEvent): void {
	event.isPropagationStopped = () => true;
}

function stopKeyInModal(event: KeyboardEvent): void {
	// A modal keeps these keys from the page with a React handler on its panel, which no longer sees
	// the ones from a popup declared in it.
	if (PAGE_KEYS.has(event.key)) {
		event.stopPropagation();
	} else {
		stopInReact(event);
	}
}

const BOUNDARY = {
	onClick: stopInReact,
	onAuxClick: stopInReact,
	onDoubleClick: stopInReact,
	onContextMenu: stopInReact,
	onPointerDown: stopInReact,
	onPointerMove: stopInReact,
	onPointerUp: stopInReact,
	onPointerCancel: stopInReact,
	onMouseDown: stopInReact,
	onMouseUp: stopInReact,
	// Not `onMouseMove`: it is hover too, which a menu follows into its submenus.
	onTouchStart: stopInReact,
	onTouchMove: stopInReact,
	onTouchEnd: stopInReact,
	onTouchCancel: stopInReact,
	onKeyDown: stopInReact as (event: KeyboardEvent) => void,
	onKeyUp: stopInReact,
	// The events the dragged element gets. The ones of the drop target still go through.
	onDragStart: stopInReact,
	onDrag: stopInReact,
	onDragEnd: stopInReact,
};

const BOUNDARY_IN_MODAL: typeof BOUNDARY = { ...BOUNDARY, onKeyDown: stopKeyInModal };

/**
 * Keeps the presses and keys of a popup away from the React parents of its trigger: a click in a
 * menu opened from a table row is not a click on the row. A drag or a swipe that starts in the popup
 * is kept whole, so the row never sees the rest of a gesture it did not start.
 *
 * React only, and only the handlers of the bubble phase: `onClickCapture` on a parent runs before
 * the event gets here. The native event still reaches `document`, where outside press, shortcuts
 * and analytics listen. `event.stopPropagation()` would stop both.
 *
 * Spread it on the `Portal` and on the outermost element inside it: Base UI renders two portals,
 * and React walks up from each.
 *
 * @access private
 */
export function usePopupEventBoundary(): typeof BOUNDARY {
	return usePageKeysKept() === 'none' ? BOUNDARY : BOUNDARY_IN_MODAL;
}

/**
 * `usePopupEventBoundary` for the portal and the layer of a dialog or a drawer.
 *
 * @access private
 */
export function useDialogEventBoundary(): typeof BOUNDARY {
	return usePageKeysKept() === 'all' ? BOUNDARY_IN_MODAL : BOUNDARY;
}
