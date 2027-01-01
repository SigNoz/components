import type { Popover } from '@base-ui/react/popover';
import type { AriaAttributes, ComponentProps, ReactElement, ReactNode } from 'react';
import type { PopupHandle } from '../lib/popup-handle.js';
import type { PopoverHandle } from './popover-handle.js';

type OriginalRootProps = Popover.Root.Props;
type OriginalPositionerProps = Popover.Positioner.Props;
type OriginalPopupProps = Popover.Popup.Props;
type OriginalPortalProps = Popover.Portal.Props;

/**
 * The physical subset of Base UI's `Side`. The logical values (`inline-start`, `inline-end`) have
 * no call site, and Tooltip exposes the same four.
 */
export type PopoverSideType = Extract<
	NonNullable<OriginalPositionerProps['side']>,
	'top' | 'bottom' | 'left' | 'right'
>;

/**
 * What the popup positions against when it is not the trigger: another element or a ref, taken
 * from Base UI's own `anchor` prop.
 */
export type PopoverAnchorType = OriginalPositionerProps['anchor'];

/**
 * Why a controlled `Popover` asks to close.
 */
export type PopoverCloseReasonType = 'escape-key' | 'outside-press' | 'focus-out';

interface TheTestIdPropIsCalledTestId {
	'`data-testid` is written as the `testId` prop, which lands on the trigger and names the popup': never;
}

interface APopoverNeedsATriggerOrAHandle {
	'a popover opens from a trigger press, from `handle.showAt(...)` or from `open`: pass `trigger`, a `handle`, or `open`': never;
}

interface AHoverDelayNeedsAHoverPopover {
	'`delay` and `closeDelay` describe the hover timing, so they only apply with `openOnHover`': never;
}

interface ATriggerNeedsNativeButton {
	'`nativeButton` says whether `trigger` renders a native `<button>`, and Base UI cannot tell: pass it': never;
}

interface NativeButtonDescribesTheTrigger {
	'`nativeButton` describes the trigger, and a popover shown from a handle alone has none': never;
}

interface OpenAndHandleBothOwnTheState {
	'`open` and `handle` both say whether the popover is shown: pass one of them': never;
}

interface OpenNeedsNoTrigger {
	'a trigger opens the popover itself: drop `open`, or drop `trigger` and pass the element as `anchor`': never;
}

interface OpenNeedsNoHover {
	'with `open`, only you open the popover: drop the hover props': never;
}

interface OpenNeedsAnAnchor {
	'with `open` there is no trigger to hang from: pass `anchor`': never;
}

interface OpenNeedsOnClose {
	'with `open`, only you close the popover: pass `onClose` and set `open` to `false` in it': never;
}

interface OnOpenChangeIsOnCloseWithOpen {
	'a controlled popover only asks to close: use `onClose(reason)`': never;
}

interface OnCloseBelongsToOpen {
	'`onClose` belongs to `open`: use `onOpenChange`': never;
}

// `open` and `onClose` count as passed only when they are required keys of `T`. While an
// unannotated callback is typed, `T` falls back to its constraint, where every key is optional and
// nobody passed it, and the same goes for a wrapper that spreads `PopoverProps`.
type HasAny<T, Keys extends PropertyKey> = true extends (
	Keys extends PropertyKey ? (T extends { [Key in Keys]: unknown } ? true : false) : never
)
	? true
	: false;

/**
 * The rules of a popover with `open`, one at a time, so a call site reads one message.
 */
type ValidateControlledPopover<T, Payload> = unknown extends Payload
	? HasAny<T, 'trigger' | 'nativeButton'> extends true
		? OpenNeedsNoTrigger
		: HasAny<T, 'openOnHover' | 'delay' | 'closeDelay'> extends true
			? OpenNeedsNoHover
			: HasAny<T, 'onOpenChange'> extends true
				? OnOpenChangeIsOnCloseWithOpen
				: HasAny<T, 'anchor'> extends false
					? OpenNeedsAnAnchor
					: HasAny<T, 'onClose'> extends false
						? OpenNeedsOnClose
						: unknown
	: OpenAndHandleBothOwnTheState;

/**
 * Extra constraints layered on top of {@link PopoverProps} at the call site.
 *
 * Resolves to `unknown` (which disappears from an intersection) while the props are valid, and to
 * a rule object when they are not, the way `ValidateDropdownProps` does.
 */
export type ValidatePopoverProps<T, Payload = unknown> = (T extends {
	'data-testid': unknown;
}
	? TheTestIdPropIsCalledTestId
	: unknown) &
	(HasAny<T, 'open'> extends true
		? ValidateControlledPopover<T, Payload>
		: ValidateSelfOpeningPopover<T, Payload>);

type ValidateSelfOpeningPopover<T, Payload> = (HasAny<T, 'onClose'> extends true
	? OnCloseBelongsToOpen
	: unknown) &
	// Keyed, not shaped: `T extends { trigger: ... } | { handle: ... }` resolves to its false
	// branch while `T` is still being inferred, which an unannotated `onOpenChange` arrow is
	// enough to cause, and would hand every such call site this rule.
	//
	// A handle is read off `Payload` rather than `keyof T`, because the signature that infers
	// the payload takes `handle` out of `T`. An inferred payload means a handle was passed;
	// `unknown` means nothing matched.
	([Extract<keyof T, 'trigger' | 'handle'>] extends [never]
		? unknown extends Payload
			? APopoverNeedsATriggerOrAHandle
			: unknown
		: unknown) &
	([Extract<keyof T, 'delay' | 'closeDelay'>] extends [never]
		? unknown
		: [Extract<keyof T, 'openOnHover'>] extends [never]
			? AHoverDelayNeedsAHoverPopover
			: unknown) &
	// `nativeButton` is read only by the trigger part, so a handle-only popover that passes it
	// is describing an element that does not exist. Required with a trigger, rejected without.
	([Extract<keyof T, 'trigger'>] extends [never]
		? [Extract<keyof T, 'nativeButton'>] extends [never]
			? unknown
			: NativeButtonDescribesTheTrigger
		: [Extract<keyof T, 'nativeButton'>] extends [never]
			? ATriggerNeedsNativeButton
			: unknown);

export type PopoverProps<Payload = unknown> = Pick<ComponentProps<'div'>, 'id'> &
	AriaAttributes & {
		/**
		 * The popup content. The shell has no padding, so the content owns all of it, edge to
		 * edge, which is what lets a divider or a search row run full-bleed.
		 *
		 * With a `handle`, pass a function instead: it receives the payload of the most recent
		 * `showAt` call, so one declared popover serves many rows without one popup each. It is
		 * `undefined` until the first `showAt`, and whenever `showAt` was called without one.
		 *
		 * @note A node that renders nothing (`null`, `false`, an empty string) renders the trigger
		 * alone: no listeners, no aria wiring, no portal. Same rule as Tooltip's empty `title`.
		 */
		children: ReactNode | ((payload: Payload | undefined) => ReactNode);
		/**
		 * The trigger. Rendered as the element you pass, with the popover's props merged into it,
		 * so there is no second button wrapped around it.
		 *
		 * @note Required unless a `handle` or `open` is passed. With none of the three the popover
		 * could never be shown.
		 *
		 * @note A trigger that does not render a `<button>` needs `nativeButton={false}`.
		 *
		 * @note It cannot be a `Tooltip`. A Tooltip routes every prop it does not recognise to its
		 * own popup, so the press handlers merged in here never reach the element underneath and
		 * the popover never opens. Give the tooltipped control a `handle` instead.
		 */
		trigger?: ReactNode;
		/**
		 * Shows and hides the popover from application state rather than from a trigger press.
		 *
		 * `handle.showAt(target, payload)` places it against an element, a `DOMRect` or a point,
		 * and renders `payload` through `children`. `handle.close()` dismisses it, which is how
		 * a form inside the popup closes it after a save succeeds.
		 *
		 * @note Create one with `usePopoverHandle()`.
		 */
		handle?: PopupHandle<Payload>;
		/**
		 * Also opens the popover while the pointer rests on the trigger.
		 *
		 * The popup stays interactive: the pointer can travel into it to select text or follow a
		 * link, and the trigger still opens it on click, which is the route a keyboard takes.
		 *
		 * @default false
		 */
		openOnHover?: boolean;
		/**
		 * Milliseconds the pointer must rest on the trigger before a hover popover opens.
		 *
		 * @note Only with `openOnHover`.
		 *
		 * @default 300
		 */
		delay?: number;
		/**
		 * Milliseconds after the pointer leaves before a hover popover closes.
		 *
		 * @note Only with `openOnHover`.
		 *
		 * @default 0
		 */
		closeDelay?: number;
		/**
		 * Called when the popover opens or closes. `eventDetails.reason` says why
		 * (`trigger-press`, `outside-press`, `escape-key`, `focus-out`, …) and
		 * `eventDetails.cancel()` vetoes the change: how a popover is kept open while a press
		 * lands somewhere that only looks outside, such as its own anchor.
		 */
		onOpenChange?: OriginalRootProps['onOpenChange'];
		/**
		 * Whether the popover shows. With `open` the popover is controlled: it never opens or closes
		 * itself. For a popup whose visibility the application derives, such as one that follows a
		 * field.
		 *
		 * @note Needs `anchor` and `onClose`. Never together with `trigger`, `handle` or
		 * `onOpenChange`: each of them is another owner of the same state.
		 */
		open?: boolean;
		/**
		 * Called when the user asks to close: `Esc` anywhere on the page (`escape-key`), a press
		 * outside (`outside-press`), or the focus leaving the popup (`focus-out`). The popover stays
		 * open until you set `open` to `false`. To keep it open for one reason, ignore that reason.
		 *
		 * @note Not called for a press or a focus move inside `anchor`, which is part of the popover.
		 *
		 * @note Moving the focus from the anchor to the rest of the page is not reported, since the
		 * popup never had it. Read that from the `onBlur` of the field.
		 */
		onClose?: (reason: PopoverCloseReasonType) => void;
		/**
		 * Which side of the anchor the popup opens against. May change on its own to avoid the
		 * edges of the viewport.
		 *
		 * @note Required. Placement is never incidental, as on Dropdown.
		 */
		side: PopoverSideType;
		/**
		 * How the popup is aligned along the side it opens against.
		 *
		 * @note Required, for the same reason as `side`.
		 */
		align: NonNullable<OriginalPositionerProps['align']>;
		/**
		 * What the popup positions against when it is not the trigger: another element or a ref,
		 * such as the input row of a typeahead.
		 *
		 * @note Required with `open`.
		 *
		 * @default the trigger
		 */
		anchor?: PopoverAnchorType;
		/**
		 * The element the popup is portalled into.
		 *
		 * @note Inside a `Dialog` or `Drawer` the default is an element in its panel, where the
		 * focus trap of the modal lets the keyboard reach the content. Anywhere else the popup
		 * goes to the body and stacks just above the layer its trigger sits in.
		 *
		 * @default document.body
		 */
		container?: OriginalPortalProps['container'];
		/**
		 * Where focus goes when the popover opens: the first tabbable element of the content, or
		 * the popup itself when a touch opened it. `false` leaves focus on the trigger, for a
		 * typeahead that must not steal the caret. A ref pins it to one element.
		 */
		initialFocus?: OriginalPopupProps['initialFocus'];
		/**
		 * Where focus returns when the popover closes.
		 *
		 * @default the trigger
		 */
		finalFocus?: OriginalPopupProps['finalFocus'];
		/**
		 * The popup width, written as `--popover-internal-inline-size`.
		 *
		 * @note So it composes with the tokens. A number is written as `px`.
		 *
		 * @default 'fit-content'
		 */
		width?: number | string;
		/**
		 * How wide the popup may get, written as `--popover-internal-max-inline-size`.
		 *
		 * @default '25rem'
		 */
		maxWidth?: number | string;
		/**
		 * How tall the popup may get, written as `--popover-internal-max-block-size`. Past it, the
		 * content scrolls; its own layout decides what stays pinned.
		 *
		 * @default the room the viewport leaves (Base UI's available height)
		 */
		maxHeight?: number | string;
		/**
		 * Whether the trigger renders a native `<button>`. Base UI only sees the element the child
		 * renders after it mounts, so the popover has to be told up front.
		 *
		 * With `true`, Base UI leaves the element to the browser, which already gives a `<button>`
		 * its role, focus and `Enter` and `Space` activation. With `false`, Base UI adds those
		 * itself: `role="button"`, `tabIndex` and the key handlers.
		 *
		 * @note Required with a `trigger`, and rejected without one. The value has to match the
		 * trigger, and a default of `true` is silently wrong for anything that is not a button.
		 * Base UI logs an error on a mismatch. A popover shown from a handle alone has no trigger
		 * to describe, so the prop is never read there.
		 */
		nativeButton?: boolean;
		/**
		 * Forwarded to the trigger as `data-testid`. The popup is `` `${testId}-popup` ``.
		 */
		testId?: string;
		/**
		 * Any `data-*` prop is accepted and forwarded to the popup, alongside `aria-*`.
		 */
		[key: `data-${string}`]: unknown;
	};

interface APreviewOpensOnHoverAlready {
	'`preview` already opens on hover and on the keyboard focus, so it takes no `openOnHover`': never;
}

/**
 * Extra constraints layered on top of {@link PopoverTriggerProps} at the call site.
 */
export type ValidatePopoverTriggerProps<T> = ([Extract<keyof T, 'delay' | 'closeDelay'>] extends [
	never,
]
	? unknown
	: [Extract<keyof T, 'openOnHover' | 'preview'>] extends [never]
		? AHoverDelayNeedsAHoverPopover
		: unknown) &
	([Extract<keyof T, 'preview'>] extends [never]
		? unknown
		: [Extract<keyof T, 'openOnHover'>] extends [never]
			? unknown
			: APreviewOpensOnHoverAlready);

export type PopoverTriggerProps<Payload = unknown> = {
	/**
	 * The handle of the `Popover` this trigger opens, from `usePopoverHandle()`. Every trigger of
	 * one handle opens the same popup, which moves to the trigger and swaps its content.
	 */
	handle: PopoverHandle<Payload>;
	/**
	 * What the popover's `children` function receives while this trigger has it open.
	 */
	payload?: Payload;
	/**
	 * The trigger. Rendered as the element you pass, with the trigger's props merged into it, so
	 * the element keeps its own ref, link and click.
	 *
	 * @note Its `id` is the id `handle.openTrigger(id)` opens it by. Without one, the trigger
	 * generates one.
	 *
	 * @note A component of your own has to pass the props and the ref it is given on to its
	 * element. One that drops them leaves the trigger with no listeners, and it never opens.
	 */
	children: ReactElement;
	/**
	 * Whether `children` renders a native `<button>`. Base UI only sees the element after it
	 * mounts, so the trigger has to be told up front.
	 *
	 * @note Required. With `false`, a trigger that is not a `preview` gets `role="button"`, a
	 * `tabIndex` and the key handlers.
	 */
	nativeButton: boolean;
	/**
	 * Makes the trigger open a card about its element instead of a dialog: on hover, and while
	 * the keyboard focus is on it, never on a press.
	 *
	 * The element keeps its role, its `tabindex` and its click, and gets no `aria-haspopup`,
	 * `aria-expanded` or `aria-controls`. The popup it opens has no role and no name, and takes no
	 * focus. A press on it closes a popup another trigger opened, through the popover's
	 * `onOpenChange`, which can cancel it as it can a press outside.
	 *
	 * The keyboard focus opens it on the element, or on anything focusable inside it, such as the
	 * link of a row. `Tab` from there goes into the card when the card holds something focusable,
	 * and on to the next element otherwise.
	 *
	 * @note Screen readers do not announce the card, and a touch screen has no hover to open it, so
	 * it adds to what the element says and never replaces it.
	 *
	 * @default false
	 */
	preview?: boolean;
	/**
	 * Also opens the popover while the pointer rests on the trigger, which still opens it on a
	 * press.
	 *
	 * @note Not with `preview`, which already opens on hover.
	 *
	 * @default false
	 */
	openOnHover?: boolean;
	/**
	 * Milliseconds the pointer, or the keyboard focus of a `preview`, rests on the trigger before
	 * the popover opens.
	 *
	 * @note Only with `openOnHover` or `preview`.
	 *
	 * @default 300
	 */
	delay?: number;
	/**
	 * Milliseconds after the pointer leaves before the popover closes: the time the pointer has to
	 * cross the gap onto the popup, or onto the next trigger.
	 *
	 * @note Only with `openOnHover` or `preview`.
	 *
	 * @default 0
	 */
	closeDelay?: number;
};
