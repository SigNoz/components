import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import type { CSSProperties, FocusEvent, MutableRefObject, ReactNode } from 'react';
import { toCssLength } from '../../lib/css-length.js';
import { useLayerZIndex } from '../../lib/layer-z-index.js';
import { usePopupContainer } from '../../lib/popup-container.js';
import { usePopupEventBoundary } from '../../lib/popup-event-boundary.js';
import { useScrollEdges } from '../../lib/use-scroll-edges.js';
import { hasRenderableContent, partTestId } from '../../lib/utils.js';
import { Spinner } from '../../spinner/spinner.js';
import styles from '../autocomplete.module.scss';
import { AUTOCOMPLETE_LOADING_LABEL, AUTOCOMPLETE_SIDE_OFFSET } from '../constants.js';
import type { AutocompleteItemType, AutocompleteProps } from '../types.js';
import { AutocompleteRows } from './autocomplete-rows.js';

/**
 * @access private
 */
export type AutocompletePopupProps = {
	popupRef: MutableRefObject<HTMLDivElement | null>;
	frameRef: MutableRefObject<HTMLDivElement | null>;
	onBlur: (event: FocusEvent<HTMLElement>) => void;
	accessibleName: string | undefined;
	labelledBy: string | undefined;
	container: AutocompleteProps['container'];
	contentMaxWidth: AutocompleteProps['contentMaxWidth'];
	/**
	 * The rows to list, already filtered. Empty while `loading`.
	 */
	items: readonly AutocompleteItemType[];
	isDroppingHighlight: boolean;
	loading: boolean;
	loadingContent: ReactNode;
	noContent: ReactNode;
	testId: string | undefined;
};

/**
 * @access private
 */
export function AutocompletePopup({
	popupRef,
	frameRef,
	onBlur,
	accessibleName,
	labelledBy,
	container,
	contentMaxWidth,
	items,
	isDroppingHighlight,
	loading,
	loadingContent,
	noContent,
	testId,
}: AutocompletePopupProps): ReactNode {
	const popupContainer = usePopupContainer();
	const eventBoundary = usePopupEventBoundary();
	const { ref: viewportRef, edges, measure } = useScrollEdges<HTMLDivElement>();

	const popupStyle = {
		...(contentMaxWidth != null && {
			'--autocomplete-internal-max-inline-size': toCssLength(contentMaxWidth),
		}),
	} as CSSProperties;

	return (
		<BaseAutocomplete.Portal
			{...eventBoundary}
			container={container === undefined ? popupContainer : container}
		>
			<AutocompletePositioner frameRef={frameRef}>
				<BaseAutocomplete.Popup
					ref={popupRef}
					data-slot="autocomplete-popup"
					className={styles['autocomplete__popup']}
					style={popupStyle}
					onBlur={onBlur}
				>
					<div
						ref={viewportRef}
						data-slot="autocomplete-viewport"
						data-scroll-start={edges.start || undefined}
						data-scroll-end={edges.end || undefined}
						className={styles['autocomplete__viewport']}
						onScroll={measure}
					>
						{/* Not `Status`: with no row and no `Empty` mounted, Base UI lets the `Escape` that
						    closes the popup reach the dialog around it. */}
						<BaseAutocomplete.Empty data-slot="autocomplete-status">
							{loading && (
								<div
									data-slot="autocomplete-loading"
									data-testid={partTestId(testId, 'loading')}
									className={styles['autocomplete__loading']}
								>
									{hasRenderableContent(loadingContent) ? (
										loadingContent
									) : (
										<>
											<Spinner size={14} />
											<span className={styles['autocomplete__visually-hidden']}>
												{AUTOCOMPLETE_LOADING_LABEL}
											</span>
										</>
									)}
								</div>
							)}
							{!loading && items.length === 0 && (
								<div
									data-slot="autocomplete-empty"
									data-testid={partTestId(testId, 'empty')}
									className={styles['autocomplete__empty']}
								>
									{noContent}
								</div>
							)}
						</BaseAutocomplete.Empty>
						<BaseAutocomplete.List
							data-slot="autocomplete-list"
							aria-label={accessibleName}
							aria-labelledby={labelledBy}
							className={styles['autocomplete__list']}
						>
							<AutocompleteRows
								items={items}
								isDroppingHighlight={isDroppingHighlight}
								autocompleteTestId={testId}
							/>
						</BaseAutocomplete.List>
					</div>
				</BaseAutocomplete.Popup>
			</AutocompletePositioner>
		</BaseAutocomplete.Portal>
	);
}

/**
 * Mounts on open, so the layer around the field is read once per open.
 */
function AutocompletePositioner({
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
