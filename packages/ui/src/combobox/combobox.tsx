import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { X } from '@signozhq/icons';
import {
	type AriaAttributes,
	type CSSProperties,
	type FocusEvent,
	forwardRef,
	type KeyboardEvent,
	type ReactElement,
	type RefAttributes,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { toCssLength } from '../lib/css-length.js';
import { toSearchText } from '../lib/search-text.js';
import { useForceOpen } from '../lib/force-open.js';
import { mergeRefs } from '../lib/merge-refs.js';
import { fieldGroupTriggerAria, useFieldContext } from '../lib/field-context.js';
import { useControlBlur } from '../lib/use-control-blur.js';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';
import { useLabelFor } from '../lib/use-label-for.js';
import {
	toReportedValue,
	toRowValues,
	useRowValues,
	useSelectionValue,
} from '../lib/use-selection-value.js';
import type { RejectedProps } from '../lib/utils.js';
import { TooltipProviderIfMissing } from '../tooltip/subcomponents/tooltip-provider.js';
import {
	COMBOBOX_CLEAR_LABEL,
	COMBOBOX_CUSTOM_GROUP_LABEL,
	COMBOBOX_SELECTED_GROUP_LABEL,
} from './constants.js';
import styles from './combobox.module.scss';
import { selectedValueText } from './labels.js';
import { ComboboxPopup } from './subcomponents/combobox-popup.js';
import { ComboboxTrigger } from './subcomponents/combobox-trigger.js';
import type { ComboboxHighlighterHandle } from './subcomponents/combobox-highlighter.js';
import type { ComboboxVirtualScroller } from './subcomponents/combobox-virtual-rows.js';
import type { ComboboxProps, ValidateComboboxProps } from './types.js';
import { useChipSelection } from './use-chip-selection.js';
import { useKnownOptions } from './use-known-options.js';
import { useSelectionDraft } from './use-selection-draft.js';
import { useReachedRow } from './use-reached-row.js';
import {
	addTypedValues,
	allItemNames,
	buildComboboxEntries,
	type ComboboxBaseValue,
	flattenComboboxOptions,
	hasOnlyRow,
	hasRowWithBothAffixes,
	indexComboboxOptions,
	isAllSelected,
	isComboboxMarker,
	keepLockedValues,
	lockedValues,
	replaceWithTypedValue,
	readAllSelection,
	replaceAll,
	resolveAllPress,
	resolveOnlyPress,
	splitTypedText,
	toggledValue,
	unquoteTypedQuery,
	valuesWithChip,
} from './utils.js';

type HeldOrder = { open: boolean; values: readonly string[] | null };

const NO_VALUES: readonly string[] = [];
const NO_HELD_ORDER: HeldOrder = { open: false, values: null };

type ComboboxChangeDetails = BaseCombobox.Root.ChangeEventDetails;

const ComboboxImpl = forwardRef<HTMLElement, ComboboxProps & RejectedProps>(
	function Combobox(props, ref) {
		const {
			items,
			multiple = false,
			nullable = false,
			value,
			defaultValue,
			onChange,
			onAfterChange,
			displayValue,
			maxDisplayedPills,
			checkboxPosition = 'end',
			allItem: allItemProp,
			allowOnly: allowOnlyProp = false,
			selectedFirst = false,
			placeholder,
			variant = 'default',
			allowClear = false,
			allowCreate = false,
			createOnBlur = false,
			createSeparators,
			searchInputProps,
			loading = false,
			loadingContent,
			noContent,
			loadError,
			incompleteContent,
			footerAction,
			disabled = false,
			disabledTooltip,
			readOnly = false,
			readOnlyTooltip,
			virtualized = false,
			onRenderedItemsChange,
			contentMaxWidth,
			contentMaxHeight,
			container,
			width,
			maxWidth,
			testId,
			id,
			required,
			name,
			onBlur,
			className: _className,
			style: _style,
			...triggerProps
		} = props;

		const field = useFieldContext();

		const allItem = multiple ? allItemProp : undefined;
		// An empty one never turns the row on: `''` is a row of `items`, or no selection.
		const allValue = allItem?.value || undefined;
		const allLabelText = toSearchText(allItem?.label);
		const allDisplayValue = allItem?.displayValue;
		const allNames = allItemNames(allLabelText, allDisplayValue);
		const allowOnly = multiple && allowOnlyProp;

		const addsOnLeave = allowCreate !== false && createOnBlur;
		const splitsTyped =
			multiple && allowCreate !== false && createSeparators?.some((entry) => entry !== '') === true;
		const separators = splitsTyped ? createSeparators : undefined;

		const { rootRef, popupRef, handleBlur, trackOpenChange } = useControlBlur(
			addsOnLeave ? handleControlBlur : onBlur,
		);

		const selection = useSelectionValue({
			component: 'Combobox',
			multiple,
			nullable,
			value,
			defaultValue,
			onChange,
			formResetRef: rootRef,
		});

		const isInert = disabled || readOnly;

		// Base UI puts a native `required` on its hidden input, which would block the submit before
		// the form's own validation runs. A disabled or read-only field cannot be filled in, so it
		// drops the native one too, like a native input, and keeps only `aria-required`.
		const isFieldRequired = required === undefined && field?.required === true;
		const isNativeRequired = required === true && !isInert;
		const ariaRequiredProps: AriaAttributes | undefined =
			isFieldRequired || (required === true && isInert) ? { 'aria-required': true } : undefined;

		const forcedOpen = useForceOpen();
		const [openState, setOpenState] = useState(false);
		const open = (forcedOpen || openState) && !isInert;
		// Turning `disabled` or `readOnly` on closes an open popup, and turning it off again does not
		// bring the popup back. Adjusted while rendering, so no frame shows the popup over an inert
		// field.
		const [wasInert, setWasInert] = useState(isInert);

		if (wasInert !== isInert) {
			setWasInert(isInert);

			if (isInert) {
				setOpenState(false);
			}
		}

		const {
			selectedValues: heldValues,
			awaitedValues,
			commit,
			finishChange,
		} = useSelectionDraft({
			selectedValues: readAllSelection(selection.heldValues, allValue),
			commit: selection.commit,
			toShownValues: (values) => toRowValues(values, options.has('')),
			onAfterChange:
				onAfterChange &&
				((values) =>
					(onAfterChange as (value: unknown) => void)(
						toReportedValue(values, { multiple, nullable }),
					)),
			open,
			isInert,
			formResetRef: rootRef,
		});

		const filter = searchInputProps.filter !== false;
		const itemOptions = useMemo(() => indexComboboxOptions(items), [items]);
		const isAllOn = isAllSelected(heldValues, allValue);
		// The values an "only" press found that `items` has no row for, or a server may leave out of its
		// next answer, until the popup closes. Without them the rows it unselects would go, and the row
		// under the pointer would move.
		const [keptValues, setKeptValues] = useState(NO_VALUES);
		// The order `selectedFirst` holds from the open to the end of the exit animation, and `null`
		// while closed. The closed list is in order already: Base UI looks the first highlight up in
		// `items` before the popup opens.
		const [heldOrder, setHeldOrder] = useState<HeldOrder>(NO_HELD_ORDER);

		const heldLead = multiple && selectedFirst ? heldOrder.values : null;
		// Looked up by the held values, so the row of a held `''` is remembered like any other. The closed
		// field shows `value` again when it did not take the picks, so its rows stay known too.
		const options = useKnownOptions(
			itemOptions,
			heldValues,
			[...keptValues, ...selection.heldValues, ...awaitedValues, ...(heldLead ?? NO_VALUES)],
			!filter,
			isAllOn,
		);
		const selectedValues = useRowValues(heldValues, options.has(''));

		if (heldOrder.open !== open) {
			setHeldOrder({ open, values: open ? selectedValues : heldOrder.values });
		}

		const leadValues = multiple && selectedFirst ? (heldOrder.values ?? selectedValues) : NO_VALUES;

		const [query, setQuery] = useState('');
		const rowQuery = separators === undefined ? query : unquoteTypedQuery(query);
		// What the user typed and has not turned into a value yet. A ref: a close and the blur after
		// it can both run before the next render, and the text is added once.
		const typedTextRef = useRef('');
		// What a hint wrote into the search row, until the row empties.
		const hintTextRef = useRef('');
		// The last query reported. A close can clear it twice before the next render: here and in Base
		// UI.
		const queryRef = useRef('');
		const ignoresEnterRef = useRef(false);
		// Whether the user erased a query and has not moved the highlight since. Base UI puts it on the
		// "all" row again: the first row, or the selected one.
		const hasErasedQueryRef = useRef(false);
		const isAnswerPending = !filter && searchInputProps.loading === true;
		const scrollerRef = useRef<ComboboxVirtualScroller | null>(null);
		const highlighterRef = useRef<ComboboxHighlighterHandle>(null);
		const incompleteRef = useRef<HTMLDivElement>(null);

		// `selectedFirst` holds the rows of its group in the same way, whatever unselects them.
		// The row of an `''` can go while it is held, and no row is left to show then.
		const listedValues = toRowValues(
			keptValues.concat(
				leadValues.filter((entry) => entry !== allValue && !itemOptions.has(entry)),
			),
			options.has(''),
		);
		// The ones that join the group later are held too: a created value, or a row picked from an
		// answer the server has replaced. A row of `items` stays in its own place instead.
		const joinedValues =
			open && multiple && selectedFirst
				? selectedValues.filter(
						(entry) =>
							entry !== allValue && !itemOptions.has(entry) && !listedValues.includes(entry),
					)
				: NO_VALUES;

		if (joinedValues.length > 0) {
			setKeptValues([...keptValues, ...joinedValues]);
		}

		// A selected value whose row is `removeDisabled` stays selected: the chips, the clear button,
		// `Delete` and the popup all leave it in place.
		const locked = lockedValues(selectedValues, options);
		const hasRemovableValue = selectedValues.length > locked.length;
		// A single combobox has room for one value, so a locked one leaves no row to pick instead.
		const [lockedValue] = locked;
		const singleLock = multiple || lockedValue === undefined ? undefined : options.get(lockedValue);
		const entries = useMemo(
			() =>
				buildComboboxEntries({
					items,
					options,
					query: rowQuery,
					filter,
					selectedValues,
					keptValues: listedValues,
					allowCreate: allowCreate !== false,
					customGroupLabel: COMBOBOX_CUSTOM_GROUP_LABEL,
					lock: singleLock,
					allValue: allItem?.value,
					allNames,
					isAnswerPending,
					leadValues,
					selectedGroupLabel: COMBOBOX_SELECTED_GROUP_LABEL,
				}),
			[
				items,
				options,
				rowQuery,
				filter,
				selectedValues,
				listedValues,
				allowCreate,
				singleLock,
				allItem?.value,
				allNames,
				isAnswerPending,
				leadValues,
			],
		);
		const flatOptions = useMemo(() => flattenComboboxOptions(entries), [entries]);
		const baseItems = useMemo(
			() => (virtualized ? flatOptions.map((option) => option.value) : undefined),
			[virtualized, flatOptions],
		);
		const { trackQuery, trackPick, trackHighlight, onVirtualRowsCommit, isQueryPending } =
			useReachedRow({
				rows: flatOptions,
				selectedValues,
				open,
				loading,
				query,
				isAnswerPending,
				virtualized,
				popupRef,
				highlighterRef,
				scrollerRef,
			});

		// The row that takes the highlight once the list that holds it is rendered. After an "only" press
		// on a query Base UI would go to the first selected row, which can be a locked one above it. On a
		// reopen during the exit animation a virtual list would keep the index from before the reorder.
		const [rowToHighlight, setRowToHighlight] = useState<string | null>(null);

		useIsomorphicLayoutEffect(() => {
			if (!virtualized || rowToHighlight === null) {
				return;
			}

			const index = flatOptions.findIndex((option) => option.value === rowToHighlight);

			if (index !== -1) {
				scrollerRef.current?.scrollToOption(index, 'auto');
			}
		}, [virtualized, rowToHighlight, flatOptions]);

		const isEmptyByMistake =
			items.length === 0 &&
			!loading &&
			searchInputProps.loading !== true &&
			filter &&
			allowCreate === false &&
			noContent === undefined &&
			loadError === undefined;
		const warnedEmptyRef = useRef(false);

		useEffect(() => {
			if (isEmptyByMistake && !warnedEmptyRef.current) {
				warnedEmptyRef.current = true;
				console.warn('Combobox: `items` is empty, showing the empty row.');
			}
		}, [isEmptyByMistake]);

		// A single combobox draws a check mark, which stays at the end.
		const checkboxAtStart = multiple && checkboxPosition === 'start';
		const dropsPrefix = checkboxAtStart && hasRowWithBothAffixes(items);
		const warnedDropsPrefixRef = useRef(false);

		useEffect(() => {
			if (dropsPrefix && !warnedDropsPrefixRef.current) {
				warnedDropsPrefixRef.current = true;
				console.warn(
					'Combobox: a row has both a `prefix` and a `suffix`. With `checkboxPosition="start"` only the `suffix` shows.',
				);
			}
		}, [dropsPrefix]);

		const isAllValueEmpty = allItem?.value === '';

		useEffect(() => {
			if (isAllValueEmpty) {
				console.warn('Combobox: `allItem.value` is empty, so the row can never be on.');
			}
		}, [isAllValueEmpty]);

		function changeQuery(next: string, eventDetails?: ComboboxChangeDetails): void {
			trackQuery(next, eventDetails?.reason !== 'input-clear');
			typedTextRef.current = next;
			setQuery(next);
			setRowToHighlight(null);

			if (next === '') {
				hintTextRef.current = '';
			}

			// A blank query leaves the highlight where it was, or puts it on a selected row.
			if (next.trim() !== '') {
				ignoresEnterRef.current = false;
				hasErasedQueryRef.current = false;
			} else if (queryRef.current.trim() !== '' && eventDetails?.reason === 'input-change') {
				hasErasedQueryRef.current = true;
			}

			if (next !== queryRef.current) {
				queryRef.current = next;
				searchInputProps.onChange?.(next);
			}
		}

		function addTyped(texts: readonly string[]): void {
			if (multiple) {
				const startValues = isAllOn ? [] : selectedValues;
				const nextValues = addTypedValues(
					startValues,
					texts,
					items,
					options,
					listedValues,
					allItem?.value,
					allNames,
				);

				if (allValue !== undefined && nextValues.includes(allValue)) {
					if (!isAllOn) {
						commit([allValue]);
					}
				} else if (nextValues.length > startValues.length) {
					commit(isAllOn ? replaceAll(nextValues, options) : nextValues);
				}
			} else if (singleLock === undefined) {
				const [text = ''] = texts;
				const nextValues = replaceWithTypedValue(selectedValues, text, items, options);

				if (nextValues[0] !== selectedValues[0]) {
					commit(nextValues);
				}
			}

			changeQuery('');
			// The highlight stays on a row of the list as it was, or lands on a value just added, so
			// an `Enter` right after would toggle a row the user never moved to.
			ignoresEnterRef.current = true;
		}

		// How much of a text is what a hint wrote, `0` once the user has edited that part.
		function hintLength(text: string): number {
			return text.startsWith(hintTextRef.current) ? hintTextRef.current.length : 0;
		}

		function handleInputValueChange(next: string, eventDetails: ComboboxChangeDetails): void {
			const { event, reason } = eventDetails;

			// A press outside closes the popup first, and the composition it cuts short ends after.
			if (!open && event.type === 'compositionend') {
				eventDetails.cancel();
				return;
			}

			// Android reports the text of an IME while it is still being composed.
			const isComposing = 'isComposing' in event && event.isComposing === true;

			if (separators !== undefined && reason === 'input-change' && !isComposing) {
				const parts = splitTypedText(next, separators, false, hintLength(next));

				if (parts.length > 1) {
					// Cancelled, Base UI does not highlight the first row for a query that is gone.
					eventDetails.cancel();
					addTyped(parts);
					return;
				}
			}

			changeQuery(next, eventDetails);
		}

		// While the "all" row is on, one more value adds nothing, and a text left half typed must not
		// replace everything.
		function addTypedOnLeave(): void {
			if (addsOnLeave && !isAllOn && !isInert && typedTextRef.current !== '') {
				const text = typedTextRef.current;
				addTyped(
					separators === undefined
						? [text]
						: splitTypedText(text, separators, true, hintLength(text)),
				);
			}
		}

		// The focus can leave and the popup stay open, as when a press lands in an iframe.
		function handleControlBlur(event: FocusEvent<HTMLElement>): void {
			addTypedOnLeave();
			onBlur?.(event);
		}

		// Base UI holds the text of an IME back until the composition ends, and the user can leave
		// before that.
		function handleSearchInput(text: string): void {
			typedTextRef.current = text;
		}

		// Like any pick, it takes the query with it, also when `pressed` is selected alone already: the
		// text left behind would be added by `createOnBlur`.
		function pressOnly(pressed: string): void {
			const only = resolveOnlyPress(pressed, selectedValues, { allValue, locked, options });

			if (only !== undefined) {
				// The press clears the query, so a server answers again, with other rows.
				const held = selectedValues.filter(
					(entry) => entry !== allValue && (!filter || !itemOptions.has(entry)),
				);

				setKeptValues([...new Set([...keptValues, ...held])]);
				commit(only);
			}

			if (query !== '') {
				changeQuery('');
				setRowToHighlight(pressed);
			}

			trackPick();
			ignoresEnterRef.current = false;
		}

		// A custom value the user removes takes its row with it, unlike one an "only" press unselects or
		// `selectedFirst` holds.
		function dropKeptValues(nextValues: readonly string[]): void {
			if (selectedFirst) {
				return;
			}

			setKeptValues(
				keptValues.filter((entry) => !selectedValues.includes(entry) || nextValues.includes(entry)),
			);
		}

		function handleValueChange(next: unknown, eventDetails: ComboboxChangeDetails): void {
			// Base UI clears the value on `Escape` over a closed combobox. Clearing is `allowClear`'s
			// job, through the clear button and `Delete`. It also picks a row from a letter typed on a
			// closed single trigger, which the open guard below does not see.
			if (isInert || eventDetails.reason === 'escape-key') {
				eventDetails.cancel();
				return;
			}

			const togglesAll =
				allValue !== undefined && Array.isArray(next) && next.includes(allValue) !== isAllOn;

			// A click also reports `item-press`, with its own event. Only the key is ignored.
			if (
				eventDetails.event.type === 'keydown' &&
				(ignoresEnterRef.current || (hasErasedQueryRef.current && togglesAll))
			) {
				eventDetails.cancel();
				return;
			}

			if (eventDetails.reason === 'item-press') {
				ignoresEnterRef.current = false;
				hasErasedQueryRef.current = false;
				trackPick();
			}

			const marker = Array.isArray(next)
				? next.find(isComboboxMarker)
				: isComboboxMarker(next)
					? next
					: undefined;

			if (marker?.marker === 'hint') {
				// Cancelled, Base UI neither selects nor closes. A letter typed on the closed trigger can
				// match a hint too, and the search row it would fill is not on screen.
				eventDetails.cancel();

				if (open) {
					changeQuery(marker.insertValue);
					typedTextRef.current = '';
					hintTextRef.current = marker.insertValue;
				}

				return;
			}

			if (marker?.marker === 'create') {
				const created = rowQuery.trim();

				if (created === '') {
					eventDetails.cancel();
					return;
				}

				if (singleLock !== undefined) {
					eventDetails.cancel();
					return;
				}

				commit(
					isAllOn
						? replaceAll([created], options)
						: multiple
							? [...selectedValues, created]
							: [created],
				);
				return;
			}

			const nextValues = Array.isArray(next)
				? next.filter((entry): entry is string => typeof entry === 'string')
				: typeof next === 'string'
					? [next]
					: [];

			const { event, reason } = eventDetails;

			const pressed = toggledValue(nextValues, selectedValues);

			// The "all" row of an empty `allItem.value`, which selects nothing.
			if (pressed === '' && !options.has('')) {
				eventDetails.cancel();
				return;
			}

			if (allowOnly && reason === 'item-press' && 'altKey' in event && event.altKey) {
				if (pressed !== undefined && pressed !== allValue) {
					// Cancelled, Base UI neither clears the query nor moves the highlight on its own.
					eventDetails.cancel();
					pressOnly(pressed);
					return;
				}
			}

			dropKeptValues(nextValues);

			if (allValue !== undefined && (isAllOn || nextValues.includes(allValue))) {
				commit(
					resolveAllPress(nextValues, selectedValues, { allValue, isWholeList: filter, options }),
				);
				return;
			}

			// The typeahead of a closed trigger matches disabled rows, which the list itself refuses.
			if (
				nextValues.some(
					(entry) => !selectedValues.includes(entry) && options.get(entry)?.disabled === true,
				)
			) {
				eventDetails.cancel();
				return;
			}

			if (locked.some((entry) => !nextValues.includes(entry))) {
				// A single combobox has room for one value, so a locked one cannot make way for another.
				const kept = multiple
					? keepLockedValues(selectedValues, nextValues, locked)
					: selectedValues;

				if (
					kept.length === selectedValues.length &&
					kept.every((entry) => selectedValues.includes(entry))
				) {
					eventDetails.cancel();
					return;
				}

				commit(kept);
				return;
			}

			commit(nextValues);
		}

		// Base UI ignores a key held with `Alt`.
		function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
			const isAltEnter =
				event.key === 'Enter' &&
				event.altKey &&
				!event.ctrlKey &&
				!event.metaKey &&
				!event.shiftKey;

			if (!isAltEnter || event.nativeEvent.isComposing) {
				return;
			}

			event.preventDefault();
			event.stopPropagation();

			const row = popupRef.current?.querySelector<HTMLElement>(
				'[data-slot="combobox-item"][data-highlighted]',
			);
			// `handleValueChange` refuses the same presses for a key, and takes the click below for a pointer.
			const isIgnored =
				ignoresEnterRef.current || (hasErasedQueryRef.current && row?.dataset.kind === 'all');

			// Held down, it would go back and forth between the row and the "all" row.
			if (!event.repeat && !isIgnored) {
				row?.dispatchEvent(
					new MouseEvent('click', { bubbles: true, cancelable: true, altKey: true }),
				);
			}
		}

		// Every close the user causes ends here. `beforeClose` runs once the change is reported.
		function finishClose({
			discardsTyped = false,
			beforeClose,
		}: { discardsTyped?: boolean; beforeClose?: () => void } = {}): void {
			if (discardsTyped) {
				typedTextRef.current = '';
			} else {
				addTypedOnLeave();
			}

			// Held open, the popup does not close, so the change goes on.
			if (!forcedOpen) {
				finishChange();
			}

			beforeClose?.();
			setRowToHighlight(null);
			setOpenState(false);
		}

		// Base UI keeps the popup mounted while closed, with its scroll offset. From that offset the next
		// open would bring the highlighted row in with the least movement, and leave a heading above it
		// out. Called while the popup is laid out: a hidden element ignores the write.
		function scrollToStart(): void {
			const viewport = popupRef.current?.querySelector('[data-slot="combobox-viewport"]');

			if (viewport) {
				viewport.scrollTop = 0;
			}
		}

		// The row an open highlights, in the order the list is about to have.
		function firstSelectedRow(): string | null {
			const [first] =
				selectedFirst && !isAllOn
					? selectedValues
					: flatOptions.flatMap(({ value: entry }) =>
							typeof entry === 'string' && selectedValues.includes(entry) ? [entry] : [],
						);

			return first ?? null;
		}

		function handleOpenChange(nextOpen: boolean, eventDetails: ComboboxChangeDetails): void {
			if (nextOpen && isInert) {
				eventDetails.cancel();
				return;
			}

			// Base UI closes on `Enter` with no row highlighted.
			const isEnterClose =
				!nextOpen &&
				eventDetails.reason === 'none' &&
				'key' in eventDetails.event &&
				eventDetails.event.key === 'Enter';

			// The close would drop a query that has no match, or whose rows are on their way.
			if (
				isEnterClose &&
				(ignoresEnterRef.current || isQueryPending() || loading || flatOptions.length === 0)
			) {
				eventDetails.cancel();
				// Nor does it submit a form around the popup, which stays open.
				eventDetails.event.preventDefault();
				return;
			}

			trackOpenChange(nextOpen, eventDetails.reason);

			if (nextOpen) {
				// The exit animation of the last close may still run.
				scrollToStart();
				setKeptValues(NO_VALUES);
				setRowToHighlight(heldOrder.values === null ? null : firstSelectedRow());
				setOpenState(true);
			} else {
				// A single pick closes the popup with the query still in the search row.
				finishClose({
					discardsTyped:
						eventDetails.reason === 'escape-key' || eventDetails.reason === 'item-press',
				});
			}

			ignoresEnterRef.current = false;
			hasErasedQueryRef.current = false;
		}

		function removeValues(removed: readonly string[]): void {
			const nextValues = selectedValues.filter((entry) => !removed.includes(entry));

			dropKeptValues(nextValues);
			commit(nextValues);
		}

		const chips = useChipSelection({
			enabled: multiple && !open && !isAllOn,
			disabled,
			values: selectedValues,
			shownCount: valuesWithChip(selectedValues, maxDisplayedPills).length,
			locked,
			canRemove: !isInert,
			getText: (entry) => selectedValueText(entry, options),
			onRemove: removeValues,
		});

		function handleTriggerKeyDown(event: KeyboardEvent<HTMLElement>): void {
			if (chips.handleKeyDown(event)) {
				return;
			}

			if (
				allowClear &&
				!isInert &&
				hasRemovableValue &&
				(event.key === 'Delete' || event.key === 'Backspace')
			) {
				event.preventDefault();
				commit(isAllOn ? replaceAll([], options) : locked);
			}
		}

		const showClear = allowClear && !isInert && !loading && hasRemovableValue;
		// State, not a ref: the popup reads the layer the trigger sits in when it mounts.
		const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(null);
		// A `Field` points its `<label for>` at the id Base UI gives the trigger, one commit after it
		// mounts, so the label is looked up again by the id the trigger ended up with.
		const [labelId, labelRef] = useLabelFor(
			triggerElement === null ? undefined : (id ?? triggerElement.id),
		);
		const triggerRef = useMemo(() => mergeRefs(ref, labelRef, setTriggerElement), [ref, labelRef]);
		// The name, in the order the accessible name takes it: `aria-labelledby`, `aria-label`, a
		// `<label for>`, then the placeholder. The popup takes the same one.
		const labelledBy =
			triggerProps['aria-labelledby'] ??
			(triggerProps['aria-label'] === undefined ? labelId : undefined);
		const accessibleName =
			triggerProps['aria-label'] ?? (labelledBy === undefined ? placeholder : undefined);

		const rootStyle = {
			...(width != null && { '--combobox-internal-width': toCssLength(width) }),
			...(maxWidth != null && { '--combobox-internal-max-width': toCssLength(maxWidth) }),
		} as CSSProperties;

		return (
			<TooltipProviderIfMissing>
				<BaseCombobox.Root<ComboboxBaseValue, boolean>
					multiple={multiple}
					required={isNativeRequired}
					name={disabled ? undefined : name}
					value={(multiple ? selectedValues : (selectedValues[0] ?? null)) as never}
					onValueChange={handleValueChange}
					open={open}
					onOpenChange={handleOpenChange}
					onOpenChangeComplete={(isOpen) => {
						// Base UI skips its own clear when the last thing it did to the query was to clear it
						// after a pick, and it does not know about the text a hint wrote since.
						if (!isOpen) {
							changeQuery('');
							scrollToStart();
							setHeldOrder(NO_HELD_ORDER);
							setKeptValues(NO_VALUES);
						}
					}}
					inputValue={query}
					onInputValueChange={handleInputValueChange}
					items={baseItems}
					filter={null}
					virtualized={virtualized}
					autoHighlight
					modal={false}
					onItemHighlighted={(_, eventDetails) => {
						const isMovedByUser = trackHighlight(eventDetails.index, eventDetails.reason);

						if (isMovedByUser) {
							setRowToHighlight(null);
						}

						if (isMovedByUser && eventDetails.index >= 0) {
							ignoresEnterRef.current = false;
							hasErasedQueryRef.current = false;
						}

						const reachesIncomplete =
							incompleteRef.current !== null &&
							eventDetails.reason === 'keyboard' &&
							eventDetails.index === flatOptions.length - 1;

						if (virtualized) {
							if (eventDetails.reason !== 'pointer' && eventDetails.index >= 0) {
								// The virtualizer stops at the end of the scroll range, so the last row only goes
								// to the top when the line under it needs all of the list.
								scrollerRef.current?.scrollToOption(
									eventDetails.index,
									reachesIncomplete ? 'start' : 'auto',
								);
							}

							return;
						}

						// Base UI scrolls to the row alone, and does it after this call, so a line taller
						// than the list does not push the row out.
						if (reachesIncomplete) {
							// jsdom, where the tests of an app run, has no `scrollIntoView`.
							incompleteRef.current?.scrollIntoView?.({ block: 'nearest' });
						}
					}}
				>
					<div
						ref={rootRef}
						data-slot="combobox"
						data-variant={variant === 'unstyled' ? variant : undefined}
						data-multiple={multiple || undefined}
						data-checkbox-position={checkboxAtStart ? 'start' : undefined}
						data-disabled={disabled || undefined}
						data-readonly={readOnly || undefined}
						data-loading={loading || undefined}
						data-clearable={showClear || undefined}
						data-popup-open={open || undefined}
						className={styles['combobox']}
						style={rootStyle}
						onBlur={handleBlur}
					>
						<ComboboxTrigger
							ref={triggerRef}
							forwardedProps={{
								...ariaRequiredProps,
								...triggerProps,
								...fieldGroupTriggerAria(field, triggerProps),
							}}
							id={id}
							accessibleName={accessibleName}
							labelledBy={labelledBy}
							multiple={multiple}
							values={selectedValues}
							options={options}
							displayValue={displayValue}
							placeholder={placeholder}
							maxDisplayedPills={maxDisplayedPills}
							allItem={allItem}
							disabled={disabled}
							disabledTooltip={disabledTooltip}
							readOnly={readOnly}
							readOnlyTooltip={readOnlyTooltip}
							loading={loading}
							testId={testId}
							chipSelection={chips.selection}
							onRemove={(removed) => removeValues([removed])}
							onKeyDown={handleTriggerKeyDown}
							onCopy={chips.handleCopy}
							onCut={chips.handleCut}
							onChipsLeave={chips.clear}
						/>
						{multiple && (
							<span
								data-slot="combobox-announcer"
								aria-live="polite"
								className={styles['combobox__announcer']}
							>
								{chips.announcement}
							</span>
						)}
						{showClear && (
							<BaseCombobox.Clear
								data-slot="combobox-clear"
								aria-label={COMBOBOX_CLEAR_LABEL}
								className={styles['combobox__clear']}
								{...(testId === undefined ? {} : { 'data-testid': `${testId}-clear` })}
							>
								<X />
							</BaseCombobox.Clear>
						)}
					</div>
					<ComboboxPopup
						popupRef={popupRef}
						onBlur={handleBlur}
						trigger={triggerElement}
						accessibleName={accessibleName}
						labelledBy={labelledBy}
						container={container}
						contentMaxWidth={contentMaxWidth}
						contentMaxHeight={contentMaxHeight}
						searchInputProps={searchInputProps}
						onSearchInput={handleSearchInput}
						onSearchKeyDown={handleSearchKeyDown}
						entries={entries}
						hasItems={itemOptions.size > 0}
						optionCount={flatOptions.length}
						virtualized={virtualized}
						open={open}
						onRenderedItemsChange={onRenderedItemsChange}
						scrollerRef={scrollerRef}
						highlighterRef={highlighterRef}
						onVirtualRowsCommit={onVirtualRowsCommit}
						loading={loading}
						loadingContent={loadingContent}
						noContent={noContent}
						loadError={loadError}
						incompleteContent={incompleteContent}
						incompleteRef={incompleteRef}
						footerAction={footerAction}
						onFooterPress={() => finishClose({ beforeClose: () => footerAction?.onClick() })}
						multiple={multiple}
						checkboxAtStart={checkboxAtStart}
						createLabel={typeof allowCreate === 'function' ? allowCreate : undefined}
						allItem={allItem}
						allowOnly={allowOnly}
						hasOnlyRow={hasOnlyRow(flatOptions)}
						// A locked row is disabled, so its press never reaches `handleValueChange`.
						onLockedOnlyPress={pressOnly}
						rowToHighlight={rowToHighlight}
						onRowHighlighted={() => setRowToHighlight(null)}
						testId={testId}
					/>
				</BaseCombobox.Root>
			</TooltipProviderIfMissing>
		);
	},
);

/**
 * Renders a field that picks one value, or several, from a list the user can search (Base UI
 * `Combobox`).
 *
 * The combobox owns its markup: there are no subcomponents to import and nothing to compose. The
 * trigger is the field, and the search row sits at the top of the popup. `id`, `aria-*`, `data-*`
 * and the ref land on the trigger.
 *
 * Visual values are `--combobox-*` custom properties, defaults in the `css-tokens` region of
 * [./index.ts](./index.ts).
 *
 * ### Accessibility
 *
 * The trigger is `role="combobox"` with `aria-haspopup="dialog"`, and the popup is `role="dialog"`
 * around a `role="listbox"`. The focus moves to the search row on open and stays there: the
 * highlighted row is `aria-activedescendant` on the field.
 *
 * The trigger is named by `aria-label` or `aria-labelledby`, and by `placeholder` when neither is
 * given. A placeholder is not a label: pass one of the two. The search row is named by
 * `searchInputProps.placeholder`.
 *
 * ### Values
 *
 * `value` is the `value` of an `item` row, a `string`, or a `string[]` with `multiple`. A `value`
 * that is `undefined` on the first render leaves the combobox uncontrolled, starting at
 * `defaultValue`. A value that arrives later is followed, with one warning, and once controlled
 * `undefined` shows nothing selected. `onChange` reports `undefined` for a cleared single value and
 * `[]` for a multiple one. A form reset brings an uncontrolled combobox back to `defaultValue`,
 * without `onChange`.
 *
 * `nullable` is for a field whose schema is nullable, such as a zod `.nullable()` one behind a
 * react-hook-form `Controller`: `value` then takes `null` too, a controlled combobox with nothing
 * selected, and a cleared single value is reported as `null`.
 *
 * A row may hold `''`, such as `All services` or `Auto`. `''` is then a selection like any other:
 * the trigger shows the row and the list marks it. Without such a row `''` is no selection.
 *
 * A selected value `items` does not have still shows, as itself, in the trigger and in a `Custom`
 * group at the top of the list, so it can be unselected. `allowCreate` adds a `Create "<query>"`
 * row that selects the query.
 *
 * `allItem` adds a row above the list that selects everything as one value of its own,
 * `allItem.value`, and `value` holds nothing else while it is on. The trigger then shows its
 * `displayValue`, or its label, as text. Every row is drawn ticked, and pressing one reports every
 * other row that is not `disabled`. With `searchInputProps.filter: false` the rows are drawn
 * unticked, and pressing one picks it alone. A `removeDisabled` row stays selected either way. A
 * query that matches the row's label or `displayValue` moves it under the other matches, and any
 * other query hides it.
 *
 * `allowOnly` lets `Alt` and a press on a row select that row alone, and says so in a line under the
 * list. With `allItem`, the same press on the only selected row turns the "all" row on. On the "all"
 * row, a hint and the create row `Alt` changes nothing. The press clears the query, and the row stays
 * highlighted.
 *
 * `selectedFirst` leads the list with what was selected when the popup opened, in a `Selected` group
 * that also takes the values of the `Custom` one. Its rows stay until the popup closes, also the
 * custom ones the user unticks.
 *
 * `onAfterChange` runs once when a change ends: as the popup closes over a selection that differs
 * from the one it opened with, or right after `onChange` while the popup is closed. With it, a
 * `value` updated only there is enough: the open combobox shows the picks until it closes. It gets
 * the selection of that moment, which a `value` passed since the last `onChange` may have replaced.
 *
 * After `createSeparators` or `createOnBlur` empties the search row of an open popup, `Enter` does
 * nothing until the user moves the highlight, clicks a row or types a new query. After the user
 * erases a query, `Enter` does not turn the `allItem` row on until they move the highlight.
 *
 * A single trigger shows the selected row's `prefix`, then its `displayValue` when it has one, its
 * label otherwise. The `displayValue` prop replaces all of that, single only. A multiple combobox
 * shows chips, and `maxDisplayedPills` collapses the rest into a `+N` chip with a tooltip. Its rows
 * carry a checkbox after the label, or before it with `checkboxPosition="start"`.
 *
 * ### Search
 *
 * The combobox filters `items` itself: a substring, case and accent insensitive, against the label
 * when it renders to text, the `value`, the `displayValue`, the `insertValue` and the
 * `searchMetadata`. A group survives when any of its rows match. A separator that would land first,
 * last, or next to another one is dropped.
 *
 * `searchInputProps.filter: false` turns the filtering off for rows a server already filtered. The
 * query still reaches `searchInputProps.onChange`, with `''` when the popup closes over one or
 * `createSeparators` turns it into values. With a query, the selected values the answer leaves out
 * come after its rows, and only the ones that match the query. While `searchInputProps.loading` is
 * true they do not show, and no row but the create one is highlighted until the user moves, so
 * `Enter` does not pick from the rows of an earlier query.
 *
 * A `hint` row writes its `insertValue` into the search row instead of selecting. Hints hide once
 * the query starts with one of them, case and accent insensitive.
 *
 * ### Keyboard
 *
 * `Enter`, `Space` and the arrow keys on the trigger open the popup. In the search row, the arrow
 * keys move the highlight and wrap, and the first match is highlighted while typing, so `Enter`
 * picks it. A row reached with a key or the pointer stays highlighted when `items` change. Once it is
 * gone no row is highlighted, and `Enter` picks nothing until the user moves or types. A single
 * combobox closes on a pick. A multiple one stays open and clears the query. `Esc` closes and returns
 * the focus to the trigger. With `allowClear`, `Delete` and `Backspace` on the trigger clear the
 * value, except while the user is on the chips. With `allowOnly`, `Alt+Enter` selects the highlighted
 * row alone.
 *
 * On the closed trigger of a multiple combobox, `ArrowLeft` and `ArrowRight` walk the shown chips,
 * and `Home` and `End` jump to the first and last one. `Shift` with those selects, and `Ctrl+A`
 * selects every value, the ones behind `+N` included. `Delete` and `Backspace` remove the active or
 * selected chips in one `onChange` and keep the locked ones. They never clear the field from the
 * first chip key until the user leaves the chips, also held down or with no chip left active. `Esc`
 * drops the selection. The focus stays on the trigger, and a polite live region says what changed.
 *
 * `Ctrl+C` copies the selected values, or every value with none selected, and `Ctrl+X` or
 * `Shift+Delete` cuts the selected ones. The text is each `value`, joined with `, `, and a paste with
 * `createSeparators={[',']}` and `allowCreate` gives the same values, with the limits of any typed
 * text. Line breaks become spaces, and outer spaces are trimmed. A value that matches a row in
 * another case becomes the value of that row, and custom values that differ only in case become one.
 * The value of a `disabled` row and the `insertValue` of a `hint` are not added. An `''` has no text,
 * so it is neither copied nor cut. One value alone waits in the search row for `Enter`. Safari copies
 * only on `https`.
 *
 * ### Disabled, read-only, invalid and loading
 *
 * `disabled` and `readOnly` keep the popup closed and hide the clear and chip remove buttons. The
 * trigger carries `aria-disabled` or `aria-readonly`, never the native `disabled`, so it stays
 * focusable and its tooltip reachable. `disabled` outranks `readOnly`: only `disabledTooltip`
 * shows.
 *
 * `aria-invalid` reaches the trigger like any other `aria-*` prop and paints its border in the
 * destructive colour, hovered or not. It changes nothing else.
 *
 * `variant="unstyled"` drops the trigger's border and background, for a combobox inside a frame that
 * draws them. The focus ring and the destructive border of an invalid trigger stay.
 *
 * `loading` swaps the trigger's chevron for a spinner and the rows for `loadingContent`. It blocks
 * nothing: the popup opens and the search row takes a query. `searchInputProps.loading` swaps the
 * search glyph and keeps the rows, and with `filter: false` keeps a query from finding the `allItem`
 * row. The listbox is `aria-busy` meanwhile, and a screen reader hears "Loading results" once a
 * search takes longer than a second.
 *
 * ### Failed and incomplete lists
 *
 * `loadError` pins an error line under the rows that did load, announced as an alert. Its retry
 * button comes after the search row in the `Tab` order, and pressing it gives the focus back to the
 * search row, as does the button going away while it has it. While a list that failed with no rows
 * is fetched again, `loadingContent` shows in place of `noContent`. A selected value the list does
 * not have and the create row are rows too, and they stay in its place. The trigger shows nothing:
 * a list that failed to load is not an invalid value.
 *
 * `incompleteContent` is a line after the last row, and the description of the search row. It
 * scrolls into view when a key highlights the last row.
 *
 * ### Inside a `Field`
 *
 * The label of a surrounding `Field` names the trigger and the popup, in single and multiple mode,
 * and a click on it focuses the trigger. The field's description and message are in the trigger's
 * `aria-describedby`, and `danger` sets `aria-invalid`, which paints the border. The field's
 * `required` sets `aria-required` on the trigger and nothing native, so the form's own validation
 * runs before the browser's. The combobox's own `required` wins, and keeps the native one, except
 * while `disabled` or `readOnly`: nobody can fill the combobox in then, so, like a native input, it
 * never blocks the submit and keeps only `aria-required`. The search row keeps its own name.
 * `ComboboxField` renders the pair from one object.
 *
 * In a `Field.Group` the legend names the group, not the combobox, so the combobox needs its own
 * `aria-label`. The group's description and message still reach `aria-describedby`, and a
 * `danger` group sets `aria-invalid`.
 *
 * ### Truncation
 *
 * Row labels and the single value end in an ellipsis when they do not fit, and the full text shows
 * in a tooltip only while they are truncated. A disabled row's reason comes first in the same
 * tooltip.
 *
 * A cut chip shows its full label in a tooltip on hover, except while the trigger shows a
 * `disabledTooltip` or a `readOnlyTooltip`. The tooltip of the `+N` chip names up to six hidden
 * values and counts the rest. While the combobox is disabled or read-only it names all of them, on
 * the focus of the trigger too, where only a pointer can scroll a list taller than the screen.
 *
 * ### Asserting on it
 *
 * `testId` is `data-testid` on the trigger, and it names everything else: a row is
 * `` `${testId}-item-${value}` ``, a hint `` `${testId}-hint-${value}` ``, a group
 * `` `${testId}-group-${value}` ``, a custom value `` `${testId}-custom-${value}` ``, a chip
 * `` `${testId}-chip-${value}` `` and its button `` `${testId}-chip-${value}-remove` ``. The single
 * parts are `` `${testId}-all` ``, `-selected-group`, `-create`, `-chip-overflow`, `-clear`, `-search`,
 * `-loading`, `-empty`, `-load-error`, `-load-error-retry`, `-incomplete`, `-shortcut-hint` and
 * `-footer-action`. A row's own `testId` wins. Otherwise use the data attributes, never the hashed
 * class names.
 *
 * | root attribute | value |
 * |---|---|
 * | `data-slot` | `"combobox"` |
 * | `data-variant` | `"unstyled"` with `variant="unstyled"`, absent otherwise |
 * | `data-multiple`, `data-disabled`, `data-readonly`, `data-loading` | present while the prop is true |
 * | `data-checkbox-position` | `"start"` with `checkboxPosition="start"`, absent otherwise. The popup carries it too |
 * | `data-clearable` | present while the clear button can show |
 * | `data-popup-open` | present while the popup is open |
 *
 * | `data-slot` | rendered |
 * |---|---|
 * | `combobox-trigger` | always, the field. `data-popup-open`, `data-disabled` and `data-readonly` as they apply |
 * | `combobox-value`, `combobox-placeholder` | inside a single trigger, one of the two. Inside a multiple one, `combobox-value` while `allItem` is on and `combobox-placeholder` with no values |
 * | `combobox-value-prefix` | inside a single trigger, when the selected row has a `prefix` and there is no `displayValue` prop |
 * | `combobox-chips`, `combobox-chip`, `combobox-chip-remove`, `combobox-chip-overflow` | inside a multiple trigger with values, except while `allItem` is on. A chip has `data-active` and `data-selected` from the keyboard |
 * | `combobox-chip-overflow-item` | in the tooltip of the `+N` chip, one per name and one for the count of the rest |
 * | `combobox-icon`, `combobox-spinner` | the trailing glyph of the trigger, the spinner while `loading` |
 * | `combobox-announcer` | with `multiple`, the live region for the chip keys |
 * | `combobox-clear` | with `allowClear` and a value, while the combobox is usable |
 * | `combobox-positioner`, `combobox-popup` | while the popup is open |
 * | `combobox-search`, `combobox-search-input`, `combobox-search-prefix`, `combobox-search-suffix` | the search row, the suffix only when given |
 * | `combobox-viewport`, `combobox-list` | the scrolling part and the listbox in it |
 * | `combobox-virtual-list` | inside the listbox with `virtualized` |
 * | `combobox-item` | one per row, `data-kind` (`item`, `all`, `hint`, `create`, `remembered`, `custom`), `data-highlighted`, `data-selected`, `data-disabled` |
 * | `combobox-item-prefix`, `combobox-item-label`, `combobox-item-suffix`, `combobox-item-indicator` | the parts of a row |
 * | `combobox-item-control-slot` | with `checkboxPosition="start"`, in place of the checkbox on a hint and on the create row |
 * | `combobox-group`, `combobox-group-label`, `combobox-separator` | one per group and separator |
 * | `combobox-loading`, `combobox-empty` | while loading, and when there is nothing to show |
 * | `combobox-loading-status` | while `searchInputProps.loading` is true, for screen readers only |
 * | `combobox-incomplete` | after the last row, with `incompleteContent` |
 * | `combobox-load-error`, `combobox-load-error-message` | with `loadError`, `data-list-empty` when there are no rows |
 * | `combobox-shortcut-hint` | with `allowOnly`, while the list has a row to select |
 * | `combobox-footer`, `combobox-footer-action`, `combobox-footer-action-prefix`, `combobox-footer-action-label` | with `footerAction`, the prefix only when given |
 *
 * @example
 * ```tsx
 * <Combobox
 *   aria-label="Framework"
 *   placeholder="Select a framework..."
 *   searchInputProps={{ placeholder: 'Search frameworks' }}
 *   items={[
 *     { type: 'item', value: 'react', label: 'React' },
 *     { type: 'item', value: 'vue', label: 'Vue' },
 *   ]}
 *   value={framework}
 *   onChange={setFramework}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Several values, created from the query
 * <Combobox
 *   multiple
 *   allowCreate
 *   aria-label="Tags"
 *   placeholder="Select or create tags..."
 *   searchInputProps={{ placeholder: 'Search tags' }}
 *   items={tagItems}
 *   value={tags}
 *   onChange={setTags}
 *   maxDisplayedPills={2}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Free text: a pasted list is split, and text left in the search row is kept
 * <Combobox
 *   multiple
 *   allowCreate
 *   createOnBlur
 *   createSeparators={[',', ' ']}
 *   aria-label="Recipients"
 *   placeholder="Add email addresses..."
 *   searchInputProps={{ placeholder: 'Type or paste addresses' }}
 *   items={[]}
 *   noContent="Type an address"
 *   value={recipients}
 *   onChange={setRecipients}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // One value, where a name typed and not picked is kept when the user leaves the field
 * <Combobox
 *   allowCreate
 *   createOnBlur
 *   aria-label="Service"
 *   placeholder="Pick or type a service..."
 *   searchInputProps={{ placeholder: 'Search services' }}
 *   items={services}
 *   value={service}
 *   onChange={setService}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Rows filtered on the server, with an action under the list
 * <Combobox
 *   aria-label="Billing model"
 *   placeholder="Select a billing model..."
 *   items={rules.map((rule) => ({ type: 'item', value: rule.id, label: rule.name }))}
 *   searchInputProps={{
 *     placeholder: 'Search billing models',
 *     filter: false,
 *     onChange: setSearch,
 *     loading: isFetching,
 *   }}
 *   footerAction={{ label: 'Create a billing model', prefix: <Plus />, onClick: openCreate }}
 *   value={ruleId}
 *   onChange={setRuleId}
 * />
 * ```
 */
export const Combobox = ComboboxImpl as <T extends ComboboxProps>(
	props: T &
		ValidateComboboxProps<T> &
		// `T` is inferred from the call site, so `T extends ComboboxProps` alone never runs excess
		// property checks. Every key outside the props is pinned to `never` instead.
		Record<Exclude<keyof T, keyof ComboboxProps | keyof RefAttributes<HTMLElement>>, never> &
		RefAttributes<HTMLElement>,
) => ReactElement;
