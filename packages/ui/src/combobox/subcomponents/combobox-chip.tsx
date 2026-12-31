import { X } from '@signozhq/icons';
import type { MouseEvent, PointerEvent, ReactNode } from 'react';
import { toSearchText } from '../../lib/search-text.js';
import { useIsLabelTruncated } from '../../lib/useIsLabelTruncated.js';
import { TooltipAnchor } from '../../tooltip/subcomponents/tooltip-anchor.js';
import { TooltipStack } from '../../tooltip/subcomponents/tooltip-stack.js';
import {
	hasTooltipContent,
	type TooltipContentStackEntry,
} from '../../tooltip/tooltip-content-stack-context.js';
import { TooltipTriggerBoundary } from '../../tooltip/tooltip-trigger-context.js';
import styles from '../combobox.module.scss';

/**
 * @access private
 */
export type ComboboxChipProps = {
	value: string;
	label: ReactNode;
	locked: boolean;
	lockedTooltip: ReactNode;
	/**
	 * False while the whole combobox is disabled or read-only.
	 */
	removable: boolean;
	/**
	 * False while the trigger shows a reason of its own.
	 */
	hasTooltip: boolean;
	onRemove: (value: string) => void;
	testId: string | undefined;
};

// The chips sit inside the trigger, which opens the popup on press. A press on a remove button must
// stop at the button.
function stopPress(event: MouseEvent | PointerEvent): void {
	event.stopPropagation();
}

/**
 * One selected value. Its tooltip carries the reason it cannot be removed, then the full label
 * while the chip cuts it.
 *
 * @access private
 */
export function ComboboxChip({
	value,
	label,
	locked,
	lockedTooltip,
	removable,
	hasTooltip,
	onRemove,
	testId,
}: ComboboxChipProps): ReactNode {
	const [isLabelTruncated, labelRef] = useIsLabelTruncated(hasTooltip);
	const tooltip: TooltipContentStackEntry[] = [];

	if (removable && locked && hasTooltipContent(lockedTooltip)) {
		tooltip.push({ id: 'locked-tooltip', content: lockedTooltip });
	}

	if (isLabelTruncated) {
		tooltip.push({ id: 'label', content: label });
	}

	// The boundary keeps the tooltip on this chip instead of the whole trigger. The trigger's own can
	// have content at the same time, the names behind `+N`, and Base UI closes it over this one.
	return (
		<TooltipTriggerBoundary>
			<TooltipAnchor content={tooltip.length === 0 ? null : <TooltipStack items={tooltip} />}>
				<span
					data-slot="combobox-chip"
					data-disabled={locked || undefined}
					className={styles['combobox__chip']}
					{...(testId === undefined ? {} : { 'data-testid': testId })}
				>
					<span ref={labelRef} className={styles['combobox__chip-label']}>
						{label}
					</span>
					{removable && !locked && (
						<button
							type="button"
							tabIndex={-1}
							data-slot="combobox-chip-remove"
							aria-label={`Remove ${toSearchText(label) || value}`}
							className={styles['combobox__chip-remove']}
							onPointerDown={stopPress}
							onMouseDown={stopPress}
							onClick={(event) => {
								event.stopPropagation();
								onRemove(value);
							}}
							{...(testId === undefined ? {} : { 'data-testid': `${testId}-remove` })}
						>
							<X />
						</button>
					)}
				</span>
			</TooltipAnchor>
		</TooltipTriggerBoundary>
	);
}
