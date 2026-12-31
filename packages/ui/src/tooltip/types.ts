import type * as React from 'react';
import type { TooltipPositionerProps } from './subcomponents/tooltip-positioner.js';
import type { TooltipContainer } from './tooltip-config-context.js';

type OriginalPositionerProps = TooltipPositionerProps;

export interface TooltipProps {
	/**
	 * The content of the tooltip. No tooltip is rendered while it is empty, and the
	 * trigger stays the element it already was.
	 */
	title: React.ReactNode;
	/**
	 * The trigger element.
	 */
	children: React.ReactNode;
	/**
	 * Which side of the trigger the tooltip opens against. May change on its own to
	 * avoid the edges of the viewport.
	 *
	 * @default 'top'
	 */
	side?: OriginalPositionerProps['side'];
	/**
	 * The distance in pixels between the tooltip and the trigger.
	 *
	 * @default 4
	 */
	sideOffset?: OriginalPositionerProps['sideOffset'];
	/**
	 * How the tooltip is aligned along the side it opens against.
	 *
	 * @default 'center'
	 */
	align?: OriginalPositionerProps['align'];
	/**
	 * An offset in pixels from the `start` or `end` alignment.
	 *
	 * @default 0
	 */
	alignOffset?: OriginalPositionerProps['alignOffset'];
	/**
	 * The element the tooltip is portalled into. Defaults to the one the surrounding
	 * `TooltipProvider` was given, and to `document.body` without one. Pass the
	 * dialog or drawer element to keep the tooltip inside it.
	 */
	container?: TooltipContainer;
	/**
	 * Id of the tooltip content. One is generated when it is left out.
	 */
	id?: string;
	/**
	 * Alias for `data-testid`, set on the tooltip content.
	 */
	testId?: string;
	/**
	 * Any `data-*` attribute is forwarded to the tooltip content, the only element this
	 * component renders of its own. A stacked tooltip has no content, so its `data-*` land
	 * on the trigger it clones.
	 *
	 * On the content, `data-slot` and `data-tone` are reserved and a value passed here is dropped.
	 */
	[dataAttribute: `data-${string}`]: unknown;
}

/**
 * The look a `TooltipTone` gives the popup it sits in. `danger` is for a reason that blocks the
 * action, such as a missing permission.
 */
export type TooltipToneType = 'danger';

export interface TooltipToneProps {
	/**
	 * The look of the popup that holds this content. One `TooltipTone` anywhere in the popup sets it
	 * for the whole popup, every entry of a stacked one included.
	 */
	tone: TooltipToneType;
	/**
	 * The content to show in the tooltip. It renders as it would without the wrapper.
	 */
	children: React.ReactNode;
}
