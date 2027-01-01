import type { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import type {
	AriaAttributes,
	ComponentProps,
	CSSProperties,
	FocusEvent,
	ReactElement,
	ReactNode,
} from 'react';
import type { FieldLabelAndMessageProps } from '../field/types.js';
import type { ComboboxItemKind } from './constants.js';

type OriginalPortalProps = BaseCombobox.Portal.Props;

export type ComboboxItemKindType = (typeof ComboboxItemKind)[keyof typeof ComboboxItemKind];

export type ComboboxVariantType = 'default' | 'unstyled';

/**
 * `disabled` and `disabledTooltip` travel together on a row.
 */
export type ComboboxItemDisabledType =
	| {
			/**
			 * When true, the row cannot be picked while it is not selected. Removing it once selected
			 * is `removeDisabled`'s job.
			 *
			 * @note Requires `disabledTooltip`.
			 *
			 * @note The row is marked `aria-disabled` rather than removed from the keyboard, so the
			 * reason stays reachable. Arrow keys still land on it.
			 */
			disabled: boolean;
			/**
			 * Why this row cannot be picked. Only renders while `disabled` is true and the row is not
			 * selected.
			 *
			 * @note Only allowed alongside `disabled`. Pass `undefined` when there is no reason to
			 * give.
			 */
			disabledTooltip: ReactNode;
	  }
	// Last: TypeScript explains a failed assignment against the last member, so a row missing some
	// other prop is told about that prop instead of `disabledTooltip`.
	| {
			disabled?: never;
			disabledTooltip?: never;
	  };

/**
 * `removeDisabled` and `removeDisabledTooltip` travel together on a row.
 */
export type ComboboxItemRemoveDisabledType =
	| {
			/**
			 * When true, the row cannot be removed while it is selected: its chip has no remove
			 * button, the popup will not untick it, the clear button and `Delete` leave it, and a
			 * single combobox cannot switch to another row.
			 *
			 * @note Requires `removeDisabledTooltip`.
			 *
			 * @note Independent of `disabled`, so adding and removing can sit behind different
			 * permissions without `items` changing on every pick.
			 */
			removeDisabled: boolean;
			/**
			 * Why this row cannot be removed. Shown on its chip and its row while `removeDisabled`
			 * is true and the row is selected.
			 *
			 * @note Only allowed alongside `removeDisabled`. Pass `undefined` when there is no
			 * reason to give.
			 */
			removeDisabledTooltip: ReactNode;
	  }
	// Last, for the same reason as in `ComboboxItemDisabledType`.
	| {
			removeDisabled?: never;
			removeDisabledTooltip?: never;
	  };

/**
 * What every row the user can pick carries.
 */
type ComboboxRowBaseType = {
	/**
	 * What the user reads on the row. Also its accessible name.
	 *
	 * @note A node that renders nothing (`null`, `false` or an empty string) falls back to the text
	 * `<No label>`, and the row carries `data-empty-label`.
	 */
	label: ReactNode;
	/**
	 * This row's identity. For an `item`, it is also the value `onChange` reports.
	 *
	 * @note Unique across `items`, groups included. Two rows sharing one are indistinguishable to
	 * the component.
	 */
	value: string;
	/**
	 * Extra text the built-in search matches against, on top of the label and the `value`.
	 *
	 * @note This is what makes a node label findable: the search reads a label only when it
	 * renders to text.
	 */
	searchMetadata?: string;
	/**
	 * Element rendered at the start of the row. An icon, sized to `--combobox-item-icon-size`.
	 *
	 * @note A selected `item` shows it in a single trigger too, before the value. Put an icon here
	 * rather than in a node label: inside the label it sits on the text baseline, above centre.
	 *
	 * @note With `checkboxPosition="start"` it renders at the end of the row, and not at all when the
	 * row has a `suffix`.
	 */
	prefix?: ReactElement;
	/**
	 * Forwarded to the row as `data-testid`.
	 *
	 * @note Optional because the combobox names its rows: with a `testId` on `Combobox`, a row with
	 * none of its own is addressable as `` `${comboboxTestId}-item-${value}` ``. Write this only to
	 * give one row a name of its own, which then wins.
	 */
	testId?: string;
};

/**
 * One value the user can pick. The row a combobox is mostly made of.
 */
export type ComboboxOptionItemType = ComboboxRowBaseType &
	ComboboxItemDisabledType &
	ComboboxItemRemoveDisabledType & {
		// Required on the plain row too. On a union where one member declares `type?: never`,
		// TypeScript cannot narrow an excess property check and blames the first member.
		type: typeof ComboboxItemKind.Item;
		/**
		 * @note A row may hold `''`, such as `All services` or `Auto`. `''` is then a selection like any
		 * other: the trigger shows the row and the list marks it. Without such a row `''` is no selection.
		 * Give the row its own `testId`, since the default one ends in `-item-`.
		 */
		value: string;
		/**
		 * The text the trigger and the chips show for this row, in place of the label.
		 *
		 * @note For a node label, or a long label whose short form fits the field.
		 * The search also matches it.
		 */
		displayValue?: string;
		/**
		 * Element rendered at the end of the row, before the selection indicator when that sits there
		 * too. An icon, sized to `--combobox-item-icon-size`.
		 */
		suffix?: ReactElement;
	};

/**
 * A row that writes `insertValue` into the search row instead of selecting, so the user keeps
 * typing from there (`status:` then `active`).
 *
 * @note Shown only while the query does not start with the `insertValue` of any hint, compared
 * case and accent insensitive and ignoring leading spaces.
 */
export type ComboboxHintItemType = ComboboxRowBaseType & {
	type: typeof ComboboxItemKind.Hint;
	/**
	 * The text the search row takes when the hint is picked. The search also matches it.
	 */
	insertValue: string;
};

/**
 * A rule between two runs of rows.
 */
export type ComboboxSeparatorItemType = {
	type: typeof ComboboxItemKind.Separator;
	/**
	 * This separator's identity, which keys the list.
	 *
	 * @note A separator that would land first, last, or next to another one is dropped.
	 */
	value: string;
};

/**
 * What a group may hold. A group is a heading, not a nesting level, so a group in a group is not
 * allowed.
 */
export type ComboboxGroupChildType =
	| ComboboxOptionItemType
	| ComboboxHintItemType
	| ComboboxSeparatorItemType;

/**
 * A section heading and the rows under it.
 */
export type ComboboxGroupItemType = {
	type: typeof ComboboxItemKind.Group;
	/**
	 * The section heading. Not a row: the arrow keys skip it.
	 */
	label: ReactNode;
	/**
	 * This group's identity. Keys the list and names the group's `data-testid`.
	 */
	value: string;
	/**
	 * The rows under the heading, in the order they are rendered.
	 *
	 * @note A group whose rows are all filtered out disappears, heading included.
	 */
	items: ComboboxGroupChildType[];
	/**
	 * Forwarded to the group as `data-testid`. Defaults to `` `${comboboxTestId}-group-${value}` ``.
	 */
	testId?: string;
};

/**
 * One entry of `items`. Four kinds, told apart by `type`.
 */
export type ComboboxItemType = ComboboxGroupChildType | ComboboxGroupItemType;

/**
 * The search row at the top of the popup.
 */
export type ComboboxSearchInputProps = {
	/**
	 * Placeholder text for the search field, and its accessible name.
	 *
	 * @note Required. The field has no visible label, so this is what tells the user what it
	 * searches.
	 */
	placeholder: string;
	/**
	 * Element rendered at the start of the field. Defaults to the search glyph.
	 */
	prefix?: ReactElement;
	/**
	 * Element rendered at the end of the field. Empty by default.
	 */
	suffix?: ReactElement;
	/**
	 * When true, replaces `prefix` with a spinner and leaves the field usable. The server-side
	 * companion to `filter: false`: the query has gone out and the rows have not come back, so
	 * `Enter` picks none of them until the user moves to one.
	 *
	 * @note Independent of the component's own `loading`, which replaces the rows.
	 *
	 * @default false
	 */
	loading?: boolean;
	/**
	 * When false, the component stops filtering `items` and only reports the query through
	 * `onChange`.
	 *
	 * @note Turn it off for rows that come from a server and are already filtered by the time they
	 * arrive. Selected values the answer leaves out are still matched against the query here, and
	 * listed after its rows.
	 *
	 * @default true
	 */
	filter?: boolean;
	/**
	 * Called with the current query on every keystroke, and with `''` when the popup closes over a
	 * query or `createSeparators` turns one into values.
	 */
	onChange?: (value: string) => void;
};

/**
 * The row pinned under the list, for an action that is not a value.
 */
export type ComboboxFooterActionType = {
	/**
	 * What the user reads on the row. Also its accessible name.
	 */
	label: ReactNode;
	/**
	 * Element rendered at the start of the row. An icon, sized to `--combobox-item-icon-size`.
	 */
	prefix?: ReactElement;
	/**
	 * Called when the row is pressed. The popup closes right after.
	 *
	 * @note With `createOnBlur`, the text left in the search row becomes a value just before this
	 * runs, and the value from the last render does not have it yet. To change the value here, use a
	 * functional state update: `setTags((tags) => [...tags, 'default'])`.
	 */
	onClick: () => void;
	/**
	 * Forwarded to the row as `data-testid`. Defaults to `` `${comboboxTestId}-footer-action` ``.
	 */
	testId?: string;
};

/**
 * Says the rows could not be loaded, in a line pinned under the list. Rows that did load stay.
 */
export type ComboboxLoadErrorType = {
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
 * The row that stands for every value, in `allItem`.
 */
export type ComboboxAllItemType = {
	/**
	 * What `value` and `onChange` carry while the row is on, alone: `['__all__']`.
	 *
	 * @note Unique across `items`. It cannot be created with `allowCreate`, and neither can the text of
	 * the label or the `displayValue`: typed text that names the row turns it on.
	 *
	 * @note An empty string is no value, so the row could never be on. It logs a warning, and the row
	 * is left out when a row of `items` holds the empty string.
	 */
	value: string;
	/**
	 * What the user reads on the row. Also its accessible name.
	 */
	label: ReactNode;
	/**
	 * The text the trigger shows while the row is on, in place of the label.
	 */
	displayValue?: string;
	/**
	 * Forwarded to the row as `data-testid`. Defaults to `` `${comboboxTestId}-all` ``.
	 */
	testId?: string;
};

type ComboboxNullableOn = {
	/**
	 * Makes `value` also take `null`: nothing selected, and the combobox is controlled. For a field
	 * whose schema is nullable, such as a zod `.nullable()` one behind a react-hook-form
	 * `Controller`.
	 *
	 * @note Only `true` is accepted. Without it `null` is a type error.
	 *
	 * @note A single combobox reports `null`, not `undefined`, once its value is cleared.
	 */
	nullable: true;
};

type ComboboxNullableOff = {
	/**
	 * Makes `value` also take `null`: nothing selected, and the combobox is controlled. For a field
	 * whose schema is nullable, such as a zod `.nullable()` one behind a react-hook-form
	 * `Controller`.
	 *
	 * @note Only `true` is accepted. Without it `null` is a type error.
	 *
	 * @note A single combobox reports `null`, not `undefined`, once its value is cleared.
	 */
	nullable?: never;
};

type ComboboxSingleShared = {
	/**
	 * When true, the combobox picks several values and shows them as chips in the trigger.
	 *
	 * @default false
	 */
	multiple?: false;
	/**
	 * The value selected on the first render, for a combobox that keeps its own state.
	 */
	defaultValue?: string;
	/**
	 * Decides what the trigger shows for the selected row, in place of the row's `prefix`,
	 * `displayValue` and label.
	 *
	 * @note Also runs while nothing is selected, with `undefined`, so it can replace the
	 * placeholder. A value that is not in `items` also passes `undefined`.
	 */
	displayValue?: (item: ComboboxOptionItemType | undefined) => ReactNode;
	maxDisplayedPills?: never;
	checkboxPosition?: never;
	allItem?: never;
	allowOnly?: never;
	selectedFirst?: never;
};

interface ComboboxSingleNullableProps extends ComboboxSingleShared, ComboboxNullableOn {
	/**
	 * The selected `value` of an `item` row, or a value created through `allowCreate`. `null` is
	 * none.
	 *
	 * @note `undefined` on the first render leaves the combobox uncontrolled, starting at
	 * `defaultValue`, and `null` makes it controlled with nothing selected. A value that arrives
	 * later is followed, with one warning, and once controlled `undefined` shows nothing selected.
	 */
	value?: string | null;
	/**
	 * Called with the new value. `null` when the value is cleared.
	 */
	onChange?: (value: string | null) => void;
	/**
	 * Called once when a change ends, with the new value: when the popup closes over a selection that
	 * differs from the one it opened with, and right after `onChange` for a change made while the
	 * popup is closed (the clear button, `Delete`, or a letter typed on the trigger).
	 *
	 * @note For work that should not run on every pick, such as a request.
	 *
	 * @note It gets the selection as the popup closes: a `value` you made of an earlier pick is
	 * reported as you passed it. A pick that closes the popup, or text `createOnBlur` adds on close,
	 * is reported as `onChange` got it, before a `value` made of it renders.
	 *
	 * @note With it, `value` may be updated here only. While the popup is open the combobox shows
	 * what the user picked, and `value` again once it closes. A `value` updated some time after the
	 * call shows the old selection until it arrives, and replaces what the user picked if they opened
	 * the popup again in between.
	 *
	 * @note A new `value` that arrives while the popup is open replaces the picks. After a pick it is
	 * reported on close like one, unless it is the selection the popup opened with. A `value` equal to
	 * an earlier pick of the same opening is taken for a late answer to it, and the newer picks stay.
	 *
	 * @note `onChange` cannot refuse a pick: a `value` equal to the old one reads as no answer yet, so
	 * the pick is shown until the popup closes, and reported. Set `disabled` on the rows that cannot
	 * be picked, or apply the rule here too.
	 *
	 * @note When `disabled` or `readOnly` turns on and closes the popup, it is called only for a change
	 * `value` already holds, as with `disabled={isFetching}`. Other picks are dropped. Not called when
	 * the combobox unmounts.
	 */
	onAfterChange?: (value: string | null) => void;
}

interface ComboboxSingleProps extends ComboboxSingleShared, ComboboxNullableOff {
	/**
	 * The selected `value` of an `item` row, or a value created through `allowCreate`.
	 *
	 * @note `undefined` on the first render leaves the combobox uncontrolled, starting at
	 * `defaultValue`. A value that arrives later is followed, with one warning, and once controlled
	 * `undefined` shows nothing selected.
	 *
	 * @note A controlled combobox that starts with nothing selected passes `''`, unless a row holds it.
	 */
	value?: string;
	/**
	 * Called with the new value. `undefined` when the value is cleared.
	 */
	onChange?: (value: string | undefined) => void;
	/**
	 * Called once when a change ends, with the new value: when the popup closes over a selection that
	 * differs from the one it opened with, and right after `onChange` for a change made while the
	 * popup is closed (the clear button, `Delete`, or a letter typed on the trigger).
	 *
	 * @note For work that should not run on every pick, such as a request.
	 *
	 * @note It gets the selection as the popup closes: a `value` you made of an earlier pick is
	 * reported as you passed it. A pick that closes the popup, or text `createOnBlur` adds on close,
	 * is reported as `onChange` got it, before a `value` made of it renders.
	 *
	 * @note With it, `value` may be updated here only. While the popup is open the combobox shows
	 * what the user picked, and `value` again once it closes. A `value` updated some time after the
	 * call shows the old selection until it arrives, and replaces what the user picked if they opened
	 * the popup again in between.
	 *
	 * @note A new `value` that arrives while the popup is open replaces the picks. After a pick it is
	 * reported on close like one, unless it is the selection the popup opened with. A `value` equal to
	 * an earlier pick of the same opening is taken for a late answer to it, and the newer picks stay.
	 *
	 * @note `onChange` cannot refuse a pick: a `value` equal to the old one reads as no answer yet, so
	 * the pick is shown until the popup closes, and reported. Set `disabled` on the rows that cannot
	 * be picked, or apply the rule here too.
	 *
	 * @note When `disabled` or `readOnly` turns on and closes the popup, it is called only for a change
	 * `value` already holds, as with `disabled={isFetching}`. Other picks are dropped. Not called when
	 * the combobox unmounts.
	 */
	onAfterChange?: (value: string | undefined) => void;
}

type ComboboxMultipleShared = {
	multiple: true;
	/**
	 * The values selected on the first render, for a combobox that keeps its own state.
	 */
	defaultValue?: string[];
	displayValue?: never;
	/**
	 * How many chips the trigger shows. The rest collapse into a `+N` chip whose tooltip names
	 * up to six of them and counts the others, or names them all on a disabled or read-only combobox,
	 * whose popup does not open. Every chip shows while it is not set.
	 *
	 * @note With 1, the trigger stays one line high: the chip shrinks to fit next to its +N chip.
	 */
	maxDisplayedPills?: number;
	/**
	 * Which end of the row the checkbox sits on.
	 *
	 * @note Each end of a row holds one thing. With `'start'` the row's `prefix` moves to the end, and
	 * a row that has both a `prefix` and a `suffix` shows only the `suffix`.
	 *
	 * @default 'end'
	 */
	checkboxPosition?: 'start' | 'end';
	/**
	 * Adds a row above the list that selects everything, as a value of its own. Ticking every row by
	 * hand is not the same: `onChange` then reports each value.
	 *
	 * @note While it is on, `value` holds only `allItem.value` and every row is drawn ticked.
	 * Pressing a row unticks it: `onChange` reports every other row of `items` that is not
	 * `disabled`.
	 *
	 * @note With `searchInputProps.filter: false`, `items` can be a part of the list, so "every other
	 * row" is unknown. The rows are drawn unticked, and pressing one replaces `allItem.value` with
	 * it.
	 *
	 * @note A `removeDisabled` row stays selected whatever turns this off.
	 *
	 * @note A query that matches its label or `displayValue` lists it after the other matches, so
	 * `Enter` picks it only when nothing else matches. Any other query hides it, and with
	 * `filter: false` so does every query while `searchInputProps.loading` is true. After the query is
	 * erased, `Enter` does not turn it on or off until the user moves the highlight.
	 */
	allItem?: ComboboxAllItemType;
	/**
	 * When true, `Alt` with a press on a row, or `Alt+Enter` on the highlighted one, selects that row
	 * and nothing else. On the only selected row it turns `allItem` on, when there is one. A line
	 * under the list says so.
	 *
	 * @note A selected `removeDisabled` row stays selected.
	 *
	 * @note An unselected value without a row in `items` stays listed until the popup closes, so no row
	 * moves under the pointer.
	 *
	 * @default false
	 */
	allowOnly?: boolean;
	/**
	 * When true, the rows that are selected when the popup opens lead the list, in a `Selected`
	 * group, out of the group they belong to.
	 *
	 * @note The order is set on open. A row ticked later stays where it is until the next open, so no
	 * row moves under the pointer.
	 *
	 * @note Not applied while the search row has a query, or when the popup opens with `allItem` on.
	 *
	 * @default false
	 */
	selectedFirst?: boolean;
};

interface ComboboxMultipleNullableProps extends ComboboxMultipleShared, ComboboxNullableOn {
	/**
	 * The selected values, in the order they were picked. `null` is `[]`.
	 *
	 * @note `undefined` on the first render leaves the combobox uncontrolled, starting at
	 * `defaultValue`, and `null` makes it controlled with nothing selected. A value that arrives
	 * later is followed, with one warning, and once controlled `undefined` shows nothing selected.
	 */
	value?: string[] | null;
	/**
	 * Called with the new values. `[]` when every value is removed, never `null`.
	 */
	onChange?: (value: string[]) => void;
	/**
	 * Called once when a change ends, with the new value: when the popup closes over a selection that
	 * differs from the one it opened with, and right after `onChange` for a change made while the
	 * popup is closed (a chip's remove button, the clear button, or `Delete`).
	 *
	 * @note For work that should not run on every tick, such as a request.
	 *
	 * @note It gets the selection as the popup closes: a `value` you made of an earlier pick is
	 * reported as you passed it. A pick that closes the popup, or text `createOnBlur` adds on close,
	 * is reported as `onChange` got it, before a `value` made of it renders.
	 *
	 * @note With it, `value` may be updated here only. While the popup is open the combobox shows
	 * what the user picked, and `value` again once it closes. A `value` updated some time after the
	 * call shows the old selection until it arrives, and replaces what the user picked if they opened
	 * the popup again in between.
	 *
	 * @note A new `value` that arrives while the popup is open replaces the picks. After a pick it is
	 * reported on close like one, unless it is the selection the popup opened with. A `value` equal to
	 * an earlier pick of the same opening is taken for a late answer to it, and the newer picks stay.
	 *
	 * @note `onChange` cannot refuse a pick: a `value` equal to the old one reads as no answer yet, so
	 * the pick is shown until the popup closes, and reported. For a limit, set `disabled` on the rows
	 * past it, and for at least one value, `removeDisabled` on the last one. Apply the rule here too:
	 * some changes pass both locks, such as the clear button or a value typed with `allowCreate`.
	 *
	 * @note When `disabled` or `readOnly` turns on and closes the popup, it is called only for a change
	 * `value` already holds, as with `disabled={isFetching}`. Other picks are dropped. Not called when
	 * the combobox unmounts.
	 */
	onAfterChange?: (value: string[]) => void;
}

interface ComboboxMultipleProps extends ComboboxMultipleShared, ComboboxNullableOff {
	/**
	 * The selected values, in the order they were picked.
	 *
	 * @note `undefined` on the first render leaves the combobox uncontrolled, starting at
	 * `defaultValue`. A value that arrives later is followed, with one warning, and once controlled
	 * `undefined` shows nothing selected.
	 */
	value?: string[];
	/**
	 * Called with the new values. `[]` when every value is removed.
	 */
	onChange?: (value: string[]) => void;
	/**
	 * Called once when a change ends, with the new value: when the popup closes over a selection that
	 * differs from the one it opened with, and right after `onChange` for a change made while the
	 * popup is closed (a chip's remove button, the clear button, or `Delete`).
	 *
	 * @note For work that should not run on every tick, such as a request.
	 *
	 * @note It gets the selection as the popup closes: a `value` you made of an earlier pick is
	 * reported as you passed it. A pick that closes the popup, or text `createOnBlur` adds on close,
	 * is reported as `onChange` got it, before a `value` made of it renders.
	 *
	 * @note With it, `value` may be updated here only. While the popup is open the combobox shows
	 * what the user picked, and `value` again once it closes. A `value` updated some time after the
	 * call shows the old selection until it arrives, and replaces what the user picked if they opened
	 * the popup again in between.
	 *
	 * @note A new `value` that arrives while the popup is open replaces the picks. After a pick it is
	 * reported on close like one, unless it is the selection the popup opened with. A `value` equal to
	 * an earlier pick of the same opening is taken for a late answer to it, and the newer picks stay.
	 *
	 * @note `onChange` cannot refuse a pick: a `value` equal to the old one reads as no answer yet, so
	 * the pick is shown until the popup closes, and reported. For a limit, set `disabled` on the rows
	 * past it, and for at least one value, `removeDisabled` on the last one. Apply the rule here too:
	 * some changes pass both locks, such as the clear button or a value typed with `allowCreate`.
	 *
	 * @note When `disabled` or `readOnly` turns on and closes the popup, it is called only for a change
	 * `value` already holds, as with `disabled={isFetching}`. Other picks are dropped. Not called when
	 * the combobox unmounts.
	 */
	onAfterChange?: (value: string[]) => void;
}

interface ADisabledComboboxMustSayWhy {
	'`disabled` needs `disabledTooltip`, a disabled control has to tell the user why it cannot be used': never;
}

interface ADisabledReasonNeedsADisabledCombobox {
	'`disabledTooltip` only renders while `disabled` is set, add `disabled` or drop the tooltip': never;
}

interface AReadOnlyComboboxMustSayWhy {
	'`readOnly` needs `readOnlyTooltip`, a read-only control has to tell the user why it cannot be changed': never;
}

interface AReadOnlyReasonNeedsAReadOnlyCombobox {
	'`readOnlyTooltip` only renders while `readOnly` is set, add `readOnly` or drop the tooltip': never;
}

interface CreateOnBlurNeedsAllowCreate {
	'`createOnBlur` turns typed text into a value, so it needs `allowCreate`': never;
}

interface CreateSeparatorsNeedMultipleAndAllowCreate {
	'`createSeparators` adds typed text to a list of values, so it needs `multiple` and `allowCreate`': never;
}

interface TheTestIdPropIsCalledTestId {
	'`data-testid` is written as the `testId` prop, which lands on the trigger and names every row': never;
}

/**
 * Extra constraints layered on top of {@link ComboboxProps} at the call site.
 *
 * Resolves to `unknown` while the props are valid, and to a rule object when they are not. The
 * pairing rules look at which props the call site writes, not at their values:
 * `disabledTooltip={undefined}` is the explicit opt-out.
 */
export type ValidateComboboxProps<T> = (T extends { disabled: boolean | undefined }
	? T extends { disabledTooltip: ReactNode }
		? unknown
		: ADisabledComboboxMustSayWhy
	: unknown) &
	(T extends { disabledTooltip: ReactNode }
		? T extends { disabled: boolean | undefined }
			? unknown
			: ADisabledReasonNeedsADisabledCombobox
		: unknown) &
	(T extends { readOnly: boolean | undefined }
		? T extends { readOnlyTooltip: ReactNode }
			? unknown
			: AReadOnlyComboboxMustSayWhy
		: unknown) &
	(T extends { readOnlyTooltip: ReactNode }
		? T extends { readOnly: boolean | undefined }
			? unknown
			: AReadOnlyReasonNeedsAReadOnlyCombobox
		: unknown) &
	(T extends { createOnBlur: boolean | undefined }
		? T extends { allowCreate: infer AllowCreate }
			? AllowCreate extends false | undefined
				? CreateOnBlurNeedsAllowCreate
				: unknown
			: CreateOnBlurNeedsAllowCreate
		: unknown) &
	(T extends { createSeparators: readonly string[] | undefined }
		? T extends { multiple: true; allowCreate: infer AllowCreate }
			? AllowCreate extends false | undefined
				? CreateSeparatorsNeedMultipleAndAllowCreate
				: unknown
			: CreateSeparatorsNeedMultipleAndAllowCreate
		: unknown) &
	(T extends { 'data-testid': unknown } ? TheTestIdPropIsCalledTestId : unknown);

type ComboboxBaseProps = Pick<ComponentProps<'div'>, 'id'> &
	AriaAttributes & {
		/**
		 * The rows, in the order they are rendered. The combobox owns its markup, so there are no
		 * children to compose.
		 *
		 * @note An empty list renders the `noContent` row, and logs a warning unless `noContent` or
		 * `loadError` is set, `allowCreate` is on, `loading` or `searchInputProps.loading` is true, or
		 * `searchInputProps.filter` is `false`.
		 */
		items: ComboboxItemType[];
		/**
		 * The text the trigger shows while nothing is selected. Also the trigger's accessible name
		 * when no `aria-label` or `aria-labelledby` is given.
		 */
		placeholder: string;
		/**
		 * `default` draws the bordered field. `unstyled` drops the border and the background and keeps
		 * everything else: padding, height, text and the focus ring. For a combobox inside a frame that
		 * draws them.
		 *
		 * @default 'default'
		 */
		variant?: ComboboxVariantType;
		/**
		 * When true, a clear button replaces the chevron while the pointer is over a combobox that
		 * has a value. `Delete` and `Backspace` on the trigger clear it too, except in a multiple
		 * combobox from the first key that walks or selects its chips until the user leaves them:
		 * they then only remove chips.
		 *
		 * @note Never shown while `disabled`, `readOnly` or `loading` is true.
		 *
		 * @default false
		 */
		allowClear?: boolean;
		/**
		 * When set, a `Create "<query>"` row leads the list while the trimmed query matches no
		 * row's `value`, hints included, and no selected value. The match ignores case. Picking it
		 * selects the query.
		 *
		 * A function renders the row's label from the query.
		 *
		 * @default false
		 */
		allowCreate?: boolean | ((query: string) => ReactNode);
		/**
		 * When true, text left in the search row becomes a value when the user leaves the field: by
		 * `Tab`, a press outside, a press on the trigger, or the footer action. `Escape` discards it, and
		 * so does `Enter` when the row the user had moved to has left the list.
		 *
		 * @note Requires `allowCreate`.
		 *
		 * @note With `multiple` the text is added to the values. Without it the text replaces the value.
		 *
		 * @note Adds nothing while `allItem` is on: the text would replace every value.
		 *
		 * @note `onChange` runs before `onBlur`, so a form that validates on blur sees the new value.
		 *
		 * @note Text that matches the `value` of a row in `items`, ignoring case, selects that row.
		 * Text that is empty, already selected, the `value` of a disabled row, or the `value` or
		 * `insertValue` of a hint changes nothing, and neither does any text over a selected row that
		 * is `removeDisabled` without `multiple`.
		 *
		 * @note Without `multiple`, a selected value that `items` does not have takes the case of the
		 * text: `foo` typed over `Foo` replaces it.
		 *
		 * @note Only the current `items` are matched. While `loading`, or before a server has answered
		 * the query, text is added as typed even when a row for it was on its way.
		 *
		 * @default false
		 */
		createOnBlur?: boolean;
		/**
		 * Splits the text typed or pasted into the search row on any of these strings, such as
		 * `[',', ' ']`, and adds every part as a value. The parts go through one `onChange`, and the
		 * search row empties.
		 *
		 * @note Requires `multiple` and `allowCreate`.
		 *
		 * @note The text after the last separator is added too: a pasted `a, b` leaves nothing in the
		 * search row. A paste without a separator stays there as a query.
		 *
		 * @note The parts are trimmed and matched against the rows as in `createOnBlur`.
		 *
		 * @note With `' '` among the separators, a search by a label of several words ends at the first
		 * space, and its first word becomes a value. Use it for values without spaces, such as email
		 * addresses.
		 *
		 * @note A separator in the `insertValue` of a hint does not split, unless the user edits that
		 * text.
		 *
		 * @note Double quotes keep a separator inside a part: `"GET /cart, v2", checkout` is two values.
		 * The quotes are dropped, and a quote inside them is written twice. While a quote is open
		 * nothing is split. `searchInputProps.onChange` still gets the text as typed, quotes included.
		 *
		 * @note The browser turns each line break of a paste into a space, so a pasted column splits
		 * only with `' '` among the separators.
		 */
		createSeparators?: readonly string[];
		/**
		 * The search row at the top of the popup. Required, because the row is always there and
		 * its `placeholder` is its only name.
		 */
		searchInputProps: ComboboxSearchInputProps;
		/**
		 * When true, replaces the rows with `loadingContent` or a spinner row, and the trigger's
		 * chevron with a spinner.
		 *
		 * @note The popup still opens and the search row still takes a query. `Enter` does nothing until
		 * the rows are back.
		 *
		 * @default false
		 */
		loading?: boolean;
		/**
		 * What to show in place of the rows while `loading` is true. Defaults to a spinner row.
		 *
		 * @note Also shown while `searchInputProps.loading` is true after a `loadError` with no rows,
		 * unless a selected value `items` does not have or the create row is in the list.
		 */
		loadingContent?: ReactNode;
		/**
		 * What the non-interactive row shows when there is nothing to list: an empty `items`, or a
		 * query that matches nothing.
		 *
		 * @note Setting it declares an empty `items` a state, so no warning is logged.
		 *
		 * @default 'No results found :/'
		 */
		noContent?: ReactNode;
		/**
		 * Says the rows could not be loaded, in a line pinned under the list, with a retry button
		 * when it has an `onRetry`. Rows that did load stay.
		 *
		 * @note Hidden while `loading` or `searchInputProps.loading` is true, so a retry clears it at
		 * once.
		 *
		 * @note With no rows it takes the place of `noContent`.
		 */
		loadError?: ComboboxLoadErrorType;
		/**
		 * What the popup shows after the last row when the server holds more rows than `items`, such
		 * as how to find them. It scrolls with the rows, so it is read at the end of the list.
		 *
		 * @note Set it only while the list is incomplete. Not shown when there are no rows, nor while
		 * `loading` is true.
		 */
		incompleteContent?: ReactNode;
		/**
		 * A row pinned under the list for an action that is not a value, such as creating a record
		 * somewhere else.
		 */
		footerAction?: ComboboxFooterActionType;
		/**
		 * When true, the popup does not open, and the trigger carries `aria-disabled` and
		 * `data-disabled`.
		 *
		 * @note Requires `disabledTooltip`.
		 *
		 * @note `aria-disabled` rather than the native `disabled`, so the trigger stays hoverable and
		 * focusable and the reason stays reachable.
		 *
		 * @note Outranks `readOnly`.
		 *
		 * @default false
		 */
		disabled?: boolean;
		/**
		 * Why the combobox cannot be used. Shown in a tooltip on the trigger, and only while
		 * `disabled` is true.
		 *
		 * @note Only allowed alongside `disabled`. Pass `undefined` explicitly when there is no
		 * reason to give.
		 */
		disabledTooltip?: ReactNode;
		/**
		 * When true, the popup does not open and the selection cannot change. The trigger carries
		 * `aria-readonly` and `data-readonly`, keeps its colours, fades a little and hides its chevron.
		 *
		 * @note Requires `readOnlyTooltip`.
		 *
		 * @default false
		 */
		readOnly?: boolean;
		/**
		 * Why the combobox cannot be changed. Shown in a tooltip on the trigger, and only while
		 * `readOnly` is true and `disabled` is not.
		 *
		 * @note Only allowed alongside `readOnly`. Pass `undefined` explicitly when there is no
		 * reason to give.
		 */
		readOnlyTooltip?: ReactNode;
		/**
		 * When true, the trigger carries `aria-required="true"`, so assistive technology announces the
		 * combobox as required.
		 *
		 * @note Inside a `Field` or a `Field.Group` the field's `required` only sets `aria-required`
		 * on the trigger, with no native `required`, so the form's own validation runs before the
		 * browser's. This prop wins over the field, and keeps the native `required`. In a `Form`,
		 * which is `noValidate`, it blocks nothing: the consumer's validation refuses the empty
		 * value.
		 *
		 * @note In single mode, a row that holds `''` does not satisfy the native `required`, as in a
		 * native `<select>`. In a required field, give that row a real value. With `multiple` it does,
		 * like any other selected row.
		 *
		 * @default false
		 */
		required?: boolean;
		/**
		 * When true, only the rows in view are mounted. For lists of thousands of rows.
		 *
		 * @note Group headings become plain rows of the list, without `role="group"`.
		 *
		 * @default false
		 */
		virtualized?: boolean;
		/**
		 * Called with the `value` of every `item` row the list renders, in list order, each time that
		 * set changes: when the popup opens, when the search filters the rows, and, with
		 * `virtualized`, when a scroll that brought other rows in stops. For work that should only run
		 * for rows someone can see, such as checking a permission per row and disabling the denied
		 * ones.
		 *
		 * @note With `virtualized` the set is the rows in view plus a few on each side, so a short
		 * scroll does not wait on them. It is reported once the list stops scrolling, so a long
		 * scroll is one call, not one per row it passes. Without `virtualized`, every row that
		 * survives the search is reported, so a long list without `virtualized` runs the per-row work
		 * for all of them. Set `virtualized` when the list is long.
		 *
		 * @note Hints, the create row and selected values that are not in `items` are left out.
		 *
		 * @note Closing the popup calls it once with `[]`, so per-row work can stop. While `loading`
		 * the rows are hidden but the last set stands, since the same rows usually come back.
		 */
		onRenderedItemsChange?: (values: string[]) => void;
		/**
		 * How wide the popup may get, written as `--combobox-internal-max-inline-size`. A number is
		 * written as `px`.
		 *
		 * @note The popup is never narrower than the trigger, so a trigger wider than this wins.
		 *
		 * @default '15.75rem'
		 */
		contentMaxWidth?: number | string;
		/**
		 * How tall the rows may get before they scroll, written as
		 * `--combobox-internal-max-block-size`. A number is written as `px`.
		 *
		 * @note The search row, the `loadError` line and the footer action stay pinned whatever this
		 * is.
		 *
		 * @default '20rem'
		 */
		contentMaxHeight?: number | string;
		/**
		 * The element the popup is portalled into.
		 *
		 * @note Inside a `Dialog` or `Drawer` the default is an element in its panel, where the focus
		 * trap of the modal lets the keyboard reach the rows. Anywhere else the popup goes to the body
		 * and stacks just above the layer its trigger sits in, such as an antd `Modal` or `Drawer`.
		 *
		 * @default document.body
		 */
		container?: OriginalPortalProps['container'];
		/**
		 * The width of the combobox. Written as the `--combobox-internal-width` custom property, so
		 * it composes with the tokens. Numbers are written as `px`.
		 *
		 * @note In a flex row with no room the combobox shrinks below it, down to
		 * `--combobox-min-inline-size`.
		 *
		 * @default '100%'
		 */
		width?: CSSProperties['width'];
		/**
		 * The max-width of the combobox. Written as the `--combobox-internal-max-width` custom
		 * property. Numbers are written as `px`.
		 *
		 * @default '100%'
		 */
		maxWidth?: CSSProperties['maxWidth'];
		/**
		 * Forwarded to the trigger as `data-testid`, and the stem every part is named from.
		 */
		testId?: string;
		/**
		 * The name the selected value is submitted under. Base UI's hidden input carries it, so the
		 * `FormData` of the surrounding `<form>` holds the value: one entry for a single combobox, an
		 * empty string while nothing is selected, and one entry per value with `multiple`, in the order
		 * they were picked, none while nothing is selected.
		 *
		 * @note A `disabled` combobox submits nothing, as a native control does. The trigger carries no
		 * native `disabled`, so the name is what is withheld.
		 */
		name?: string;
		/**
		 * Called when the focus leaves the combobox, the trigger and its popup counting as one. Opening
		 * the popup, which moves the focus to the search row, and closing it, which gives it back, do
		 * not call it. Tabbing away, or pressing outside while the popup is open, does.
		 *
		 * @note Called one task after the focus moved, so a `Tab` through the popup has handed it on by
		 * then, and `event.currentTarget` is the root of the combobox. A handler that takes no argument,
		 * such as the `onBlur` a react-hook-form `field` holds, is accepted.
		 */
		onBlur?: (event: FocusEvent<HTMLElement>) => void;
		/**
		 * Any `data-*` prop is accepted and forwarded to the trigger, alongside `aria-*`.
		 */
		[key: `data-${string}`]: unknown;
	};

export type ComboboxProps = ComboboxBaseProps &
	(
		| ComboboxMultipleNullableProps
		| ComboboxMultipleProps
		| ComboboxSingleNullableProps
		// The plain single member stays last. TypeScript reports a props object that matches no member
		// against the last one, so `value={null}` without `nullable` is told about `null`, not about
		// `multiple`.
		| ComboboxSingleProps
	);

/**
 * Distributive, so the shapes of `ComboboxProps` stay apart: a plain `Omit` over the union would
 * drop the link between `multiple`, `nullable`, `value` and `onChange`.
 */
type WithField<P> = P extends unknown
	? Omit<P, 'status' | 'required'> & FieldLabelAndMessageProps
	: never;

/**
 * The props of `ComboboxField`: the field's label, description and status, and every prop of
 * `Combobox`.
 */
export type ComboboxFieldProps = WithField<ComboboxProps>;
