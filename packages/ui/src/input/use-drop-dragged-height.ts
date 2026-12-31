import { type RefObject, useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';

/**
 * The ref of a text area that loses the height the user dragged it to when `autoGrow` turns on or
 * off. The browser writes that height inline, where it would stop the growth. A height dragged
 * while `autoGrow` stays the same is kept.
 *
 * @access private
 */
export function useDropDraggedHeight(autoGrow: boolean): RefObject<HTMLTextAreaElement | null> {
	const fieldRef = useRef<HTMLTextAreaElement | null>(null);
	const previousAutoGrow = useRef(autoGrow);

	useIsomorphicLayoutEffect(() => {
		// Not on mount: the only height there is one that a callback ref of the caller just wrote.
		if (previousAutoGrow.current === autoGrow) {
			return;
		}

		previousAutoGrow.current = autoGrow;
		fieldRef.current?.style.removeProperty('height');
	}, [autoGrow]);

	return fieldRef;
}
