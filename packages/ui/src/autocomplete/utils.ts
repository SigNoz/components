import { normalizeSearchText, toSearchText } from '../lib/search-text.js';
import { AutocompleteItemKind } from './constants.js';
import type { AutocompleteItemType, AutocompleteOptionItemType } from './types.js';

/**
 * The entries whose rows match the query, a substring of the label's text or of the `value`. A
 * `query` of `undefined` keeps every row. A group left with no row is dropped either way.
 *
 * @access private
 */
export function filterAutocompleteItems(
	items: readonly AutocompleteItemType[],
	query: string | undefined,
): AutocompleteItemType[] {
	const normalized = normalizeSearchText((query ?? '').trim());

	function matches({ label, value }: AutocompleteOptionItemType): boolean {
		return (
			normalized === '' ||
			normalizeSearchText(value).includes(normalized) ||
			normalizeSearchText(toSearchText(label)).includes(normalized)
		);
	}

	return items.flatMap((entry): AutocompleteItemType[] => {
		if (entry.type === AutocompleteItemKind.Item) {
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
	return items.flatMap((entry) =>
		entry.type === AutocompleteItemKind.Group ? entry.items.map((row) => row.value) : [entry.value],
	);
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
 * A ref that does nothing. A row that switches to it signs up with Base UI again.
 *
 * @access private
 */
export function registerAgain(): void {}
