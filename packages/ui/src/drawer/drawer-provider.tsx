import type { ReactElement } from 'react';
import { DrawerPageInsetContext } from './drawer-page-inset-context.js';
import type { DrawerProviderProps } from './types.js';

/**
 * Sets defaults for the `Drawer`s under it, so an app sets them once near its root. A prop on a
 * drawer beats them, and so does a `DrawerProvider` closer to it. `pageInset` is for the `inspector`
 * drawers only.
 *
 * Without one, a drawer renders with its own props alone.
 *
 * @example
 * ```tsx
 * // The app publishes the height of its bottom strip on `body`. Every inspector ends above it
 * <DrawerProvider pageInset={{ bottom: 'var(--bottom-strip-height, 0px)' }}>
 *   <App />
 * </DrawerProvider>
 * ```
 */
export function DrawerProvider({ pageInset, children }: DrawerProviderProps): ReactElement {
	return (
		<DrawerPageInsetContext.Provider value={pageInset}>{children}</DrawerPageInsetContext.Provider>
	);
}
