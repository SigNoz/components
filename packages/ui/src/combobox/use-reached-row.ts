import { type MutableRefObject, useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';
import type { ComboboxHighlighterHandle } from './subcomponents/combobox-highlighter.js';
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
	 * Whether the user has typed and not moved since, so the highlight is the component's to place.
	 */
	isTyping: boolean;
	/**
	 * Whether Base UI may place the highlight, as it does on the selected row of a list that opens or
	 * whose query a pick cleared. `next` until the rows of that list are in, `done` once a row is
	 * highlighted and they change. Base UI also moves there each time the selected row changes place.
	 */
	anchor: 'next' | 'open' | 'done';
	/**
	 * Whether the user cleared the query and no answer has landed since. An open with a blank query
	 * looks the same, but its rows are the ones to show.
	 */
	isCleared: boolean;
	isAnswerPending: boolean;
	/**
	 * The row the user last picked, by `rowId`, until they move.
	 */
	picked: string | undefined;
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
 * Whether a row is listed only because its value is, or was, selected.
 */
function isKept(row: ComboboxOptionEntry | undefined): boolean {
	return row?.kind === 'remembered' || row?.kind === 'custom';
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
	selectedValues,
	open,
	loading,
	query,
	isAnswerPending,
	virtualized,
	popupRef,
	highlighterRef,
	scrollerRef,
}: {
	rows: readonly ComboboxOptionEntry[];
	selectedValues: readonly string[];
	open: boolean;
	loading: boolean;
	query: string;
	isAnswerPending: boolean;
	virtualized: boolean;
	popupRef: MutableRefObject<HTMLElement | null>;
	highlighterRef: MutableRefObject<ComboboxHighlighterHandle | null>;
	scrollerRef: MutableRefObject<ComboboxVirtualScroller | null>;
}): {
	/**
	 * Takes every change of the query. `isTyped` is false when Base UI cleared it, after a pick or on
	 * close.
	 */
	trackQuery: (query: string, isTyped: boolean) => void;
	/**
	 * Takes every press on a row.
	 */
	trackPick: () => void;
	/**
	 * Takes every highlight Base UI reports, and returns whether the user caused it.
	 */
	trackHighlight: (index: number, reason: string) => boolean;
	/**
	 * Runs after each commit of the virtual rows, which mount on their own as the list scrolls.
	 */
	onVirtualRowsCommit: () => void;
	/**
	 * Whether the rows are not the answer to what the user typed or cleared yet.
	 */
	isQueryPending: () => boolean;
} {
	const stateRef = useRef<HighlightState>({
		rows,
		index: -1,
		row: undefined,
		isTyping: false,
		anchor: 'next',
		isCleared: false,
		isAnswerPending,
		picked: undefined,
		isWaiting: false,
		isShifted: false,
		isMoving: false,
	});

	function isQueryPending(): boolean {
		return isAnswerPending && (query.trim() !== '' || stateRef.current.isCleared);
	}

	function findTarget(): number {
		const { rows: previousRows, isTyping, row, picked } = stateRef.current;

		if (isTyping) {
			// The other rows belong to an earlier query, and `Enter` would pick from it.
			if (isQueryPending()) {
				return rows[0]?.kind === 'create' ? 0 : -1;
			}

			// The selected row leads a whole list, as it does on open. By value: the "all" row draws the
			// rows it covers as selected too.
			const selected =
				query.trim() === ''
					? rows.findIndex(
							({ value }) => typeof value === 'string' && selectedValues.includes(value),
						)
					: -1;

			return selected === -1 && rows.length > 0 ? 0 : selected;
		}

		if (row === undefined) {
			return -1;
		}

		const index = rows.findIndex((entry) => rowId(entry) === row);

		if (index !== -1 || row !== picked) {
			return index;
		}

		// The user unticked the row, which took it off the list, so the one below takes its place.
		const previous = previousRows.findIndex((entry) => rowId(entry) === row);

		return isKept(previousRows[previous]) ? Math.min(previous, rows.length - 1) : -1;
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

		if (!open || (state.isAnswerPending && !isAnswerPending)) {
			state.isCleared = false;
		}

		state.isAnswerPending = isAnswerPending;

		if (!open) {
			state.rows = rows;
			state.row = undefined;
			state.isTyping = false;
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

		if (state.isTyping || state.row !== undefined) {
			highlight(findTarget());
		}

		state.rows = rows;
		state.isShifted = true;

		if (!state.isWaiting) {
			state.row = rowId(rows[state.index]);
		}
	});

	return {
		trackQuery(next, isTyped) {
			const state = stateRef.current;
			state.isTyping = isTyped;
			state.anchor = isTyped ? 'done' : 'next';
			state.isCleared = isTyped && next.trim() === '' && (query.trim() !== '' || state.isCleared);
		},
		trackPick() {
			const state = stateRef.current;
			state.picked = state.row;
			state.isTyping = false;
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

			// The rows left the pointer, not the other way round, or the pointer left them while the user
			// types. The reason does not tell: right after a key Base UI reports a pointer as `keyboard`.
			if (
				isMovedByUser &&
				index === -1 &&
				state.isShifted &&
				(state.isTyping || highlighterRef.current?.isPointerAtRest())
			) {
				highlight(findTarget());
				return false;
			}

			// An empty list has no highlight, and none to reach either.
			if (state.isTyping && index === -1 && (!isMovedByUser || rows.length === 0 || loading)) {
				return isMovedByUser;
			}

			// A pick that leaves no highlight: Base UI would still count the next arrow key from its row.
			if (!isMovedByUser && index === -1 && state.picked !== undefined) {
				state.isMoving = true;
				highlighterRef.current?.drop();
				state.isMoving = false;
			}

			state.row = rowId(rows[index]);
			state.isTyping = false;
			state.isWaiting = false;

			if (isMovedByUser) {
				state.anchor = 'done';
				state.isShifted = false;
				state.picked = undefined;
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
		isQueryPending,
	};
}
