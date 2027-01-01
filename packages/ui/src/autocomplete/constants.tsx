/**
 * What kind of row an entry of `items` renders.
 */
export const AutocompleteItemKind = {
	Item: 'item',
	Hint: 'hint',
	Group: 'group',
} as const;

/**
 * What a row shows when its `label` renders nothing.
 */
export const AUTOCOMPLETE_EMPTY_LABEL = '<No label>';

/**
 * What a screen reader hears for the default spinner row.
 *
 * @access private
 */
export const AUTOCOMPLETE_LOADING_LABEL = 'Loading suggestions';

/**
 * @access private
 */
export const AUTOCOMPLETE_RETRY_LABEL = 'Retry';

/**
 * The gap between the field and the popup, in pixels.
 *
 * Not a custom property: Base UI takes the offset as a number on the positioner, so a token could
 * only reach it by reading computed style on every open.
 *
 * @access private
 */
export const AUTOCOMPLETE_SIDE_OFFSET = 4;
