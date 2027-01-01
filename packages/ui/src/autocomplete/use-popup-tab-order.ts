import type { KeyboardEvent, MutableRefObject } from 'react';

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';

function isTabbable(element: HTMLElement): boolean {
	return (
		element.tabIndex >= 0 &&
		!element.matches(':disabled') &&
		element.closest('[role="listbox"], [inert]') === null &&
		element.getClientRects().length > 0 &&
		getComputedStyle(element).visibility === 'visible'
	);
}

/**
 * Puts what `Tab` can reach in the popup right after the input. The popup is portalled, so on its
 * own the browser goes from the input to whatever follows it on the page.
 *
 * What a row holds is not reached: Base UI sends any focus in the listbox back to the input.
 *
 * @access private
 */
export function usePopupTabOrder({
	inputRef,
	popupRef,
	onEnterPopup,
}: {
	inputRef: MutableRefObject<HTMLInputElement | null>;
	popupRef: MutableRefObject<HTMLDivElement | null>;
	/**
	 * Runs when `Tab` took the focus from the input into the popup.
	 */
	onEnterPopup: () => void;
}): {
	/**
	 * For a `Tab` in the input while the popup is open.
	 */
	handleInputTab: (event: KeyboardEvent<HTMLElement>) => void;
	handlePopupKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
} {
	function tabbables(): HTMLElement[] {
		return Array.from(popupRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
			isTabbable,
		);
	}

	/**
	 * Takes the popup out of the tab order for the step the browser is about to take. At the edge of
	 * the page that step would lead right back into it.
	 */
	function skipPopup(): void {
		const popup = popupRef.current;

		popup?.setAttribute('inert', '');
		setTimeout(() => popup?.removeAttribute('inert'));
	}

	function handleInputTab(event: KeyboardEvent<HTMLElement>): void {
		const first = event.shiftKey ? undefined : tabbables()[0];

		first?.focus();

		// An element that did not take the focus would hold the user in the input on every `Tab`.
		if (first === undefined || first.ownerDocument.activeElement !== first) {
			skipPopup();
			return;
		}

		event.preventDefault();
		onEnterPopup();
	}

	function handlePopupKeyDown(event: KeyboardEvent<HTMLElement>): void {
		if (event.key !== 'Tab' || event.defaultPrevented) {
			return;
		}

		const elements = tabbables();

		if (event.shiftKey && event.target === elements[0]) {
			event.preventDefault();
			inputRef.current?.focus();
		} else if (!event.shiftKey && event.target === elements[elements.length - 1]) {
			// Not prevented: the browser takes its step from here, to what follows the input.
			inputRef.current?.focus();
			skipPopup();
		}
	}

	return { handleInputTab, handlePopupKeyDown };
}
