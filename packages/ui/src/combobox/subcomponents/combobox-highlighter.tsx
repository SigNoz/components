import {
	type ComponentPropsWithoutRef,
	type MouseEvent,
	type PointerEvent,
	type ReactNode,
	type Ref,
	useImperativeHandle,
} from 'react';

/**
 * Moves the highlight of the list, which Base UI only lets the user do.
 *
 * @access private
 */
export type ComboboxHighlighterHandle = {
	moveTo: (row: Element) => void;
	drop: () => void;
	/**
	 * Whether the pointer last left a row without moving, since the row moved. False when it was the
	 * wheel that moved the row.
	 */
	isPointerAtRest: () => boolean;
};

type HighlightHandlers = Pick<
	ComponentPropsWithoutRef<'div'>,
	'onMouseMove' | 'onPointerLeave' | 'onPointerMove'
>;

/**
 * Hands the ways to move the highlight to `highlighterRef`. Renders nothing.
 *
 * Base UI has no way to set the highlight, so this calls the pointer handlers it gives a row and the
 * list.
 *
 * @access private
 */
export function ComboboxHighlighter({
	highlighterRef,
	onMouseMove,
	onPointerLeave,
	onPointerMove,
	isPointerAtRest,
}: HighlightHandlers &
	Pick<ComboboxHighlighterHandle, 'isPointerAtRest'> & {
		highlighterRef: Ref<ComboboxHighlighterHandle>;
	}): ReactNode {
	useImperativeHandle(
		highlighterRef,
		() => ({
			moveTo: (row) => onMouseMove?.({ currentTarget: row } as MouseEvent<HTMLDivElement>),
			drop: () => {
				// Base UI ignores a pointer that leaves while the keyboard is in use.
				onPointerMove?.({} as PointerEvent<HTMLDivElement>);
				onPointerLeave?.({ relatedTarget: null } as PointerEvent<HTMLDivElement>);
			},
			isPointerAtRest,
		}),
		[onMouseMove, onPointerLeave, onPointerMove, isPointerAtRest],
	);

	return null;
}
