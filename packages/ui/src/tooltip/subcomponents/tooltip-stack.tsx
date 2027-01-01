import { Fragment, type ReactNode } from 'react';
import {
	hasTooltipContent,
	type TooltipContentStackEntry,
} from '../tooltip-content-stack-context.js';
import styles from '../tooltip.module.scss';

/**
 * @access private
 */
export type TooltipStackProps = {
	items: TooltipContentStackEntry[];
};

/**
 * @access private
 */
export function TooltipStack({ items }: TooltipStackProps): ReactNode {
	const filled = items.filter((item) => hasTooltipContent(item.content));

	if (filled.length === 0) {
		return null;
	}

	if (filled.length === 1) {
		return filled[0]?.content;
	}

	return (
		<div data-slot="tooltip-stack" className={styles['tooltip__stack']}>
			{filled.map((item, index) => (
				<Fragment key={item.id}>
					{index > 0 && (
						<div
							data-slot="tooltip-divider"
							aria-hidden="true"
							className={styles['tooltip__divider']}
						/>
					)}
					{/* A block per entry: directly in the flex column, each text run and element of a
					    sentence would become a row. */}
					<div>{item.content}</div>
				</Fragment>
			))}
		</div>
	);
}
