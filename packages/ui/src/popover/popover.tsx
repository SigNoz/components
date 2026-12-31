import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import {
	type Attributes,
	type CSSProperties,
	forwardRef,
	type ReactElement,
	type RefAttributes,
	useId,
	useMemo,
	useRef,
	useState,
} from 'react';
import { toCssLength } from '../lib/css-length.js';
import { useForceOpen } from '../lib/force-open.js';
import { mergeRefs } from '../lib/merge-refs.js';
import { useOpenAnchor } from '../lib/open-anchors.js';
import { usePopupContainer } from '../lib/popup-container.js';
import {
	dismissedTowards,
	isEventInsideAnchor,
	type PopupHandle,
	resolveAnchorTarget,
	usePopupHandleState,
} from '../lib/popup-handle.js';
import { hasRenderableContent, type RejectedProps } from '../lib/utils.js';
import { POPOVER_HOVER_CLOSE_DELAY, POPOVER_HOVER_DELAY } from './constants.js';
import { PopoverHandle, type PopoverTriggerPayload } from './popover-handle.js';
import { PopoverHandleTrigger } from './subcomponents/popover-handle-trigger.js';
import { PopoverPopup } from './subcomponents/popover-popup.js';
import { PopoverPositioner } from './subcomponents/popover-positioner.js';
import { PopoverTrigger } from './subcomponents/popover-trigger.js';
import { usePopoverCloseRequest } from './use-popover-close-request.js';
import type {
	PopoverProps,
	PopoverTriggerProps,
	ValidatePopoverProps,
	ValidatePopoverTriggerProps,
} from './types.js';

const PopoverImpl = forwardRef<HTMLButtonElement, PopoverProps<unknown> & RejectedProps>(
	function Popover(
		{
			children,
			trigger,
			handle,
			openOnHover = false,
			delay = POPOVER_HOVER_DELAY,
			closeDelay = POPOVER_HOVER_CLOSE_DELAY,
			onOpenChange,
			open,
			onClose,
			side,
			align,
			anchor,
			container,
			initialFocus,
			finalFocus,
			width,
			maxWidth,
			maxHeight,
			nativeButton,
			testId,
			id,
			className: _className,
			style: _style,
			...props
		},
		ref,
	) {
		const popupContainer = usePopupContainer();
		// Inside a dialog the popup goes into its panel, where the focus trap lets the keyboard in.
		const portalContainer = container === undefined ? popupContainer : container;
		const generatedId = useId();
		const popupId = id ?? generatedId;
		// State, not a ref: the positioner reads the layer the trigger sits in when it mounts.
		const [triggerElement, setTriggerElement] = useState<HTMLElement | null>(null);
		const triggerRef = useMemo(() => mergeRefs(ref, setTriggerElement), [ref]);
		// A `ForceOpenProvider` wins over every other owner of the open state.
		const forcedOpen = useForceOpen() ? true : undefined;

		// Two ways in, one open state. With a handle the handle owns it, so a press on the trigger
		// and `showAt` cannot disagree and `close()` works whichever opened it.
		const handleState = usePopupHandleState(handle);
		const [pressedOpen, setPressedOpen] = useState(false);
		const isOpen = forcedOpen ?? open ?? (handle ? handleState.open : pressedOpen);
		// The `Popover.Trigger`s of a handle register with its Base UI handle, which hands the Root
		// the trigger the pointer or the focus is on, along with its payload.
		const triggerHandle = handle instanceof PopoverHandle ? handle : undefined;
		// The trigger the popup last opened for, own or shared, whose layer the popup clears.
		const [activeTrigger, setActiveTrigger] = useState<Element | null>(null);
		const popupElement = useRef<HTMLElement | null>(null);
		const popupRef = useMemo(
			() => (element: HTMLElement | null) => {
				popupElement.current = element;
				triggerHandle?.setPopupElement(element);
			},
			[triggerHandle],
		);

		// A handle's anchor wins while it is showing: it is the element, rect or point the call
		// site just named. Otherwise the `anchor` prop, and failing that the trigger.
		const resolvedAnchor = handleState.open ? resolveAnchorTarget(handleState.anchor) : anchor;

		// The size props are written as custom properties so they compose with the tokens, the way
		// Dropdown's `contentMaxWidth` and `contentMaxHeight` do.
		const popupStyle = useMemo(
			() =>
				({
					...(width != null && { '--popover-internal-inline-size': toCssLength(width) }),
					...(maxWidth != null && {
						'--popover-internal-max-inline-size': toCssLength(maxWidth),
					}),
					...(maxHeight != null && {
						'--popover-internal-max-block-size': toCssLength(maxHeight),
					}),
				}) as CSSProperties,
			[width, maxWidth, maxHeight],
		);

		// A render function is content for whatever the handle last showed, so it cannot be
		// measured up front the way a node can.
		const isSwapping = typeof children === 'function';
		const hasContent = isSwapping || hasRenderableContent(children);

		const { onKeyDownCapture, escapeRef, yieldEscape } = useOpenAnchor(
			open === undefined ? handleState.anchor : anchor,
			popupElement,
			// Not what a `ForceOpenProvider` shows: closed for its owner, it does not close on a key.
			(open ?? isOpen) && hasContent,
		);

		const closeRequest = usePopoverCloseRequest({
			open,
			anchor,
			popup: popupElement,
			finalFocus,
			onClose,
		});

		if (!hasContent) {
			return <>{trigger}</>;
		}

		return (
			<PopoverPrimitive.Root<PopoverTriggerPayload<unknown>>
				open={isOpen}
				handle={triggerHandle?.primitive}
				modal={false}
				onOpenChange={(nextOpen, eventDetails) => {
					if (yieldEscape(eventDetails)) {
						return;
					}

					if (open !== undefined) {
						// Only `open` changes the state. Accepted here, Base UI would take the popover as
						// closed whatever `onClose` decides.
						eventDetails.cancel();
						if (
							// A `ForceOpenProvider` shows a popover that is closed for its owner.
							open &&
							!nextOpen &&
							// `usePopoverFocusOut` reports the focus.
							(eventDetails.reason === 'escape-key' || eventDetails.reason === 'outside-press') &&
							!isEventInsideAnchor(anchor, dismissedTowards(eventDetails))
						) {
							closeRequest.requestClose(eventDetails.reason, eventDetails.event);
						}

						return;
					}

					// A press or a focus move that stays inside the element the handle was shown
					// at is not outside the popover: it is the field a typeahead belongs to, or
					// the row a card follows. Without this the next press on the anchor closes
					// the popup, since the anchor is neither the trigger nor the popup.
					//
					// A focus-out names the element losing focus, which is the anchor itself, so
					// it is `relatedTarget` that says where focus actually went.
					if (
						!nextOpen &&
						isEventInsideAnchor(handleState.anchor, dismissedTowards(eventDetails))
					) {
						eventDetails.cancel();
					}

					onOpenChange?.(nextOpen, eventDetails);

					if (eventDetails.isCanceled) {
						return;
					}

					const opener = nextOpen ? eventDetails.trigger : undefined;

					if (opener !== undefined) {
						setActiveTrigger(opener);
						triggerHandle?.setActiveTrigger(opener);
					}

					// A `Popover.Trigger` of the handle: the popup goes to it and shows its payload,
					// not what `showAt` last named.
					if (triggerHandle !== undefined && opener !== undefined && opener !== triggerElement) {
						triggerHandle.openFromTrigger();

						return;
					}

					if (handle) {
						handle.setOpen(nextOpen);
					} else {
						setPressedOpen(nextOpen);
					}
				}}
			>
				{({ payload: triggered }) => {
					// What a `Popover.Trigger` handed over, unless `showAt` placed the popup since.
					const fromTrigger = triggered !== undefined && handleState.anchor === null;
					const preview = fromTrigger && triggered.preview;
					const content = isSwapping
						? children(fromTrigger ? triggered.value : handleState.payload)
						: children;

					return (
						<>
							{trigger !== undefined && (
								<PopoverTrigger
									ref={triggerRef}
									nativeButton={nativeButton}
									openOnHover={openOnHover}
									delay={delay}
									closeDelay={closeDelay}
									testId={testId}
								>
									{trigger}
								</PopoverTrigger>
							)}
							<PopoverPrimitive.Portal container={portalContainer}>
								<PopoverPositioner
									trigger={activeTrigger ?? triggerElement}
									side={side}
									align={align}
									anchor={resolvedAnchor}
									shared={fromTrigger}
								>
									<PopoverPopup
										ref={popupRef}
										popupId={popupId}
										initialFocus={initialFocus}
										finalFocus={closeRequest.finalFocus}
										style={popupStyle}
										testId={testId}
										preview={preview}
										viewport={isSwapping}
										shared={fromTrigger}
										{...props}
										escapeRef={escapeRef}
										onKeyDownCapture={onKeyDownCapture}
										{...closeRequest.popupProps}
									>
										{content}
									</PopoverPopup>
								</PopoverPositioner>
							</PopoverPrimitive.Portal>
						</>
					);
				}}
			</PopoverPrimitive.Root>
		);
	},
);

/**
 * Shows `children` in a floating panel hung off the element you pass as `trigger` (Base UI
 * Popover). A Tooltip with its label replaced by an open content slot: same surface, border,
 * radius and collision handling, but the slot may hold anything, which is what makes the popup a
 * dialog rather than a description.
 *
 * A popover opens on a press of its trigger, and optionally on hover as well. It can also be
 * shown from application state through a `handle`, for the surfaces no press can produce.
 *
 * The shell carries zero padding: `children` owns all of it, edge to edge, which is what lets a
 * divider or a search row run full-bleed. Visual values are `--popover-*` custom properties,
 * defaults in the `css-tokens` region of [./index.ts](./index.ts).
 *
 * ### Opening and closing
 *
 * The trigger opens it on a press, `Enter` or `Space`. The popup is a `role="dialog"`: focus
 * moves to its first tabbable element, nothing is trapped, and `Escape` closes it and returns
 * focus to the trigger. It also closes on an outside press and when focus leaves it.
 * `initialFocus` and `finalFocus` redirect the focus on the way in and out.
 *
 * With a `trigger` or a `handle` the popover owns its open state and `onOpenChange` reports it.
 * With `open` your state owns it, and `onClose` asks for the change.
 *
 * With `openOnHover` it also opens while the pointer rests on the trigger. The popup stays
 * interactive (the pointer can travel into it to read, select or click), and the trigger still
 * opens it on press, which is the route a keyboard takes.
 *
 * ### The trigger
 *
 * `trigger` is rendered as the element you pass, with the popover's props merged into it, so a
 * `Button` keeps its own look and there is no second button wrapped around it. `nativeButton`
 * says whether that element renders a native `<button>`. Set it to `false` for anything else; it
 * belongs to the trigger, so a popover shown from a handle alone does not take it.
 *
 * It is required unless a `handle` or `open` is passed, since otherwise nothing could ever open the
 * popup.
 *
 * It cannot be a `Tooltip`. A Tooltip routes every prop it does not recognise to its own popup, so
 * the press handlers merged into `trigger` land there instead of on the element underneath, and
 * the popover never opens. A control that needs both a tooltip and a popup keeps its tooltip and
 * takes a `handle`.
 *
 * ### Showing it from application state
 *
 * `usePopoverHandle()` returns a handle for the surfaces a press cannot produce: a menu at the
 * point of a chart click, a suggestion list opened by an input taking focus, a hover card walking
 * a list of rows. `handle.showAt(target, payload)` places the popup against an element, a
 * `DOMRect` or a point, and `handle.close()` dismisses it, which is also how a form inside the
 * popup closes itself once its save succeeds.
 *
 * Pass `children` as a function to receive the payload of the most recent `showAt`, so one
 * declared popover serves many rows instead of one popup each.
 *
 * ### Following your own state
 *
 * `open` is for a popup whose visibility you already hold in state, such as one that follows a
 * field. It needs `anchor` and `onClose`, and takes no `trigger`, `handle` or `onOpenChange`. The
 * popover never opens or closes itself: `onClose(reason)` asks, and it stays until `open` is
 * `false`. A press or a focus move inside `anchor` asks for nothing. The field is yours, so its
 * `aria-controls` is too.
 *
 * A field that opens the popup on focus takes `finalFocus={false}`, or the returned focus opens it
 * again. Focus the field yourself before a pick or `Escape` closes a popup that may have the focus.
 *
 * ### Many triggers, one popup
 *
 * `Popover.Trigger` connects any element in the tree to the popover its `handle` is passed to. A
 * row of them shares the one popup: it moves to the trigger the pointer or the focus is on and
 * swaps its content for that trigger's `payload`, which a `children` function receives. With a
 * function the content sits in a viewport that slides the old content out and the new one in,
 * and the popup grows or shrinks to it. `handle.openTrigger(id)` opens it for a trigger from code.
 *
 * A `preview` trigger opens a card about its element rather than a dialog: on hover and on the
 * keyboard focus, never on a press. The popup it opens has no role and no name and takes no focus,
 * and carries `data-preview`.
 *
 * ### Anchor
 *
 * `anchor` points the popup at something that is not the trigger, such as a typeahead anchored
 * to its whole input row. A handle's `showAt` target takes precedence while it is showing.
 *
 * ### What lands on the popup
 *
 * `aria-*`, `data-*` and `id` go to the popup, the portalled part you cannot otherwise reach.
 * `testId` is the exception, because it names the trigger. A popup with a visible heading is
 * named by `aria-labelledby`; one without is named by `aria-label`.
 *
 * ### Placement and size
 *
 * `side` and `align` are required: placement is never incidental. The gap is a fixed 4px. The
 * popup flips to the opposite side and shifts along its alignment axis to stay in view. `width`,
 * `maxWidth` and `maxHeight` size the shell; past `maxHeight` (or the room the viewport leaves)
 * the content scrolls, and its own layout decides what stays pinned.
 *
 * ### Asserting on it
 *
 * `testId` is `data-testid` on the trigger, and the popup is `` `${testId}-popup` ``. The popup
 * renders only while open, so asserting its absence asserts the popover is closed. Otherwise use
 * the data attributes, never the hashed class names.
 *
 * | popup attribute | value |
 * |---|---|
 * | `data-slot` | `"popover-popup"` |
 * | `data-side`, `data-align` | the placement actually rendered, after collisions |
 *
 * | `data-slot` | rendered |
 * |---|---|
 * | `popover-trigger` | always, merged into the element you passed as `trigger` |
 * | `popover-positioner` | while open, the box the popup is placed in |
 * | `popover-popup` | while open |
 * | `popover-viewport` | while open, inside the popup, when `children` is a function |
 *
 * The popup carries `data-preview` while a `preview` trigger has it open.
 *
 * @example
 * ```tsx
 * // The popover owns its open state
 * <Popover
 *   nativeButton
 *   side="bottom"
 *   align="start"
 *   aria-label="Markdown help"
 *   trigger={<Button variant="ghost" prefix={<CircleHelp />} aria-label="Markdown help" />}
 * >
 *   <MarkdownCheatsheet />
 * </Popover>
 * ```
 *
 * @example
 * ```tsx
 * // A form that closes only once its save succeeds
 * const handle = usePopoverHandle();
 *
 * <Popover
 *   nativeButton
 *   side="bottom"
 *   align="end"
 *   handle={handle}
 *   trigger={<Button variant="outlined">Save view</Button>}
 * >
 *   <SaveViewForm onSaved={() => handle.close()} />
 * </Popover>
 * ```
 *
 * @example
 * ```tsx
 * // A list that follows a field, and stays while the typed value is wrong
 * <div ref={field}>
 *   <Input
 *     ref={input}
 *     aria-label="Time range"
 *     onFocus={() => setIsOpen(true)}
 *     onClick={() => setIsOpen(true)}
 *   />
 * </div>
 *
 * <Popover
 *   aria-label="Time ranges"
 *   open={isOpen}
 *   anchor={field}
 *   side="bottom"
 *   align="end"
 *   initialFocus={false}
 *   finalFocus={false}
 *   onClose={(reason) => {
 *     if (reason === 'escape-key') {
 *       input.current?.focus();
 *       setIsOpen(false);
 *     } else if (isValid) {
 *       setIsOpen(false);
 *     }
 *   }}
 * >
 *   <RangeList
 *     onPick={() => {
 *       input.current?.focus();
 *       setIsOpen(false);
 *     }}
 *   />
 * </Popover>
 * ```
 *
 * @example
 * ```tsx
 * // One card for every row, shown where the pointer is
 * const card = usePopoverHandle<Span>();
 *
 * <tr onMouseEnter={(event) => card.showAt(event.currentTarget, span)}>…</tr>
 *
 * <Popover side="right" align="start" handle={card} initialFocus={false}>
 *   {(span) => <SpanSummary span={span} />}
 * </Popover>
 * ```
 */
const PopoverRoot = PopoverImpl as <Payload, T extends PopoverProps<Payload>>(
	// `T` is inferred from the call site, so `T extends PopoverProps` alone never runs excess
	// property checks. Every key outside the props is pinned to `never` instead.
	//
	// `handle` is restated so `Payload` has somewhere to be inferred from, which is what types
	// `children` as a function of whatever that handle shows. That restating also takes `handle`
	// back out of `T`, so the trigger-or-handle rule is told the payload separately.
	props: T & { handle?: PopupHandle<Payload> } & ValidatePopoverProps<T, NoInfer<Payload>> &
		Record<Exclude<keyof T, keyof PopoverProps | keyof RefAttributes<HTMLButtonElement>>, never> &
		RefAttributes<HTMLButtonElement>,
) => ReactElement;

const PopoverTriggerPart = PopoverHandleTrigger as <
	Payload,
	T extends Omit<PopoverTriggerProps<Payload>, 'payload'>,
>(
	// As on the root: `handle` is restated so `Payload` is inferred from it alone, which types
	// `payload`. `T` infers a string payload widened to `string`, which would fail a constraint
	// that held `payload` and drop `T` back to the whole props, so the payload is checked here.
	props: T & {
		handle: PopoverHandle<Payload>;
		payload?: NoInfer<Payload>;
	} & ValidatePopoverTriggerProps<T> &
		Record<Exclude<keyof T, keyof PopoverTriggerProps | keyof Attributes>, never>,
) => ReactElement;

export const Popover = Object.assign(PopoverRoot, { Trigger: PopoverTriggerPart });
