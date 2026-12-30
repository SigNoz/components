import { forwardRef, type Ref } from 'react';
import { partTestId, type RejectedProps } from '../../lib/utils.js';
import styles from '../input.module.scss';
import type { InputProps } from '../types.js';
import { useFieldControl } from '../use-field-control.js';
import { useNativeValue } from '../use-native-value.js';
import { getReasonTooltip, splitAttributes } from '../utils.js';
import { InputFrame, type InputMemberType } from './input-frame.js';

/**
 * @access private
 */
export type InputBaseProps = InputProps & {
	member?: InputMemberType;
	/**
	 * The bordered row around the `<input>`, for a member that places a popup against it.
	 */
	frameRef?: Ref<HTMLDivElement>;
};

/**
 * The plain `<input>` member: everything `Input` renders, and what `Input.Password` renders with
 * its own `type` and suffix.
 *
 * @access private
 */
export const InputBase = forwardRef<HTMLInputElement, InputBaseProps>(function InputBase(
	{
		size = 'md',
		variant = 'default',
		status,
		prefix,
		suffix,
		noFocusRing = false,
		disabled = false,
		disabledTooltip,
		readOnly = false,
		readOnlyTooltip,
		width,
		maxWidth,
		testId,
		member,
		frameRef,
		id,
		required,
		'aria-required': ariaRequired,
		'aria-describedby': ariaDescribedBy,
		'aria-invalid': ariaInvalid,
		value,
		defaultValue,
		nullable: _nullable,
		className: _className,
		style: _style,
		...props
	}: InputBaseProps & RejectedProps,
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
	const nativeValue = useNativeValue({
		component: member === 'password' ? 'Input.Password' : 'Input',
		value,
		defaultValue,
	});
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
			member={member}
			width={width}
			maxWidth={maxWidth}
			testId={testId}
			dataAttributes={data}
			prefix={prefix}
			suffix={suffix}
			reason={reason}
			hasReasonAnchor={hasReasonAnchor}
			frameRef={frameRef}
		>
			<input
				{...control}
				{...nativeValue}
				ref={ref}
				id={field.id}
				required={field.required}
				aria-required={field.ariaRequired}
				disabled={isDisabled}
				readOnly={readOnly}
				aria-describedby={field.ariaDescribedBy}
				aria-invalid={field.ariaInvalid}
				className={styles['input__field']}
				data-slot="input-field"
				data-testid={partTestId(testId, 'field')}
			/>
		</InputFrame>
	);
});
