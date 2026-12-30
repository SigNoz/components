import { type MutableRefObject, useState } from 'react';
import type { AutocompleteProps, AutocompleteTokenType } from './types.js';
import { selectedToken } from './utils.js';

/**
 * The part of the text the rows complete under `getToken`, for the caret as it was last read.
 *
 * The caret is state, since the browser moves it with no render. `syncCaret` reads it from the
 * input. Before the first read there is no token, so a field the user has not touched shows nothing.
 *
 * @access private
 */
export function useCaretToken({
	text,
	getToken,
	inputRef,
}: {
	text: string;
	getToken: AutocompleteProps['getToken'];
	inputRef: MutableRefObject<HTMLInputElement | null>;
}): {
	token: AutocompleteTokenType | null;
	caret: number;
	/**
	 * The token the input shows now. The browser may have moved the caret, and React not told yet.
	 */
	readToken: () => AutocompleteTokenType | null;
	/**
	 * Reads the caret again, and returns `readToken()`. It can be ahead of `token`, which follows on
	 * the next render.
	 */
	syncCaret: () => AutocompleteTokenType | null;
	/**
	 * Takes the caret a pick is about to place, so the token is right in the render that shows it.
	 */
	expectCaret: (caret: number) => void;
} {
	const [selection, setSelection] = useState<AutocompleteTokenType | null>(null);
	const token =
		getToken === undefined || selection === null ? null : selectedToken(getToken, text, selection);

	function readSelection(): AutocompleteTokenType | null {
		const input = inputRef.current;

		if (input === null) {
			return null;
		}

		const start = input.selectionStart ?? input.value.length;

		return { start, end: input.selectionEnd ?? start };
	}

	function readToken(): AutocompleteTokenType | null {
		const input = inputRef.current;
		const current = readSelection();

		return getToken === undefined || input === null || current === null
			? null
			: selectedToken(getToken, input.value, current);
	}

	function syncCaret(): AutocompleteTokenType | null {
		const current = readSelection();

		if (getToken !== undefined && current !== null) {
			setSelection((previous) =>
				previous?.start === current.start && previous.end === current.end ? previous : current,
			);
		}

		return readToken();
	}

	function expectCaret(caret: number): void {
		if (getToken !== undefined) {
			setSelection({ start: caret, end: caret });
		}
	}

	return { token, expectCaret, caret: selection?.start ?? 0, readToken, syncCaret };
}
