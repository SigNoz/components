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
		let frame = 0;
		let isStopped = false;

		function move(): void {
			const row = rowRef.current;

			if (isStopped || row === null) {
				return;
			}

			if (row.hasAttribute('data-highlighted')) {
				onHighlighted();
				return;
			}

			onMouseMove?.({ currentTarget: row } as MouseEvent<HTMLDivElement>);
			// Base UI drops the move while it still takes the popup for a closing one, which lasts a frame
			// or two after a reopen.
			frame = requestAnimationFrame(move);
		}

		// Base UI learns the new order of the rows in a commit that follows this one.
		queueMicrotask(move);

		return () => {
			isStopped = true;
			cancelAnimationFrame(frame);
		};
	}, [rowRef, onMouseMove, onHighlighted]);

	return null;
}
