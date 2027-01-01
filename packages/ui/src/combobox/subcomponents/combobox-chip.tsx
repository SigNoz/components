import { X } from '@signozhq/icons';
import type { ReactNode } from 'react';
import { useIsLabelTruncated } from '../../lib/useIsLabelTruncated.js';
import { TooltipAnchor } from '../../tooltip/subcomponents/tooltip-anchor.js';
import { TooltipStack } from '../../tooltip/subcomponents/tooltip-stack.js';
import {
	hasTooltipContent,
	type TooltipContentStackEntry,
} from '../../tooltip/tooltip-content-stack-context.js';
import { TooltipTriggerBoundary } from '../../tooltip/tooltip-trigger-context.js';
import styles from '../combobox.module.scss';
import { stopPress, TOOLTIP_PRESS_PROPS } from '../stop-press.js';

/**
 * @access private
 */
export type ComboboxChipProps = {
	value: string;
	label: ReactNode;
	/**
	 * The label as text, for the name of the remove button.
	 */
	text: string;
	/**
	 * The chip the keys act on.
	 */
	active: boolean;
	/**
	 * Selected from the keyboard, to be copied, cut or removed with others.
	 */
	selected: boolean;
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

/**
 * One selected value. Its tooltip carries the reason it cannot be removed, then the full label
 * while the chip cuts it.
 *
 * @access private
 */
export function ComboboxChip({
	value,
	label,
	text,
	active,
	selected,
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
			<TooltipAnchor
				content={tooltip.length === 0 ? null : <TooltipStack items={tooltip} />}
				contentProps={TOOLTIP_PRESS_PROPS}
			>
				<span
					data-slot="combobox-chip"
					data-active={active || undefined}
					data-selected={selected || undefined}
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
							aria-label={`Remove ${text}`}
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
