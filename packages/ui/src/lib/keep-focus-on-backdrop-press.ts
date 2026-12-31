import type { MouseEvent } from 'react';

/**
 * The `onMouseDown` of the viewport of a modal. A press around the panel would move the focus to
 * the page body, and a modal that stays open has to keep it, or the next `Tab` lands on the page
 * behind.
 *
 * @access private
 */
export function keepFocusOnBackdropPress(event: MouseEvent): void {
	if (event.target === event.currentTarget) {
		event.preventDefault();
	}
}
