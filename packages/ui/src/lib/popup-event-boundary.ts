import type { KeyboardEvent, SyntheticEvent } from 'react';
import { PAGE_KEYS } from './page-keys.js';

function stopInReact(event: SyntheticEvent): void {
	event.isPropagationStopped = () => true;
}

function stopKeyInReact(event: KeyboardEvent): void {
	// A modal keeps these keys from the page with a React handler on its panel, which no longer sees
	// the ones from a popup inside it.
	if (PAGE_KEYS.has(event.key) && event.currentTarget.closest('[aria-modal="true"]') !== null) {
		event.stopPropagation();

		return;
	}

	stopInReact(event);
}

/**
 * Keeps the presses and keys of a popup away from the React parents of its trigger: a click in a
 * menu opened from a table row is not a click on the row.
 *
 * React only. The native event still reaches `document`, where outside press, shortcuts and
 * analytics listen. `event.stopPropagation()` would stop both.
 *
 * Spread it on the `Portal` and on the outermost element inside it: Base UI renders two portals,
 * and React walks up from each.
 *
 * @access private
 */
export const popupEventBoundary = {
	onClick: stopInReact,
	onAuxClick: stopInReact,
	onDoubleClick: stopInReact,
	onContextMenu: stopInReact,
	onPointerDown: stopInReact,
	onPointerUp: stopInReact,
	onMouseDown: stopInReact,
	onMouseUp: stopInReact,
	onTouchStart: stopInReact,
	onTouchEnd: stopInReact,
	onKeyDown: stopKeyInReact,
	onKeyUp: stopInReact,
	onDragStart: stopInReact,
};
