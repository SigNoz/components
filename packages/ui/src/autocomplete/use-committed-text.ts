import { useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';

/**
 * Decides when `onAfterChange` runs: once per text the user settles on, with the text the field
 * shows by then, which is the parent's when it refused or rewrote the change.
 *
 * A text the parent sets on its own, such as a name that arrives late or the old one put back after
 * a commit, is the new starting point, so leaving the field does not commit it.
 *
 * A parent may show the user's text long after `onChange`, from a transition or a timeout. Until
 * then it looks like a refusal, so a commit in between is kept for the moment the text shows.
 *
 * @access private
 */
export function useCommittedText(
	text: string,
	onAfterChange: ((value: string) => void) | undefined,
): {
	/**
	 * Runs `change`, which hands `next` to the parent.
	 */
	edit: (next: string, change: () => void) => void;
	commit: () => void;
	/**
	 * Commits a picked row. Reports nothing while the parent has yet to show it, since the field still
	 * has the text typed to find the row.
	 */
	commitPick: () => void;
} {
	const shownRef = useRef(text);
	const committedRef = useRef(text);
	const editedRef = useRef(false);
	/**
	 * The text the user wrote or picked, until the parent answers it.
	 */
	const requestedRef = useRef<string | undefined>(undefined);
	const commitsRequestedRef = useRef(false);

	function edit(next: string, change: () => void): void {
		editedRef.current = true;
		requestedRef.current = next;
		commitsRequestedRef.current = false;
		change();

		// After the render `change` asked for, so a text that is still the committed one was refused.
		queueMicrotask(() => {
			if (shownRef.current === committedRef.current) {
				editedRef.current = false;
			}
		});
	}

	function commit(): void {
		const shown = shownRef.current;
		const isUnchanged = shown === committedRef.current;

		editedRef.current = false;
		committedRef.current = shown;
		commitsRequestedRef.current = requestedRef.current !== undefined;

		if (!isUnchanged) {
			onAfterChange?.(shown);
		}
	}

	useIsomorphicLayoutEffect(() => {
		if (shownRef.current === text) {
			return;
		}

		shownRef.current = text;

		if (requestedRef.current === text) {
			requestedRef.current = undefined;
			editedRef.current = text !== committedRef.current;

			if (commitsRequestedRef.current) {
				commit();
			}
		} else if (editedRef.current) {
			requestedRef.current = undefined;
			editedRef.current = text !== committedRef.current;
		} else {
			committedRef.current = text;
		}
	});

	function commitPick(): void {
		if (requestedRef.current === undefined) {
			commit();
		} else {
			commitsRequestedRef.current = true;
		}
	}

	return { edit, commit, commitPick };
}
