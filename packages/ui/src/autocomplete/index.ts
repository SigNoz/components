// #region css-tokens
/**
 * CSS Tokens for autocomplete
 * Prefix: `--autocomplete-`
 *
 * | Token | Default |
 * |-------|---------|
 * | `--autocomplete-empty-color` | `var(--l3-foreground)` |
 * | `--autocomplete-empty-font-family` | `var(--paragraph-base-400-font-family)` |
 * | `--autocomplete-empty-font-size` | `var(--paragraph-base-400-font-size)` |
 * | `--autocomplete-empty-font-weight` | `var(--paragraph-base-400-font-weight)` |
 * | `--autocomplete-empty-letter-spacing` | `var(--paragraph-base-400-letter-spacing)` |
 * | `--autocomplete-empty-line-height` | `var(--paragraph-base-400-line-height)` |
 * | `--autocomplete-empty-text-transform` | `var(--paragraph-base-400-text-transform)` |
 * | `--autocomplete-footer-border-color` | `var(--l2-border)` |
 * | `--autocomplete-footer-border-style` | `solid` |
 * | `--autocomplete-footer-border-width` | `1px` |
 * | `--autocomplete-footer-display` | `flex` |
 * | `--autocomplete-footer-flex-direction` | `column` |
 * | `--autocomplete-footer-flex-shrink` | `0` |
 * | `--autocomplete-footer-margin-block-start` | `0` |
 * | `--autocomplete-footer-padding-block-start` | `0` |
 * | `--autocomplete-group-display` | `flex` |
 * | `--autocomplete-group-flex-direction` | `column` |
 * | `--autocomplete-group-label-align-items` | `center` |
 * | `--autocomplete-group-label-box-sizing` | `border-box` |
 * | `--autocomplete-group-label-color` | `var(--l3-foreground)` |
 * | `--autocomplete-group-label-display` | `flex` |
 * | `--autocomplete-group-label-font-family` | `var(--uppercase-small-600-font-family)` |
 * | `--autocomplete-group-label-font-size` | `var(--uppercase-small-600-font-size)` |
 * | `--autocomplete-group-label-font-weight` | `var(--uppercase-small-600-font-weight)` |
 * | `--autocomplete-group-label-letter-spacing` | `var(--uppercase-small-600-letter-spacing)` |
 * | `--autocomplete-group-label-line-height` | `var(--uppercase-small-600-line-height)` |
 * | `--autocomplete-group-label-min-block-size` | `calc(var(--spacing-12) + var(--spacing-3))` |
 * | `--autocomplete-group-label-padding-block` | `var(--spacing-3)` |
 * | `--autocomplete-group-label-padding-inline` | `var(--spacing-6)` |
 * | `--autocomplete-group-label-text-transform` | `var(--uppercase-small-600-text-transform)` |
 * | `--autocomplete-item-affix-align-items` | `center` |
 * | `--autocomplete-item-affix-display` | `inline-grid` |
 * | `--autocomplete-item-affix-flex-shrink` | `0` |
 * | `--autocomplete-item-affix-justify-content` | `center` |
 * | `--autocomplete-item-align-items` | `center` |
 * | `--autocomplete-item-background-color` | `transparent` |
 * | `--autocomplete-item-border` | `none` |
 * | `--autocomplete-item-border-radius` | `0` |
 * | `--autocomplete-item-box-sizing` | `border-box` |
 * | `--autocomplete-item-color` | `var(--l2-foreground)` |
 * | `--autocomplete-item-cursor` | `pointer` |
 * | `--autocomplete-item-display` | `flex` |
 * | `--autocomplete-item-focus-outline` | `none` |
 * | `--autocomplete-item-font-family` | `var(--label-base-400-font-family)` |
 * | `--autocomplete-item-font-size` | `var(--label-base-400-font-size)` |
 * | `--autocomplete-item-font-weight` | `var(--label-base-400-font-weight)` |
 * | `--autocomplete-item-forced-colors-outline` | `2px solid Highlight` |
 * | `--autocomplete-item-forced-colors-outline-offset` | `-2px` |
 * | `--autocomplete-item-gap` | `var(--spacing-2)` |
 * | `--autocomplete-item-highlighted-background-color` | `var(--l3-background-60)` |
 * | `--autocomplete-item-highlighted-color` | `var(--l1-foreground-hover)` |
 * | `--autocomplete-item-highlighted-icon-color` | `var(--l1-foreground-hover)` |
 * | `--autocomplete-item-icon-color` | `var(--l2-foreground)` |
 * | `--autocomplete-item-icon-size` | `14px` |
 * | `--autocomplete-item-inline-size` | `100%` |
 * | `--autocomplete-item-label-flex-grow` | `1` |
 * | `--autocomplete-item-label-min-inline-size` | `0` |
 * | `--autocomplete-item-label-overflow` | `clip visible` |
 * | `--autocomplete-item-label-text-overflow` | `ellipsis` |
 * | `--autocomplete-item-label-white-space` | `nowrap` |
 * | `--autocomplete-item-letter-spacing` | `var(--label-base-400-letter-spacing)` |
 * | `--autocomplete-item-line-height` | `var(--label-base-400-line-height)` |
 * | `--autocomplete-item-margin` | `0` |
 * | `--autocomplete-item-min-block-size` | `calc(var(--spacing-16) + var(--spacing-1))` |
 * | `--autocomplete-item-padding` | `var(--spacing-4) var(--spacing-6)` |
 * | `--autocomplete-item-slot-gap` | `var(--spacing-4)` |
 * | `--autocomplete-item-text-align` | `start` |
 * | `--autocomplete-item-text-transform` | `var(--label-base-400-text-transform)` |
 * | `--autocomplete-item-user-select` | `none` |
 * | `--autocomplete-item-white-space` | `nowrap` |
 * | `--autocomplete-list-display` | `flex` |
 * | `--autocomplete-list-flex-direction` | `column` |
 * | `--autocomplete-list-focus-visible-outline` | `none` |
 * | `--autocomplete-load-error-align-items` | `flex-start` |
 * | `--autocomplete-load-error-border-color` | `var(--autocomplete-internal-footer-border)` |
 * | `--autocomplete-load-error-border-style` | `solid` |
 * | `--autocomplete-load-error-border-width` | `1px` |
 * | `--autocomplete-load-error-color` | `var(--field-danger-message)` |
 * | `--autocomplete-load-error-display` | `flex` |
 * | `--autocomplete-load-error-flex-shrink` | `0` |
 * | `--autocomplete-load-error-font-family` | `var(--paragraph-small-400-font-family)` |
 * | `--autocomplete-load-error-font-size` | `var(--paragraph-small-400-font-size)` |
 * | `--autocomplete-load-error-font-weight` | `var(--paragraph-small-400-font-weight)` |
 * | `--autocomplete-load-error-gap` | `var(--spacing-4)` |
 * | `--autocomplete-load-error-icon-color` | `var(--field-danger-message)` |
 * | `--autocomplete-load-error-icon-display` | `inline-flex` |
 * | `--autocomplete-load-error-icon-flex-shrink` | `0` |
 * | `--autocomplete-load-error-icon-offset` | `var(--spacing-1)` |
 * | `--autocomplete-load-error-icon-size` | `14px` |
 * | `--autocomplete-load-error-letter-spacing` | `var(--paragraph-small-400-letter-spacing)` |
 * | `--autocomplete-load-error-line-height` | `var(--paragraph-small-400-line-height)` |
 * | `--autocomplete-load-error-list-empty-border-width` | `0` |
 * | `--autocomplete-load-error-message-flex-grow` | `1` |
 * | `--autocomplete-load-error-message-min-inline-size` | `0` |
 * | `--autocomplete-load-error-message-overflow-wrap` | `anywhere` |
 * | `--autocomplete-load-error-padding` | `var(--spacing-4) var(--spacing-6)` |
 * | `--autocomplete-load-error-retry-block-size` | `var(--paragraph-small-400-line-height)` |
 * | `--autocomplete-load-error-text-transform` | `var(--paragraph-small-400-text-transform)` |
 * | `--autocomplete-loading-align-items` | `center` |
 * | `--autocomplete-loading-color` | `var(--l1-foreground)` |
 * | `--autocomplete-loading-display` | `flex` |
 * | `--autocomplete-loading-font-family` | `var(--paragraph-base-400-font-family)` |
 * | `--autocomplete-loading-font-size` | `var(--paragraph-base-400-font-size)` |
 * | `--autocomplete-loading-font-weight` | `var(--paragraph-base-400-font-weight)` |
 * | `--autocomplete-loading-justify-content` | `center` |
 * | `--autocomplete-loading-letter-spacing` | `var(--paragraph-base-400-letter-spacing)` |
 * | `--autocomplete-loading-line-height` | `var(--paragraph-base-400-line-height)` |
 * | `--autocomplete-loading-text-transform` | `var(--paragraph-base-400-text-transform)` |
 * | `--autocomplete-max-block-size` | `20rem` |
 * | `--autocomplete-popup-backdrop-filter` | `blur(40px)` |
 * | `--autocomplete-popup-background-color` | `var(--surface-3)` |
 * | `--autocomplete-popup-border-color` | `var(--l2-border)` |
 * | `--autocomplete-popup-border-radius` | `var(--radius-2)` |
 * | `--autocomplete-popup-border-style` | `solid` |
 * | `--autocomplete-popup-border-width` | `1px` |
 * | `--autocomplete-popup-box-shadow` | `var(--shadow-dropdown)` |
 * | `--autocomplete-popup-box-sizing` | `border-box` |
 * | `--autocomplete-popup-display` | `flex` |
 * | `--autocomplete-popup-flex-direction` | `column` |
 * | `--autocomplete-popup-focus-visible-outline` | `none` |
 * | `--autocomplete-popup-max-block-size` | `var(--available-height, none)` |
 * | `--autocomplete-popup-max-inline-size` | `var(--autocomplete-internal-max-inline-size, 15...` |
 * | `--autocomplete-popup-min-inline-size` | `12rem` |
 * | `--autocomplete-popup-overflow` | `hidden` |
 * | `--autocomplete-popup-padding-block` | `0` |
 * | `--autocomplete-popup-padding-inline` | `0` |
 * | `--autocomplete-positioner-focus-visible-outline` | `none` |
 * | `--autocomplete-positioner-inline-size` | `max-content` |
 * | `--autocomplete-positioner-pointer-events` | `auto` |
 * | `--autocomplete-scroll-fade-size` | `var(--spacing-10)` |
 * | `--autocomplete-viewport-display` | `flex` |
 * | `--autocomplete-viewport-flex-direction` | `column` |
 * | `--autocomplete-viewport-min-block-size` | `0` |
 * | `--autocomplete-viewport-overflow-x` | `hidden` |
 * | `--autocomplete-viewport-overflow-y` | `auto` |
 * | `--autocomplete-viewport-overscroll-behavior` | `contain` |
 * | `--autocomplete-viewport-scroll-padding-block` | `var(--autocomplete-scroll-fade-size, var(--spac...` |
 * | `--autocomplete-viewport-scrollbar-width` | `thin` |
 * | `--autocomplete-visually-hidden-block-size` | `1px` |
 * | `--autocomplete-visually-hidden-border` | `0` |
 * | `--autocomplete-visually-hidden-clip-path` | `inset(50%)` |
 * | `--autocomplete-visually-hidden-inline-size` | `1px` |
 * | `--autocomplete-visually-hidden-margin` | `-1px` |
 * | `--autocomplete-visually-hidden-overflow` | `hidden` |
 * | `--autocomplete-visually-hidden-padding` | `0` |
 * | `--autocomplete-visually-hidden-position` | `absolute` |
 * | `--autocomplete-visually-hidden-white-space` | `nowrap` |
 * | `--autocomplete-z-index` | `50` |
 */
// #endregion css-tokens

export { Autocomplete } from './autocomplete.js';
export { AUTOCOMPLETE_EMPTY_LABEL, AutocompleteItemKind } from './constants.js';
export { AutocompleteField } from './presets/autocomplete-field.js';
export type {
	AutocompleteFieldProps,
	AutocompleteFooterActionType,
	AutocompleteGroupChildType,
	AutocompleteGroupItemType,
	AutocompleteHintItemType,
	AutocompleteItemKindType,
	AutocompleteItemType,
	AutocompleteLoadErrorType,
	AutocompleteOptionItemType,
	AutocompleteProps,
	AutocompleteTokenType,
	ValidateAutocompleteProps,
} from './types.js';
