import type { ReactNode } from 'react';
import { toSearchText } from '../lib/search-text.js';
import { hasRenderableContent } from '../lib/utils.js';
import { COMBOBOX_EMPTY_LABEL } from './constants.js';
import type { ComboboxAllItemType, ComboboxOptionItemType } from './types.js';

/**
 * What the trigger shows for a row: its `displayValue` or label.
 *
 * @access private
 */
export function displayedLabel(row: ComboboxAllItemType | ComboboxOptionItemType): ReactNode {
	const label = row.displayValue ?? row.label;

	return hasRenderableContent(label) ? label : COMBOBOX_EMPTY_LABEL;
}

/**
 * What the trigger shows for a selected value: its row's `displayValue` or label, or the value
 * itself when no row has it.
 *
 * @access private
 */
export function selectedValueLabel(
	value: string,
	options: ReadonlyMap<string, ComboboxOptionItemType>,
): ReactNode {
	const option = options.get(value);

	return option === undefined ? value : displayedLabel(option);
}

/**
 * `selectedValueLabel` as text, for a name or an announcement.
 *
 * @access private
 */
export function selectedValueText(
	value: string,
	options: ReadonlyMap<string, ComboboxOptionItemType>,
): string {
	return toSearchText(selectedValueLabel(value, options)) || value || COMBOBOX_EMPTY_LABEL;
}
