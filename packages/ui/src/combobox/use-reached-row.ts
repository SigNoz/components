import { type MutableRefObject, useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';
import type { ComboboxHighlighter } from './subcomponents/combobox-list-box.js';
import type { ComboboxVirtualScroller } from './subcomponents/combobox-virtual-rows.js';
import type { ComboboxOptionEntry } from './utils.js';

type HighlightState = {
	/**
	 * The rows the highlight was last settled on.
	 */
	rows: readonly ComboboxOptionEntry[];
	/**
	 * The index Base UI highlights, `-1` for none.
	 */
	index: number;
	/**
	 * The highlighted row, by `rowId`, which the highlight follows.
	 */
	row: string | undefined;
	/**
	 * Whether the user has typed and not moved since, which highlights the first row, whichever it is.
	 * While a query waits for its answer, only the create row: the others belong to an earlier query.
	 */
	isFirstRow: boolean;
	/**
	 * Whether Base UI may place the highlight, as it does on the selected row of a list that opens or
	 * whose query was cleared. `next` until the rows of that list are in, `done` once a row is
	 * highlighted and they change. Base UI also moves there each time the selected row changes place.
	 */
	anchor: 'next' | 'open' | 'done';
	/**
	 * Whether the highlight waits for a virtual list to mount its row.
	 */
	isWaiting: boolean;
	/**
	 * Whether the rows changed since the user last moved.
	 */
	isShifted: boolean;
	/**
	 * Whether this hook, not the user or Base UI, is moving the highlight.
	 */
	isMoving: boolean;
};

/**
 * What names a row across changes of the list. A selected value keeps its name when an answer
 * leaves it out and its row turns from an `item` into a `remembered` one.
 */
function rowId(row: ComboboxOptionEntry | undefined): string | undefined {
	return typeof row?.value === 'string' ? `value:${row.value}` : row?.key;
}

/**
 * Keeps the highlight on its row when the rows change. Base UI holds it by index, so `Enter` would
 * pick whichever row took the place of the one the user reached. A row that is gone leaves nothing
 * highlighted until the user moves or types.
 *
 * @access private
 */
export function useReachedRow({
	rows,
	open,
	loading,
	isQueryPending,
	hasValue,
	virtualized,
	popupRef,
	highlighterRef,
	scrollerRef,
}: {
	rows: readonly ComboboxOptionEntry[];
	open: boolean;
	loading: boolean;
	/**
	 * Whether `rows` are not the answer to the query yet.
	 */
	isQueryPending: boolean;
	hasValue: boolean;
	virtualized: boolean;
	popupRef: MutableRefObject<HTMLElement | null>;
	highlighterRef: MutableRefObject<ComboboxHighlighter | null>;
	scrollerRef: MutableRefObject<ComboboxVirtualScroller | null>;
}): {
	/**
	 * Takes every change of the query. `isTyped` is false when Base UI cleared it, after a pick or on
	 * close.
	 */
	trackQuery: (query: string, isTyped: boolean) => void;
	/**
	 * Takes every highlight Base UI reports, and returns whether the user caused it.
	 */
	trackHighlight: (index: number, reason: string) => boolean;
	/**
	 * Runs after each commit of the virtual rows, which mount on their own as the list scrolls.
	 */
	onVirtualRowsCommit: () => void;
} {
	const stateRef = useRef<HighlightState>({
		rows,
		index: -1,
		row: undefined,
		isFirstRow: false,
		anchor: 'next',
		isWaiting: false,
		isShifted: false,
		isMoving: false,
	});

	function findTarget(): number {
		const { isFirstRow, row } = stateRef.current;

		if (isFirstRow) {
			const [first] = rows;

			return first === undefined || (isQueryPending && first.kind !== 'create') ? -1 : 0;
		}

		return row === undefined ? -1 : rows.findIndex((entry) => rowId(entry) === row);
	}

	function findElement(index: number): Element | undefined {
		const selector = '[data-slot="combobox-item"]';
		const popup = popupRef.current;

		return virtualized
			? (popup?.querySelector(`${selector}[aria-posinset="${index + 1}"]`) ?? undefined)
			: popup?.querySelectorAll(selector)[index];
	}

	function highlight(index: number): void {
		const state = stateRef.current;
		state.isWaiting = false;

		if (index === state.index) {
			return;
		}

		const element = index === -1 ? undefined : findElement(index);
		state.isMoving = true;

		if (element !== undefined) {
			highlighterRef.current?.moveTo(element);
		} else if (state.index !== -1) {
			highlighterRef.current?.drop();
		}

		state.isMoving = false;

		if (element === undefined && index !== -1 && virtualized) {
			state.isWaiting = true;
			scrollerRef.current?.scrollToOption(index, 'auto');
		}
	}

	// No dependency list: what runs it is a list that differs from the last one settled on.
	useIsomorphicLayoutEffect(() => {
		const state = stateRef.current;

		if (!open) {
			state.rows = rows;
			state.row = undefined;
			state.isFirstRow = false;
			state.anchor = 'next';
			state.isWaiting = false;
			return;
		}

		// The loading row stands in for the rows, so the highlight waits for the ones that follow it.
		if (loading || (state.rows === rows && state.anchor !== 'next')) {
			return;
		}

		if (state.anchor === 'next') {
			state.anchor = 'open';
		} else if (state.row !== undefined) {
			state.anchor = 'done';
		}

		if (state.isFirstRow || state.row !== undefined) {
			highlight(findTarget());
		}

		state.rows = rows;
		state.isShifted = true;

		if (!state.isWaiting) {
			state.row = rowId(rows[state.index]);
		}
	});

	return {
		trackQuery(query, isTyped) {
			const state = stateRef.current;
			// With a blank query Base UI highlights the selected row, when there is one.
			state.isFirstRow = isTyped && (query.trim() !== '' || !hasValue);
			state.anchor = state.isFirstRow ? 'done' : 'next';
		},
		trackHighlight(index, reason) {
			const state = stateRef.current;
			state.index = index;

			if (state.isMoving) {
				return false;
			}

			const isMovedByUser = reason !== 'none';

			// Base UI reports whichever row took the place of the highlighted one. The effect settles it.
			if (!isMovedByUser && state.rows !== rows) {
				return false;
			}

			if (!isMovedByUser && state.anchor === 'done' && index !== -1) {
				highlight(findTarget());
				return false;
			}

			// The rows left the pointer, not the other way round.
			if (
				reason === 'pointer' &&
				index === -1 &&
				state.isShifted &&
				highlighterRef.current?.isPointerAtRest()
			) {
				highlight(findTarget());
				return false;
			}

			// An empty list has no highlight, and none to reach either.
			if (state.isFirstRow && index === -1 && (!isMovedByUser || rows.length === 0 || loading)) {
				return isMovedByUser;
			}

			state.row = rowId(rows[index]);
			state.isFirstRow = false;
			state.isWaiting = false;

			if (isMovedByUser) {
				state.anchor = 'done';
				state.isShifted = false;
			}

			return isMovedByUser;
		},
		onVirtualRowsCommit() {
			if (stateRef.current.isWaiting) {
				const index = findTarget();

				if (findElement(index) !== undefined) {
					highlight(index);
				}
			}
		},
	};
}
