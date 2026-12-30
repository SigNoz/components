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
	 * Reads the caret again, and returns the token the input shows now. It can be ahead of `token`,
	 * which follows on the next render.
	 */
	syncCaret: () => AutocompleteTokenType | null;
} {
	const [selection, setSelection] = useState<AutocompleteTokenType | null>(null);
	const token =
		getToken === undefined || selection === null ? null : selectedToken(getToken, text, selection);

	function syncCaret(): AutocompleteTokenType | null {
		const input = inputRef.current;

		if (getToken === undefined || input === null) {
			return null;
		}

		const start = input.selectionStart ?? input.value.length;
		const end = input.selectionEnd ?? start;

		setSelection((previous) =>
			previous?.start === start && previous.end === end ? previous : { start, end },
		);

		return selectedToken(getToken, input.value, { start, end });
	}

	return { token, caret: selection?.start ?? 0, syncCaret };
}
