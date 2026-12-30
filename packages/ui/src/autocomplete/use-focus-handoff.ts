import { type MutableRefObject, useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';

/**
 * Gives the focus back to the input when a button of the popup goes away with it, by a press or not.
 * Call it from the component that renders the button, so the two have the same lifetime.
 *
 * @access private
 */
export function useFocusHandoff(
	inputRef: MutableRefObject<HTMLInputElement | null>,
): MutableRefObject<HTMLButtonElement | null> {
	const ref = useRef<HTMLButtonElement>(null);

	// A layout effect's cleanup runs while the button is still in the DOM. Any later and the focus has
	// already dropped to the body.
	useIsomorphicLayoutEffect(() => {
		const button = ref.current;
		const input = inputRef.current;

		return () => {
			if (button !== null && button.ownerDocument.activeElement === button) {
				input?.focus();
			}
		};
	}, [inputRef]);

	return ref;
}
