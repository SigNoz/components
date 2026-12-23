import { type RefObject, useEffect } from 'react';

/**
 * Moves the focus to the panel of a blocking dialog when the element that has it is removed.
 *
 * Base UI does the same from the `focusout` of the removed element, which Firefox does not fire.
 * The focus would stay on the page body, outside the trap. The removal may come from a state change
 * in the content, which does not render the dialog, so the DOM is watched instead.
 *
 * @access private
 */
export function useFocusPanelOnRemoval(panelRef: RefObject<HTMLElement | null>): void {
	useEffect(() => {
		const panel = panelRef.current;
		if (!panel) {
			return undefined;
		}

		// Only an element that had the focus counts. The focus is on the body before `initialFocus`
		// runs too, and moving it to the panel then would cancel that.
		let lastFocused = panel.querySelector(':focus');
		const remember = (event: FocusEvent): void => {
			lastFocused = event.target as Element;
		};
		const observer = new MutationObserver(() => {
			// Read from the DOM, since the render that turns `blocking` on also removes the close button.
			if (
				panel.hasAttribute('data-blocking') &&
				lastFocused &&
				!panel.contains(lastFocused) &&
				panel.ownerDocument.activeElement === panel.ownerDocument.body
			) {
				panel.focus();
			}
		});

		panel.addEventListener('focusin', remember);
		observer.observe(panel, { childList: true, subtree: true });

		return () => {
			panel.removeEventListener('focusin', remember);
			observer.disconnect();
		};
	}, [panelRef]);
}
