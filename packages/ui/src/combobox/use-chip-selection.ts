import { type ClipboardEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { formatCopiedValues, hasSameValues } from './utils.js';

/**
 * `active` is the chip the keys act on, and `anchor` the one a `Shift` selection started from, both
 * indexes of a shown chip. `all` is every value, the ones behind the `+N` chip included.
 *
 * @access private
 */
export type ChipSelection = {
	active: number | null;
	anchor: number | null;
	all: boolean;
};

/**
 * @access private
 */
export type ChipMove = 'previous' | 'next' | 'first' | 'last';

const NO_CHIP: ChipSelection = { active: null, anchor: null, all: false };

/**
 * The selection after a walking key, or `null` when the key is not for the chips.
 *
 * @access private
 */
export function moveChipSelection(
	selection: ChipSelection,
	move: ChipMove,
	extend: boolean,
	shownCount: number,
): ChipSelection | null {
	const last = shownCount - 1;
	const isIdle = selection.active === null && !selection.all;

	if (last < 0 || (isIdle && move !== 'previous')) {
		return null;
	}

	if (selection.all && extend && (move === 'next' || move === 'last')) {
		return selection;
	}

	const from = selection.all && extend ? last : selection.active;

	if (move === 'next' && !extend && (from === null || from >= last)) {
		return NO_CHIP;
	}

	const targets: Record<ChipMove, number> = {
		previous: from === null ? last : Math.max(0, from - 1),
		next: Math.min(last, (from ?? last) + 1),
		first: 0,
		last,
	};
	const active = targets[move];

	if (!extend) {
		return { active, anchor: null, all: false };
	}

	return { active, anchor: selection.all ? 0 : (selection.anchor ?? from ?? active), all: false };
}

/**
 * @access private
 */
export function isChipSelected({ active, anchor, all }: ChipSelection, index: number): boolean {
	return (
		all ||
		(active !== null &&
			anchor !== null &&
			index >= Math.min(active, anchor) &&
			index <= Math.max(active, anchor))
	);
}

type ChipState = {
	selection: ChipSelection;
	announcement: string;
	/**
	 * The values the indexes of `selection` belong to.
	 */
	values: readonly string[] | null;
	/**
	 * The values a removal started from. A controlled parent can answer late, and until it does the
	 * removal has not happened: nothing is drawn or announced.
	 */
	replaces: readonly string[] | null;
};

const IDLE: ChipState = { selection: NO_CHIP, announcement: '', values: null, replaces: null };

function countValues(count: number): string {
	return count === 1 ? '1 value' : `${count} values`;
}

function hasPageSelection(element: Element): boolean {
	return element.ownerDocument.getSelection()?.isCollapsed === false;
}

/**
 * @access private
 */
export type UseChipSelectionOptions = {
	/**
	 * False without `multiple`, while disabled and while the popup is open.
	 */
	enabled: boolean;
	values: readonly string[];
	/**
	 * How many values have a chip of their own. The keys walk only those.
	 */
	shownCount: number;
	locked: readonly string[];
	/**
	 * False while read-only. Walking and copying still work.
	 */
	canRemove: boolean;
	getText: (value: string) => string;
	onRemove: (values: readonly string[]) => void;
};

/**
 * @access private
 */
export type ChipSelectionControls = {
	selection: ChipSelection;
	/**
	 * What a polite live region says.
	 */
	announcement: string;
	/**
	 * Returns whether the key was for the chips.
	 */
	handleKeyDown: (event: KeyboardEvent<HTMLElement>) => boolean;
	handleCopy: (event: ClipboardEvent<HTMLElement>) => void;
	handleCut: (event: ClipboardEvent<HTMLElement>) => void;
	clear: () => void;
};

/**
 * Walks, selects, copies, cuts and removes the chips of a closed multiple combobox from the
 * keyboard. The focus stays on the trigger.
 *
 * @access private
 */
export function useChipSelection({
	enabled,
	values,
	shownCount,
	locked,
	canRemove,
	getText,
	onRemove,
}: UseChipSelectionOptions): ChipSelectionControls {
	const [state, setState] = useState(IDLE);
	const isCurrent = state.values !== null && hasSameValues(state.values, values);
	const isWaiting = state.replaces !== null && hasSameValues(state.replaces, values);

	// Adjusted while rendering, so no frame draws the state over chips it does not belong to.
	if (state !== IDLE && (!enabled || (!isCurrent && !isWaiting))) {
		setState(IDLE);
	} else if (isCurrent && state.replaces !== null) {
		setState({ ...state, replaces: null });
	}

	const isShown = isCurrent && enabled && (state.selection.active ?? 0) < Math.max(1, shownCount);
	const { selection, announcement } = isShown ? state : IDLE;
	const selected = values.filter((_, index) => isChipSelected(selection, index));
	const active = selection.active === null ? undefined : values[selection.active];

	const gotClipboardEventRef = useRef(false);

	function clear(): void {
		setState(IDLE);
	}

	function select(next: ChipSelection): void {
		const count = values.filter((_, index) => isChipSelected(next, index)).length;
		const nextActive = next.active === null ? undefined : values[next.active];
		let text = '';

		if (count > 0) {
			text = `${count} selected`;
		} else if (next.active !== null && nextActive !== undefined) {
			text = `${getText(nextActive)}, ${next.active + 1} of ${values.length}`;
		}

		setState({ selection: next, announcement: text, values: [...values], replaces: null });
	}

	function remove(targets: readonly string[]): void {
		const removed = values.filter((value) => targets.includes(value) && !locked.includes(value));
		const [first] = removed;

		if (!canRemove || first === undefined) {
			return;
		}

		const next = values.filter((value) => !removed.includes(value));
		const nextActive = Math.min(Math.max(0, values.indexOf(first) - 1), shownCount - 1);

		setState({
			selection: next.length === 0 || nextActive < 0 ? NO_CHIP : { ...NO_CHIP, active: nextActive },
			announcement: `${removed.length === 1 ? getText(first) : countValues(removed.length)} removed`,
			values: next,
			replaces: [...values],
		});
		onRemove(removed);
	}

	function valuesToCopy(isCut: boolean, trigger: Element): readonly string[] {
		if (!enabled || selected.length > 0) {
			return enabled ? selected : [];
		}

		// With no chip selected, text the user selected on the page is what they mean to copy.
		return isCut || hasPageSelection(trigger) ? [] : values;
	}

	function finishCopy(copied: readonly string[], isCut: boolean): void {
		if (isCut && canRemove && copied.some((value) => !locked.includes(value))) {
			remove(copied);
			return;
		}

		const text = `${countValues(copied.length)} copied`;

		setState({
			selection,
			// A live region stays silent when its text does not change, as on a second copy.
			announcement: announcement === text ? `${text}\u00a0` : text,
			values: [...values],
			replaces: null,
		});
	}

	const finishCopyRef = useRef(finishCopy);

	useEffect(() => {
		finishCopyRef.current = finishCopy;
	});

	function handleClipboard(event: ClipboardEvent<HTMLElement>, isCut: boolean): void {
		gotClipboardEventRef.current = true;
		const copied = valuesToCopy(isCut, event.currentTarget);

		if (copied.length > 0) {
			event.preventDefault();
			event.clipboardData.setData('text/plain', formatCopiedValues(copied));
			finishCopy(copied, isCut);
		}
	}

	// WebKit fires no `copy` or `cut` on a focused element with no text selected. The clipboard API
	// is not the first choice: it is missing on plain `http`.
	function copyWithoutEvent(isCut: boolean, trigger: Element): void {
		const copied = valuesToCopy(isCut, trigger);

		if (copied.length === 0) {
			return;
		}

		gotClipboardEventRef.current = false;
		window.setTimeout(() => {
			const clipboard = navigator.clipboard as Clipboard | undefined;

			if (!gotClipboardEventRef.current && clipboard !== undefined) {
				clipboard.writeText(formatCopiedValues(copied)).then(
					() => finishCopyRef.current(copied, isCut),
					// Refused by the browser: nothing was copied, so nothing is removed or announced.
					() => undefined,
				);
			}
		}, 0);
	}

	function handleKeyDown(event: KeyboardEvent<HTMLElement>): boolean {
		if (!enabled) {
			return false;
		}

		const { key, shiftKey, altKey } = event;
		const isCommand = event.ctrlKey || event.metaKey;

		if (isCommand && !shiftKey && !altKey) {
			const letter = key.toLowerCase();

			if (letter === 'a' && values.length > 0) {
				event.preventDefault();
				select({ ...NO_CHIP, all: true });
				return true;
			}

			if (letter === 'c' || letter === 'x') {
				copyWithoutEvent(letter === 'x', event.currentTarget);
				return false;
			}
		}

		const isEngaged = active !== undefined || selected.length > 0;

		if (key === 'Delete' || key === 'Backspace') {
			if (!isEngaged) {
				return false;
			}

			event.preventDefault();
			remove(selected.length > 0 || active === undefined ? selected : [active]);
			return true;
		}

		if (key === 'Escape' && isEngaged) {
			event.preventDefault();
			event.stopPropagation();
			clear();
			return true;
		}

		if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'Enter' || key === ' ') {
			clear();
			return false;
		}

		if (isCommand || altKey) {
			return false;
		}

		const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl';
		const moves: Record<string, ChipMove> = {
			ArrowLeft: isRtl ? 'next' : 'previous',
			ArrowRight: isRtl ? 'previous' : 'next',
			Home: 'first',
			End: 'last',
		};
		const move = moves[key];
		const next =
			move === undefined ? null : moveChipSelection(selection, move, shiftKey, shownCount);

		if (next === null) {
			return false;
		}

		event.preventDefault();
		select(next);
		return true;
	}

	return {
		selection,
		announcement,
		handleKeyDown,
		handleCopy: (event) => handleClipboard(event, false),
		handleCut: (event) => handleClipboard(event, true),
		clear,
	};
}
