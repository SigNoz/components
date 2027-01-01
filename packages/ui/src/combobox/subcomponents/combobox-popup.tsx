import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import {
	type CSSProperties,
	type FocusEvent,
	type MutableRefObject,
	type ReactNode,
	useMemo,
} from 'react';
import { toCssLength } from '../../lib/css-length.js';
import { useLayerZIndex } from '../../lib/layer-z-index.js';
import { usePopupContainer } from '../../lib/popup-container.js';
import { useScrollEdges } from '../../lib/use-scroll-edges.js';
import { partTestId } from '../../lib/utils.js';
import { Spinner } from '../../spinner/spinner.js';
import { COMBOBOX_EMPTY_CONTENT, COMBOBOX_SIDE_OFFSET } from '../constants.js';
import styles from '../combobox.module.scss';
import type {
	ComboboxFooterActionType,
	ComboboxProps,
	ComboboxSearchInputProps,
} from '../types.js';
import { useRenderedItemsReport } from '../use-rendered-items-report.js';
import { type ComboboxEntry, flattenComboboxRows } from '../utils.js';
import { ComboboxFooterAction } from './combobox-footer-action.js';
import { ComboboxRows } from './combobox-rows.js';
import { ComboboxSearch } from './combobox-search.js';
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
	entries: readonly ComboboxEntry[];
	optionCount: number;
	virtualized: boolean;
	open: boolean;
	onRenderedItemsChange: ((values: string[]) => void) | undefined;
	scrollerRef: MutableRefObject<ComboboxVirtualScroller | null>;
	loading: boolean;
	loadingContent: ReactNode;
	noContent: ReactNode;
	footerAction: ComboboxFooterActionType | undefined;
	/**
	 * Runs before the footer action's own `onClick`, so that `onClick` can still change the value.
	 */
	onFooterPress: () => void;
	onFooterAction: () => void;
	multiple: boolean;
	checkboxAtStart: boolean;
	createLabel: ((query: string) => ReactNode) | undefined;
	testId: string | undefined;
};

/**
 * The portalled popup: the search row, the scrolling rows, and the footer action under them.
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
	entries,
	optionCount,
	virtualized,
	open,
	onRenderedItemsChange,
	scrollerRef,
	loading,
	loadingContent,
	noContent,
	footerAction,
	onFooterPress,
	onFooterAction,
	multiple,
	checkboxAtStart,
	createLabel,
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

	const popupStyle = {
		...(contentMaxWidth != null && {
			'--combobox-internal-max-inline-size': toCssLength(contentMaxWidth),
		}),
		...(contentMaxHeight != null && {
			'--combobox-internal-max-block-size': toCssLength(contentMaxHeight),
		}),
	} as CSSProperties;

	const rowProps = { comboboxTestId: testId, multiple, checkboxAtStart, createLabel };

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
				>
					<ComboboxSearch
						searchInputProps={searchInputProps}
						onInput={onSearchInput}
						comboboxTestId={testId}
					/>
					<div
						ref={viewportRef}
						data-slot="combobox-viewport"
						data-scroll-start={edges.start || undefined}
						data-scroll-end={edges.end || undefined}
						className={styles['combobox__viewport']}
						onScroll={measure}
					>
						{loading && (
							<div
								data-slot="combobox-loading"
								data-testid={partTestId(testId, 'loading')}
								className={styles['combobox__loading']}
							>
								{loadingContent ?? <Spinner size={14} />}
							</div>
						)}
						{!loading && entries.length === 0 && (
							<div
								data-slot="combobox-empty"
								data-testid={partTestId(testId, 'empty')}
								className={styles['combobox__empty']}
							>
								{noContent ?? COMBOBOX_EMPTY_CONTENT}
							</div>
						)}
						<BaseCombobox.List data-slot="combobox-list" className={styles['combobox__list']}>
							{loading ? null : virtualized ? (
								<ComboboxVirtualRows
									rows={virtualRows}
									optionCount={optionCount}
									scrollElement={viewportElement}
									scrollerRef={scrollerRef}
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
					</div>
					{footerAction !== undefined && (
						<ComboboxFooterAction
							action={footerAction}
							comboboxTestId={testId}
							onBeforePress={onFooterPress}
							onPress={onFooterAction}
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
