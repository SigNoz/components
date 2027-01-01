import { type ClipboardEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { formatCopiedValues, hasSameOrderedValues, shortcutLetter } from './utils.js';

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

type ChipRemoval = {
	removed: readonly string[];
	/**
	 * The value whose chip becomes active once the removal shows, by value because a parent can also
	 * sort the list.
	 */
	next: string | null;
	announcement: string;
};

type ChipState = {
	selection: ChipSelection;
	announcement: string;
	/**
	 * The values the indexes of `selection` belong to.
	 */
	values: readonly string[];
	/**
	 * A removal the parent has not applied. It can answer late or never, and until it does the chips
	 * stay as they are and nothing is announced.
	 */
	removal: ChipRemoval | null;
	/**
	 * True from the first chip key until the user leaves the chips. `Delete` and `Backspace` never
	 * clear the field meanwhile, whatever the parent does to the value and with no chip left active.
	 */
	guarded: boolean;
};

const IDLE: ChipState = {
	selection: NO_CHIP,
	announcement: '',
	values: [],
	removal: null,
	guarded: false,
};

/**
 * The state without a selection that reaches past the shown chips, as when `maxDisplayedPills`
 * shrinks. The keys would act on values the `+N` chip does not draw as selected.
 */
function dropHiddenSelection(state: ChipState, shownCount: number): ChipState {
	const { active, anchor, all } = state.selection;

	if (Math.max(active ?? -1, anchor ?? -1) < shownCount) {
		return state;
	}

	return {
		...state,
		selection: {
			active: active !== null && active < shownCount ? active : null,
			anchor: null,
			all,
		},
		announcement: '',
	};
}

/**
 * The state once the field holds `values` and shows `shownCount` of them, or the same one when
 * neither changes it.
 */
function followValues(state: ChipState, values: readonly string[], shownCount: number): ChipState {
	if (state === IDLE) {
		return state;
	}

	if (hasSameOrderedValues(state.values, values)) {
		return dropHiddenSelection(state, shownCount);
	}

	const { selection, removal, guarded } = state;
	const isApplied = removal !== null && !removal.removed.some((value) => values.includes(value));
	const isReordered = hasSameOrderedValues([...state.values].sort(), [...values].sort());
	const activeValue = selection.active === null ? undefined : state.values[selection.active];

	if (!guarded) {
		return IDLE;
	}

	const nextActive = isApplied ? removal.next : activeValue;
	// Not `?? ''`: a row can hold an empty string.
	const index = nextActive == null ? -1 : values.indexOf(nextActive);
	const isWaiting = removal?.removed.every((value) => values.includes(value)) === true;

	return {
		selection: {
			active: index >= 0 && index < shownCount ? index : null,
			anchor: null,
			all: selection.all && isReordered,
		},
		announcement: isApplied ? removal.announcement : '',
		values: [...values],
		removal: isWaiting ? removal : null,
		guarded: true,
	};
}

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
	 * False without `multiple` and while the popup is open, which drops the state.
	 */
	enabled: boolean;
	/**
	 * Nothing is drawn and no key works, but the state stays: a parent can disable the field while it
	 * saves a removal.
	 */
	disabled: boolean;
	values: readonly string[];
	/**
	 * How many values have a chip of their own. The keys walk only those.
	 */
	shownCount: number;
	locked: readonly string[];
	/**
	 * False while read-only or disabled. Walking and copying still work while read-only.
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
	disabled,
	values,
	shownCount,
	locked,
	canRemove,
	getText,
	onRemove,
}: UseChipSelectionOptions): ChipSelectionControls {
	const [state, setState] = useState(IDLE);
	const current = enabled ? followValues(state, values, shownCount) : IDLE;

	// Adjusted while rendering, so no frame draws the state over chips it does not belong to.
	if (current !== state) {
		setState(current);
	}

	const { announcement } = current;
	const selection = disabled ? NO_CHIP : current.selection;
	const selected = values.filter((_, index) => isChipSelected(selection, index));
	const active = selection.active === null ? undefined : values[selection.active];

	const clipboardPressRef = useRef<'waiting' | 'answered' | 'fallback'>('answered');

	function clear(): void {
		setState(IDLE);
	}

	// A live region stays silent when its text does not change, as on a second copy or on the removal
	// of two chips with the same label.
	function renewed(text: string): string {
		return announcement === text ? `${text}\u00a0` : text;
	}

	function announce(text: string): void {
		setState({ ...current, announcement: renewed(text), values: [...values] });
	}

	function select(next: ChipSelection): void {
		const count = values.filter((_, index) => isChipSelected(next, index)).length;
		const nextActive = next.active === null ? undefined : values[next.active];
		let text = '';

		if (count > 0) {
			// The end that moved is named too, so nobody removes a chip they did not hear of.
			const name = next.all || nextActive === undefined ? '' : `${getText(nextActive)}, `;
			text = `${name}${count} selected`;
		} else if (next.active !== null && nextActive !== undefined) {
			text = `${getText(nextActive)}, ${next.active + 1} of ${values.length}`;
		}

		setState({
			selection: next,
			announcement: text,
			values: [...values],
			removal: null,
			// Walking past the last chip leaves the chips.
			guarded: next !== NO_CHIP,
		});
	}

	/**
	 * `from` is the selection the removal started on. A cut can finish late, after the user walked on
	 * or left the chips: it is still reported, and moves them nowhere.
	 */
	function remove(targets: readonly string[], from: ChipSelection): void {
		const removed = values.filter((value) => targets.includes(value) && !locked.includes(value));
		const [first] = removed;

		// A parent that answers late would hear of the same removal twice.
		if (!canRemove || first === undefined || current.removal !== null) {
			return;
		}

		if (current.guarded) {
			const rest = values.filter((value) => !removed.includes(value));
			const previous = rest[Math.max(0, values.indexOf(first) - 1)] ?? null;
			const name = removed.length === 1 ? getText(first) : countValues(removed.length);
			const hasWalkedOn = selection !== from && active !== undefined && !removed.includes(active);

			setState({
				selection,
				announcement: '',
				values: [...values],
				removal: {
					removed,
					next: hasWalkedOn ? active : previous,
					announcement: renewed(`${name} removed`),
				},
				guarded: true,
			});
		}

		onRemove(removed);
	}

	function valuesToCopy(isCut: boolean, trigger: Element): readonly string[] {
		// With no chip selected, text the user selected on the page is what they mean to copy.
		if (!enabled || disabled || (selected.length === 0 && (isCut || hasPageSelection(trigger)))) {
			return [];
		}

		// A paste reads a blank part as nothing, so an `''` would not come back.
		return (selected.length > 0 ? selected : values).filter((value) => value !== '');
	}

	function finishCopy(copied: readonly string[], isCut: boolean, from: ChipSelection): void {
		if (isCut && canRemove && copied.some((value) => !locked.includes(value))) {
			remove(copied, from);
			return;
		}

		announce(`${countValues(copied.length)} copied`);
	}

	const finishCopyRef = useRef(finishCopy);

	useEffect(() => {
		finishCopyRef.current = finishCopy;
	});

	function handleClipboard(event: ClipboardEvent<HTMLElement>, isCut: boolean): void {
		// The event of a key press the fallback already answered, late as on macOS.
		if (clipboardPressRef.current === 'fallback') {
			clipboardPressRef.current = 'answered';
			return;
		}

		clipboardPressRef.current = 'answered';
		const copied = valuesToCopy(isCut, event.currentTarget);
		// A script can send the event without it, as the tests of a consumer do.
		const clipboardData = event.clipboardData as DataTransfer | null | undefined;

		if (copied.length > 0 && clipboardData) {
			event.preventDefault();
			clipboardData.setData('text/plain', formatCopiedValues(copied));
			finishCopy(copied, isCut, selection);
		}
	}

	// WebKit fires no `copy` or `cut` on a focused element with no text selected. The clipboard API
	// is not the first choice: it is missing on plain `http`.
	function copyWithoutEvent(isCut: boolean, trigger: Element): void {
		const copied = valuesToCopy(isCut, trigger);

		if (copied.length === 0) {
			return;
		}

		clipboardPressRef.current = 'waiting';
		window.setTimeout(() => {
			const clipboard = navigator.clipboard as Clipboard | undefined;

			if (clipboardPressRef.current !== 'waiting' || clipboard === undefined) {
				return;
			}

			clipboardPressRef.current = 'fallback';
			clipboard.writeText(formatCopiedValues(copied)).then(
				() => finishCopyRef.current(copied, isCut, selection),
				// Refused by the browser: nothing was copied, so nothing is removed or announced.
				() => {
					clipboardPressRef.current = 'answered';
				},
			);
		}, 0);
	}

	function handleRemoveKey(isRepeat: boolean): void {
		const targets = selected.length > 0 || active === undefined ? selected : [active];
		const [first] = targets;

		if (!canRemove || first === undefined) {
			return;
		}

		if (targets.some((value) => !locked.includes(value))) {
			remove(targets, selection);
		} else if (!isRepeat) {
			const name = targets.length === 1 ? getText(first) : countValues(targets.length);
			announce(`${name} cannot be removed`);
		}
	}

	function handleKeyDown(event: KeyboardEvent<HTMLElement>): boolean {
		if (!enabled || disabled) {
			return false;
		}

		clipboardPressRef.current = 'answered';
		const { key, shiftKey, altKey } = event;
		const isCommand = event.ctrlKey || event.metaKey;

		if (isCommand && !shiftKey && !altKey) {
			const letter = shortcutLetter(event);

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
			if (!isEngaged && !current.guarded) {
				return false;
			}

			// The other cut of Windows and Linux, which the browser answers with a `cut` event.
			if (key === 'Delete' && shiftKey && !isCommand && !altKey) {
				copyWithoutEvent(true, event.currentTarget);
				return true;
			}

			event.preventDefault();

			if (current.removal === null) {
				handleRemoveKey(event.repeat);
			}

			return true;
		}

		if (key === 'Escape') {
			clear();

			if (isEngaged) {
				event.preventDefault();
				event.stopPropagation();
			}

			return isEngaged;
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
