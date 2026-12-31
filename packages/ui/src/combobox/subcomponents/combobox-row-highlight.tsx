import type { MouseEvent, MouseEventHandler, ReactNode, RefObject } from 'react';
import { useIsomorphicLayoutEffect } from '../../lib/use-isomorphic-layout-effect.js';

/**
 * Moves the highlight to the row it is rendered in. Renders nothing.
 *
 * Base UI has no way to set the highlight, so this calls the pointer handler it gives the row. An
 * event sent to the row would open its tooltip too.
 *
 * @access private
 */
export function ComboboxRowHighlight({
	rowRef,
	onMouseMove,
	onHighlighted,
}: {
	rowRef: RefObject<HTMLDivElement | null>;
	onMouseMove: MouseEventHandler<HTMLDivElement> | undefined;
	onHighlighted: () => void;
}): ReactNode {
	useIsomorphicLayoutEffect(() => {
		// Base UI learns the new order of the rows in a commit that follows this one.
		queueMicrotask(() => {
			if (rowRef.current !== null) {
				onMouseMove?.({ currentTarget: rowRef.current } as MouseEvent<HTMLDivElement>);
				onHighlighted();
			}
		});
	}, [rowRef, onMouseMove, onHighlighted]);

	return null;
}
