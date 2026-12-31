import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { type ComponentPropsWithoutRef, forwardRef, type Ref, useRef } from 'react';
import { ComboboxHighlighter, type ComboboxHighlighterHandle } from './combobox-highlighter.js';

/**
 * The listbox, with the highlighter of its rows.
 *
 * The handlers the highlighter calls come from a row of its own, which renders nothing: those of a
 * listed row also open its tooltip. Handing Base UI an empty list drops the highlight too, but it
 * then forgets the elements of the mounted rows, and `Enter` does nothing on the next one reached.
 *
 * @access private
 */
export const ComboboxListBox = forwardRef<
	HTMLDivElement,
	ComponentPropsWithoutRef<'div'> & { highlighterRef: Ref<ComboboxHighlighterHandle> }
>(function ComboboxListBox(
	{ highlighterRef, onPointerMoveCapture, onWheelCapture, ...props },
	ref,
) {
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
				onWheelCapture={(event) => {
					onWheelCapture?.(event);
					// The user moves the rows, so the next one to leave the pointer was left on purpose.
					pointerRef.current = { x: Number.NaN, y: Number.NaN, isAtRest: false };
				}}
				onPointerOutCapture={({ clientX, clientY }) => {
					const pointer = pointerRef.current;
					pointer.isAtRest = Math.abs(clientX - pointer.x) < 1 && Math.abs(clientY - pointer.y) < 1;
				}}
			/>
			<BaseCombobox.Item
				index={-1}
				render={({ onMouseMove, onPointerLeave }) => (
					<ComboboxHighlighter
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
