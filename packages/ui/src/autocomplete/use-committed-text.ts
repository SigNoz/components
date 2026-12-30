import { useRef } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';

/**
 * Decides when `onAfterChange` runs: once per text the user settles on, with the text the field
 * shows by then, which is the parent's when it refused or rewrote the change.
 *
 * A text the parent sets on its own, such as a name that arrives late or the old one put back after
 * a commit, is the new starting point, so leaving the field does not commit it.
 *
 * @access private
 */
export function useCommittedText(
	text: string,
	onAfterChange: ((value: string) => void) | undefined,
): { markEdited: () => void; commit: () => void } {
	const shownRef = useRef(text);
	const committedRef = useRef(text);
	const editedRef = useRef(false);

	useIsomorphicLayoutEffect(() => {
		shownRef.current = text;

		if (!editedRef.current) {
			committedRef.current = text;
		}
	}, [text]);

	function markEdited(): void {
		editedRef.current = true;
	}

	function commit(): void {
		const shown = shownRef.current;
		const isUnchanged = shown === committedRef.current;

		editedRef.current = false;
		committedRef.current = shown;

		if (!isUnchanged) {
			onAfterChange?.(shown);
		}
	}

	return { markEdited, commit };
}
