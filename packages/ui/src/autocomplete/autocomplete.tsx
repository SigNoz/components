import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import {
	type FocusEvent,
	type KeyboardEvent,
	type MouseEvent,
	type ReactElement,
	type RefAttributes,
	forwardRef,
	useRef,
	useState,
} from 'react';
import { flushSync } from 'react-dom';
import { InputBase } from '../input/subcomponents/input-base.js';
import { useForceOpen } from '../lib/force-open.js';
import { mergeRefs } from '../lib/merge-refs.js';
import { useControlBlur } from '../lib/use-control-blur.js';
import { useControlledValue } from '../lib/use-controlled-value.js';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';
import { useLabelFor } from '../lib/use-label-for.js';
import { hasRenderableContent, type RejectedProps } from '../lib/utils.js';
import { AutocompletePopup } from './subcomponents/autocomplete-popup.js';
import type {
	AutocompleteOwnedAriaKeys,
	AutocompleteProps,
	AutocompleteTokenType,
	ValidateAutocompleteProps,
} from './types.js';
import { useCaretToken } from './use-caret-token.js';
import { useCommittedText } from './use-committed-text.js';
import { usePopupTabOrder } from './use-popup-tab-order.js';
import {
	autocompleteRowValues,
	caretAfterRewrite,
	filterAutocompleteItems,
	hintInsertValue,
	replaceToken,
	tokenQuery,
} from './utils.js';

type AutocompleteChangeDetails = BaseAutocomplete.Root.ChangeEventDetails;
type AutocompleteKeyDownEvent = Parameters<
	NonNullable<BaseAutocomplete.Input.Props['onKeyDown']>
>[0];

type PendingEditType = {
	text: string;
	caret: number;
	/**
	 * Whether the list opens with the text, for a keystroke that starts a token.
	 */
	opensList: boolean;
	/**
	 * Whether the user still waits for the next step of a hint, so `Enter` has nothing to commit yet.
	 */
	isHint: boolean;
};

const AutocompleteImpl = forwardRef<
	HTMLInputElement,
	AutocompleteProps & RejectedProps<'className' | 'style' | AutocompleteOwnedAriaKeys>
>(function Autocomplete(props, ref) {
	const {
		items,
		value,
		defaultValue,
		nullable = false,
		onChange,
		onAfterChange,
		filter = true,
		getToken,
		autoHighlight = false,
		loading = false,
		loadingContent,
		noContent,
		loadError,
		footerAction,
		contentMaxWidth,
		container,
		size,
		variant,
		status,
		prefix,
		suffix,
		noFocusRing,
		width,
		maxWidth,
		disabled = false,
		disabledTooltip,
		readOnly = false,
		readOnlyTooltip,
		testId,
		id,
		required,
		onKeyDown,
		onClick,
		onFocus,
		onBlur,
		'aria-activedescendant': _ariaActiveDescendant,
		'aria-autocomplete': _ariaAutocomplete,
		'aria-controls': _ariaControls,
		'aria-expanded': _ariaExpanded,
		'aria-haspopup': _ariaHasPopup,
		className: _className,
		style: _style,
		...inputProps
	} = props;

	const inputRef = useRef<HTMLInputElement>(null);
	const frameRef = useRef<HTMLDivElement>(null);

	const [text, setText] = useControlledValue<string>({
		component: 'Autocomplete',
		value,
		defaultValue,
		empty: '',
		formResetRef: inputRef,
	});
	// The callbacks take `null` only in the props that carry `nullable`, a link the destructure loses.
	function report(callback: typeof onChange, next: string): void {
		const reported = nullable && next === '' ? null : next;

		(callback as ((value: string | null) => void) | undefined)?.(reported);
	}

	const { edit, commit, commitPick } = useCommittedText(text, (next) =>
		report(onAfterChange, next),
	);

	const { token, caret, readToken, syncCaret, expectCaret } = useCaretToken({
		text,
		getToken,
		inputRef,
	});
	const hasToken = getToken !== undefined;
	const isPressedRef = useRef(false);
	/**
	 * The last pick, or a keystroke the parent has yet to show, until the text changes.
	 */
	const pendingRef = useRef<PendingEditType | undefined>(undefined);

	const isInert = disabled || readOnly;
	const forcedOpen = useForceOpen();
	const [openState, setOpenState] = useState(false);
	// Whether the user has typed since the list opened. Until then the text is one they already had,
	// and `autoHighlight` would let `Enter` replace it.
	const [isTyping, setIsTyping] = useState(false);
	const [wasInert, setWasInert] = useState(isInert);
	const [isDroppingHighlight, setIsDroppingHighlight] = useState(false);

	function close(): void {
		setOpenState(false);
		setIsTyping(false);
	}

	/**
	 * For what the user does after a hint pick that shows they are not waiting for it, so the next
	 * `Enter` is not held back.
	 */
	function stopWaitingForHint(): void {
		if (pendingRef.current !== undefined) {
			pendingRef.current.isHint = false;
		}
	}

	/**
	 * Closes for the user, so a keystroke that shows late does not open the list again.
	 */
	function dismiss(): void {
		stopWaitingForHint();

		if (pendingRef.current !== undefined) {
			pendingRef.current.opensList = false;
		}

		close();
	}

	// Between an `onFocus` and its `onBlur`, wherever in the field or its popup the focus is.
	const isFocusReportedRef = useRef(false);
	// Between a focus and a blur of the input alone.
	const isInputFocusedRef = useRef(false);

	function handleFocus(event: FocusEvent<HTMLInputElement>): void {
		// An input disabled under the focus, by the prop or by a `fieldset`, loses it with no blur. So a
		// second focus in a row is a new visit, not a return from the popup.
		const isNewVisit = isInputFocusedRef.current || !isFocusReportedRef.current;
		isInputFocusedRef.current = true;

		if (isNewVisit) {
			isFocusReportedRef.current = true;
			stopWaitingForHint();
			onFocus?.(event);
		}
	}

	const { rootRef, popupRef, handleBlur, trackOpenChange } = useControlBlur<HTMLInputElement>(
		(event) => {
			isFocusReportedRef.current = false;
			dismiss();
			commit();
			onBlur?.(event);
		},
		commit,
	);

	const { handleInputTab, handlePopupKeyDown } = usePopupTabOrder({
		inputRef,
		popupRef,
		// The focused button is what `Enter` acts on now, so no row may look picked next to it.
		onEnterPopup: () => {
			stopWaitingForHint();
			dropHighlight();
		},
	});

	// Adjusted while rendering, so turning `disabled` or `readOnly` off does not bring back a list
	// that was open when it turned on.
	if (wasInert !== isInert) {
		setWasInert(isInert);

		if (isInert) {
			close();
		}
	}

	const query = token === null ? text : tokenQuery(text, token, caret);
	const visibleItems = loading ? [] : filterAutocompleteItems(items, filter ? query : undefined);
	const rowValues = autocompleteRowValues(visibleItems);
	const shownError = loading ? undefined : loadError;
	const hasContent =
		loading || rowValues.length > 0 || shownError !== undefined || hasRenderableContent(noContent);
	// `openState` outlives an empty list, so rows that arrive after the click or the keystroke show
	// on their own.
	const open = (forcedOpen || openState) && hasContent && !isInert && (!hasToken || token !== null);
	const isHintPickRef = useRef(false);
	const isRowHighlightedRef = useRef(false);
	// The row the user moved to, not the first one `autoHighlight` marks.
	const reachedRowRef = useRef<string | undefined>(undefined);
	const highlightsFirstRow = autoHighlight && isTyping && text.trim() !== '';

	// Base UI has no way to drop a highlight, and keeps some that `Enter` must not pick. It drops the
	// one of a list with no rows, so it gets such a list for a render that never paints.
	useIsomorphicLayoutEffect(() => {
		if (isDroppingHighlight) {
			setIsDroppingHighlight(false);
		}
	}, [isDroppingHighlight]);

	// `Escape`, or a load that ends with nothing to show, closes the popup under its focused button.
	// Base UI makes a closing popup inert, which would drop the focus to the body.
	useIsomorphicLayoutEffect(() => {
		const popup = popupRef.current;

		if (!open && popup?.contains(popup.ownerDocument.activeElement)) {
			inputRef.current?.focus();
		}
	}, [open]);

	/**
	 * Until the next keystroke, or `autoHighlight` would mark the first row instead.
	 */
	function dropHighlight(): void {
		reachedRowRef.current = undefined;
		setIsTyping(false);
		setIsDroppingHighlight(true);
	}

	function changeText(next: string): void {
		edit(next, () => {
			setText(next);
			report(onChange, next);
		});
	}

	/**
	 * Runs again when the text changes, for a parent that shows the edit late. Returns the edit once
	 * the field shows it.
	 */
	function placePendingCaret(): PendingEditType | undefined {
		const pending = pendingRef.current;
		const input = inputRef.current;

		// The offset means nothing in a text the parent wrote in place of the one it was asked for.
		// Safari moves the focus along with the caret, so not once the user left either.
		if (
			pending === undefined ||
			input === null ||
			input.value !== pending.text ||
			(input.getRootNode() as Document | ShadowRoot).activeElement !== input
		) {
			return undefined;
		}

		input.setSelectionRange(pending.caret, pending.caret);
		pendingRef.current = undefined;

		return pending;
	}

	useIsomorphicLayoutEffect(() => {
		const shown = placePendingCaret();
		pendingRef.current = undefined;

		// A text the parent writes moves the caret with no event.
		if (openState) {
			syncCaret();
		} else if (shown?.opensList && !isInert && syncCaret() !== null) {
			setOpenState(true);
			setIsTyping(true);
		}
	}, [text]);

	/**
	 * Not during a composition: the input is ahead of the text then, so its caret means nothing in it.
	 * The change that ends the composition reads the caret.
	 */
	function showsText(): boolean {
		return inputRef.current?.value === text;
	}

	/**
	 * What a pick replaces. Read from the input: a press that starts on the text and ends on a row
	 * picks before React reports the caret the press placed.
	 */
	function pickRange(): AutocompleteTokenType {
		return (showsText() ? readToken() : null) ?? token ?? { start: 0, end: text.length };
	}

	/**
	 * Writes a picked row over the token, or over the whole text.
	 */
	function insert(value: string, isHint: boolean): void {
		const picked = replaceToken(text, pickRange(), value);

		pendingRef.current = { ...picked, opensList: false, isHint };
		// The commit reports the text the parent settled on, so the parent renders first.
		flushSync(() => {
			changeText(picked.text);
			expectCaret(picked.caret);
		});
		placePendingCaret();
		// A parent that has yet to show the text, or refused it, leaves the caret where it was.
		syncCaret();
	}

	function pickHint(insertValue: string): void {
		insert(insertValue, true);

		// The highlight sticks to its place in the list, now another row. The user is still writing, so
		// `autoHighlight` marks the first of the new ones.
		reachedRowRef.current = undefined;
		setIsTyping(true);
		setIsDroppingHighlight(true);
	}

	function handleValueChange(next: string, eventDetails: AutocompleteChangeDetails): void {
		// Base UI clears the text and the last pick on `Escape` over a closed list, and stops the event.
		// The key belongs to the layer around the field. `preventBaseUIHandler` would also skip the
		// handler of a popover there, and the key would close the dialog behind it.
		if (eventDetails.reason === 'escape-key') {
			eventDetails.cancel();
			eventDetails.allowPropagation();
			return;
		}

		if (isInert) {
			eventDetails.cancel();
			return;
		}

		// Picked here rather than in the row's `onClick`: a press that starts on the field and ends on a
		// row picks it too, with no click.
		if (eventDetails.reason === 'item-press') {
			const insertValue = hintInsertValue(visibleItems, next);
			isHintPickRef.current = insertValue !== undefined;

			if (insertValue === undefined) {
				insert(next, false);
				// Base UI reports no close when the picked text left no rows, and later ones would show again.
				close();
				commitPick();
			} else {
				pickHint(insertValue);
			}

			return;
		}

		const input = inputRef.current;
		const caret = input?.selectionStart ?? next.length;
		const { inputType, type } = eventDetails.event as InputEvent;
		// An autofill has no `inputType`, or this one. A composition ends with none too.
		const isTyped =
			type === 'compositionend' || (Boolean(inputType) && inputType !== 'insertReplacementText');
		const isEmptied = next.trim() === '';

		pendingRef.current = undefined;
		changeText(next);
		setIsTyping(isTyped);

		const isOutsideToken = hasToken && syncCaret() === null;

		// Base UI opens the list on typed text only, not when the keystroke emptied the field.
		if (isTyped && isEmptied && !isOutsideToken) {
			setOpenState(true);
		}

		if (!isTyped || isEmptied) {
			reachedRowRef.current = undefined;
			setIsDroppingHighlight(true);
		} else if (autoHighlight) {
			// Base UI goes back to the first row on each keystroke.
			reachedRowRef.current = undefined;
		}

		// React writes the parent's text back once the event is over, which moves the caret to the end.
		// The token is judged after that: a parent that refused the keystroke kept the caret in it.
		queueMicrotask(() => {
			if (input !== null && input.value !== next) {
				// A parent that shows it late looks the same as one that refused it.
				pendingRef.current = { text: next, caret, opensList: isTyped, isHint: false };

				const position = caretAfterRewrite({
					typed: next,
					shown: input.value,
					caret,
					inputType,
				});

				input.setSelectionRange(position, position);
			}

			if (hasToken && syncCaret() === null) {
				close();
			}
		});
	}

	function handleOpenChange(nextOpen: boolean, eventDetails: AutocompleteChangeDetails): void {
		// Base UI also hears `Escape` on the document, where skipping its own handler does not reach.
		const isTakenByCaller =
			eventDetails.reason === 'escape-key' && eventDetails.event.defaultPrevented;

		// The press comes before the caret it places, so with `getToken` the click opens instead.
		const isOutsideToken =
			hasToken &&
			nextOpen &&
			(eventDetails.reason === 'input-press' || (showsText() ? syncCaret() : readToken()) === null);

		// Base UI closes the list right after it reports the picked row.
		const isHintPick = eventDetails.reason === 'item-press' && isHintPickRef.current;
		isHintPickRef.current = false;

		if (isInert || isTakenByCaller || isOutsideToken || isHintPick) {
			eventDetails.cancel();
			return;
		}

		trackOpenChange(nextOpen, eventDetails.reason);

		if (nextOpen) {
			setOpenState(true);
			return;
		}

		dismiss();
	}

	function handleSelect(): void {
		if (!hasToken || !showsText()) {
			return;
		}

		const next = syncCaret();

		if (next === null) {
			// Not `dismiss`: a keystroke that shows late brings its own caret.
			stopWaitingForHint();
			close();
		} else if (open && token !== null && next.start !== token.start) {
			// Another token, with a text the user already had, so `Enter` must not pick over it.
			dropHighlight();
		}
	}

	function handleClick(event: MouseEvent<HTMLInputElement>): void {
		onClick?.(event);

		// A click on a label reaches the input with no press, and only focuses it.
		const isPressed = isPressedRef.current;
		isPressedRef.current = false;

		if (hasToken && isPressed && !isInert && syncCaret() !== null) {
			trackOpenChange(true, 'input-press');
			setOpenState(true);
		}
	}

	function handleItemHighlighted(row: string | undefined, reason: string): void {
		isRowHighlightedRef.current = row !== undefined;

		if (reason !== 'none') {
			reachedRowRef.current = row;

			if (row !== undefined) {
				stopWaitingForHint();
			}

			return;
		}

		// From here on the rows changed, not the highlight. Base UI keeps its index, so it now marks
		// whichever row took the place of the one the user reached.
		if (reachedRowRef.current === undefined) {
			reachedRowRef.current = highlightsFirstRow ? undefined : row;
			return;
		}

		if (row !== reachedRowRef.current) {
			reachedRowRef.current = undefined;
			// Until the next keystroke, or `autoHighlight` would mark the first row instead.
			setIsTyping(false);
			setIsDroppingHighlight(row !== undefined);
		}
	}

	function handleKeyDown(event: AutocompleteKeyDownEvent): void {
		onKeyDown?.(event as KeyboardEvent<HTMLInputElement>);

		if (event.defaultPrevented) {
			event.preventBaseUIHandler();

			if (event.key === 'Enter') {
				dismiss();
			}

			return;
		}

		// Safari ends the composition before the `Enter` that ended it, which then only has the code.
		if (event.nativeEvent.isComposing || event.which === 229) {
			return;
		}

		// `Home` and `End` move the caret, with or without `Shift`, never the highlight.
		if (event.key === 'Home' || event.key === 'End') {
			event.preventBaseUIHandler();
			return;
		}

		if (event.key === 'Tab' && open) {
			handleInputTab(event);
			return;
		}

		if (event.key === 'Escape' && !open) {
			dismiss();
			return;
		}

		if (event.key !== 'Enter' || isInert) {
			return;
		}

		// The parent has yet to show the picked hint, so this would commit and submit the text before
		// it. Once only: a parent that refused the hint looks the same.
		if (pendingRef.current?.isHint) {
			pendingRef.current.isHint = false;
			event.preventDefault();
			event.preventBaseUIHandler();
			return;
		}

		const hasModifier = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

		if (open && isRowHighlightedRef.current && !hasModifier) {
			return;
		}

		dismiss();
		commit();
	}

	// State, not a ref: the label is looked up again by the id a `Field` gives the input.
	const [inputElement, setInputElement] = useState<HTMLInputElement | null>(null);
	const [labelId, labelRef] = useLabelFor(inputElement?.id);
	// The name, in the order the accessible name takes it. The list takes the same one.
	const labelledBy =
		inputProps['aria-labelledby'] ?? (inputProps['aria-label'] === undefined ? labelId : undefined);
	const accessibleName =
		inputProps['aria-label'] ?? (labelledBy === undefined ? inputProps.placeholder : undefined);

	return (
		<BaseAutocomplete.Root
			items={isDroppingHighlight ? [] : rowValues}
			filter={null}
			value={text}
			onValueChange={handleValueChange}
			open={open}
			onOpenChange={handleOpenChange}
			openOnInputClick
			modal={false}
			// `always` also highlights the first of the rows that arrive after the keystroke.
			autoHighlight={highlightsFirstRow ? 'always' : false}
			onItemHighlighted={(row, { reason }) => handleItemHighlighted(row, reason)}
			// Base UI adds a text input of its own. In the form it would be a second one, and `Enter` submits
			// a form with no submit button only when it has a single one. No form has an empty id.
			form=""
			disabled={disabled && !readOnly}
			readOnly={readOnly}
		>
			<BaseAutocomplete.Input
				{...inputProps}
				ref={mergeRefs<HTMLInputElement>(ref, inputRef, rootRef, labelRef, setInputElement)}
				onKeyDown={handleKeyDown}
				onSelect={handleSelect}
				// The last caret in a text the rows know. React reports none for one a script placed.
				onCompositionStart={syncCaret}
				onMouseDown={() => {
					isPressedRef.current = true;
				}}
				onClick={handleClick}
				onFocus={handleFocus}
				onBlur={(event) => {
					// A right click is a press with no click after it.
					isPressedRef.current = false;
					isInputFocusedRef.current = false;
					handleBlur(event);
				}}
				render={
					<InputBase
						member="autocomplete"
						frameRef={frameRef}
						size={size}
						variant={variant}
						status={status}
						prefix={prefix}
						suffix={suffix}
						noFocusRing={noFocusRing}
						width={width}
						maxWidth={maxWidth}
						testId={testId}
						disabled={disabled}
						disabledTooltip={disabledTooltip}
						readOnly={readOnly}
						readOnlyTooltip={readOnlyTooltip}
						// Base UI fills these from its own field. Passed here they win, `undefined` included,
						// so `InputBase` settles them against the `Field` the way `Input` does.
						id={id}
						required={required}
						form={inputProps.form}
						aria-labelledby={inputProps['aria-labelledby']}
						aria-describedby={inputProps['aria-describedby']}
						aria-invalid={inputProps['aria-invalid']}
						data-popup-open={open || undefined}
						data-loading={loading || undefined}
					/>
				}
			/>
			<AutocompletePopup
				popupRef={popupRef}
				frameRef={frameRef}
				onBlur={handleBlur}
				onKeyDown={handlePopupKeyDown}
				accessibleName={accessibleName}
				labelledBy={labelledBy}
				container={container}
				contentMaxWidth={contentMaxWidth}
				items={visibleItems}
				isDroppingHighlight={isDroppingHighlight}
				loading={loading}
				loadingContent={loadingContent}
				noContent={noContent}
				loadError={shownError}
				footerAction={footerAction}
				onRetry={stopWaitingForHint}
				onFooterAction={dismiss}
				inputRef={inputRef}
				testId={testId}
			/>
		</BaseAutocomplete.Root>
	);
});

/**
 * Renders a text field with a list of suggestions under it (Base UI `Autocomplete`).
 *
 * Any text is valid, and the list only helps to write it. For a value that must be one of the rows,
 * use `Combobox`.
 *
 * The field is an `Input`: `id`, `name`, `aria-*` and the ref land on the `<input>`, `data-*` and
 * `testId` on the frame around it.
 *
 * Visual values are `--autocomplete-*` custom properties, defaults in the `css-tokens` region of
 * [./index.ts](./index.ts). The field takes the `--input-*` ones.
 *
 * ### Accessibility
 *
 * The `<input>` is `role="combobox"`, and the rows are `role="option"` in a `role="listbox"`. The
 * focus stays in the field while the arrows move through the rows: the highlighted one is its
 * `aria-activedescendant`.
 *
 * Name the field with `aria-label`, `aria-labelledby`, a `<label htmlFor>` or a surrounding `Field`.
 * The list takes the same name. The loading row and `noContent` are announced from a live region.
 *
 * `aria-expanded` is false while there is nothing to show, even after a click.
 *
 * The `loadError` line and the `footerAction` are outside the listbox. The message of the error is a
 * `role="alert"`, and the retry button and the action are plain buttons, which `Tab` moves the focus
 * to.
 *
 * ### Values
 *
 * `value` is the text, and an empty field is `''`. A `value` that is `undefined` on the first render
 * leaves the field uncontrolled, starting at `defaultValue`.
 *
 * `nullable` is for a field whose schema is nullable, such as a zod `.nullable()` one behind a
 * react-hook-form `Controller`: `value` then takes `null` too, a controlled empty field, and
 * `onChange` and `onAfterChange` report an empty field as `null`.
 *
 * ### Opening
 *
 * A click, a keystroke and the up and down arrows open the list. Focus alone does not, so tabbing
 * through a form covers nothing. Rows that arrive after the click show on their own.
 *
 * ### Completing a part of the text
 *
 * `getToken` limits a pick to the part of the text at the caret, such as a `$variable` in a title.
 * The list shows only while it returns one, and closes when the caret leaves it. Moving the caret
 * into a token with the arrows does not open the list, a click or a keystroke does.
 *
 * `maxLength` stops typing, not a pick.
 *
 * ### Building a value in steps
 *
 * A `hint` row writes its `insertValue` and leaves the list open, on the rows of the next step. It
 * does not commit: `onAfterChange` waits for an `item`, `Enter` or leaving the field. `footerAction`
 * pins an action under the list, and does not open the popup on its own.
 *
 * ### Keyboard
 *
 * | key | what it does |
 * |---|---|
 * | `ArrowDown`, `ArrowUp` | open the list, then move through it and back to the field |
 * | `Enter` on a highlighted row | picks it, and does not submit the form |
 * | `Enter` with no highlighted row | closes the list, commits the text, and submits the form as in an `Input` |
 * | `Enter` with Ctrl, Cmd, Shift or Alt | closes the list and commits the text, never picks |
 * | `Escape` | closes the list and keeps the text. Over a closed list it reaches the dialog around the field |
 * | `Tab` | goes to the retry button and the footer action when the popup has them, and `Shift+Tab` comes back. Otherwise it closes the list and commits the text |
 * | `Home`, `End` | move the caret |
 *
 * ### Rows that change while the list is open
 *
 * The highlight is dropped when another row takes the place of the one the user reached, or when the
 * caret moves to another token, so `Enter` never picks a row they did not choose. `autoHighlight`
 * marks the first row again on the next keystroke.
 *
 * ### Asserting on it
 *
 * `testId` is `data-testid` on the frame, and it names everything else: the `<input>` is
 * `` `${testId}-field` ``, a row `` `${testId}-item-${value}` ``, a hint
 * `` `${testId}-hint-${value}` ``, a group `` `${testId}-group-${value}` ``. The single parts are
 * `` `${testId}-prefix` ``, `-suffix`, `-status`, `-loading`, `-empty`, `-load-error`,
 * `-load-error-retry` and `-footer-action`. A row's own `testId` wins. Otherwise use the data
 * attributes, never the hashed class names.
 *
 * | frame attribute | value |
 * |---|---|
 * | `data-slot` | `"input"` |
 * | `data-member` | `"autocomplete"` |
 * | `data-popup-open` | present while the popup is open |
 * | `data-loading` | present while `loading` |
 *
 * | `data-slot` | rendered |
 * |---|---|
 * | `input-field` | always, the `<input>` |
 * | `input-prefix`, `input-suffix`, `input-status-icon` | with the `prefix`, `suffix` and `status` of the field |
 * | `autocomplete-positioner`, `autocomplete-popup`, `autocomplete-viewport` | while the popup is open |
 * | `autocomplete-status` | the live region in the popup |
 * | `autocomplete-loading`, `autocomplete-empty` | in the live region, while `loading` and for `noContent` |
 * | `autocomplete-list` | the listbox |
 * | `autocomplete-item` | one per row, `data-highlighted` on the highlighted one, `data-kind="hint"` on a hint |
 * | `autocomplete-item-prefix`, `autocomplete-item-label`, `autocomplete-item-suffix` | the parts of a row |
 * | `autocomplete-group`, `autocomplete-group-label` | one per group |
 * | `autocomplete-load-error`, `autocomplete-load-error-message` | with `loadError`, while not `loading`. `data-list-empty` with no row above it |
 * | `autocomplete-footer`, `autocomplete-footer-action`, `autocomplete-footer-action-prefix`, `autocomplete-footer-action-label` | with `footerAction`, the prefix only when given |
 *
 * @example
 * ```tsx
 * <Autocomplete
 *   aria-label="Metric name"
 *   placeholder="Type a metric name..."
 *   items={[
 *     { type: 'item', value: 'http.server.duration', label: 'http.server.duration' },
 *     { type: 'item', value: 'checkout.orders', label: 'checkout.orders' },
 *   ]}
 *   value={name}
 *   onChange={setName}
 *   onAfterChange={saveName}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Rows a server filters.
 * <Autocomplete
 *   aria-label="Metric name"
 *   items={metrics}
 *   filter={false}
 *   loading={isFetching}
 *   value={name}
 *   onChange={setName}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // Steps: the caller lists what may follow the text.
 * <Autocomplete
 *   aria-label="Filter"
 *   filter={false}
 *   items={[{ type: 'hint', value: '=', label: '=', insertValue: 'service.name = ' }]}
 *   footerAction={{ label: 'Show all fields', onClick: showAllFields }}
 *   value={text}
 *   onChange={setText}
 *   onAfterChange={addFilter}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // `$ser` becomes `$service`, wherever it is in the title.
 * <Autocomplete
 *   aria-label="Panel title"
 *   autoHighlight
 *   items={[{ type: 'item', value: '$service', label: 'service' }]}
 *   getToken={(text, caret) => {
 *     const before = /\$[\w.]*$/.exec(text.slice(0, caret));
 *     const after = /^[\w.]+/.exec(text.slice(caret))?.[0].length ?? 0;
 *
 *     return before === null ? null : { start: before.index, end: caret + after };
 *   }}
 *   value={title}
 *   onChange={setTitle}
 * />
 * ```
 */
export const Autocomplete = AutocompleteImpl as <T extends AutocompleteProps>(
	props: T &
		ValidateAutocompleteProps<T> &
		// `T` is inferred from the call site, so `T extends AutocompleteProps` alone never runs excess
		// property checks. Every key outside the props is pinned to `never` instead.
		Record<
			Exclude<keyof T, keyof AutocompleteProps | keyof RefAttributes<HTMLInputElement>>,
			never
		> &
		RefAttributes<HTMLInputElement>,
) => ReactElement;
