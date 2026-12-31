import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import {
	type CSSProperties,
	type FocusEvent,
	type KeyboardEvent,
	type MutableRefObject,
	type ReactNode,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from 'react';
import { toCssLength } from '../../lib/css-length.js';
import { useLayerZIndex } from '../../lib/layer-z-index.js';
import { usePopupContainer } from '../../lib/popup-container.js';
import { useScrollEdges } from '../../lib/use-scroll-edges.js';
import { hasRenderableContent, partTestId } from '../../lib/utils.js';
import { Spinner } from '../../spinner/spinner.js';
import { COMBOBOX_EMPTY_CONTENT, COMBOBOX_SIDE_OFFSET } from '../constants.js';
import styles from '../combobox.module.scss';
import type {
	ComboboxAllItemType,
	ComboboxFooterActionType,
	ComboboxLoadErrorType,
	ComboboxProps,
	ComboboxSearchInputProps,
} from '../types.js';
import { useRenderedItemsReport } from '../use-rendered-items-report.js';
import { type ComboboxEntry, flattenComboboxRows } from '../utils.js';
import { ComboboxFooterAction } from './combobox-footer-action.js';
import type { ComboboxHighlighterHandle } from './combobox-highlighter.js';
import { ComboboxListBox } from './combobox-list-box.js';
import { ComboboxLoadError } from './combobox-load-error.js';
import { ComboboxLoadingStatus } from './combobox-loading-status.js';
import { ComboboxRows } from './combobox-rows.js';
import { ComboboxSearch } from './combobox-search.js';
import { ComboboxShortcutHint } from './combobox-shortcut-hint.js';
import { type ComboboxVirtualScroller, ComboboxVirtualRows } from './combobox-virtual-rows.js';

/**
 * @access private
 */
export type ComboboxPopupProps = {
	popupRef: MutableRefObject<HTMLDivElement | null>;
	onBlur: (event: FocusEvent<HTMLElement>) => void;
	trigger: Element | null;
	accessibleName: string | undefined;
	labelledBy: string | undefined;
	container: ComboboxProps['container'];
	contentMaxWidth: ComboboxProps['contentMaxWidth'];
	contentMaxHeight: ComboboxProps['contentMaxHeight'];
	searchInputProps: ComboboxSearchInputProps;
	onSearchInput: (text: string) => void;
	onSearchKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
	entries: readonly ComboboxEntry[];
	hasItems: boolean;
	optionCount: number;
	virtualized: boolean;
	open: boolean;
	onRenderedItemsChange: ((values: string[]) => void) | undefined;
	scrollerRef: MutableRefObject<ComboboxVirtualScroller | null>;
	highlighterRef: MutableRefObject<ComboboxHighlighterHandle | null>;
	onVirtualRowsCommit: () => void;
	loading: boolean;
	loadingContent: ReactNode;
	noContent: ReactNode;
	loadError: ComboboxLoadErrorType | undefined;
	incompleteContent: ReactNode;
	incompleteRef: MutableRefObject<HTMLDivElement | null>;
	footerAction: ComboboxFooterActionType | undefined;
	/**
	 * Runs the footer action's own `onClick` and closes the popup.
	 */
	onFooterPress: () => void;
	multiple: boolean;
	checkboxAtStart: boolean;
	createLabel: ((query: string) => ReactNode) | undefined;
	allItem: ComboboxAllItemType | undefined;
	allowOnly: boolean;
	/**
	 * Whether the list has a row `allowOnly` can select alone.
	 */
	hasOnlyRow: boolean;
	onLockedOnlyPress: (value: string) => void;
	rowToHighlight: string | null;
	onRowHighlighted: () => void;
	testId: string | undefined;
};

/**
 * The portalled popup: the search row, the scrolling rows, and under them the load error, the
 * `allowOnly` hint and the footer action.
 *
 * @access private
 */
export function ComboboxPopup({
	popupRef,
	onBlur,
	trigger,
	accessibleName,
	labelledBy,
	container,
	contentMaxWidth,
	contentMaxHeight,
	searchInputProps,
	onSearchInput,
	onSearchKeyDown,
	entries,
	hasItems,
	optionCount,
	virtualized,
	open,
	onRenderedItemsChange,
	scrollerRef,
	highlighterRef,
	onVirtualRowsCommit,
	loading,
	loadingContent,
	noContent,
	loadError,
	incompleteContent,
	incompleteRef,
	footerAction,
	onFooterPress,
	multiple,
	checkboxAtStart,
	createLabel,
	allItem,
	allowOnly,
	hasOnlyRow,
	onLockedOnlyPress,
	rowToHighlight,
	onRowHighlighted,
	testId,
}: ComboboxPopupProps): ReactNode {
	const popupContainer = usePopupContainer();
	// `viewportElement` is state, not a ref: the virtualizer reads its scroll element in a layout
	// effect, which runs before React attaches the ref of the viewport around it.
	const {
		ref: viewportRef,
		element: viewportElement,
		edges,
		measure,
	} = useScrollEdges<HTMLDivElement>();
	const virtualRows = useMemo(
		() => (virtualized ? flattenComboboxRows(entries) : []),
		[virtualized, entries],
	);
	const reportRenderedItems = useRenderedItemsReport(open, onRenderedItemsChange);

	const searchInputRef = useRef<HTMLInputElement>(null);
	const ignoresHeldEnterRef = useRef(false);
	const incompleteId = useId();
	const isSearching = searchInputProps.loading === true;
	// The "all" row is not one of the rows, so a list with nothing else in it is still empty, unless
	// it is what the query found.
	const [firstEntry] = entries;
	const isOnlyAllRow = entries.length === 1 && firstEntry?.kind === 'all' && !firstEntry.found;
	const isListEmpty = entries.length === 0 || isOnlyAllRow;
	const shownError = loading || isSearching ? undefined : loadError;

	// Whether the last request to settle failed with no rows. The search that follows is a retry of a
	// list that never loaded, so "no results" would be wrong until it settles.
	const hasFailedEmpty = loadError !== undefined && !hasItems;
	const [settledFailedEmpty, setSettledFailedEmpty] = useState(hasFailedEmpty);

	if (!loading && !isSearching && settledFailedEmpty !== hasFailedEmpty) {
		setSettledFailedEmpty(hasFailedEmpty);
	}

	const isRetryingEmpty = isSearching && settledFailedEmpty && !hasItems && isListEmpty;
	const showLoading = loading || isRetryingEmpty;
	const showIncomplete = hasRenderableContent(incompleteContent) && !loading && !isListEmpty;
	const shortcutHintId = useId();
	const showShortcutHint = allowOnly && hasOnlyRow && !loading;
	const describedBy = [showIncomplete && incompleteId, showShortcutHint && shortcutHintId]
		.filter(Boolean)
		.join(' ');

	// `useScrollEdges` observes the children the viewport had when it mounted. This line can come
	// later, and the fade would miss the overflow it adds, then and as its content changes.
	useEffect(() => {
		measure();

		const line = incompleteRef.current;

		if (!showIncomplete || line === null || typeof ResizeObserver === 'undefined') {
			return undefined;
		}

		const observer = new ResizeObserver(measure);
		observer.observe(line);

		return () => observer.disconnect();
	}, [showIncomplete, viewportElement, incompleteRef, measure]);

	// `Enter` retries as it goes down, and the retry moves the focus to the search row. Held on, the
	// key repeats there, where it would pick the highlighted row or close the popup.
	function handleKeyDownCapture(event: KeyboardEvent<HTMLElement>): void {
		if (event.key !== 'Enter') {
			return;
		}

		if (!event.repeat) {
			ignoresHeldEnterRef.current = false;
		} else if (ignoresHeldEnterRef.current) {
			event.preventDefault();
			event.stopPropagation();
		}
	}

	const popupStyle = {
		...(contentMaxWidth != null && {
			'--combobox-internal-max-inline-size': toCssLength(contentMaxWidth),
		}),
		...(contentMaxHeight != null && {
			'--combobox-internal-max-block-size': toCssLength(contentMaxHeight),
		}),
	} as CSSProperties;

	const statusRow = showLoading ? (
		<div
			data-slot="combobox-loading"
			data-testid={partTestId(testId, 'loading')}
			className={styles['combobox__loading']}
		>
			{loadingContent ?? <Spinner size={14} />}
		</div>
	) : isListEmpty && shownError === undefined ? (
		<div
			data-slot="combobox-empty"
			data-testid={partTestId(testId, 'empty')}
			className={styles['combobox__empty']}
		>
			{noContent ?? COMBOBOX_EMPTY_CONTENT}
		</div>
	) : null;

	const rowProps = {
		comboboxTestId: testId,
		multiple,
		checkboxAtStart,
		createLabel,
		allItem,
		onLockedOnlyPress: allowOnly ? onLockedOnlyPress : undefined,
		rowToHighlight,
		onRowHighlighted,
	};

	return (
		<BaseCombobox.Portal container={container === undefined ? popupContainer : container}>
			<ComboboxPositioner trigger={trigger}>
				<BaseCombobox.Popup
					ref={popupRef}
					data-slot="combobox-popup"
					data-checkbox-position={checkboxAtStart ? 'start' : undefined}
					aria-label={accessibleName}
					aria-labelledby={labelledBy}
					className={styles['combobox__popup']}
					style={popupStyle}
					onBlur={onBlur}
					onKeyDownCapture={handleKeyDownCapture}
				>
					<ComboboxSearch
						searchInputProps={searchInputProps}
						onInput={onSearchInput}
						onKeyDown={allowOnly ? onSearchKeyDown : undefined}
						keyShortcuts={allowOnly ? 'Alt+Enter' : undefined}
						describedBy={describedBy === '' ? undefined : describedBy}
						comboboxTestId={testId}
						inputRef={searchInputRef}
					/>
					{isSearching && <ComboboxLoadingStatus />}
					<div
						ref={viewportRef}
						data-slot="combobox-viewport"
						data-scroll-start={edges.start || undefined}
						data-scroll-end={edges.end || undefined}
						className={styles['combobox__viewport']}
						onScroll={measure}
					>
						{!isOnlyAllRow && statusRow}
						<BaseCombobox.List
							data-slot="combobox-list"
							aria-busy={isSearching || undefined}
							className={styles['combobox__list']}
							render={<ComboboxListBox highlighterRef={highlighterRef} />}
						>
							{loading ? null : virtualized ? (
								<ComboboxVirtualRows
									rows={virtualRows}
									optionCount={optionCount}
									scrollElement={viewportElement}
									scrollerRef={scrollerRef}
									onCommit={onVirtualRowsCommit}
									reportRenderedItems={reportRenderedItems}
									{...rowProps}
								/>
							) : (
								<ComboboxRows
									entries={entries}
									reportRenderedItems={reportRenderedItems}
									{...rowProps}
								/>
							)}
						</BaseCombobox.List>
						{isOnlyAllRow && statusRow}
						{showIncomplete && (
							<div
								ref={incompleteRef}
								id={incompleteId}
								data-slot="combobox-incomplete"
								data-testid={partTestId(testId, 'incomplete')}
								className={styles['combobox__incomplete']}
							>
								{incompleteContent}
							</div>
						)}
					</div>
					{shownError !== undefined && (
						<ComboboxLoadError
							error={shownError}
							isListEmpty={entries.length === 0}
							comboboxTestId={testId}
							searchInputRef={searchInputRef}
							onRetry={() => {
								// The line usually unmounts on retry, which would drop the focus to the body.
								searchInputRef.current?.focus();
								ignoresHeldEnterRef.current = true;
								shownError.onRetry?.();
							}}
						/>
					)}
					{showShortcutHint && <ComboboxShortcutHint id={shortcutHintId} comboboxTestId={testId} />}
					{footerAction !== undefined && (
						<ComboboxFooterAction
							action={footerAction}
							comboboxTestId={testId}
							onPress={onFooterPress}
						/>
					)}
				</BaseCombobox.Popup>
			</ComboboxPositioner>
		</BaseCombobox.Portal>
	);
}

/**
 * Mounts on open, so the layer around the trigger is read once per open.
 */
function ComboboxPositioner({
	trigger,
	children,
}: {
	trigger: Element | null;
	children: ReactNode;
}): ReactNode {
	const layerStyle = useLayerZIndex(trigger, 'var(--combobox-z-index, 50)');

	return (
		<BaseCombobox.Positioner
			side="bottom"
			align="start"
			sideOffset={COMBOBOX_SIDE_OFFSET}
			data-slot="combobox-positioner"
			className={styles['combobox__positioner']}
			style={layerStyle}
		>
			{children}
		</BaseCombobox.Positioner>
	);
}
