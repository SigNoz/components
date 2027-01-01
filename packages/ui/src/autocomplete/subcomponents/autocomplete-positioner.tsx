import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import type { MutableRefObject, ReactNode } from 'react';
import { useLayerZIndex } from '../../lib/layer-z-index.js';
import { usePopupEventBoundary } from '../../lib/popup-event-boundary.js';
import styles from '../autocomplete.module.scss';
import { AUTOCOMPLETE_SIDE_OFFSET } from '../constants.js';

/**
 * Mounts on open, so the layer around the field is read once per open.
 *
 * @access private
 */
export function AutocompletePositioner({
	frameRef,
	children,
}: {
	frameRef: MutableRefObject<HTMLDivElement | null>;
	children: ReactNode;
}): ReactNode {
	const layerStyle = useLayerZIndex(frameRef, 'var(--autocomplete-z-index, 50)');
	const eventBoundary = usePopupEventBoundary();

	return (
		<BaseAutocomplete.Positioner
			{...eventBoundary}
			anchor={frameRef}
			side="bottom"
			align="start"
			sideOffset={AUTOCOMPLETE_SIDE_OFFSET}
			data-slot="autocomplete-positioner"
			className={styles['autocomplete__positioner']}
			style={layerStyle}
		>
			{children}
		</BaseAutocomplete.Positioner>
	);
}
