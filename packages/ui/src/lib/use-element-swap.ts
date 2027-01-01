import { type Ref, type RefCallback, useRef, useState } from 'react';
import { setRef } from './merge-refs.js';
import { useIsomorphicLayoutEffect } from './use-isomorphic-layout-effect.js';

/**
 * Reports, for one render, that the element behind `ref` was replaced by another one.
 *
 * Base UI adds its hover listeners to the element it first saw. Turning the hover off for that
 * render and on again makes it add them to the new one.
 *
 * Those two renders can replace the element once more, when the trigger is a component that makes
 * a new one on each render. That is not another swap, or the two would never end: the hover comes
 * back on with whatever element the second one leaves.
 *
 * @access private
 */
export function useElementSwap<E extends Element>(
	ref: Ref<E> | undefined,
): { ref: RefCallback<E>; swapped: boolean } {
	const lastElementRef = useRef<E | null>(null);
	const isRearmingRef = useRef(false);
	const [swapped, setSwapped] = useState(false);

	useIsomorphicLayoutEffect(() => {
		if (swapped) {
			setSwapped(false);
			return;
		}

		isRearmingRef.current = false;
	}, [swapped]);

	const swapRef = (node: E | null): (() => void) | undefined => {
		const cleanup = setRef(ref, node);

		// React also calls a ref with `null` and the same element when the ref itself changes.
		if (node !== null && node !== lastElementRef.current) {
			if (lastElementRef.current !== null && !isRearmingRef.current) {
				isRearmingRef.current = true;
				setSwapped(true);
			}

			lastElementRef.current = node;
		}

		return cleanup;
	};

	return { ref: swapRef, swapped };
}
