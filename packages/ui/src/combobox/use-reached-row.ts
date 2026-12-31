import { type MutableRefObject, useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';
import type { ComboboxHighlighterHandle } from './subcomponents/combobox-highlighter.js';
import type { ComboboxVirtualScroller } from './subcomponents/combobox-virtual-rows.js';
import type { ComboboxItemType } from './types.js';
import type { ComboboxOptionEntry } from './utils.js';

// Base UI drops a move while it still takes the popup for a closing one, which lasts a frame or two
// after a reopen. Past these frames the row never takes the highlight.
const MOVE_RETRY_FRAMES = 10;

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
	 * The row the highlight follows, by `rowId`. It stays while a pending answer hides the row, and is
	 * `null` once an answer leaves it out, until the user moves or the query changes.
	 */
	row: string | null | undefined;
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
	/**
	 * The `items` of the last answer, `undefined` while one is pending.
	 */
	answer: readonly ComboboxItemType[] | undefined;
	/**
	 * The row the user last picked, by `rowId`, until they move.
	 */
	picked: string | undefined;
	/**
	 * Whether the popup opened again while its exit animation ran. Base UI then leaves the highlight
	 * where it was, so the hook places it.
	 */
	isReopened: boolean;
	/**
	 * Whether the highlight waits for a virtual list to mount its row, or for Base UI to take a move.
	 */
	isWaiting: boolean;
	/**
	 * The frame that tries a dropped move again.
	 */
	frame: number;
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
 * Runs `retry` on each of the next `frames`, until it returns true.
 */
function retryOnFrames(state: HighlightState, frames: number, retry: () => boolean): void {
	state.frame = requestAnimationFrame(() => {
		if (!retry() && frames > 1) {
			retryOnFrames(state, frames - 1, retry);
		}
	});
}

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
 * pick whichever row took the place of the one the user reached. A row that a pending answer hides is
 * highlighted again once it is back. One that an answer leaves out leaves nothing highlighted until
 * the user moves or types.
 *
 * @access private
 */
export function useReachedRow({
	items,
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
	items: readonly ComboboxItemType[];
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
	 * Takes an open that comes before the exit animation of the last close ends.
	 */
	trackReopen: () => void;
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
	/**
	 * Whether nothing is highlighted because the row the user reached is not in the list.
	 */
	isReachedRowGone: () => boolean;
} {
	const stateRef = useRef<HighlightState>({
		rows,
		index: -1,
		row: undefined,
		isTyping: false,
		anchor: 'next',
		isCleared: false,
		answer: undefined,
		picked: undefined,
		isReopened: false,
		isWaiting: false,
		frame: 0,
		isShifted: false,
		isMoving: false,
	});

	function isQueryPending(): boolean {
		return isAnswerPending && (query.trim() !== '' || stateRef.current.isCleared);
	}

	// By value: the "all" row draws the rows it covers as selected too.
	function findSelected(): number {
		return rows.findIndex(
			({ value }) => typeof value === 'string' && selectedValues.includes(value),
		);
	}

	function findTarget(): number {
		const { rows: previousRows, isTyping, row, picked } = stateRef.current;

		if (isTyping) {
			// The other rows belong to an earlier query, and `Enter` would pick from it.
			if (isQueryPending()) {
				return rows[0]?.kind === 'create' ? 0 : -1;
			}

			// The selected row leads a whole list, as it does on open.
			const selected = query.trim() === '' ? findSelected() : -1;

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

	function move(element: Element | undefined): void {
		const state = stateRef.current;
		state.isMoving = true;

		if (element !== undefined) {
			highlighterRef.current?.moveTo(element);
		} else if (state.index !== -1) {
			highlighterRef.current?.drop();
		}

		state.isMoving = false;
	}

	function highlight(index: number): void {
		const state = stateRef.current;
		state.isWaiting = false;
		cancelAnimationFrame(state.frame);

		if (index === state.index) {
			return;
		}

		const element = index === -1 ? undefined : findElement(index);
		move(element);

		if (element === undefined && index !== -1 && virtualized) {
			state.isWaiting = true;
			scrollerRef.current?.scrollToOption(index, 'auto');
		} else if (element !== undefined && state.index !== index) {
			state.isWaiting = true;
			retryOnFrames(state, MOVE_RETRY_FRAMES, () => {
				// The user, or other rows, have settled the highlight meanwhile.
				if (!state.isWaiting || state.rows !== rows) {
					return true;
				}

				move(element);
				state.isWaiting = state.index !== index;

				return !state.isWaiting;
			});
		}
	}

	// No dependency list: what runs it is a list that differs from the last one settled on.
	useIsomorphicLayoutEffect(() => {
		const state = stateRef.current;
		const answer = isAnswerPending ? undefined : items;

		// An answer from a cache lands with no `isAnswerPending` before it.
		if (!open || (answer !== undefined && answer !== state.answer)) {
			state.isCleared = false;
		}

		state.answer = answer;

		if (!open) {
			state.rows = rows;
			state.row = undefined;
			state.isTyping = false;
			state.anchor = 'next';
			state.isReopened = false;
			state.isWaiting = false;
			return;
		}

		// The loading row stands in for the rows, so the highlight waits for the ones that follow it.
		if (loading || (state.rows === rows && state.anchor !== 'next')) {
			return;
		}

		const reopenedOn = state.isReopened ? findSelected() : -1;
		state.isReopened = false;

		if (reopenedOn !== -1) {
			state.row = rowId(rows[reopenedOn]);
			state.anchor = 'done';

			// The open scrolled the list to its start.
			if (virtualized) {
				scrollerRef.current?.scrollToOption(reopenedOn, 'auto');
			}
		} else if (state.anchor === 'next') {
			state.anchor = 'open';
		} else if (state.row !== undefined) {
			state.anchor = 'done';
		}

		let isMissing = false;

		if (state.isTyping || state.row !== undefined) {
			const target = findTarget();

			isMissing = !state.isTyping && target === -1;
			highlight(target);
		}

		state.rows = rows;
		state.isShifted = true;

		if (isMissing) {
			state.row = isAnswerPending ? state.row : null;
		} else if (!state.isWaiting) {
			state.row = rowId(rows[state.index]);
		}
	});

	return {
		trackQuery(next, isTyped) {
			const state = stateRef.current;
			state.isTyping = isTyped;

			if (state.row === null) {
				state.row = undefined;
			}

			state.anchor = isTyped ? 'done' : 'next';
			state.isCleared = isTyped && next.trim() === '' && (query.trim() !== '' || state.isCleared);
		},
		trackPick() {
			const state = stateRef.current;
			state.picked = state.row ?? undefined;
			state.isTyping = false;
		},
		trackReopen() {
			stateRef.current.isReopened = true;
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
				const element = findElement(findTarget());

				// Never by a scroll: a row that is not mounted is one the user scrolled away from.
				if (element !== undefined) {
					move(element);
				}

				if (element !== undefined || state.isTyping) {
					return false;
				}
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
		isReachedRowGone() {
			const { isTyping, row, index } = stateRef.current;

			return !isTyping && row !== undefined && index === -1;
		},
	};
}
