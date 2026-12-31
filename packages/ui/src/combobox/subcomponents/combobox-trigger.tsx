import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { ChevronDown } from '@signozhq/icons';
import {
	type AriaAttributes,
	type ClipboardEvent,
	forwardRef,
	type KeyboardEvent,
	type ReactNode,
	type Ref,
	useMemo,
} from 'react';
import { useIsLabelTruncated } from '../../lib/useIsLabelTruncated.js';
import { hasRenderableContent } from '../../lib/utils.js';
import { Spinner } from '../../spinner/spinner.js';
import { TooltipAnchor } from '../../tooltip/subcomponents/tooltip-anchor.js';
import { TooltipStack } from '../../tooltip/subcomponents/tooltip-stack.js';
import {
	hasTooltipContent,
	type TooltipContentStackEntry,
} from '../../tooltip/tooltip-content-stack-context.js';
import styles from '../combobox.module.scss';
import { displayedLabel, selectedValueLabel } from '../labels.js';
import type { ComboboxAllItemType, ComboboxOptionItemType } from '../types.js';
import type { ChipSelection } from '../use-chip-selection.js';
import { isAllSelected } from '../utils.js';
import { ComboboxChips } from './combobox-chips.js';

/**
 * @access private
 */
export type ComboboxTriggerProps = {
	forwardedProps: AriaAttributes & { [key: `data-${string}`]: unknown };
	id: string | undefined;
	accessibleName: string | undefined;
	labelledBy: string | undefined;
	multiple: boolean;
	values: readonly string[];
	options: ReadonlyMap<string, ComboboxOptionItemType>;
	displayValue: ((item: ComboboxOptionItemType | undefined) => ReactNode) | undefined;
	placeholder: string;
	maxDisplayedPills: number | undefined;
	allItem: ComboboxAllItemType | undefined;
	disabled: boolean;
	disabledTooltip: ReactNode;
	readOnly: boolean;
	readOnlyTooltip: ReactNode;
	loading: boolean;
	testId: string | undefined;
	chipSelection: ChipSelection;
	onRemove: (value: string) => void;
	onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
	onCopy: (event: ClipboardEvent<HTMLElement>) => void;
	onCut: (event: ClipboardEvent<HTMLElement>) => void;
	/**
	 * Called when the user presses the field or the focus leaves it.
	 */
	onChipsLeave: () => void;
};

/**
 * The field: the selected row's prefix and value, or the chips, the trailing glyph, and the
 * tooltip that carries the disabled or read-only reason and the truncated value.
 *
 * @access private
 */
export const ComboboxTrigger = forwardRef<HTMLElement, ComboboxTriggerProps>(
	function ComboboxTrigger(props, ref) {
		const {
			forwardedProps,
			id,
			accessibleName,
			labelledBy,
			multiple,
			values,
			options,
			displayValue,
			placeholder,
			maxDisplayedPills,
			allItem,
			disabled,
			disabledTooltip,
			readOnly,
			readOnlyTooltip,
			loading,
			testId,
			chipSelection,
			onRemove,
			onKeyDown,
			onCopy,
			onCut,
			onChipsLeave,
		} = props;

		const selected = values[0];
		// The "all" row is one value, so it reads as text in a multiple combobox too.
		const isAllOn = isAllSelected(values, allItem?.value);
		const hasChips = multiple && !isAllOn;
		const textContent: ReactNode =
			isAllOn && allItem !== undefined
				? displayedLabel(allItem)
				: displayValue
					? displayValue(selected === undefined ? undefined : options.get(selected))
					: selected === undefined
						? undefined
						: selectedValueLabel(selected, options);
		const hasValue = hasChips ? values.length > 0 : hasRenderableContent(textContent);
		// The `displayValue` prop decides the whole trigger, so it drops the row's prefix too.
		const prefix =
			multiple || displayValue || selected === undefined
				? undefined
				: options.get(selected)?.prefix;

		const [isValueTruncated, valueRef] = useIsLabelTruncated(!hasChips && hasValue);
		const hasDisabledTooltip = disabled && hasTooltipContent(disabledTooltip);
		const hasReadOnlyTooltip = !disabled && readOnly && hasTooltipContent(readOnlyTooltip);

		const tooltip = useMemo(() => {
			const stack: TooltipContentStackEntry[] = [];

			if (hasDisabledTooltip) {
				stack.push({ id: 'disabled-tooltip', content: disabledTooltip });
			}

			if (hasReadOnlyTooltip) {
				stack.push({ id: 'read-only-tooltip', content: readOnlyTooltip });
			}

			if (isValueTruncated) {
				stack.push({ id: 'value', content: textContent });
			}

			return stack.length === 0 ? null : <TooltipStack items={stack} />;
		}, [
			hasDisabledTooltip,
			disabledTooltip,
			hasReadOnlyTooltip,
			readOnlyTooltip,
			isValueTruncated,
			textContent,
		]);

		const content = hasChips ? (
			hasValue ? (
				<ComboboxChips
					values={values}
					selection={chipSelection}
					maxDisplayed={maxDisplayedPills}
					options={options}
					removable={!disabled && !readOnly}
					triggerHasReason={hasDisabledTooltip || hasReadOnlyTooltip}
					onRemove={onRemove}
					comboboxTestId={testId}
				/>
			) : (
				<span data-slot="combobox-placeholder" className={styles['combobox__placeholder']}>
					{placeholder}
				</span>
			)
		) : (
			<span
				ref={valueRef}
				data-slot={hasValue ? 'combobox-value' : 'combobox-placeholder'}
				className={hasValue ? styles['combobox__value'] : styles['combobox__placeholder']}
			>
				{hasValue ? textContent : placeholder}
			</span>
		);

		const trigger = (
			<BaseCombobox.Trigger
				{...forwardedProps}
				ref={ref as Ref<HTMLButtonElement>}
				id={id}
				nativeButton={!multiple}
				{...(multiple ? { render: <div /> } : {})}
				data-slot="combobox-trigger"
				aria-label={accessibleName}
				aria-labelledby={labelledBy}
				aria-disabled={disabled || undefined}
				aria-readonly={readOnly || undefined}
				data-disabled={disabled || undefined}
				data-readonly={readOnly || undefined}
				className={styles['combobox__trigger']}
				onKeyDown={onKeyDown}
				onCopy={onCopy}
				onCut={onCut}
				onPointerDown={onChipsLeave}
				onBlur={(event) => {
					// A switch to another window blurs the trigger too, and leaves it the active element.
					if (event.currentTarget.ownerDocument.activeElement !== event.currentTarget) {
						onChipsLeave();
					}
				}}
				{...(testId === undefined ? {} : { 'data-testid': testId })}
			>
				{prefix !== undefined && (
					<span
						data-slot="combobox-value-prefix"
						aria-hidden
						className={styles['combobox__value-prefix']}
					>
						{prefix}
					</span>
				)}
				{content}
				<span
					data-slot={loading ? 'combobox-spinner' : 'combobox-icon'}
					aria-hidden
					className={styles['combobox__icon']}
				>
					{loading ? <Spinner size={14} /> : <ChevronDown />}
				</span>
			</BaseCombobox.Trigger>
		);

		// Wrapped also with nothing to show, so toggling `disabled` or `allItem` does not remount the
		// trigger and drop its focus.
		return <TooltipAnchor content={tooltip}>{trigger}</TooltipAnchor>;
	},
);
