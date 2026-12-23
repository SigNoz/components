import type { ReactNode, RefObject } from 'react';
import { useFocusPanelOnRemoval } from '../use-focus-panel-on-removal.js';

/**
 * Renders nothing and runs `useFocusPanelOnRemoval` from inside the panel, so its effect runs when
 * the panel mounts. The dialog itself is mounted while closed, and has no panel then.
 *
 * @access private
 */
export function DialogFocusKeeper({
	panelRef,
}: {
	panelRef: RefObject<HTMLElement | null>;
}): ReactNode {
	useFocusPanelOnRemoval(panelRef);

	return null;
}
