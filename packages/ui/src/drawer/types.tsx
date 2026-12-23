import type { Drawer } from '@base-ui/react/drawer';
import type { AriaAttributes, ComponentProps, ReactElement, ReactNode } from 'react';
import type { BreadcrumbEllipsisOptions } from '../breadcrumb/types.js';
import type { DialogHandle } from '../dialog/dialog-handle.js';
import type {
	CloseHandlerRule,
	NoHandle,
	OnOpenChangeRule,
	RuleFor,
	ValidateOpenOrHandle,
} from '../dialog/types.js';

type OriginalPortalProps = Drawer.Portal.Props;
type OriginalPopupProps = Drawer.Popup.Props;

/**
 * What the drawer is for, which sets how it treats the page behind it.
 *
 * `inspector` shows one record to read. The page stays usable: no backdrop, no focus trap, no
 * scroll lock, and a press outside does not close it. It has no footer and no description.
 *
 * `task` is one job to finish, such as a create or an edit form, or a picker. It is modal, with a
 * backdrop, and takes the footer.
 */
export type DrawerTypeType = 'inspector' | 'task';

/**
 * The width of a `Drawer` panel. Each name is a max width, so on a narrow screen the panel shrinks
 * before it overflows: `narrow` 384px, `base` 512px, `wide` 672px, `extra-wide` 820px, `entity`
 * 880px.
 */
export type DrawerWidthType = 'narrow' | 'base' | 'wide' | 'extra-wide' | 'entity';

/**
 * Where the close button of a `Drawer` sits in its header: `end`, last, after `headerSuffix`, or
 * `start`, first, before `headerPrefix` and the title.
 */
export type DrawerClosePositionType = 'start' | 'end';

/**
 * The space the fixed chrome of the page takes at the edges of the window.
 */
export type DrawerPageInsetType = {
	/**
	 * The space at the top edge of the window, such as a header. A number is written as `px`, a
	 * string is a CSS length.
	 */
	top?: number | string;
	/**
	 * The space at the bottom edge of the window, such as a status strip, as `top`.
	 */
	bottom?: number | string;
};

export type DrawerProviderProps = {
	/**
	 * The `pageInset` of every drawer below that sets none of its own.
	 *
	 * @note A drawer in a `container`, its own or the one of the dialog it opens from, does not take
	 * it: the container shows only part of the document, where the chrome of the page may not be.
	 */
	pageInset?: DrawerPageInsetType;
	/**
	 * Keeps the `pageInset` of this provider from the `task` drawers below. The backdrop of a `task`
	 * covers the chrome of the page, so its panel can reach the edge of the window with its usual gap.
	 *
	 * @note A `pageInset` set on the `task` itself still applies.
	 *
	 * @note A nested drawer follows the outermost one, whatever its own `type`: a `task` in an
	 * `inspector` keeps the inset, and an `inspector` in a `task` has none.
	 *
	 * @default false
	 */
	disablePageInsetOnTask?: boolean;
	/**
	 * The tree holding the drawers.
	 */
	children?: ReactNode;
};

/**
 * How the drawers opened inside a `Drawer` render.
 *
 * `breadcrumb` drills down: the nested drawer opens in place, at the same width, and a trail of
 * crumbs under its header leads back. Every drawer of the trail is one crumb.
 *
 * `overlay` opens the nested drawer over this one, 20% narrower so this one stays in sight. Under a
 * nested `task` this one takes no input until it closes; under a nested `inspector` it stays usable.
 */
export type DrawerStackType = 'overlay' | 'breadcrumb';

/**
 * What a drawer shows as its crumb in a breadcrumb trail.
 */
export type DrawerCrumbType = {
	/**
	 * The label of the crumb, such as the short name of the record.
	 *
	 * @note A blank label, such as `''`, falls back to the `title` of the drawer too, and a blank
	 * `title` to `<No title>`.
	 *
	 * @default the `title` of the drawer
	 */
	title?: ReactNode;
	/**
	 * Rendered before the label: the icon of the kind of record, such as a pod or a trace.
	 */
	icon?: ReactNode;
	/**
	 * A card shown while the pointer rests on the crumb, or while the crumb has keyboard focus, such
	 * as the full name, the kind and the key facts of the record. The card closes shortly after the
	 * pointer leaves, and stays open while the pointer is on it.
	 *
	 * @note The crumb of the drawer on top shows no card: its record is on screen.
	 */
	preview?: ReactNode;
	/**
	 * Makes the crumb a link to this drawer's record, such as a URL that reopens the trail up to
	 * it, so the crumb can open in a new tab. A plain click still steps back in the trail and does
	 * not follow the link. A click with `Ctrl`, `Cmd`, `Shift` or `Alt`, a middle click and the
	 * context menu are left to the browser, and close no drawer.
	 *
	 * @note The crumb of the drawer on top is never a link.
	 */
	href?: string;
	/**
	 * Where the link of the crumb opens, as on an `<a>`.
	 */
	target?: string;
	/**
	 * The element that renders the link of the crumb, such as the `Link` of the router. A plain
	 * click cancels its navigation, the same as it does for `href`, so its own click handler sees
	 * `event.defaultPrevented`.
	 *
	 * @note Leave it without children: the label is the crumb's title.
	 */
	render?: ReactElement;
};

/**
 * One earlier step of the trail a drawer shows with its `trail` prop: a crumb with a label of its
 * own, since there is no drawer for its title to default to.
 */
export type DrawerTrailStepType = Omit<DrawerCrumbType, 'title'> & {
	/**
	 * The label of the crumb, such as the short name of the record.
	 */
	title: ReactNode;
};

/**
 * Why a drawer with a `trail` asks to show an earlier step: a plain click on its crumb, or `Esc`,
 * which steps back to the last one.
 */
export type DrawerTrailSelectReasonType = 'crumb-press' | 'escape-key';

/**
 * Why a `Drawer` asks to close: `Esc`, a press on the backdrop of a `task`, the close button, a
 * swipe towards the edge on a touch screen, a press on an earlier crumb of a breadcrumb trail, or
 * the drawer it is nested in closing from the app.
 */
export type DrawerCloseReasonType =
	| 'escape-key'
	| 'outside-press'
	| 'close-press'
	| 'swipe'
	| 'crumb-press'
	| 'parent-close';

/**
 * The second argument of a drawer's `onClose`, in the style of the `eventDetails` of Base UI.
 */
export type DrawerCloseDetailsType = {
	/**
	 * Refuses the close, such as a form with unsaved edits that asks first. The drawer stays open, so
	 * do not set its `open` to `false`, and the drawers under it, and the rest of a breadcrumb trail,
	 * stay open too. Call it before `onClose` returns, or, when `onClose` returns a promise, before
	 * the promise settles: a call after that does nothing.
	 *
	 * @note It does nothing for `parent-close`. The drawer below is closing, so this one unmounts
	 * with it.
	 */
	cancel: () => void;
};

/**
 * Opens a `Drawer` from application state, and closes it from inside its content. Create one with
 * `useDrawerHandle()`.
 *
 * `open(payload)` shows the drawer and renders `payload` through its `children`, and calling it
 * again while open swaps the payload in place. `close()` dismisses it, and `isOpen` reads whether
 * it is shown.
 */
export type DrawerHandleType<Payload = void> = DialogHandle<Payload>;

interface TheTestIdPropIsCalledTestId {
	'`data-testid` is written as the `testId` prop, which lands on the panel and names every part': never;
}

interface ADrawerNeedsOpenOrAHandle {
	'a drawer is shown by `open` or by `handle.open(...)`: pass one of them': never;
}

interface OpenOrAHandleNotBoth {
	'`open` and `handle` both say whether the drawer is shown: pass one of them': never;
}

interface PayloadChildrenNeedAHandle {
	'`children` as a function receives the payload of `handle.open(payload)`: pass a `handle` from `useDrawerHandle()`': never;
}

interface TheDrawerIsAlwaysControlled {
	'a drawer has no trigger and no uncontrolled mode: pass `open`, or a `handle` from `useDrawerHandle()`': never;
}

interface OnOpenChangeIsOnClose {
	'a drawer only ever asks to close: use `onClose(reason, details)`, and call `details.cancel()` for a reason to keep it open': never;
}

interface AHandleReportsTheClose {
	'with a `handle`, the handle reports the close: pass `onOpenChange` to `useDrawerHandle(onOpenChange)`, not to the drawer': never;
}

interface TheTypeSetsTheBackdrop {
	'`type` sets the backdrop: a `task` is modal behind one, an `inspector` has none and leaves the page usable': never;
}

interface TheDrawerOwnsItsLayer {
	'a drawer stacks above the layer it opens from on its own: drop `zIndex`': never;
}

interface GetContainerIsContainer {
	'`getContainer` is called `container`, and takes the element, not a function': never;
}

interface AnInspectorHasNoFooter {
	'an `inspector` has no footer: a footer means a job to submit, which is `type="task"`': never;
}

interface AnInspectorHasNoDescription {
	'an `inspector` has no `description`: the title names the record, and its facts go in the body': never;
}

interface AHandleClosesTheDrawer {
	'with a `handle`, the drawer closes itself and the handle reports it: drop `onClose`, and read the close from `useDrawerHandle(onOpenChange)`': never;
}

interface AControlledDrawerNeedsOnClose {
	'with `open`, only you close the drawer: pass `onClose` and set `open` to `false` in it': never;
}

interface SubTitleIsDescription {
	'`subTitle` is called `description`: one line of guidance under the title of a `task`': never;
}

interface FooterIsFooterSuffix {
	'`footer` is called `footerSuffix`, the pair of `footerPrefix`': never;
}

interface TheCloseButtonIsFixed {
	'a `Drawer` always renders its close button: move it to the start of the header with `closePosition="start"`': never;
}

interface OutsidePressIsAReason {
	'a press on the backdrop of a `task` calls `onClose("outside-press")`: call `details.cancel()` for that reason to keep the drawer open': never;
}

interface TheDrawerOpensFromTheRight {
	'a drawer always opens from the right edge, with one animation: drop `direction`, `placement`, `push`, `animation`, `offset` and `heightMode`': never;
}

interface EscIsAReason {
	'`Esc` calls `onClose("escape-key")`: call `details.cancel()` for that reason to keep the drawer open': never;
}

interface ExtraIsHeaderSuffix {
	'antd `extra` is called `headerSuffix`: the actions at the end of the header': never;
}

interface TheDrawerUnmountsWhenClosed {
	'a closed drawer always unmounts its content: drop `destroyOnClose` and `forceMount`': never;
}

interface PartPropsAreSlots {
	'the drawer has no part props: put content in `headerPrefix`, `titlePrefix`, `titleSuffix`, `headerSuffix`, `footerPrefix` or `footerSuffix`, and test it through `testId`': never;
}

interface ATrailNeedsOnTrailSelect {
	'a press on an earlier step of `trail` asks you to show it: pass `onTrailSelect(index, reason)` and render that step': never;
}

interface OnTrailSelectNeedsATrail {
	'`onTrailSelect` reports a press on a step of `trail`: pass the `trail`, or drop it': never;
}

/**
 * A `trail` is controlled: the drawer never changes its content itself, so the handler that does
 * is required with it, and rejected without it.
 */
type ValidateDrawerTrail<T> = [Extract<keyof T, 'trail'>] extends [never]
	? RuleFor<T, 'onTrailSelect', OnTrailSelectNeedsATrail>
	: [Extract<keyof T, 'onTrailSelect'>] extends [never]
		? ATrailNeedsOnTrailSelect
		: unknown;

/**
 * The rules of an `inspector`: no footer and no description. A `type` known only at runtime takes
 * the slots of a `task`, and the drawer drops them when it turns out to be an inspector.
 */
type ValidateDrawerType<T> = T extends { type: 'inspector' }
	? RuleFor<T, 'footerPrefix' | 'footerSuffix', AnInspectorHasNoFooter> &
			RuleFor<T, 'description', AnInspectorHasNoDescription>
	: unknown;

/**
 * The props {@link ValidateDrawerProps} rejects with a rule and that are not props of `Drawer`.
 * The signature leaves them out of the keys it pins to `never`: pinned, the compiler reports
 * `never` on the prop and drops the rule's message. `className`, `style` and `rootClassName` have
 * no rule: the drawer takes no class name or style at all, and the plain `never` on the prop says
 * enough.
 *
 * @access private
 */
export type RuledDrawerKeys =
	| 'trigger'
	| 'defaultOpen'
	| 'onOpenChange'
	| 'showOverlay'
	| 'modal'
	| 'mask'
	| 'zIndex'
	| 'getContainer'
	| 'subTitle'
	| 'footer'
	| 'showCloseButton'
	| 'closable'
	| 'closeIcon'
	| 'disableOutsideClick'
	| 'maskClosable'
	| 'keyboard'
	| 'direction'
	| 'placement'
	| 'animation'
	| 'offset'
	| 'heightMode'
	| 'push'
	| 'extra'
	| 'destroyOnClose'
	| 'forceMount'
	| 'drawerContentProps'
	| 'drawerHeaderProps'
	| 'drawerTitleProps'
	| 'drawerSubtitleProps'
	| 'drawerDescriptionProps'
	| 'drawerFooterProps'
	| 'closeButtonProps';

/**
 * Extra constraints layered on top of {@link DrawerProps} at the call site. Each rejected prop the
 * old `DrawerWrapper` or the antd `Drawer` took names its replacement.
 *
 * Resolves to `unknown` (which disappears from an intersection) while the props are valid, and to
 * a rule object when they are not.
 */
export type ValidateDrawerProps<T, Payload = NoHandle> = RuleFor<
	T,
	'data-testid',
	TheTestIdPropIsCalledTestId
> &
	ValidateOpenOrHandle<
		T,
		Payload,
		ADrawerNeedsOpenOrAHandle,
		OpenOrAHandleNotBoth,
		PayloadChildrenNeedAHandle
	> &
	ValidateDrawerType<T> &
	ValidateDrawerTrail<T> &
	RuleFor<T, 'trigger' | 'defaultOpen', TheDrawerIsAlwaysControlled> &
	OnOpenChangeRule<T, Payload, OnOpenChangeIsOnClose, AHandleReportsTheClose> &
	RuleFor<T, 'showOverlay' | 'modal' | 'mask', TheTypeSetsTheBackdrop> &
	RuleFor<T, 'zIndex', TheDrawerOwnsItsLayer> &
	RuleFor<T, 'getContainer', GetContainerIsContainer> &
	CloseHandlerRule<T, Payload, 'onClose', AControlledDrawerNeedsOnClose, AHandleClosesTheDrawer> &
	RuleFor<T, 'subTitle', SubTitleIsDescription> &
	RuleFor<T, 'footer', FooterIsFooterSuffix> &
	RuleFor<T, 'showCloseButton' | 'closable' | 'closeIcon', TheCloseButtonIsFixed> &
	RuleFor<T, 'disableOutsideClick' | 'maskClosable', OutsidePressIsAReason> &
	RuleFor<T, 'keyboard', EscIsAReason> &
	RuleFor<
		T,
		'direction' | 'placement' | 'animation' | 'offset' | 'heightMode' | 'push',
		TheDrawerOpensFromTheRight
	> &
	RuleFor<T, 'extra', ExtraIsHeaderSuffix> &
	RuleFor<T, 'destroyOnClose' | 'forceMount', TheDrawerUnmountsWhenClosed> &
	RuleFor<
		T,
		| 'drawerContentProps'
		| 'drawerHeaderProps'
		| 'drawerTitleProps'
		| 'drawerSubtitleProps'
		| 'drawerDescriptionProps'
		| 'drawerFooterProps'
		| 'closeButtonProps',
		PartPropsAreSlots
	>;

/**
 * The props of a `Drawer`. A `type="inspector"` drawer takes no `description`, `footerPrefix` or
 * `footerSuffix`, which {@link ValidateDrawerProps} enforces at the call site.
 */
export type DrawerProps<Payload = unknown> = Pick<ComponentProps<'div'>, 'id'> &
	AriaAttributes & {
		/**
		 * What the drawer is for. `inspector` shows one record to read, and the page behind stays
		 * usable: no backdrop, no focus trap, a press outside does not close it, and the arrow keys,
		 * `Home` and `End` pressed in the panel reach the shortcuts of the page. `task` is one job to
		 * finish, such as a create or an edit form, or a picker: modal, with a backdrop and the
		 * footer, and it keeps those keys in the panel, as `Dialog` does.
		 */
		type: DrawerTypeType;
		/**
		 * How a drawer declared inside this one renders when it opens.
		 *
		 * `breadcrumb` drills down: the nested drawer opens in place at this one's width, and a trail
		 * of crumbs under its header leads back. A press on a crumb closes every drawer after it with
		 * `crumb-press`. In the trail, `Esc` closes only the current drawer, a step back, while the
		 * close button, a swipe and a press on the backdrop close every drawer of the trail, the one
		 * on top first. A drawer that calls `cancel()` in its `onClose` stops the leave: the drawers
		 * under it stay open. The first drawer of the trail sets the backdrop and the focus trap of
		 * all of them.
		 *
		 * `overlay` opens the nested drawer over this one, at 80% of its width, so this one stays in
		 * sight. Under a nested `task` it takes no input until that one closes; under a nested
		 * `inspector` it stays usable, and the arrow keys reach the page. The nested drawer's `type`
		 * sets its own backdrop.
		 *
		 * @note A nested drawer takes its width from this one, so its own `width` does not apply.
		 * The trails nest: a drawer of a trail with `stack="overlay"` opens an overlay, and the
		 * overlay may start a trail of its own.
		 *
		 * @note A drawer declared in a `Dialog` or an `AlertDialog` opened from this one is not
		 * nested in it: it opens over the dialog as a drawer of its own.
		 */
		stack: DrawerStackType;
		/**
		 * The crumb of this drawer in a breadcrumb trail: a short label and the icon of the kind of
		 * record.
		 *
		 * @default the `title`, with no icon
		 */
		crumb?: DrawerCrumbType;
		/**
		 * The `...` crumb of the breadcrumb trail this drawer starts, merged over the default. It
		 * opens a popover on hover and on a press that lists the earlier steps. `render` replaces the
		 * list with your own content.
		 *
		 * @note Read on the first drawer of a trail only, the one that is not nested in a trail
		 * itself.
		 *
		 * @default { heading: 'Earlier steps', rowSuffix: step number }
		 */
		trailEllipsis?: BreadcrumbEllipsisOptions;
		/**
		 * The earlier steps of a drill-down this one drawer shows itself, root first, for content
		 * too heavy to keep mounted once per step, such as a page of charts. The drawer renders them
		 * as the breadcrumb trail under its header, its own `crumb` last, and you render only the
		 * current step as `children`: a nested drawer with `stack="breadcrumb"` keeps every earlier
		 * step mounted instead.
		 *
		 * The crumbs behave as in a nested trail. A plain click on a step calls `onTrailSelect` with
		 * its index and `crumb-press`, `Esc` calls it with the last index and `escape-key`, and a
		 * click with a modifier key follows the step's `href` in a new tab. The close button, a
		 * swipe and a press on the backdrop still call `onClose`.
		 *
		 * @note Controlled: the drawer never changes its steps or its content, so `onTrailSelect` is
		 * required with it. An empty `trail` shows no trail, and `Esc` closes the drawer.
		 */
		trail?: readonly DrawerTrailStepType[];
		/**
		 * Called when the user asks to show an earlier step of `trail`: a plain click on its crumb
		 * (`crumb-press`), or `Esc` for the last one (`escape-key`). Drop the steps after `index` and
		 * render that step.
		 *
		 * @note Required with `trail`, rejected without it. A drawer open over this one, such as an
		 * inspector declared in the step, is asked to close first with the same reason, and one that
		 * calls `cancel()` keeps the step.
		 *
		 * @note When that drawer's `onClose` returns a promise, it is called once the promise
		 * settles, and only while the step at `index` is the one pressed: the same `href`, or with
		 * no `href`, a `title` and a `render` that render the same.
		 */
		onTrailSelect?: (index: number, reason: DrawerTrailSelectReasonType) => void;
		/**
		 * Shows the drawer. With `open` the drawer is controlled: it never opens or closes itself.
		 *
		 * @note Required unless a `handle` is passed, and never passed with one.
		 */
		open?: boolean;
		/**
		 * Opens and closes the drawer from application state instead of `open`.
		 *
		 * `handle.open(payload)` shows it and renders `payload` through `children`, and calling it
		 * again while open swaps the payload in place. `handle.close()` dismisses it. A close
		 * request from the drawer itself closes it through the handle too, so `open` and `onClose`
		 * are never passed with a handle.
		 *
		 * @note Create one with `useDrawerHandle()`.
		 */
		handle?: DrawerHandleType<Payload>;
		/**
		 * The element the drawer is portalled into, for a page that shows only part of the
		 * document, such as an element in fullscreen.
		 *
		 * @note The backdrop and the panel are `position: fixed`. An ancestor with a `transform`,
		 * a `filter` or `contain` makes them fixed to that ancestor instead of the viewport.
		 *
		 * @note `null`, or a ref still empty when the drawer opens, renders nothing until the
		 * element exists.
		 *
		 * @default document.body
		 */
		container?: OriginalPortalProps['container'];
		/**
		 * Called when the user asks to close the drawer: `Esc` (`escape-key`), a press on the
		 * backdrop of a `task` (`outside-press`), the close button (`close-press`), a swipe
		 * towards the right edge on a touch screen (`swipe`), a press on an earlier crumb of a
		 * breadcrumb trail (`crumb-press`), or the drawer it is nested in closing from the app
		 * (`parent-close`). The drawer stays open until `open` becomes `false`.
		 *
		 * `details.cancel()` refuses the request, for a drawer that must stay, such as a form with
		 * unsaved edits that asks first. Without it the drawer has agreed, and you may set `open` to
		 * `false` at once or later: in a `startTransition`, such as `router.push` in Next.js, in a
		 * timer, or after an `await`.
		 *
		 * `onClose` may return a promise, for a check that takes time, such as a confirm or a save:
		 * the drawers under it wait for it, and `cancel()` counts until it settles. A promise that
		 * rejects counts as `cancel()`, and its error is reported as an uncaught error. While it
		 * waits, more requests from the user to close this drawer are ignored, and a promise that
		 * never settles keeps ignoring them until the drawer opens again. The drawers under it
		 * ignore theirs too, until they open again, even when the app closes this one meanwhile:
		 * always settle the promise. `parent-close` still reaches it, since it unmounts with the
		 * drawer below anyway, even when its own `onClose` removed that drawer, such as by going
		 * back before it awaits a save: make the handler safe to run twice. Any value with a `then`
		 * method counts as a promise, and any other value returned is ignored, such as the action
		 * `dispatch` returns.
		 *
		 * @note Required with `open`, rejected with a `handle`: a drawer on a handle closes itself on
		 * every request, with no `cancel()`, and `useDrawerHandle(onOpenChange)` reports it. A
		 * drawer that must refuse a close, such as a form with unsaved edits, uses `open`.
		 *
		 * @note To keep the drawer open for one reason, call `cancel()` for that reason, leave `open`
		 * as it is, and say why in the code. A drawer that neither cancels nor closes counts as
		 * closing, and unmounts with the drawer below without hearing of it. An `inspector` never
		 * reports `outside-press` for a press beside itself, as the page behind it stays usable.
		 * Nested in a `task`, it gets the reason the task closes for, `outside-press` included.
		 *
		 * @note In a breadcrumb trail, a drawer that calls `cancel()` stops the leave: the drawers
		 * under it stay open.
		 *
		 * @note Drawers nested in it that are open get the same request first, the one on top
		 * first, and one that calls `cancel()` keeps this one open too. One that returns a promise
		 * is waited for. While a Suspense fallback hides one, along with any question it would ask,
		 * a request to close this one, or to show an earlier step of its trail, is ignored, one
		 * that was waiting on a promise when the fallback showed included.
		 *
		 * @note A drawer nested in it whose `onClose` closes this one too in a transition, such as
		 * `router.push` in Next.js, in a timer, or after an `await` in a promise it does not return,
		 * leaves this one reading open, so this one gets its own `onClose` for the same press: make
		 * both handlers safe to run together, by setting state rather than calling `history.back()`.
		 *
		 * @note When the app closes it instead, with `open={false}` or `handle.close()`, or removes
		 * it from the tree while it is open, each drawer nested in it that is open gets
		 * `parent-close`, and a drawer on a handle closes. It unmounts with the drawer below
		 * whatever the handler does, `cancel()` does nothing, and nothing waits for a promise, so set
		 * `open` to `false` and do not ask about unsaved edits: a drawer left open is back when the drawer below opens again.
		 *
		 * @note A drawer nested in it that the app removes in the same render that closes it, such
		 * as both drawers rendered from one selection that the app clears, still gets
		 * `parent-close`, from the `onClose` it last rendered with, as it was open until then. Make
		 * that handler safe to run after the app moved on: set state, do not navigate.
		 *
		 * @note Every drawer nested in it gets `parent-close` before the page renders again. When
		 * they keep their `open` in one state object, update it with a function that changes only
		 * this drawer's flag, `setView((view) => ({ ...view, logOpen: false }))`: a copy of the
		 * object the handler rendered with puts back the flag the drawer before it cleared.
		 */
		onClose?: (reason: DrawerCloseReasonType, details: DrawerCloseDetailsType) => unknown;
		/**
		 * The name of the record or the job, and the accessible name of the panel. One line: a name
		 * longer than the header is cut with `…`, and the full text shows in a tooltip.
		 *
		 * @note An empty string renders `<No title>`, so the missing name shows in review.
		 */
		title: string;
		/**
		 * Rendered at the start of the header, before a divider: the ↑/↓ buttons of a drawer opened
		 * from a list, or the Back button of a drawer that turned from a view into an edit.
		 *
		 * @note Use `size="sm"` buttons with an `aria-label`, so they line up with the close button.
		 * While `loading`, it stays on screen but takes no input.
		 */
		headerPrefix?: ReactNode;
		/**
		 * Rendered right before the title: an icon, or the one neutral type badge of an infra entity
		 * (Host, Pod, Node).
		 *
		 * @note Not part of the accessible name: put meaning in the `title`. While `loading`, a
		 * skeleton takes its place.
		 */
		titlePrefix?: ReactNode;
		/**
		 * Rendered right after the title: the copy button of a name the user may want to paste
		 * elsewhere, such as a pod name or a trace ID.
		 *
		 * @note Not rendered while `loading`.
		 */
		titleSuffix?: ReactNode;
		/**
		 * Rendered at the end of the header, before the close button: one kind of action, such as
		 * up to two icon buttons, one text button or a time picker, and a `⋯` menu for the rest.
		 *
		 * @note Use `size="sm"` buttons. Saving and deleting belong to the footer of a `task`, not
		 * here. While `loading`, it stays on screen but takes no input.
		 */
		headerSuffix?: ReactNode;
		/**
		 * Where the close button sits: `end`, last in the header, or `start`, first, before
		 * `headerPrefix` and the title, for a page whose drawers close from the start edge. It sits
		 * there in the keyboard order too.
		 *
		 * @note A drawer of a breadcrumb trail takes the `closePosition` of the first drawer of the
		 * trail, so the button stays put while the user drills down.
		 *
		 * @default 'end'
		 */
		closePosition?: DrawerClosePositionType;
		/**
		 * The body. It is the one area that scrolls, between a header and a footer that stay put.
		 *
		 * With a `handle`, it may be a function of the payload of the latest `handle.open(...)`. It
		 * is called only while the drawer is shown.
		 */
		children: ReactNode | ((payload: Payload) => ReactNode);
		/**
		 * Where focus goes when the drawer opens. A ref pins it to one element, such as the field to
		 * fill first, and `false` leaves it where it is.
		 *
		 * @default the panel, so a screen reader reads the title. The first `Tab` goes to the header.
		 *
		 * @note Use it instead of `autoFocus` on an element in the body. React runs `autoFocus` before
		 * the drawer records where the focus was, so on close the focus falls to the page body
		 * instead of going back.
		 */
		initialFocus?: OriginalPopupProps['initialFocus'];
		/**
		 * Where focus returns when the drawer closes.
		 *
		 * @default the element that had the focus when the drawer opened
		 */
		finalFocus?: OriginalPopupProps['finalFocus'];
		/**
		 * Shows the drawer while its content is still being fetched. The title, the `titlePrefix`
		 * and the `description` show a skeleton, the `titleSuffix` is hidden, and the
		 * `headerPrefix` and `headerSuffix` take no input. The body shows `loadingContent`, and the
		 * footer slots show a skeleton. The close button and `Esc` keep working, so a slow request
		 * never traps the user.
		 *
		 * The panel gets `aria-busy="true"` and keeps `title` as its accessible name.
		 *
		 * @note `children` is not rendered, and not called with the payload, until `loading` is
		 * `false`.
		 *
		 * @default false
		 */
		loading?: boolean;
		/**
		 * What the body shows while `loading` is true, such as a skeleton shaped like the content
		 * that is about to render. Defaults to a title line and three text lines.
		 *
		 * @note Rendered only while `loading` is true.
		 */
		loadingContent?: ReactNode;
		/**
		 * The max width of the panel. Pick the nearest name, not a width that fits the content. A
		 * drawer keeps its width while its content changes.
		 *
		 * @default 'base'
		 */
		width?: DrawerWidthType;
		/**
		 * The space the fixed chrome of the page, such as a header or a bottom strip, takes at the top
		 * and the bottom edge of the window. The panel keeps its gap beyond it, so it never covers that
		 * chrome. A number is written as `px` and a string is a CSS length, so a height the page
		 * publishes needs no measuring: `var(--bottom-strip-height, 0px)`.
		 *
		 * @note The backdrop of a `task` still covers the whole window, the chrome included.
		 *
		 * @note A nested drawer takes the `pageInset` of this one, so its own does not apply.
		 *
		 * @note Defaults to the one of the `DrawerProvider` above, which can leave out the `task`
		 * drawers with `disablePageInsetOnTask`. Set here, it replaces that one at both edges, so
		 * `{ bottom: 0 }` drops its `top` too.
		 */
		pageInset?: DrawerPageInsetType;
		/**
		 * Forwarded to the panel as `data-testid`. Every part is named after it:
		 * `` `${testId}-backdrop` ``, `-header`, `-header-prefix`, `-title-prefix`, `-title`,
		 * `-title-suffix`, `-description`, `-header-suffix`, `-close`, `-trail`,
		 * `-trail-breadcrumb`, `-body`, `-footer`, `-footer-prefix`, `-footer-suffix`. While
		 * `loading`, the skeletons are `-title-prefix-skeleton`, `-title-skeleton`,
		 * `-description-skeleton` and `-body-skeleton`.
		 *
		 * The parts of the trail are named from `-trail-breadcrumb`, the way `Breadcrumb` names its
		 * parts from its own `testId`, such as `-trail-breadcrumb-item-0` for the first crumb.
		 */
		testId?: string;
		/**
		 * Any `data-*` prop is accepted and forwarded to the panel, alongside `aria-*`.
		 */
		[key: `data-${string}`]: unknown;
		/**
		 * One line of guidance under the title, when the title alone does not say what to do.
		 *
		 * @note `task` only. A node that renders nothing renders no description and no
		 * `aria-describedby`.
		 */
		description?: ReactNode;
		/**
		 * The actions, at the end of the footer: a Cancel button and one primary named by what it
		 * does, primary last. A form in the body submits through a button here with
		 * `form="<form id>"`.
		 *
		 * @note `task` only. A node that renders nothing renders no footer.
		 */
		footerSuffix?: ReactNode;
		/**
		 * Rendered at the start of the footer, apart from the `footerSuffix` actions: one destructive
		 * button, which confirms first, or one line of status such as `• 2 unsaved changes`.
		 *
		 * @note `task` only, and rendered only with a `footerSuffix` that renders something.
		 */
		footerPrefix?: ReactNode;
	};
