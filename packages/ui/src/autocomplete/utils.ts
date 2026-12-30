import { normalizeSearchText, toSearchText } from '../lib/search-text.js';
import { AutocompleteItemKind } from './constants.js';
import type {
	AutocompleteGroupChildType,
	AutocompleteItemType,
	AutocompleteTokenType,
} from './types.js';

function rowsOf(items: readonly AutocompleteItemType[]): AutocompleteGroupChildType[] {
	return items.flatMap((entry) =>
		entry.type === AutocompleteItemKind.Group ? entry.items : [entry],
	);
}

function rowSearchTexts(row: AutocompleteGroupChildType): string[] {
	const texts = [row.value, toSearchText(row.label)];

	return row.type === AutocompleteItemKind.Hint
		? [...texts, row.insertValue, row.searchMetadata ?? '']
		: texts;
}

/**
 * The entries whose rows match the query, a substring of the label's text or of the `value`. A
 * `query` of `undefined` keeps every row. A group left with no row is dropped either way.
 *
 * Once the query starts with the text of a hint, the user is past that step, so no hint matches.
 *
 * @access private
 */
export function filterAutocompleteItems(
	items: readonly AutocompleteItemType[],
	query: string | undefined,
): AutocompleteItemType[] {
	const normalized = normalizeSearchText((query ?? '').trim());
	// Not trimmed at the end: the `insertValue` of a hint often ends in a space.
	const start = normalizeSearchText((query ?? '').trimStart());
	const showHints =
		query === undefined ||
		!rowsOf(items).some(
			(row) =>
				row.type === AutocompleteItemKind.Hint &&
				start.startsWith(normalizeSearchText(row.insertValue)),
		);

	function matches(row: AutocompleteGroupChildType): boolean {
		if (row.type === AutocompleteItemKind.Hint && !showHints) {
			return false;
		}

		return (
			normalized === '' ||
			rowSearchTexts(row).some((text) => normalizeSearchText(text).includes(normalized))
		);
	}

	return items.flatMap((entry): AutocompleteItemType[] => {
		if (entry.type !== AutocompleteItemKind.Group) {
			return matches(entry) ? [entry] : [];
		}

		const rows = entry.items.filter(matches);

		return rows.length === 0 ? [] : [{ ...entry, items: rows }];
	});
}

/**
 * The `value` of every row, in the order the arrow keys walk them.
 *
 * @access private
 */
export function autocompleteRowValues(items: readonly AutocompleteItemType[]): string[] {
	return rowsOf(items).map((row) => row.value);
}

/**
 * The text a hint writes, or `undefined` when the row with that `value` is not a hint.
 *
 * @access private
 */
export function hintInsertValue(
	items: readonly AutocompleteItemType[],
	value: string,
): string | undefined {
	const row = rowsOf(items).find((candidate) => candidate.value === value);

	return row?.type === AutocompleteItemKind.Hint ? row.insertValue : undefined;
}

/**
 * Where the caret goes in the text a parent put in place of the typed one, by refusing the change
 * or rewriting it: as far from the end as the user left it, or from the start after a forward
 * delete, which moves only what follows the caret.
 *
 * @access private
 */
export function caretAfterRewrite({
	typed,
	shown,
	caret,
	inputType,
}: {
	typed: string;
	shown: string;
	caret: number;
	inputType: string | undefined;
}): number {
	const isForwardDelete = inputType?.startsWith('delete') && inputType.endsWith('Forward');

	return isForwardDelete ? caret : Math.max(0, shown.length - (typed.length - caret));
}

/**
 * The token at the start of the selection. It reaches the end of the selection, so a pick replaces
 * the selected text too.
 *
 * @access private
 */
export function selectedToken(
	getToken: (text: string, caret: number) => AutocompleteTokenType | null,
	text: string,
	selection: AutocompleteTokenType,
): AutocompleteTokenType | null {
	// A parent that shortens the text leaves the last caret behind its end.
	const caret = Math.min(selection.start, text.length);
	const token = getToken(text, caret);

	// `lastIndexOf` gives `-1`, which `slice` would count from the end of the text.
	if (
		token === null ||
		!(token.start >= 0 && token.start <= token.end && token.end <= text.length)
	) {
		return null;
	}

	if (caret < token.start || caret > token.end) {
		return token;
	}

	return { start: token.start, end: Math.max(token.end, Math.min(selection.end, text.length)) };
}

/**
 * What the built-in filter matches: the token up to the caret.
 *
 * @access private
 */
export function tokenQuery(text: string, token: AutocompleteTokenType, caret: number): string {
	return text.slice(token.start, caret);
}

/**
 * The text with the token replaced, and the caret right after the replacement.
 *
 * @access private
 */
export function replaceToken(
	text: string,
	{ start, end }: AutocompleteTokenType,
	replacement: string,
): { text: string; caret: number } {
	return {
		text: text.slice(0, start) + replacement + text.slice(end),
		caret: start + replacement.length,
	};
}

/**
 * A ref that does nothing. A row that switches to it signs up with Base UI again.
 *
 * @access private
 */
export function registerAgain(): void {}
