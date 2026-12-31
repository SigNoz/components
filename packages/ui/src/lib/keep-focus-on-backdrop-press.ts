import type { MouseEvent } from 'react';

const POPUP = '[role="dialog"], [role="menu"], [role="listbox"]';

/**
 * The `onMouseDown` of the viewport of a modal. A press around the panel moves the focus to the
 * page body, and a modal that stays open has to have it back, or the next `Tab` lands on the page
 * behind.
 *
 * The press still blurs the focused field, so a value that commits on blur is there when the press
 * closes the modal, or the popup the field is in. The focus goes back after the press, and only
 * when nothing else took it.
 *
 * @access private
 */
export function keepFocusOnBackdropPress(event: MouseEvent<HTMLElement>): void {
	const viewport = event.currentTarget;
	const { ownerDocument } = viewport;
	const focused = ownerDocument.activeElement as HTMLElement | null;

	if (event.target !== viewport || !focused || !viewport.contains(focused)) {
		return;
	}

	// Only the main button closes anything, so the focus can stay.
	if (event.button !== 0) {
		event.preventDefault();
		return;
	}

	const giveBack = (): void => {
		focused.focus({ preventScroll: true });

		// The blur may have removed or disabled the element.
		if (!viewport.contains(ownerDocument.activeElement)) {
			viewport.querySelector<HTMLElement>('[aria-modal="true"]')?.focus({ preventScroll: true });
		}
	};
	const popups = viewport.querySelector('[data-slot="popup-container"]');

	// The press closes a popup next to the field, such as its suggestions. A field that shows them on
	// focus would open them again if it got the focus back after that, so it gets it back at once.
	if (popups?.querySelector(POPUP) && !popups.contains(focused)) {
		event.preventDefault();
		focused.blur();
		giveBack();
		return;
	}

	const giveBackIfOpen = (): void => {
		const isFocusLost = ownerDocument.activeElement?.contains(viewport) === true;
		// Covered by a dialog that opened in answer to the press, which is about to take the focus.
		const isCovered = focused.closest('[aria-hidden="true"]') !== null;

		if (isFocusLost && !isCovered && viewport.hasAttribute('data-open')) {
			giveBack();
		}
	};

	// `mouseup` also fires for a press released outside the window, which has no `click`. The task
	// after it runs once the `click` asked to close and React rendered the answer.
	ownerDocument.defaultView?.addEventListener('mouseup', () => setTimeout(giveBackIfOpen), {
		capture: true,
		once: true,
	});
}
