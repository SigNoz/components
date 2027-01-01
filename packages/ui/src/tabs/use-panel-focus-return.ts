import { type FocusEvent, type MutableRefObject, useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';

/**
 * @access private
 */
export type PanelFocusProps = {
	onFocus: (event: FocusEvent<HTMLDivElement>) => void;
	onBlur: (event: FocusEvent<HTMLDivElement>) => void;
};

type FocusedPanel = {
	key: string;
	node: HTMLDivElement;
	/** Reports when the focused element leaves the panel, which React fires no blur for. */
	removals: MutationObserver;
};

function forgetPanel(focusedPanel: MutableRefObject<FocusedPanel | null>): void {
	focusedPanel.current?.removals.disconnect();
	focusedPanel.current = null;
}

/**
 * Moves focus to the newly active tab when a kept panel hides while the focus is inside it, for
 * example when a "Next" button in the panel sets `value`, so it never falls to the page body.
 *
 * Runs in a layout effect, before the browser moves focus out of the panel that turned `inert`.
 * Focus that already sits somewhere else, such as on the tab the user clicked, is left alone, and so
 * is focus that the panel lost in an earlier update.
 *
 * @access private
 */
export function usePanelFocusReturn(
	activeKey: string | undefined,
	listRef: MutableRefObject<HTMLDivElement | null>,
): (key: string) => PanelFocusProps {
	const focusedPanel = useRef<FocusedPanel | null>(null);

	useIsomorphicLayoutEffect(() => {
		const focused = focusedPanel.current;

		if (focused === null || focused.key === activeKey) {
			return;
		}

		forgetPanel(focusedPanel);

		const { activeElement, body } = focused.node.ownerDocument;
		// The body too: a button that the same update removed has already dropped its focus.
		const isLost =
			activeElement === null || activeElement === body || focused.node.contains(activeElement);

		if (isLost) {
			listRef.current?.querySelector<HTMLElement>('[data-slot="tabs-item"][data-active]')?.focus();
		}
	}, [activeKey, listRef]);

	return (key) => ({
		onFocus: ({ currentTarget, target }) => {
			forgetPanel(focusedPanel);

			// The callback runs after the layout effect above, so a removal in the same update as the tab
			// change still counts as focus lost by that change.
			const removals = new MutationObserver(() => {
				if (!target.isConnected) {
					forgetPanel(focusedPanel);
				}
			});
			removals.observe(currentTarget, { childList: true, subtree: true });

			focusedPanel.current = { key, node: currentTarget, removals };
		},
		onBlur: ({ currentTarget, relatedTarget }) => {
			// A window that loses focus blurs the element too, but keeps it as `activeElement`.
			if (
				!currentTarget.contains(relatedTarget) &&
				!currentTarget.contains(currentTarget.ownerDocument.activeElement)
			) {
				forgetPanel(focusedPanel);
			}
		},
	});
}
