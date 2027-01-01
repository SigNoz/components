import { type RefObject, useRef, useState } from 'react';
import { useFormReset } from '../lib/use-form-reset.js';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';

/**
 * One stretch of picking, from the popup opening to it closing.
 */
type SelectionDraft = {
	/**
	 * The selection the end of the change is compared with. It follows `written` until the first
	 * pick, then is what the field showed before it, and never moves after that: whatever the parent
	 * makes of a pick, the change is reported.
	 */
	start: string[];
	/**
	 * `start` as the parent passed it, with an `''` no row holds. A server can leave the row of an `''`
	 * out during the change, and `value` then shows less than it did while it is still the same.
	 */
	heldStart: string[];
	/**
	 * The selection the parent last passed.
	 */
	written: string[];
	/**
	 * What the user picked and `written` does not hold yet.
	 */
	picks: string[] | null;
	hasPicked: boolean;
	/**
	 * The selections handed to the parent that `written` has not caught up with, oldest first.
	 */
	unanswered: string[][];
};

const NO_VALUES: string[] = [];

function hasSameValues(left: readonly string[], right: readonly string[]): boolean {
	if (left === right) {
		return true;
	}

	const values = new Set(left);

	return values.size === new Set(right).size && right.every((entry) => values.has(entry));
}

function followDraft(draft: SelectionDraft | null, written: string[]): SelectionDraft {
	if (draft === null) {
		return {
			start: written,
			heldStart: written,
			written,
			picks: null,
			hasPicked: false,
			unanswered: [],
		};
	}

	const { start, heldStart, hasPicked, unanswered } = draft;

	// A parent that refused the pick passes the same values as one that has not answered yet, and a
	// new array says nothing: many parents build one on every render.
	if (hasSameValues(draft.written, written)) {
		return draft;
	}

	// A parent that updates late passes the earlier picks back in order while the user is ahead, so
	// the oldest match is the answer: the user can tick a row and untick it again. React can render
	// such an answer together with a newer pick, which has to stay.
	const answered = unanswered.findIndex((entry) => hasSameValues(entry, written));

	if (answered !== -1 && answered < unanswered.length - 1) {
		return { ...draft, written, unanswered: unanswered.slice(answered + 1) };
	}

	return {
		start: hasPicked ? start : written,
		heldStart: hasPicked ? heldStart : written,
		written,
		picks: null,
		hasPicked,
		unanswered: [],
	};
}

/**
 * The selection a combobox with `onAfterChange` shows and changes. While the popup is open it holds
 * the picks `value` does not have yet, and `finishChange` reports them once. Without
 * `onAfterChange` it hands `selectedValues` and `commit` back as they are.
 *
 * @access private
 */
export function useSelectionDraft({
	selectedValues: written,
	commit: commitValues,
	toShownValues,
	onAfterChange,
	open,
	isInert,
	formResetRef,
}: {
	selectedValues: string[];
	commit: (next: string[]) => void;
	/**
	 * The selection the field shows for a held one, without an `''` no row holds. Only what it hands
	 * back is compared and reported. Called in handlers and effects, never while rendering.
	 */
	toShownValues: (values: string[]) => string[];
	onAfterChange: ((values: string[]) => void) | undefined;
	open: boolean;
	/**
	 * Whether the field is disabled or read-only, which closes the popup without `finishChange`.
	 */
	isInert: boolean;
	/**
	 * An element inside the field's form, whose reset drops the picks.
	 */
	formResetRef: RefObject<Element | null>;
}): {
	selectedValues: string[];
	/**
	 * The last selection reported, until the parent passes it back or another one is reported. A
	 * parent that saves it first shows the old `value` meanwhile.
	 */
	awaitedValues: string[];
	commit: (next: string[]) => void;
	/**
	 * Reports a selection that differs from the one the popup opened with. Call it as the popup
	 * closes, after the last `commit`.
	 */
	finishChange: () => void;
} {
	const [storedDraft, setDraft] = useState<SelectionDraft | null>(null);
	const draft = open && onAfterChange !== undefined ? followDraft(storedDraft, written) : null;

	// Adjusted while rendering, so no frame shows picks the parent has replaced.
	if (draft !== storedDraft) {
		setDraft(draft);
	}

	const [awaitedValues, setAwaitedValues] = useState(NO_VALUES);

	if (awaitedValues.length > 0 && hasSameValues(awaitedValues, written)) {
		setAwaitedValues(NO_VALUES);
	}

	const selectedValues = draft?.picks ?? written;
	const start = draft?.start ?? written;
	const heldStart = draft?.heldStart ?? written;
	const isUnreported = draft?.hasPicked === true;
	// A close can add typed text and report it before the next render.
	const changeRef = useRef({ start, heldStart, latest: selectedValues, isUnreported });

	useIsomorphicLayoutEffect(() => {
		const previous = changeRef.current;

		changeRef.current = { start, heldStart, latest: selectedValues, isUnreported };

		// `value` kept the pick, as with `disabled={isFetching}`, so the parent has to hear of it.
		if (
			isInert &&
			previous.isUnreported &&
			!hasSameValues(previous.heldStart, written) &&
			!hasSameValues(previous.start, toShownValues(written))
		) {
			onAfterChange?.(toShownValues(written));
		}
	});

	useFormReset(onAfterChange === undefined ? undefined : formResetRef, () => setDraft(null));

	function report(from: string[], values: string[]): void {
		const shown = toShownValues(values);

		if (!hasSameValues(from, shown)) {
			setAwaitedValues(shown);
			onAfterChange?.(shown);
		}
	}

	function commit(next: string[]): void {
		if (onAfterChange !== undefined && open) {
			// Read before the pick: a server-side list can forget the row of an `''` the pick removes.
			if (!changeRef.current.isUnreported) {
				changeRef.current.start = toShownValues(start);
			}

			const { start: from } = changeRef.current;

			changeRef.current.latest = next;
			// The parent can turn `disabled` on in `onChange`, and the pick then never renders open.
			changeRef.current.isUnreported = true;
			setDraft(
				(current) =>
					current && {
						...current,
						start: from,
						picks: next,
						hasPicked: true,
						unanswered: [...current.unanswered, next],
					},
			);
		}

		commitValues(next);

		if (onAfterChange !== undefined && !open) {
			report(toShownValues(selectedValues), next);
		}
	}

	function finishChange(): void {
		const { start: from, latest, isUnreported: hasPicks } = changeRef.current;

		changeRef.current.isUnreported = false;

		if (onAfterChange !== undefined && hasPicks) {
			changeRef.current.start = latest;
			report(from, latest);
		}
	}

	return { selectedValues, awaitedValues, commit, finishChange };
}
