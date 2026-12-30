import { type Autocomplete, InputSize, InputStatus, InputVariant } from '@signozhq/ui';
import type { Meta } from '@storybook/react-vite';

export const autocompleteArgTypes: Meta<typeof Autocomplete>['argTypes'] = {
	items: {
		control: 'object',
		description:
			'The suggestions, in order: `item` rows, `hint` rows that write the start of a value, and `group`s that hold both. An empty list opens nothing, unless `noContent`, `loadError` or `loading` has something to show.',
		table: { category: 'Content', type: { summary: 'AutocompleteItemType[]' } },
	},
	placeholder: {
		control: 'text',
		description: 'The hint shown while the field is empty.',
		table: { category: 'Content', type: { summary: 'string' } },
	},
	noContent: {
		control: 'text',
		description:
			'What the popup shows with no row to list, such as how to name a new value. Unlike on `Combobox`, there is no default text: without it the popup stays closed, since text that matches nothing is still valid. For a request that failed, use `loadError`.',
		table: { category: 'Content', type: { summary: 'ReactNode' } },
	},
	loadError: {
		control: 'object',
		description:
			'Says the rows could not be loaded, in a line pinned under the list. Holds `message` and `onRetry`, which adds a retry button. Rows that did load stay. With no rows it takes the place of `noContent`. Hidden while `loading` is true.',
		table: { category: 'Content', type: { summary: 'AutocompleteLoadErrorType' } },
	},
	footerAction: {
		control: false,
		description:
			'A row pinned under the list for an action that is not a value. Holds `label`, `prefix`, `onClick` and `testId`. The popup closes after `onClick`. It does not open the popup on its own.',
		table: { category: 'Content', type: { summary: 'AutocompleteFooterActionType' } },
	},
	prefix: {
		control: false,
		description: "Rendered inside the field before the text. An icon takes the field's icon size.",
		table: { category: 'Content', type: { summary: 'ReactNode' } },
	},
	suffix: {
		control: false,
		description: 'Rendered inside the field after the text, before the status icon.',
		table: { category: 'Content', type: { summary: 'ReactNode' } },
	},
	value: {
		control: false,
		description:
			'The text in the field, listed or not. `undefined` on the first render leaves the field uncontrolled. `null` is an empty field, only with `nullable`.',
		table: { category: 'Behavior', type: { summary: 'string | null' } },
	},
	defaultValue: {
		control: 'text',
		description: 'The text on the first render, for a field that keeps its own state.',
		table: { category: 'Behavior', type: { summary: 'string' } },
	},
	nullable: {
		control: false,
		description:
			'`value` also takes `null`, an empty field, and an empty field is reported as `null`. For a field whose schema is nullable. Only `true` is accepted.',
		table: { category: 'Behavior', type: { summary: 'true' } },
	},
	filter: {
		control: 'boolean',
		description: 'When false, `items` render as given. For rows a server already filtered.',
		table: {
			category: 'Behavior',
			type: { summary: 'boolean' },
			defaultValue: { summary: 'true' },
		},
	},
	getToken: {
		control: false,
		description:
			'Picks the part of the text the rows complete, from the text and the caret. A pick replaces that part. `null` keeps the list closed. Runs while rendering, so it must be pure.',
		table: {
			category: 'Behavior',
			type: { summary: '(text: string, caret: number) => AutocompleteTokenType | null' },
		},
	},
	autoHighlight: {
		control: 'boolean',
		description:
			'Highlights the first row while the user types, so `Enter` picks it. Without it `Enter` keeps the typed text until the user moves to a row.',
		table: {
			category: 'Behavior',
			type: { summary: 'boolean' },
			defaultValue: { summary: 'false' },
		},
	},
	container: {
		control: false,
		description:
			'The element the popup is portalled into. Defaults to `document.body`, or to the panel of the `Dialog` or `Drawer` the field sits in.',
		table: { category: 'Behavior', type: { summary: 'HTMLElement | RefObject' } },
	},
	name: {
		control: 'text',
		description: 'Identifies the field when the owning form is submitted.',
		table: { category: 'Behavior', type: { summary: 'string' } },
	},
	required: {
		control: 'boolean',
		description:
			'The native check: the browser does not submit a plain `<form>` while the field is empty. A `Form` is `noValidate`, so there it blocks nothing and a rule has to refuse the empty value. The `required` of a surrounding `Field` sets only `aria-required`, so for the native check set it here too.',
		table: {
			category: 'Behavior',
			type: { summary: 'boolean' },
			defaultValue: { summary: 'false' },
		},
	},
	onChange: {
		control: false,
		description:
			"Called with the whole text on every change: a keystroke, a paste, a picked row. An empty field is `''`, or `null` with `nullable`.",
		table: { category: 'Events', type: { summary: '(value: string | null) => void' } },
	},
	onAfterChange: {
		control: false,
		description:
			"Called with the text once the user is done with it: a picked row, `Enter`, or leaving the field. Only when the user changed it since the last call. A `value` that follows `onChange` late has to be the exact text it got. An empty field is `''`, or `null` with `nullable`.",
		table: { category: 'Events', type: { summary: '(value: string | null) => void' } },
	},
	onKeyDown: {
		control: false,
		description:
			"Runs before the field's own keys. `event.preventDefault()` skips them. A prevented `Enter` still closes the list.",
		table: { category: 'Events', type: { summary: '(event: KeyboardEvent) => void' } },
	},
	onFocus: {
		control: false,
		description:
			'Called when the focus reaches the field, and not again when it comes back from the popup.',
		table: { category: 'Events', type: { summary: '(event: FocusEvent) => void' } },
	},
	onBlur: {
		control: false,
		description: 'Called when the focus leaves the field and its popup, which count as one.',
		table: { category: 'Events', type: { summary: '(event: FocusEvent) => void' } },
	},
	loading: {
		control: 'boolean',
		description:
			'Replaces the rows with `loadingContent` or a spinner row. The field still takes text.',
		table: { category: 'State', type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
	},
	loadingContent: {
		control: 'text',
		description: 'What to show in place of the rows while `loading`. Defaults to a spinner row.',
		table: { category: 'State', type: { summary: 'ReactNode' } },
	},
	disabled: {
		control: 'boolean',
		description:
			'Blocks typing, keeps the list closed, and leaves the field out of the tab order and the form submit. Requires `disabledTooltip`. Ignored while `readOnly`.',
		table: { category: 'State', type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
	},
	disabledTooltip: {
		control: 'text',
		description: 'Why the field cannot be used, shown on hover while `disabled`.',
		table: { category: 'State', type: { summary: 'ReactNode' } },
	},
	readOnly: {
		control: 'boolean',
		description:
			'Locks the text and keeps the list closed. The field keeps its tab stop, and its text can be copied. Requires `readOnlyTooltip`. Outranks `disabled`.',
		table: { category: 'State', type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
	},
	readOnlyTooltip: {
		control: 'text',
		description: 'Why the text is locked, shown on hover and on keyboard focus while `readOnly`.',
		table: { category: 'State', type: { summary: 'ReactNode' } },
	},
	size: {
		control: 'inline-radio',
		options: Object.values(InputSize),
		description: 'The height of the field: `sm` is 24px, `md` is 32px, `lg` is 40px.',
		table: {
			category: 'Appearance',
			type: { summary: 'InputSizeType' },
			defaultValue: { summary: "'md'" },
		},
	},
	variant: {
		control: 'inline-radio',
		options: Object.values(InputVariant),
		description:
			'`default` draws the bordered field. `unstyled` drops the border and the background and keeps the focus ring.',
		table: {
			category: 'Appearance',
			type: { summary: 'InputVariantType' },
			defaultValue: { summary: "'default'" },
		},
	},
	status: {
		control: 'select',
		options: [undefined, ...Object.values(InputStatus)],
		description: 'The validation state of the text. `danger` also sets `aria-invalid`.',
		table: { category: 'Appearance', type: { summary: 'InputStatusType' } },
	},
	noFocusRing: {
		control: 'boolean',
		description:
			'Draws no ring on keyboard focus, for a surface that draws a focus treatment of its own.',
		table: {
			category: 'Appearance',
			type: { summary: 'boolean' },
			defaultValue: { summary: 'false' },
		},
	},
	width: {
		control: 'text',
		description: 'The width of the field. Without it the field fills its parent.',
		table: { category: 'Appearance', type: { summary: 'number | string' } },
	},
	maxWidth: {
		control: 'text',
		description: 'The max-width of the field. A number is read as pixels.',
		table: { category: 'Appearance', type: { summary: 'number | string' } },
	},
	contentMaxWidth: {
		control: 'text',
		description:
			'How wide the popup may get. The popup is never narrower than the field, so a wider field wins.',
		table: {
			category: 'Appearance',
			type: { summary: 'number | string' },
			defaultValue: { summary: '15.75rem' },
		},
	},
	id: {
		control: 'text',
		description: 'Forwarded to the `<input>`, so a `<label htmlFor>` can name it.',
		table: { category: 'Accessibility', type: { summary: 'string' } },
	},
	'aria-label': {
		control: 'text',
		description: 'Names the field, and the list with it.',
		table: { category: 'Accessibility', type: { summary: 'string' } },
	},
	'aria-labelledby': {
		control: 'text',
		description: 'The id of a visible label that names the field and the list.',
		table: { category: 'Accessibility', type: { summary: 'string' } },
	},
	testId: {
		control: 'text',
		description:
			'Forwarded to the frame as `data-testid`, and the stem every part is named from. The `<input>` is `${testId}-field`.',
		table: { category: 'Testing', type: { summary: 'string' } },
	},
};
