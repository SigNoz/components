import type { ReactNode } from 'react';
import { cn } from '../../lib/utils.js';
import { TooltipAnchor } from '../../tooltip/subcomponents/tooltip-anchor.js';
import { useRegisterTooltipContent } from '../../tooltip/tooltip-content-stack-context.js';
import { TooltipTriggerBoundary } from '../../tooltip/tooltip-trigger-context.js';
import styles from '../combobox.module.scss';
import {
	COMBOBOX_OVERFLOW_TOOLTIP_COLUMN_ROWS,
	COMBOBOX_OVERFLOW_TOOLTIP_LINES,
} from '../constants.js';
import { TOOLTIP_PRESS_PROPS } from '../stop-press.js';

/**
 * @access private
 */
export type ComboboxChipOverflowProps = {
	/**
	 * The values with no chip of their own, with the text that names each one.
	 */
	hidden: readonly { value: string; text: string }[];
	/**
	 * True while the whole combobox is disabled or read-only.
	 */
	isInert: boolean;
	/**
	 * True while every value is selected from the keyboard, the hidden ones included.
	 */
	selected: boolean;
	/**
	 * True while the trigger shows a disabled or read-only reason.
	 */
	triggerHasReason: boolean;
	testId: string | undefined;
};

/**
 * The `+N` chip that stands for the values `maxDisplayedPills` hides.
 *
 * @access private
 */
export function ComboboxChipOverflow({
	hidden,
	isInert,
	selected,
	triggerHasReason,
	testId,
}: ComboboxChipOverflowProps): ReactNode {
	// An inert combobox has no popup to list the rest in. Elsewhere the count takes a line of its own,
	// so it replaces the last name instead of adding a line.
	const named =
		isInert || hidden.length <= COMBOBOX_OVERFLOW_TOOLTIP_LINES
			? hidden
			: hidden.slice(0, COMBOBOX_OVERFLOW_TOOLTIP_LINES - 1);
	const unnamedCount = hidden.length - named.length;

	const names = (
		<div
			data-columns={named.length > COMBOBOX_OVERFLOW_TOOLTIP_COLUMN_ROWS || undefined}
			className={styles['combobox__chip-overflow-list']}
		>
			{named.map(({ value, text }) => (
				<div
					key={value}
					data-slot="combobox-chip-overflow-item"
					className={styles['combobox__chip-overflow-item']}
				>
					{text}
				</div>
			))}
			{unnamedCount > 0 && (
				<div
					data-slot="combobox-chip-overflow-item"
					className={styles['combobox__chip-overflow-item']}
				>
					{`and ${unnamedCount} more`}
				</div>
			)}
		</div>
	);

	// The popup of an inert combobox does not open, so the focus on the trigger is the only way a
	// keyboard reaches the names. Under a reason the chip itself adds them.
	useRegisterTooltipContent(isInert && !triggerHasReason ? names : null);

	const chip = (
		<TooltipAnchor content={names} contentProps={TOOLTIP_PRESS_PROPS}>
			<span
				// eslint-disable-next-line jsx-a11y/prefer-tag-over-role -- a plain span takes no `aria-label`, and an <img> cannot hold the text.
				role="img"
				aria-label={`${hidden.length} more selected`}
				data-slot="combobox-chip-overflow"
				data-selected={selected || undefined}
				className={cn(styles['combobox__chip'], styles['combobox__chip-overflow'])}
				data-testid={testId}
			>
				+{hidden.length}
			</span>
		</TooltipAnchor>
	);

	// With no boundary the names join the trigger's reason, on hover too.
	return triggerHasReason ? chip : <TooltipTriggerBoundary>{chip}</TooltipTriggerBoundary>;
}
