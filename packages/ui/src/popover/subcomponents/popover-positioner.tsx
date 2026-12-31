import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import type { ReactNode } from 'react';
import { useLayerZIndex } from '../../lib/layer-z-index.js';
import { usePopupEventBoundary } from '../../lib/popup-event-boundary.js';
import { POPOVER_ALIGN_OFFSET, POPOVER_SIDE_OFFSET } from '../constants.js';
import styles from '../popover.module.scss';
import type { PopoverAnchorType, PopoverSideType } from '../types.js';

/**
 * Places the popup against its anchor, stacked above the layer that anchor sits in.
 *
 * Mounts on open, so the layer is read once per open, and again when the popup moves to another
 * `Popover.Trigger`. The offsets are fixed: good defaults, not knobs.
 *
 * @access private
 */
export function PopoverPositioner({
	trigger,
	side,
	align,
	anchor,
	shared,
	children,
}: {
	trigger: Element | null;
	side: PopoverSideType;
	align: NonNullable<PopoverPrimitive.Positioner.Props['align']>;
	anchor: PopoverAnchorType;
	/**
	 * Open for one of the handle's `Popover.Trigger`s, so the box is placed for the size the popup
	 * is moving to, and slides between them.
	 */
	shared: boolean;
	children: ReactNode;
}): ReactNode {
	const eventBoundary = usePopupEventBoundary();
	// The anchor is where the popup appears, so its layer is the one to clear. A popover a
	// handle shows has no trigger at all, and one a `Popover.Trigger` opened passes that trigger.
	const layerStyle = useLayerZIndex(anchor ?? trigger, 'var(--popover-z-index, 50)');

	return (
		<PopoverPrimitive.Positioner
			{...eventBoundary}
			side={side}
			align={align}
			sideOffset={POPOVER_SIDE_OFFSET}
			alignOffset={POPOVER_ALIGN_OFFSET}
			anchor={anchor}
			data-shared={shared || undefined}
			data-slot="popover-positioner"
			className={styles['popover__positioner']}
			style={layerStyle}
		>
			{children}
		</PopoverPrimitive.Positioner>
	);
}
