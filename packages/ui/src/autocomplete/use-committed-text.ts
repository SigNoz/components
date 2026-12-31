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
 * then it looks like a refusal, so a commit in between is kept for the moment the text shows. Only
 * the text the user wrote tells that answer apart from a text the parent sets on its own, so a
 * parent that rewrites it has to do so in the render `onChange` asks for.
 *
 * @access private
 */
export function useCommittedText(
	text: string,
	onAfterChange: ((value: string) => void) | undefined,
): {
	/**
	 * Runs `change`, which hands `next` to the parent. Skipped for the text the field shows, unless
	 * an earlier edit may still land over it.
	 */
	edit: (next: string, change: () => void) => void;
	commit: () => void;
	/**
	 * Commits a picked row. Reports nothing while the parent has yet to show it, since the field
	 * still has the text typed to find the row.
	 */
	commitPick: () => void;
} {
	// A pick commits in the event whose render gave the parent the text, and has to run the callback
	// of that render.
	const onAfterChangeRef = useRef(onAfterChange);
	const shownRef = useRef(text);
	const committedRef = useRef(text);
	/**
	 * The text the user wrote or picked, until the parent answers it.
	 */
	const requestedRef = useRef<string | undefined>(undefined);
	/**
	 * Whether the next text is the parent's answer to `requestedRef`, even when it reads differently.
	 */
	const isAnsweringRef = useRef(false);
	const commitsRequestedRef = useRef(false);

	function edit(next: string, change: () => void): void {
		const isShown = next === shownRef.current;

		if (isShown && requestedRef.current === undefined) {
			return;
		}

		isAnsweringRef.current = true;
		requestedRef.current = isShown ? undefined : next;
		commitsRequestedRef.current = false;
		change();

		// After the render `change` asked for.
		queueMicrotask(() => {
			isAnsweringRef.current = false;
		});
	}

	function commit(): void {
		const shown = shownRef.current;
		const isUnchanged = shown === committedRef.current;

		committedRef.current = shown;
		commitsRequestedRef.current = requestedRef.current !== undefined;

		if (!isUnchanged) {
			onAfterChangeRef.current?.(shown);
		}
	}

	useIsomorphicLayoutEffect(() => {
		onAfterChangeRef.current = onAfterChange;

		if (shownRef.current === text) {
			return;
		}

		shownRef.current = text;

		if (requestedRef.current === text) {
			requestedRef.current = undefined;

			if (commitsRequestedRef.current) {
				commit();
			}
		} else if (isAnsweringRef.current && requestedRef.current !== undefined) {
			requestedRef.current = undefined;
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
