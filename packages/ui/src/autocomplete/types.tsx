import type { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import type { AriaAttributes, FocusEvent, ReactElement, ReactNode } from 'react';
import type { FieldLabelAndMessageProps } from '../field/types.js';
import type { InputProps, ValidateInputProps } from '../input/types.js';
import type { AutocompleteItemKind } from './constants.js';

type OriginalPortalProps = BaseAutocomplete.Portal.Props;

export type AutocompleteItemKindType =
	(typeof AutocompleteItemKind)[keyof typeof AutocompleteItemKind];

export type AutocompleteOptionItemType = {
	type: typeof AutocompleteItemKind.Item;
	/**
	 * What the user reads on the row. Also its accessible name.
	 *
	 * @note A node that renders nothing falls back to the text `<No label>`.
	 */
	label: ReactNode;
	/**
	 * The text the field takes when the row is picked. Also the row's identity.
	 *
	 * @note Unique across `items`, groups included. The built-in filter matches it too.
	 */
	value: string;
	/**
	 * Element rendered at the start of the row. An icon, sized to `--autocomplete-item-icon-size`.
	 */
	prefix?: ReactElement;
	/**
	 * Element rendered at the end of the row, such as the type of the value.
	 *
	 * @note A screen reader hears it as the row's description, after its name.
	 */
	suffix?: ReactElement;
	/**
	 * Forwarded to the row as `data-testid`. Defaults to
	 * `` `${autocompleteTestId}-item-${value}` ``.
	 */
	testId?: string;
};

/**
 * A row that writes `insertValue` into the field and leaves the list open, so the user keeps going
 * from there (`status = ` then `active`). It does not commit: `onAfterChange` waits for an `item`,
 * `Enter` or leaving the field.
 *
 * @note Shown only while the text does not start with the `insertValue` of any hint, compared case
 * and accent insensitive and ignoring leading spaces. With `filter={false}` the rows render as given.
 */
export type AutocompleteHintItemType = {
	type: typeof AutocompleteItemKind.Hint;
	/**
	 * What the user reads on the row. Also its accessible name.
	 *
	 * @note A node that renders nothing falls back to the text `<No label>`.
	 */
	label: ReactNode;
	/**
	 * This row's identity.
	 *
	 * @note Unique across `items`, groups included. The built-in filter matches it too.
	 */
	value: string;
	/**
	 * The text the field takes when the hint is picked. The built-in filter also matches it.
	 */
	insertValue: string;
	/**
	 * Extra text the built-in filter matches against, on top of the label and the `value`.
	 */
	searchMetadata?: string;
	/**
	 * Element rendered at the start of the row. An icon, sized to `--autocomplete-item-icon-size`.
	 */
	prefix?: ReactElement;
	/**
	 * Forwarded to the row as `data-testid`. Defaults to
	 * `` `${autocompleteTestId}-hint-${value}` ``.
	 */
	testId?: string;
};

/**
 * What a group may hold. A group is a heading, not a nesting level, so a group in a group is not
 * allowed.
 */
export type AutocompleteGroupChildType = AutocompleteOptionItemType | AutocompleteHintItemType;

export type AutocompleteGroupItemType = {
	type: typeof AutocompleteItemKind.Group;
	/**
	 * The section heading. Not a row: the arrow keys skip it.
	 */
	label: ReactNode;
	/**
	 * This group's identity. Keys the list and names the group's `data-testid`.
	 */
	value: string;
	/**
	 * The rows under the heading. A group whose rows are all filtered out disappears.
	 */
	items: AutocompleteGroupChildType[];
	/**
	 * Forwarded to the group as `data-testid`. Defaults to
	 * `` `${autocompleteTestId}-group-${value}` ``.
	 */
	testId?: string;
};

export type AutocompleteItemType = AutocompleteGroupChildType | AutocompleteGroupItemType;

/**
 * The row pinned under the list, for an action that is not a value.
 */
export type AutocompleteFooterActionType = {
	/**
	 * What the user reads on the row. Also its accessible name.
	 */
	label: ReactNode;
	/**
	 * Element rendered at the start of the row. An icon, sized to `--autocomplete-item-icon-size`.
	 */
	prefix?: ReactElement;
	/**
	 * Called when the row is pressed. The popup closes right after.
	 */
	onClick: () => void;
	/**
	 * Forwarded to the row as `data-testid`. Defaults to
	 * `` `${autocompleteTestId}-footer-action` ``.
	 */
	testId?: string;
};

/**
 * Says the rows could not be loaded, in a line pinned under the list. Rows that did load stay.
 */
export type AutocompleteLoadErrorType = {
	/**
	 * What went wrong, in one sentence.
	 */
	message: ReactNode;
	/**
	 * Called when the user presses the retry button. The popup stays open. Leave it out for an error
	 * that trying again cannot fix, and no button shows.
	 */
	onRetry?: () => void;
};

/**
 * The part of the text a picked row replaces, as offsets. `start === end` inserts.
 */
export type AutocompleteTokenType = { start: number; end: number };

/**
 * The ARIA of the combobox pattern, which the component sets from its own state.
 *
 * @access private
 */
export type AutocompleteOwnedAriaKeys =
	| 'aria-activedescendant'
	| 'aria-autocomplete'
	| 'aria-controls'
	| 'aria-expanded'
	| 'aria-haspopup';

type AutocompleteInputProps = Pick<
	InputProps,
	| 'size'
	| 'variant'
	| 'status'
	| 'prefix'
	| 'suffix'
	| 'noFocusRing'
	| 'width'
	| 'maxWidth'
	| 'testId'
	| 'disabled'
	| 'disabledTooltip'
	| 'readOnly'
	| 'readOnlyTooltip'
	| 'id'
	| 'name'
	| 'form'
	| 'placeholder'
	| 'required'
	| 'autoFocus'
	| 'maxLength'
	| 'minLength'
	| 'spellCheck'
	| 'inputMode'
	| 'enterKeyHint'
	| 'tabIndex'
	| 'title'
	| 'onPaste'
	| 'onKeyUp'
	| 'onClick'
>;

interface AutocompleteNullableProps {
	/**
	 * Makes `value` also take `null`: an empty field, and it is controlled. For a field whose schema
	 * is nullable, such as a zod `.nullable()` one behind a react-hook-form `Controller`.
	 *
	 * @note Only `true` is accepted. Without it `null` is a type error.
	 *
	 * @note An empty field reports `null`, not `''`.
	 */
	nullable: true;
	/**
	 * The text in the field. Any text is valid, listed or not. `null` is an empty field.
	 *
	 * @note `undefined` on the first render leaves the field uncontrolled, starting at
	 * `defaultValue`, and `null` makes it controlled and empty.
	 */
	value?: string | null;
	/**
	 * Called with the whole text on every change: a keystroke, a paste, a picked row. `null` when the
	 * field is empty.
	 */
	onChange?: (value: string | null) => void;
	/**
	 * Called with the text once the user is done with it: a picked row, `Enter`, or leaving the
	 * field. `null` when the field is empty. Only when the user changed it since the last call.
	 *
	 * @note When `value` follows `onChange` late, as from a transition, it is called once `value` is
	 * the user's text. A late `value` has to be that exact text: one the parent rewrote, such as
	 * trimmed, reads as set by the parent and is not reported. Rewrite it in `onChange` itself.
	 *
	 * @note Moving to another control calls it on the blur itself. A press on the page waits one task
	 * for the focus to settle.
	 */
	onAfterChange?: (value: string | null) => void;
}

interface AutocompletePlainProps {
	/**
	 * Makes `value` also take `null`: an empty field, and it is controlled. For a field whose schema
	 * is nullable, such as a zod `.nullable()` one behind a react-hook-form `Controller`.
	 *
	 * @note Only `true` is accepted. Without it `null` is a type error.
	 *
	 * @note An empty field reports `null`, not `''`.
	 */
	nullable?: never;
	/**
	 * The text in the field. Any text is valid, listed or not.
	 *
	 * @note `undefined` on the first render leaves the field uncontrolled, starting at
	 * `defaultValue`.
	 */
	value?: string;
	/**
	 * Called with the whole text on every change: a keystroke, a paste, a picked row.
	 */
	onChange?: (value: string) => void;
	/**
	 * Called with the text once the user is done with it: a picked row, `Enter`, or leaving the
	 * field. Only when the user changed it since the last call.
	 *
	 * @note When `value` follows `onChange` late, as from a transition, it is called once `value` is
	 * the user's text. A late `value` has to be that exact text: one the parent rewrote, such as
	 * trimmed, reads as set by the parent and is not reported. Rewrite it in `onChange` itself.
	 *
	 * @note Moving to another control calls it on the blur itself. A press on the page waits one task
	 * for the focus to settle.
	 */
	onAfterChange?: (value: string) => void;
}

type AutocompleteBaseProps = AutocompleteInputProps &
	Omit<AriaAttributes, AutocompleteOwnedAriaKeys> & {
		/**
		 * The suggestions, in the order they are rendered. An empty list opens nothing, unless
		 * `noContent`, `loadError` or `loading` has something to show.
		 */
		items: AutocompleteItemType[];
		/**
		 * The text on the first render, for a field that keeps its own state.
		 */
		defaultValue?: string;
		/**
		 * When false, `items` render as given. For rows a server already filtered.
		 *
		 * @default true
		 */
		filter?: boolean;
		/**
		 * Picks the part of the text the rows complete, in place of the whole text. Called with the
		 * text and the caret each time either changes. A picked row replaces that part and the caret
		 * goes right after it. `null` means nothing to complete here, and the list stays closed.
		 *
		 * @note The built-in filter matches the text from `start` to the caret.
		 *
		 * @note Offsets that are not a range of the text, such as a `start` of `-1`, count as `null`.
		 *
		 * @note Called while rendering, so it must be pure. It must not throw, or the field unmounts.
		 */
		getToken?: (text: string, caret: number) => AutocompleteTokenType | null;
		/**
		 * When true, the first row is highlighted while the user types, so `Enter` picks it. Without
		 * it `Enter` keeps the typed text until the user moves to a row.
		 *
		 * @default false
		 */
		autoHighlight?: boolean;
		/**
		 * When true, replaces the rows with `loadingContent` or a spinner row. The field still takes
		 * text.
		 *
		 * @default false
		 */
		loading?: boolean;
		/**
		 * What to show in place of the rows while `loading` is true. Defaults to a spinner row.
		 */
		loadingContent?: ReactNode;
		/**
		 * What the popup shows with no row to list, such as how to name a new value. For a request that
		 * failed, use `loadError`.
		 *
		 * @note Unlike on `Combobox`, there is no default text: without it the popup stays closed,
		 * since text that matches nothing is still valid.
		 */
		noContent?: ReactNode;
		/**
		 * Says the rows could not be loaded, in a line pinned under the list, with a retry button
		 * when it has an `onRetry`. Rows that did load stay.
		 *
		 * @note Hidden while `loading` is true, so a retry clears it at once.
		 *
		 * @note With no rows it takes the place of `noContent`.
		 */
		loadError?: AutocompleteLoadErrorType;
		/**
		 * A row pinned under the list for an action that is not a value, such as listing every field.
		 *
		 * @note It does not open the popup on its own: with nothing else to show the popup stays
		 * closed.
		 */
		footerAction?: AutocompleteFooterActionType;
		/**
		 * How wide the popup may get. A number is `px`.
		 *
		 * @note The popup is never narrower than the field, so a field wider than this wins.
		 *
		 * @default '15.75rem'
		 */
		contentMaxWidth?: number | string;
		/**
		 * The element the popup is portalled into.
		 *
		 * @note Inside a `Dialog` or `Drawer` the default is an element in its panel. Anywhere else the
		 * popup goes to the body and stacks just above the layer the field sits in.
		 *
		 * @default document.body
		 */
		container?: OriginalPortalProps['container'];
		/**
		 * Runs before the field's own keys. `event.preventDefault()` skips them, so the caller can take
		 * a key.
		 *
		 * @note A prevented `Enter` still closes the list.
		 */
		onKeyDown?: InputProps['onKeyDown'];
		/**
		 * Called when the focus reaches the field, and not again when it comes back from the popup.
		 */
		onFocus?: InputProps['onFocus'];
		/**
		 * Called when the focus leaves the field and its popup, which count as one.
		 */
		onBlur?: (event: FocusEvent<HTMLElement>) => void;
		/**
		 * Any `data-*` prop is accepted and forwarded to the rendered frame.
		 */
		[key: `data-${string}`]: unknown;
	};

export type AutocompleteProps = AutocompleteBaseProps &
	(
		| AutocompleteNullableProps
		// The plain member stays last. TypeScript reports a props object that matches no member against
		// the last one, so `value={null}` without `nullable` is told about `null`.
		| AutocompletePlainProps
	);

/**
 * Distributive, so the two shapes of `AutocompleteProps` stay apart: a plain `Omit` over the union
 * would drop the link between `nullable`, `value`, `onChange` and `onAfterChange`.
 */
type WithField<P> = P extends unknown
	? Omit<P, 'status' | 'required'> & FieldLabelAndMessageProps
	: never;

/**
 * The props of `AutocompleteField`: the field's label, description and status, and every prop of
 * `Autocomplete`.
 */
export type AutocompleteFieldProps = WithField<AutocompleteProps>;

/**
 * Extra constraints layered on top of {@link AutocompleteProps} at the call site: the pairing rules
 * of `Input`.
 */
export type ValidateAutocompleteProps<T> = ValidateInputProps<T>;
