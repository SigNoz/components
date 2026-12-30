import type { ReactNode } from 'react';
import { cn } from '../../lib/utils.js';
import { TooltipAnchor } from '../../tooltip/subcomponents/tooltip-anchor.js';
import { TooltipTriggerBoundary } from '../../tooltip/tooltip-trigger-context.js';
import styles from '../combobox.module.scss';
import { COMBOBOX_OVERFLOW_TOOLTIP_LINES } from '../constants.js';

/**
 * @access private
 */
export type ComboboxChipOverflowProps = {
	/**
	 * The values with no chip of their own, with the text that names each one.
	 */
	hidden: readonly { value: string; text: string }[];
	/**
	 * False while the trigger shows a reason of its own.
	 */
	hasTooltip: boolean;
	testId: string | undefined;
};

/**
 * The `+N` chip that stands for the values `maxDisplayedPills` hides.
 *
 * @access private
 */
export function ComboboxChipOverflow({
	hidden,
	hasTooltip,
	testId,
}: ComboboxChipOverflowProps): ReactNode {
	// The count takes a line of its own, so it replaces the last name instead of adding a line.
	const named =
		hidden.length > COMBOBOX_OVERFLOW_TOOLTIP_LINES
			? hidden.slice(0, COMBOBOX_OVERFLOW_TOOLTIP_LINES - 1)
			: hidden;
	const unnamedCount = hidden.length - named.length;

	return (
		<TooltipTriggerBoundary>
			<TooltipAnchor
				content={
					hasTooltip ? (
						<div className={styles['combobox__chip-overflow-list']}>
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
					) : null
				}
			>
				<span
					// eslint-disable-next-line jsx-a11y/prefer-tag-over-role -- a plain span takes no `aria-label`, and an <img> cannot hold the text.
					role="img"
					aria-label={`${hidden.length} more selected`}
					data-slot="combobox-chip-overflow"
					className={cn(styles['combobox__chip'], styles['combobox__chip-overflow'])}
					data-testid={testId}
				>
					+{hidden.length}
				</span>
			</TooltipAnchor>
		</TooltipTriggerBoundary>
	);
}
