import type { MouseEvent, PointerEvent } from 'react';

/**
 * Keeps a press on a part of the trigger from opening the popup.
 *
 * @access private
 */
export function stopPress(event: MouseEvent | PointerEvent): void {
	event.stopPropagation();
}

/**
 * For the tooltip of a chip. It is portalled out of the trigger, but React bubbles its events to the
 * trigger all the same, and the press that selects its text would open the popup.
 *
 * @access private
 */
export const TOOLTIP_PRESS_PROPS = {
	onPointerDown: stopPress,
	onMouseDown: stopPress,
	onClick: stopPress,
};
