import { forwardRef } from 'react';
import { mergeRefs } from '../../lib/merge-refs.js';
import { partTestId, type RejectedProps } from '../../lib/utils.js';
import styles from '../input.module.scss';
import type { InputTextAreaProps } from '../types.js';
import { useDropDraggedHeight } from '../use-drop-dragged-height.js';
import { useFieldControl } from '../use-field-control.js';
import { useNativeValue } from '../use-native-value.js';
import { getAutoGrowStyle, getReasonTooltip, splitAttributes } from '../utils.js';
import { InputFrame } from './input-frame.js';

/**
 * A multi-line text field. Reached as `Input.TextArea`, not imported on its own.
 *
 * The frame grows with its rows instead of taking the fixed field height, and aligns the status
 * icon with the first line. There are no `prefix` and `suffix` slots: adornments belong to a
 * one-line field. Everything else is `Input`.
 *
 * `rows` is the native attribute and sets the starting height. The field resizes vertically by
 * hand, or grows with its content once `maxRows` is set. `--input-textarea-resize` overrides the
 * resize handle in both cases.
 *
 * @example
 * ```tsx
 * <Input.TextArea rows={4} placeholder="Describe the incident..." />
 * ```
 *
 * @example
 * ```tsx
 * // Starts at 2 lines, grows to 8, then scrolls
 * <Input.TextArea rows={2} maxRows={8} placeholder="Describe the incident..." />
 * ```
 */
export const InputTextArea = forwardRef<HTMLTextAreaElement, InputTextAreaProps>(
	function InputTextArea(
		{
			size = 'md',
			variant = 'default',
			status,
			noFocusRing = false,
			disabled = false,
			disabledTooltip,
			readOnly = false,
			readOnlyTooltip,
			width,
			maxWidth,
			testId,
			id,
			required,
			'aria-required': ariaRequired,
			'aria-describedby': ariaDescribedBy,
			'aria-invalid': ariaInvalid,
			value,
			defaultValue,
			nullable: _nullable,
			rows,
			maxRows,
			className: _className,
			style: _style,
			...props
		}: InputTextAreaProps & RejectedProps,
		ref,
	) {
		const field = useFieldControl({
			id,
			status,
			required,
			ariaRequired,
			ariaDescribedBy,
			ariaInvalid,
		});
		const { control, data } = splitAttributes(props);
		const nativeValue = useNativeValue({ component: 'Input.TextArea', value, defaultValue });
		const autoGrowStyle = getAutoGrowStyle({ rows, maxRows });
		const autoGrow = autoGrowStyle !== undefined;
		const fieldRef = useDropDraggedHeight(autoGrow);
		const mergedRef = mergeRefs(ref, fieldRef);
		const isDisabled = disabled && !readOnly;
		const { reason, hasReasonAnchor } = getReasonTooltip({
			disabled,
			disabledTooltip,
			readOnly,
			readOnlyTooltip,
		});

		return (
			<InputFrame
				size={size}
				variant={variant}
				status={field.status}
				noFocusRing={noFocusRing}
				disabled={isDisabled}
				readOnly={readOnly}
				member="textarea"
				autoGrow={autoGrow}
				width={width}
				maxWidth={maxWidth}
				testId={testId}
				dataAttributes={data}
				prefix={null}
				suffix={null}
				reason={reason}
				hasReasonAnchor={hasReasonAnchor}
			>
				<textarea
					{...control}
					{...nativeValue}
					ref={mergedRef}
					rows={rows}
					id={field.id}
					required={field.required}
					aria-required={field.ariaRequired}
					disabled={isDisabled}
					readOnly={readOnly}
					aria-describedby={field.ariaDescribedBy}
					aria-invalid={field.ariaInvalid}
					className={styles['input__field']}
					style={autoGrowStyle}
					data-slot="input-field"
					data-testid={partTestId(testId, 'field')}
				/>
			</InputFrame>
		);
	},
);

InputTextArea.displayName = 'Input.TextArea';
