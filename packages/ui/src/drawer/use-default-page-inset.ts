import { useContext } from 'react';
import { DialogContainerContext } from '../dialog/dialog-container-context.js';
import { DrawerPageInsetContext } from './drawer-page-inset-context.js';
import type { DrawerPageInsetType, DrawerProps, DrawerTypeType } from './types.js';

/**
 * The `pageInset` a drawer takes from the `DrawerProvider` above when it sets none.
 *
 * Only an `inspector` takes it: the page beside one stays usable, its chrome included. A `task`
 * blocks the page behind its backdrop, so it has no chrome to keep clear of.
 *
 * A container shows only part of the document, such as an element in fullscreen, so the chrome the
 * app keeps clear of may not be there. A drawer in one, its own `container` or the one of the
 * dialog it opens from, takes none.
 *
 * @access private
 */
export function useDefaultPageInset(
	type: DrawerTypeType,
	container: DrawerProps['container'],
): DrawerPageInsetType | undefined {
	const providedPageInset = useContext(DrawerPageInsetContext);
	const isInContainer = useContext(DialogContainerContext) || container !== undefined;

	return type === 'task' || isInContainer ? undefined : providedPageInset;
}
