import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import type { CSSProperties, FocusEvent, KeyboardEvent, MutableRefObject, ReactNode } from 'react';
import { toCssLength } from '../../lib/css-length.js';
import { usePopupContainer } from '../../lib/popup-container.js';
import { usePopupEventBoundary } from '../../lib/popup-event-boundary.js';
import { useScrollEdges } from '../../lib/use-scroll-edges.js';
import { hasRenderableContent, partTestId } from '../../lib/utils.js';
import { Spinner } from '../../spinner/spinner.js';
import styles from '../autocomplete.module.scss';
import { AUTOCOMPLETE_LOADING_LABEL } from '../constants.js';
import type {
	AutocompleteFooterActionType,
	AutocompleteItemType,
	AutocompleteLoadErrorType,
	AutocompleteProps,
} from '../types.js';
import { AutocompleteFooterAction } from './autocomplete-footer-action.js';
import { AutocompleteLoadError } from './autocomplete-load-error.js';
import { AutocompletePositioner } from './autocomplete-positioner.js';
import { AutocompleteRows } from './autocomplete-rows.js';

/**
 * @access private
 */
export type AutocompletePopupProps = {
	popupRef: MutableRefObject<HTMLDivElement | null>;
	frameRef: MutableRefObject<HTMLDivElement | null>;
	onBlur: (event: FocusEvent<HTMLElement>) => void;
	onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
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
	/**
	 * Absent while `loading`.
	 */
	loadError: AutocompleteLoadErrorType | undefined;
	/**
	 * Runs next to the `onRetry` of the error.
	 */
	onRetry: () => void;
	footerAction: AutocompleteFooterActionType | undefined;
	onFooterAction: () => void;
	inputRef: MutableRefObject<HTMLInputElement | null>;
	testId: string | undefined;
};

/**
 * @access private
 */
export function AutocompletePopup({
	popupRef,
	frameRef,
	onBlur,
	onKeyDown,
	accessibleName,
	labelledBy,
	container,
	contentMaxWidth,
	items,
	isDroppingHighlight,
	loading,
	loadingContent,
	noContent,
	loadError,
	onRetry,
	footerAction,
	onFooterAction,
	inputRef,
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
					onKeyDown={onKeyDown}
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
							{!loading && items.length === 0 && loadError === undefined && (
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
					{loadError !== undefined && (
						<AutocompleteLoadError
							error={loadError}
							isListEmpty={items.length === 0}
							autocompleteTestId={testId}
							inputRef={inputRef}
							onRetry={() => {
								// The line usually unmounts on retry, which would drop the focus to the body.
								inputRef.current?.focus();
								onRetry();
								loadError.onRetry?.();
							}}
						/>
					)}
					{footerAction !== undefined && (
						<AutocompleteFooterAction
							action={footerAction}
							autocompleteTestId={testId}
							inputRef={inputRef}
							onPress={() => {
								// The popup goes away with the button, and an action may still move the focus.
								inputRef.current?.focus();
								footerAction.onClick();
								onFooterAction();
							}}
						/>
					)}
				</BaseAutocomplete.Popup>
			</AutocompletePositioner>
		</BaseAutocomplete.Portal>
	);
}
