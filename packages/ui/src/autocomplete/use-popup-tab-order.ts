import type { KeyboardEvent, MutableRefObject } from 'react';

const TABBABLE = 'a[href], button:not(:disabled), input:not(:disabled), [tabindex]';

/**
 * Puts what `Tab` can reach in the popup right after the input. The popup is portalled, so on its
 * own the browser goes from the input to whatever follows it on the page.
 *
 * @access private
 */
export function usePopupTabOrder({
	inputRef,
	popupRef,
}: {
	inputRef: MutableRefObject<HTMLInputElement | null>;
	popupRef: MutableRefObject<HTMLDivElement | null>;
}): {
	/**
	 * Moves the focus into the popup, and returns whether it had somewhere to go.
	 */
	tabIntoPopup: (event: KeyboardEvent<HTMLElement>) => boolean;
	handlePopupKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
} {
	function tabbables(): HTMLElement[] {
		return Array.from(popupRef.current?.querySelectorAll<HTMLElement>(TABBABLE) ?? []).filter(
			(element) => element.tabIndex >= 0,
		);
	}

	function tabIntoPopup(event: KeyboardEvent<HTMLElement>): boolean {
		const first = tabbables()[0];

		if (event.shiftKey || first === undefined) {
			return false;
		}

		event.preventDefault();
		first.focus();

		return true;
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
		}
	}

	return { tabIntoPopup, handlePopupKeyDown };
}
