/**
 * What kind of row an entry of `items` renders.
 */
export const ComboboxItemKind = {
	Item: 'item',
	Hint: 'hint',
	Group: 'group',
	Separator: 'separator',
} as const;

/**
 * What a row shows when its `label` renders nothing.
 */
export const COMBOBOX_EMPTY_LABEL = '<No label>';

/**
 * What the popup shows when it has no row to list, unless `noContent` says otherwise.
 */
export const COMBOBOX_EMPTY_CONTENT = 'No results found :/';

/**
 * The heading of the group that lists the selected values `items` does not have.
 */
export const COMBOBOX_CUSTOM_GROUP_LABEL = 'Custom';

/**
 * The heading of the group `selectedFirst` leads the list with.
 */
export const COMBOBOX_SELECTED_GROUP_LABEL = 'Selected';

/**
 * The gap between the trigger and the popup, in pixels.
 *
 * Not a custom property: Base UI takes the offset as a number on the positioner, so a token could
 * only reach it by reading computed style on every open.
 *
 * @access private
 */
export const COMBOBOX_SIDE_OFFSET = 4;

/**
 * @access private
 */
export const COMBOBOX_CLEAR_LABEL = 'Clear selection';

/**
 * @access private
 */
export const COMBOBOX_RETRY_LABEL = 'Retry';

/**
 * @access private
 */
export const COMBOBOX_LOADING_ANNOUNCEMENT = 'Loading results';

/**
 * How long a search runs before a screen reader hears about it, in milliseconds.
 *
 * @access private
 */
export const COMBOBOX_LOADING_ANNOUNCEMENT_DELAY = 1000;

/**
 * What follows the `Alt` key in the line under the list, with `allowOnly`.
 *
 * @access private
 */
export const COMBOBOX_ONLY_HINT = '+ click to select only one';

/**
 * The virtual list estimates every row with it, then measures.
 *
 * @access private
 */
export const COMBOBOX_ESTIMATED_ROW_SIZE = 38;

/**
 * How many lines the tooltip of the `+N` chip takes while the popup can list the rest, the line that
 * counts them included.
 *
 * @access private
 */
export const COMBOBOX_OVERFLOW_TOOLTIP_LINES = 6;

/**
 * How many names the tooltip of the `+N` chip puts in one column before it takes three. A
 * disabled or read-only combobox names every hidden value, and one column of them can be taller than
 * the screen.
 *
 * @access private
 */
export const COMBOBOX_OVERFLOW_TOOLTIP_COLUMN_ROWS = 12;
