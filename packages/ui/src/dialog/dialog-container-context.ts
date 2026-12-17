import { createContext } from 'react';

/**
 * Whether a `Dialog`, an `AlertDialog` or a `Drawer` above renders in a `container`, which the ones
 * opened from it render in too.
 *
 * @access private
 */
export const DialogContainerContext = createContext(false);
