import { createContext } from 'react';
import type { DrawerPageInsetType } from './types.js';

/**
 * The `pageInset` of the closest `DrawerProvider`, `undefined` without one.
 *
 * @access private
 */
export const DrawerPageInsetContext = createContext<DrawerPageInsetType | undefined>(undefined);
