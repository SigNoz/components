import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import {
	type ComponentPropsWithoutRef,
	forwardRef,
	type MouseEvent,
	type PointerEvent,
	type ReactNode,
	type Ref,
	useImperativeHandle,
	useRef,
} from 'react';

/**
 * Moves the highlight of the list, which Base UI only lets the user do.
 *
 * @access private
 */
export type ComboboxHighlighter = {
	moveTo: (row: Element) => void;
	drop: () => void;
	/**
	 * Whether the pointer last left a row without moving, since the row moved.
	 */
	isPointerAtRest: () => boolean;
};

type HighlightHandlers = Pick<
	ComponentPropsWithoutRef<'div'>,
	'onMouseMove' | 'onPointerLeave' | 'onPointerMove'
>;

function Highlighter({
	highlighterRef,
	onMouseMove,
	onPointerLeave,
	onPointerMove,
	isPointerAtRest,
}: HighlightHandlers &
	Pick<ComboboxHighlighter, 'isPointerAtRest'> & {
		highlighterRef: Ref<ComboboxHighlighter>;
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

/**
 * The listbox, with the highlighter of its rows.
 *
 * Base UI has no way to set the highlight, so the highlighter calls the pointer handlers it gives a
 * row. They come from a row of its own, which renders nothing: those of a listed row also open its
 * tooltip. Handing Base UI an empty list drops the highlight too, but it then forgets the elements
 * of the mounted rows, and `Enter` does nothing on the next one reached.
 *
 * @access private
 */
export const ComboboxListBox = forwardRef<
	HTMLDivElement,
	ComponentPropsWithoutRef<'div'> & { highlighterRef: Ref<ComboboxHighlighter> }
>(function ComboboxListBox({ highlighterRef, onPointerMoveCapture, ...props }, ref) {
	const pointerRef = useRef({ x: 0, y: 0, isAtRest: false });

	return (
		<>
			<div
				ref={ref}
				{...props}
				onPointerMoveCapture={(event) => {
					onPointerMoveCapture?.(event);
					pointerRef.current = { x: event.clientX, y: event.clientY, isAtRest: false };
				}}
				onPointerOutCapture={({ clientX, clientY }) => {
					const pointer = pointerRef.current;
					pointer.isAtRest = Math.abs(clientX - pointer.x) < 1 && Math.abs(clientY - pointer.y) < 1;
				}}
			/>
			<BaseCombobox.Item
				index={-1}
				render={({ onMouseMove, onPointerLeave }) => (
					<Highlighter
						highlighterRef={highlighterRef}
						onMouseMove={onMouseMove}
						onPointerLeave={onPointerLeave}
						onPointerMove={props.onPointerMove}
						isPointerAtRest={() => pointerRef.current.isAtRest}
					/>
				)}
			/>
		</>
	);
});
