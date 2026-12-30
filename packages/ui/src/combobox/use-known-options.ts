import { useState } from 'react';
import type { ComboboxOptionItemType } from './types.js';
import { replaceAll, selectedRows } from './utils.js';

const NO_ROWS: ReadonlyMap<string, ComboboxOptionItemType> = new Map();

/**
 * Every `item` row the combobox knows, by `value`: the rows of `items`, plus, while `remember` is
 * true, the row each selected value had in the last `items` that held it.
 *
 * With `filter: false` a server filters the rows, so a query can leave a selected row out of
 * `items`. Without its row the value would show its raw `value`, move under the `Custom` group and
 * lose its `removeDisabled` lock until the query clears. While the list filters itself, `items` is
 * the whole list, and a row it drops is gone.
 *
 * While the "all" row is on, no value names the rows it covers. The `removeDisabled` ones are
 * remembered then, since they stay selected once it is turned off.
 *
 * `keptValues` are remembered like selected ones: the list still shows them, or `value` may still take
 * them.
 *
 * @access private
 */
export function useKnownOptions(
	options: ReadonlyMap<string, ComboboxOptionItemType>,
	selectedValues: readonly string[],
	keptValues: readonly string[],
	remember: boolean,
	isAllOn: boolean,
): ReadonlyMap<string, ComboboxOptionItemType> {
	const [remembered, setRemembered] = useState(NO_ROWS);
	const wanted = isAllOn
		? replaceAll(keptValues, new Map([...remembered, ...options]))
		: [...new Set([...selectedValues, ...keptValues])];
	const rows = remember ? selectedRows(wanted, options, remembered) : NO_ROWS;

	// Adjusted while rendering, so no frame shows a selected value without the row it had.
	if (
		rows.size !== remembered.size ||
		[...rows].some(([value, row]) => remembered.get(value) !== row)
	) {
		setRemembered(rows);
	}

	const missing = [...rows].filter(([value]) => !options.has(value));

	return missing.length === 0 ? options : new Map([...options, ...missing]);
}
