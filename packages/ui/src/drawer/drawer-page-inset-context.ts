import { createContext } from 'react';
import type { DrawerPageInsetType, DrawerTypeType } from './types.js';

/**
 * The `pageInset` the closest `DrawerProvider` gives to each type of drawer, empty without one.
 *
 * @access private
 */
export const DrawerPageInsetContext = createContext<
	Partial<Record<DrawerTypeType, DrawerPageInsetType | undefined>>
>({});
