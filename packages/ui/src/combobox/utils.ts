import type { ReactNode } from 'react';
import { cleanupSeparators, toSearchText } from '../lib/search-text.js';
import { ComboboxItemKind } from './constants.js';
import type {
	ComboboxGroupItemType,
	ComboboxHintItemType,
	ComboboxItemType,
	ComboboxOptionItemType,
} from './types.js';

/**
 * What a row that is not a plain value hands to Base UI as its value, so the selection handler can
 * tell it apart from a real one.
 *
 * @access private
 */
export type ComboboxMarker =
	| { readonly marker: 'create' }
	| { readonly marker: 'hint'; readonly insertValue: string };

/**
 * @access private
 */
export type ComboboxBaseValue = string | ComboboxMarker;

/**
 * @access private
 */
export function isComboboxMarker(value: unknown): value is ComboboxMarker {
	return typeof value === 'object' && value !== null && 'marker' in value;
}

const CREATE_MARKER: ComboboxMarker = Object.freeze({ marker: 'create' });

/**
 * A row the user can pick, in the order the list renders it. `lockedBy` is the selected row of a
 * single combobox that cannot be removed, which leaves no room to pick this one. A `remembered`
 * row is a selected value whose row a server-side query left out of `items`: it shows the row it
 * had, so the value keeps its label and its lock, and the keyboard can still reach it. It is not
 * `selected` once an `allowOnly` press dropped the value.
 *
 * @access private
 */
export type ComboboxOptionEntry =
	| {
			kind: 'item';
			key: string;
			value: string;
			item: ComboboxOptionItemType;
			selected: boolean;
			/**
			 * Drawn ticked because the "all" row is on, and not a value of the selection.
			 */
			coveredByAll: boolean;
			lockedBy: ComboboxOptionItemType | undefined;
	  }
	| {
			kind: 'all';
			key: string;
			value: string;
			/**
			 * Whether it is here because the query matches it, rather than to lead the whole list.
			 */
			found: boolean;
	  }
	| { kind: 'hint'; key: string; value: ComboboxMarker; item: ComboboxHintItemType }
	| {
			kind: 'create';
			key: string;
			value: ComboboxMarker;
			query: string;
			lockedBy: ComboboxOptionItemType | undefined;
	  }
	| {
			kind: 'remembered';
			key: string;
			value: string;
			item: ComboboxOptionItemType;
			selected: boolean;
	  }
	| { kind: 'custom'; key: string; value: string };

/**
 * @access private
 */
export type ComboboxSeparatorEntry = { kind: 'separator'; key: string };

/**
 * @access private
 */
export type ComboboxGroupEntry = {
	kind: 'group';
	key: string;
	/**
	 * What follows the combobox `testId` in the one of a group without its own.
	 */
	testIdPart: string;
	label: ReactNode;
	testId: string | undefined;
	entries: Array<ComboboxOptionEntry | ComboboxSeparatorEntry>;
};

/**
 * @access private
 */
export type ComboboxEntry = ComboboxOptionEntry | ComboboxSeparatorEntry | ComboboxGroupEntry;

/**
 * One row of the virtual list. A group heading is a row of its own there.
 *
 * @access private
 */
export type ComboboxVirtualRow =
	| ComboboxOptionEntry
	| ComboboxSeparatorEntry
	| { kind: 'group-label'; key: string; label: ReactNode };

/**
 * Case and accent insensitive, so `cafe` finds `Café`.
 *
 * @access private
 */
export function normalizeSearchText(text: string): string {
	return text
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase();
}

// Keyed by the row object, like every other memo of `items`, so a list of thousands of rows is read
// and normalized once rather than on every keystroke.
const rowSearchTexts = new WeakMap<ComboboxOptionItemType | ComboboxHintItemType, string>();

function rowSearchText(row: ComboboxOptionItemType | ComboboxHintItemType): string {
	const cached = rowSearchTexts.get(row);

	if (cached !== undefined) {
		return cached;
	}

	const parts = [toSearchText(row.label), row.value, row.searchMetadata ?? ''];

	if (row.type === ComboboxItemKind.Item) {
		parts.push(row.displayValue ?? '');
	} else {
		parts.push(row.insertValue);
	}

	const text = normalizeSearchText(parts.join(' '));
	rowSearchTexts.set(row, text);

	return text;
}

function isSeparatorEntry(entry: ComboboxEntry): boolean {
	return entry.kind === 'separator';
}

function forEachRow(
	items: readonly ComboboxItemType[],
	visit: (row: ComboboxOptionItemType | ComboboxHintItemType) => void,
): void {
	for (const item of items) {
		if (item.type === ComboboxItemKind.Group) {
			forEachRow(item.items, visit);
		} else if (item.type !== ComboboxItemKind.Separator) {
			visit(item);
		}
	}
}

/**
 * Whether any row has both a `prefix` and a `suffix`, groups included.
 *
 * @access private
 */
export function hasRowWithBothAffixes(items: readonly ComboboxItemType[]): boolean {
	let found = false;

	forEachRow(items, (row) => {
		if (
			row.type === ComboboxItemKind.Item &&
			row.prefix !== undefined &&
			row.suffix !== undefined
		) {
			found = true;
		}
	});

	return found;
}

/**
 * Every `item` row by its `value`, groups included.
 *
 * @access private
 */
export function indexComboboxOptions(
	items: readonly ComboboxItemType[],
): Map<string, ComboboxOptionItemType> {
	const options = new Map<string, ComboboxOptionItemType>();

	forEachRow(items, (row) => {
		if (row.type === ComboboxItemKind.Item) {
			options.set(row.value, row);
		}
	});

	return options;
}

/**
 * The row of each selected value: its row in `options`, or else the one `remembered` kept.
 *
 * @access private
 */
export function selectedRows(
	selectedValues: readonly string[],
	options: ReadonlyMap<string, ComboboxOptionItemType>,
	remembered: ReadonlyMap<string, ComboboxOptionItemType>,
): Map<string, ComboboxOptionItemType> {
	const rows = new Map<string, ComboboxOptionItemType>();

	for (const value of selectedValues) {
		const row = options.get(value) ?? remembered.get(value);

		if (row !== undefined) {
			rows.set(value, row);
		}
	}

	return rows;
}

/**
 * The selected values whose row is `removeDisabled`, which no control may remove. A value with no
 * row in `options` is never locked.
 *
 * @access private
 */
export function lockedValues(
	selectedValues: readonly string[],
	options: ReadonlyMap<string, ComboboxOptionItemType>,
): string[] {
	return selectedValues.filter((value) => options.get(value)?.removeDisabled === true);
}

/**
 * The values a change from Base UI leaves selected once every locked value is put back where it
 * was. New values go after the ones that stay.
 *
 * @access private
 */
export function keepLockedValues(
	selectedValues: readonly string[],
	nextValues: readonly string[],
	locked: readonly string[],
): string[] {
	return [
		...selectedValues.filter((value) => locked.includes(value) || nextValues.includes(value)),
		...nextValues.filter((value) => !selectedValues.includes(value)),
	];
}

/**
 * Whether two lists hold the same values in the same order.
 *
 * @access private
 */
export function hasSameOrderedValues(left: readonly string[], right: readonly string[]): boolean {
	return left.length === right.length && left.every((value, index) => value === right[index]);
}

/**
 * The letter of a shortcut, in lower case: the one the layout types or, on a layout with no Latin
 * letters, the one printed on the key, as the browser reads its own shortcuts. A key can also type a
 * mark, such as a vowel sign of Hindi.
 *
 * @access private
 */
export function shortcutLetter({ key, code }: { key: string; code: string }): string {
	const isOtherScript = /^[\p{L}\p{M}]$/u.test(key) && !/^\p{Script=Latin}$/u.test(key);

	return (isOtherScript ? code.replace(/^Key/, '') : key).toLowerCase();
}

/**
 * The values that get a chip of their own. The rest are behind the `+N` chip.
 *
 * @access private
 */
export function valuesWithChip(
	values: readonly string[],
	maxDisplayed: number | undefined,
): readonly string[] {
	return maxDisplayed === undefined ? values : values.slice(0, Math.max(0, maxDisplayed));
}

/**
 * @access private
 */
export function shouldShowHints(items: readonly ComboboxItemType[], query: string): boolean {
	const normalized = normalizeSearchText(query.trimStart());
	let show = true;

	forEachRow(items, (row) => {
		if (
			row.type === ComboboxItemKind.Hint &&
			normalized.startsWith(normalizeSearchText(row.insertValue))
		) {
			show = false;
		}
	});

	return show;
}

/**
 * Whether the "all" row is on. `allValue` is the `value` of `allItem`, and an empty one is never on:
 * a held `''` is no selection.
 *
 * @access private
 */
export function isAllSelected(
	selectedValues: readonly string[],
	allValue: string | undefined,
): boolean {
	return allValue !== undefined && allValue !== '' && selectedValues.includes(allValue);
}

/**
 * The selection with everything next to `allValue` dropped, since it stands for every value.
 *
 * @access private
 */
export function readAllSelection(selectedValues: string[], allValue: string | undefined): string[] {
	return allValue !== undefined &&
		selectedValues.length > 1 &&
		isAllSelected(selectedValues, allValue)
		? [allValue]
		: selectedValues;
}

/**
 * What is selected once the "all" row is off and `picked` takes its place: every `removeDisabled`
 * row, which was part of the whole and cannot be removed, then `picked`.
 *
 * @access private
 */
export function replaceAll(
	picked: readonly string[],
	options: ReadonlyMap<string, ComboboxOptionItemType>,
): string[] {
	const locked = [...options.values()]
		.filter((row) => row.removeDisabled === true)
		.map((row) => row.value);

	return [...new Set([...locked, ...picked])];
}

/**
 * The selection after a press in a combobox with an "all" row. `next` is `current` with the pressed
 * value added or removed, as Base UI reports it.
 *
 * @access private
 */
export function resolveAllPress(
	next: readonly string[],
	current: readonly string[],
	{
		allValue,
		isWholeList,
		options,
	}: {
		allValue: string;
		/**
		 * Whether `options` holds every row there is, so "every other row" can be told.
		 */
		isWholeList: boolean;
		options: ReadonlyMap<string, ComboboxOptionItemType>;
	},
): string[] {
	if (!current.includes(allValue)) {
		return next.includes(allValue) ? [allValue] : [...next];
	}

	const pressed = next.filter((value) => value !== allValue);

	if (isWholeList && pressed.some((value) => options.has(value))) {
		return [...options.values()]
			.filter(
				(row) =>
					row.removeDisabled === true || (row.disabled !== true && !pressed.includes(row.value)),
			)
			.map((row) => row.value);
	}

	return replaceAll(pressed, options);
}

/**
 * The texts the user knows the "all" row by: its label when it renders to text, and its
 * `displayValue`.
 *
 * @access private
 */
export function allItemNames(label: string, displayValue: string | undefined): string[] {
	return [label.trim(), displayValue?.trim() ?? ''].filter((name) => name !== '');
}

/**
 * Whether a text names the "all" row, by its `value` or by one of `allNames`. Case is ignored, as
 * for the `value` of any row.
 */
function isAllItemText(
	text: string,
	allValue: string | undefined,
	allNames: readonly string[],
): boolean {
	const wanted = text.toLowerCase();

	return (
		allValue !== undefined && [allValue, ...allNames].some((name) => name.toLowerCase() === wanted)
	);
}

/**
 * The value a press toggled. `next` is `current` with it added or removed, as Base UI reports it.
 *
 * @access private
 */
export function toggledValue(
	next: readonly string[],
	current: readonly string[],
): string | undefined {
	return (
		next.find((value) => !current.includes(value)) ?? current.find((value) => !next.includes(value))
	);
}

/**
 * The selection after `allowOnly` picks `pressed` alone: that value and every locked one. When that
 * is the selection already, the "all" row, or `undefined` without one.
 *
 * @access private
 */
export function resolveOnlyPress(
	pressed: string,
	current: readonly string[],
	{
		allValue,
		locked,
		options,
	}: {
		allValue: string | undefined;
		locked: readonly string[];
		options: ReadonlyMap<string, ComboboxOptionItemType>;
	},
): string[] | undefined {
	const next = isAllSelected(current, allValue)
		? replaceAll([pressed], options)
		: keepLockedValues(current, [pressed], locked);

	if (next.length !== current.length || next.some((value) => !current.includes(value))) {
		return next;
	}

	return allValue === undefined ? undefined : [allValue];
}

/**
 * Whether the list has a row an `allowOnly` press can select alone: one that holds a value and that
 * the user can pick or already has.
 *
 * @access private
 */
export function hasOnlyRow(options: readonly ComboboxOptionEntry[]): boolean {
	return options.some((entry) => {
		switch (entry.kind) {
			case 'custom':
				return true;
			case 'remembered':
				return entry.selected || entry.item.disabled !== true;
			case 'item':
				// Under the "all" row a row is drawn ticked without having been picked, unless it is locked.
				return (
					entry.item.disabled !== true ||
					(entry.selected && (!entry.coveredByAll || entry.item.removeDisabled === true))
				);
			default:
				return false;
		}
	});
}

type BuildEntriesOptions = {
	items: readonly ComboboxItemType[];
	options: ReadonlyMap<string, ComboboxOptionItemType>;
	query: string;
	filter: boolean;
	selectedValues: readonly string[];
	/**
	 * Values without a row in `items` that stay listed, selected or not, so no row moves: the ones an
	 * `allowOnly` press found, and the ones `selectedFirst` holds.
	 */
	keptValues: readonly string[];
	allowCreate: boolean;
	customGroupLabel: ReactNode;
	/**
	 * The selected row of a single combobox that cannot be removed. Every other row, and the create
	 * row, carry it as `lockedBy`.
	 */
	lock: ComboboxOptionItemType | undefined;
	/**
	 * The `value` of `allItem`.
	 */
	allValue: string | undefined;
	/**
	 * The texts the user knows `allItem` by, from `allItemNames`.
	 */
	allNames: readonly string[];
	/**
	 * Whether a server is still answering, so `items` may belong to an earlier query.
	 */
	isAnswerPending: boolean;
	/**
	 * The values `selectedFirst` leads the list with, in order: what was selected on open.
	 */
	leadValues: readonly string[];
	selectedGroupLabel: ReactNode;
};

function toEntries(
	items: readonly ComboboxItemType[],
	matches: (row: ComboboxOptionItemType | ComboboxHintItemType) => boolean,
	showHints: boolean,
	selected: ReadonlySet<string>,
	coveredByAll: boolean,
	lock: ComboboxOptionItemType | undefined,
): ComboboxEntry[] {
	const entries: ComboboxEntry[] = [];

	for (const item of items) {
		if (item.type === ComboboxItemKind.Separator) {
			entries.push({ kind: 'separator', key: `separator:${item.value}` });
			continue;
		}

		if (item.type === ComboboxItemKind.Group) {
			const children = cleanupSeparators(
				toEntries(item.items, matches, showHints, selected, coveredByAll, lock) as Array<
					ComboboxOptionEntry | ComboboxSeparatorEntry
				>,
				isSeparatorEntry,
			);

			if (children.length > 0) {
				entries.push(groupEntry(item, children));
			}

			continue;
		}

		if (item.type === ComboboxItemKind.Hint) {
			if (showHints && matches(item)) {
				entries.push({
					kind: 'hint',
					key: `hint:${item.value}`,
					value: { marker: 'hint', insertValue: item.insertValue },
					item,
				});
			}

			continue;
		}

		if (matches(item)) {
			entries.push(itemEntry(item, selected, coveredByAll, lock));
		}
	}

	return entries;
}

function itemEntry(
	item: ComboboxOptionItemType,
	selected: ReadonlySet<string>,
	coveredByAll: boolean,
	lock: ComboboxOptionItemType | undefined,
): ComboboxOptionEntry {
	const isSelected = coveredByAll || selected.has(item.value);

	return {
		kind: 'item',
		key: `item:${item.value}`,
		value: item.value,
		item,
		selected: isSelected,
		coveredByAll,
		lockedBy: isSelected ? undefined : lock,
	};
}

/**
 * The rows of the `Selected` group: each of `leadValues` the list still knows, then the rest of
 * `unlistedValues`, those `items` does not have. Empty when none of `leadValues` is left.
 */
function selectedFirstEntries(
	leadValues: readonly string[],
	unlistedValues: readonly string[],
	selected: ReadonlySet<string>,
	inItems: ReadonlySet<string>,
	options: ReadonlyMap<string, ComboboxOptionItemType>,
	coveredByAll: boolean,
): ComboboxOptionEntry[] {
	const unlisted = new Set(unlistedValues);
	const toEntry = (value: string): ComboboxOptionEntry[] => {
		const item = options.get(value);

		if (item !== undefined && inItems.has(value)) {
			return [itemEntry(item, selected, coveredByAll, undefined)];
		}

		if (!unlisted.has(value)) {
			return [];
		}

		return item === undefined
			? [{ kind: 'custom', key: `custom:${value}`, value }]
			: [
					{
						kind: 'remembered',
						key: `remembered:${value}`,
						value,
						item,
						selected: selected.has(value),
					},
				];
	};

	const lead = new Set(leadValues);
	const entries = [...lead].flatMap(toEntry);

	if (entries.length === 0) {
		return entries;
	}

	const rest = unlistedValues.filter((value) => !lead.has(value) && !inItems.has(value));

	return [...entries, ...rest.flatMap(toEntry)];
}

function groupEntry(
	group: ComboboxGroupItemType,
	entries: Array<ComboboxOptionEntry | ComboboxSeparatorEntry>,
): ComboboxGroupEntry {
	return {
		kind: 'group',
		key: `group:${group.value}`,
		testIdPart: `group-${group.value}`,
		label: group.label,
		testId: group.testId,
		entries,
	};
}

/**
 * Whether a query names a value the list already holds: the `value` of a row, hints
 * included, a selected one, or any text that names the "all" row. Case is ignored, so `react` is
 * not offered as a new value next to `React`.
 */
function isKnownValue(
	items: readonly ComboboxItemType[],
	selectedValues: readonly string[],
	query: string,
	allValue: string | undefined,
	allNames: readonly string[],
): boolean {
	const wanted = query.toLowerCase();
	let known =
		isAllItemText(query, allValue, allNames) ||
		selectedValues.some((value) => value.toLowerCase() === wanted);

	forEachRow(items, (row) => {
		if (row.value.toLowerCase() === wanted) {
			known = true;
		}
	});

	return known;
}

/**
 * Whether a text is what a hint writes into the search row, with nothing typed after it.
 */
function isHintText(items: readonly ComboboxItemType[], text: string): boolean {
	const wanted = text.toLowerCase();
	let found = false;

	forEachRow(items, (row) => {
		if (row.type === ComboboxItemKind.Hint && row.insertValue.trim().toLowerCase() === wanted) {
			found = true;
		}
	});

	return found;
}

/**
 * The rows the list renders for this query, in order: the "all" row, the create row, the selected
 * values and the `keptValues` that `items` does not have (the rows a server-side query left out,
 * then custom values), then `items` filtered. A query that matches the "all" row moves it to the
 * end, and any other hides it. A query a server answers moves the values `items` does not have to
 * the end too, before the "all" row, and hides the ones it does not match. While `leadValues` apply, a `Selected` group takes the place of those
 * values and holds the rows of `leadValues` too.
 *
 * @access private
 */
export function buildComboboxEntries({
	items,
	options,
	query,
	filter,
	selectedValues,
	keptValues,
	allowCreate,
	customGroupLabel,
	lock,
	allValue,
	allNames,
	isAnswerPending,
	leadValues,
	selectedGroupLabel,
}: BuildEntriesOptions): ComboboxEntry[] {
	const trimmed = query.trim();
	const normalizedQuery = normalizeSearchText(trimmed);
	const normalized = filter ? normalizedQuery : '';
	const matches = (row: ComboboxOptionItemType | ComboboxHintItemType): boolean =>
		normalized === '' || rowSearchText(row).includes(normalized);

	const isAllOn = isAllSelected(selectedValues, allValue);
	const pickedValues = isAllOn ? [] : selectedValues;
	const picked = new Set(pickedValues);
	const unlistedValues = [...new Set([...keptValues, ...pickedValues])];
	const inItems = new Set<string>();

	forEachRow(items, (row) => {
		inItems.add(row.value);
	});

	// A list a server filters can hold a part of the rows, so "every row but one" cannot be told.
	const coveredByAll = isAllOn && filter;
	const leadEntries =
		trimmed === ''
			? selectedFirstEntries(leadValues, unlistedValues, picked, inItems, options, coveredByAll)
			: [];
	const leadRows = new Set<string>(
		leadEntries.flatMap(({ kind, value }) => (kind === 'item' ? [value] : [])),
	);
	const rows = cleanupSeparators(
		toEntries(
			items,
			(row) => !leadRows.has(row.value) && matches(row),
			shouldShowHints(items, query),
			picked,
			coveredByAll,
			lock,
		),
		isSeparatorEntry,
	);
	const lead: ComboboxEntry[] = [];

	if (
		allowCreate &&
		trimmed !== '' &&
		!isKnownValue(items, unlistedValues, trimmed, allValue, allNames)
	) {
		lead.push({
			kind: 'create',
			key: 'create',
			value: CREATE_MARKER,
			query: trimmed,
			lockedBy: lock,
		});
	}

	if (leadEntries.length > 0) {
		lead.push({
			kind: 'group',
			key: 'selected-group',
			// Not under `group-`, where a group of `items` whose `value` is `selected` has the same one.
			testIdPart: 'selected-group',
			label: selectedGroupLabel,
			testId: undefined,
			entries: leadEntries,
		});
	}

	const ungroupedValues = leadEntries.length > 0 ? [] : unlistedValues;
	const kept: ComboboxEntry[] = [];

	for (const value of ungroupedValues) {
		const item = options.get(value);

		if (
			item !== undefined &&
			!inItems.has(value) &&
			rowSearchText(item).includes(normalizedQuery)
		) {
			kept.push({
				kind: 'remembered',
				key: `remembered:${value}`,
				value,
				item,
				selected: picked.has(value),
			});
		}
	}

	const custom = ungroupedValues.filter(
		(value) => !options.has(value) && normalizeSearchText(value).includes(normalizedQuery),
	);

	if (custom.length > 0) {
		kept.push({
			kind: 'group',
			// Outside the `group:` and `separator:` key spaces of `items`, so a group or a separator
			// whose `value` is `custom` or `lead` cannot share a React key with these.
			key: 'custom-group',
			testIdPart: 'group-custom',
			label: customGroupLabel,
			testId: undefined,
			entries: custom.map((value) => ({ kind: 'custom', key: `custom:${value}`, value })),
		});
	}

	// A server filters `items`, not these rows. `Enter` picks the first row, so above the answer they
	// would have it untick a value, and before the answer they could be the only rows there are.
	const isServerQuery = !filter && trimmed !== '';

	if (!isServerQuery) {
		lead.push(...kept);
	}

	const listed = cleanupSeparators(
		[
			...lead,
			{ kind: 'separator', key: 'lead-separator' },
			...rows,
			...(isServerQuery && !isAnswerPending
				? [{ kind: 'separator' as const, key: 'kept-separator' }, ...kept]
				: []),
		],
		isSeparatorEntry,
	);

	// An empty one can never be on, and would be a second copy of the row that holds `''`.
	if (allValue === undefined || (allValue === '' && options.has(''))) {
		return listed;
	}

	const found = trimmed !== '';
	const all: ComboboxEntry = { kind: 'all', key: 'all', value: allValue, found };
	const separator: ComboboxEntry = { kind: 'separator', key: 'all-separator' };

	// With nothing to list there is nothing to select, but a row that is on can still be turned off.
	if (!found) {
		return listed.length === 0 && !isAllOn
			? listed
			: cleanupSeparators([all, separator, ...listed], isSeparatorEntry);
	}

	// An empty answer of a server says nothing about the rows it did not send.
	const hasRows = !filter || isAllOn || inItems.size > 0 || unlistedValues.length > 0;
	// A server filters `items`, not this row, so the match does not depend on `filter`.
	const isMatch = allNames.some((name) => normalizeSearchText(name).includes(normalizedQuery));

	// Last, since `Enter` picks the first row: a short query must not select everything.
	// Before the answer it could be the only row, and `Enter` would do just that.
	return hasRows && isMatch && !isAnswerPending
		? cleanupSeparators([...listed, separator, all], isSeparatorEntry)
		: listed;
}

/**
 * The rows the user can pick, in render order. Base UI addresses them by their index in this list.
 *
 * @access private
 */
export function flattenComboboxOptions(entries: readonly ComboboxEntry[]): ComboboxOptionEntry[] {
	const flat: ComboboxOptionEntry[] = [];

	for (const entry of entries) {
		if (entry.kind === 'group') {
			for (const child of entry.entries) {
				if (child.kind !== 'separator') {
					flat.push(child);
				}
			}
		} else if (entry.kind !== 'separator') {
			flat.push(entry);
		}
	}

	return flat;
}

/**
 * The values of the `item` rows among `rows`, in order. Hints, the "all" row, the create row, custom
 * values, headings and separators are left out: none of them is a row of `items` the caller can act on.
 *
 * @access private
 */
export function itemRowValues(rows: readonly (ComboboxVirtualRow | undefined)[]): string[] {
	const values: string[] = [];

	for (const row of rows) {
		if (row?.kind === 'item') {
			values.push(row.value);
		}
	}

	return values;
}

/**
 * The entries as one list of rows, group headings included, for the virtual list.
 *
 * @access private
 */
export function flattenComboboxRows(entries: readonly ComboboxEntry[]): ComboboxVirtualRow[] {
	const rows: ComboboxVirtualRow[] = [];

	for (const entry of entries) {
		if (entry.kind === 'group') {
			rows.push({ kind: 'group-label', key: `${entry.key}:label`, label: entry.label });
			rows.push(...entry.entries);
		} else {
			rows.push(entry);
		}
	}

	return rows;
}

/**
 * A text without the double quotes around it, and with each doubled one inside them as one. Any
 * other text is handed back as it is.
 *
 * @access private
 */
export function unquoteTypedText(text: string): string {
	return /^\s*"((?:[^"]|"")*)"\s*$/.exec(text)?.[1]?.replaceAll('""', '"') ?? text;
}

/**
 * The values as one text that `splitTypedText` reads back as the same values. One with a comma, or
 * with a quote it would read as an opening one, goes in double quotes.
 *
 * @access private
 */
export function formatCopiedValues(values: readonly string[]): string {
	return values
		.map((value) =>
			value.includes(',') || value.trimStart().startsWith('"')
				? `"${value.replaceAll('"', '""')}"`
				: value,
		)
		.join(', ');
}

/**
 * What the search row looks for while its text may hold quotes: the text without the ones around it,
 * and without the first one while the second is still to come. Quotes with nothing in them are text,
 * since a blank query would highlight a row nobody asked for.
 *
 * @access private
 */
export function unquoteTypedQuery(text: string): string {
	const unquoted = /^\s*"((?:[^"]|"")*)"?\s*$/.exec(text)?.[1]?.replaceAll('""', '"') ?? '';

	return unquoted.trim() === '' ? text : unquoted;
}

function scanTypedText(
	text: string,
	separators: readonly string[],
	readsQuotes: boolean,
	hintLength: number,
): { parts: string[]; hasOpenQuote: boolean } {
	const parts: string[] = [];
	let start = 0;
	let index = hintLength;
	let inQuotes = false;

	while (index < text.length) {
		// An empty string would split between every character.
		const separator = inQuotes
			? undefined
			: separators.find((entry) => entry !== '' && text.startsWith(entry, index));

		if (separator !== undefined) {
			parts.push(text.slice(start, index));
			index += separator.length;
			start = index;
			continue;
		}

		// Two quotes inside a quoted part are one of its characters.
		if (inQuotes && text.startsWith('""', index)) {
			index += 2;
			continue;
		}

		if (readsQuotes && text[index] === '"') {
			// A quote opens only at the start of a part, so the one in `5" pipe` is plain text.
			inQuotes = !inQuotes && text.slice(start, index).trim() === '';
		}

		index += 1;
	}

	parts.push(text.slice(start));

	return { parts, hasOpenQuote: inQuotes };
}

/**
 * The parts of a text between separators, untrimmed. A text without a separator is one part. Double
 * quotes around a part keep the separators in it, and are dropped. The first `hintLength` characters
 * come from a hint, so nothing in them splits or opens a quote.
 *
 * While a quote is open the text is one part, since the user may still close it. With `isFinal`
 * nothing more is coming, so the part with the open quote is split as if it had no quotes.
 *
 * @access private
 */
export function splitTypedText(
	text: string,
	separators: readonly string[],
	isFinal: boolean,
	hintLength = 0,
): string[] {
	const { parts, hasOpenQuote } = scanTypedText(text, separators, true, hintLength);

	if (!hasOpenQuote) {
		return parts.map(unquoteTypedText);
	}

	if (!isFinal) {
		return [text];
	}

	// Nothing splits after a quote opens, so the open one is in the last part.
	const [openPart = ''] = parts.slice(-1);

	return [
		...parts.slice(0, -1).map(unquoteTypedText),
		...scanTypedText(openPart, separators, false, 0).parts,
	];
}

/**
 * The selected values plus each typed text the user could have added from the list: the value of
 * the row it names, the "all" row and the custom ones in `keptValues` included, or the text itself
 * when the create row would have offered it. Every other text is dropped, and so is the bare text of
 * a hint.
 *
 * @access private
 */
export function addTypedValues(
	selectedValues: readonly string[],
	texts: readonly string[],
	items: readonly ComboboxItemType[],
	options: ReadonlyMap<string, ComboboxOptionItemType>,
	keptValues: readonly string[],
	allValue: string | undefined,
	allNames: readonly string[],
): string[] {
	const next = [...selectedValues];

	for (const text of texts) {
		const trimmed = text.trim();

		if (trimmed === '') {
			continue;
		}

		const wanted = trimmed.toLowerCase();
		const row =
			options.get(trimmed) ??
			[...options.values()].find((option) => option.value.toLowerCase() === wanted);

		if (row !== undefined) {
			// A custom value stands for the row in any case. Another row, as `US` next to `us`, does not.
			const isSelected = next.some(
				(value) => value === row.value || (!options.has(value) && value.toLowerCase() === wanted),
			);

			if (row.disabled !== true && !isSelected) {
				next.push(row.value);
			}
		} else if (allValue !== undefined && isAllItemText(trimmed, allValue, allNames)) {
			// An empty one selects nothing, and its name is no new value either.
			if (allValue !== '') {
				next.push(allValue);
			}
		} else if (!isKnownValue(items, next, trimmed, allValue, allNames)) {
			const kept = keptValues.find((value) => value.toLowerCase() === wanted);

			if (kept !== undefined || !isHintText(items, trimmed)) {
				next.push(kept ?? trimmed);
			}
		}
	}

	return next;
}

/**
 * The value of a single combobox once a typed text takes its place, or the same one when the text
 * adds nothing. Unlike a list, it has no duplicate to avoid, so the current value in another case
 * is a new value.
 *
 * @access private
 */
export function replaceWithTypedValue(
	selectedValues: readonly string[],
	text: string,
	items: readonly ComboboxItemType[],
	options: ReadonlyMap<string, ComboboxOptionItemType>,
): string[] {
	const current = [...selectedValues];

	if (current.includes(text.trim())) {
		return current;
	}

	const typed = addTypedValues([], [text], items, options, [], undefined, []);

	return typed.length === 0 ? current : typed;
}
