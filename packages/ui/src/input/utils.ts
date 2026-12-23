import type { CSSProperties, ReactNode } from 'react';
import { hasTooltipContent } from '../tooltip/tooltip-content-stack-context.js';

/**
 * A props rest split between the two elements: `data-*` for the frame, everything else (the native
 * attributes and the remaining `aria-*`) for the control.
 *
 * @access private
 */
export function splitAttributes(props: Record<string, unknown>): {
	control: Record<string, unknown>;
	data: Record<string, unknown>;
} {
	const control: Record<string, unknown> = {};
	const data: Record<string, unknown> = {};

	for (const [key, value] of Object.entries(props)) {
		if (key.startsWith('data-')) {
			data[key] = value;
		} else {
			control[key] = value;
		}
	}

	return { control, data };
}

/**
 * The reason tooltip of a locked control: the read-only reason while `readOnly`, the disabled one
 * while `disabled`, and whether an anchor should mount at all. The anchor mounts from the props,
 * not from whether there is a reason right now, so the control never remounts and keeps its focus
 * when a reason appears.
 *
 * @access private
 */
export function getReasonTooltip({
	disabled,
	disabledTooltip,
	readOnly,
	readOnlyTooltip,
}: {
	disabled: boolean;
	disabledTooltip: ReactNode;
	readOnly: boolean;
	readOnlyTooltip: ReactNode;
}): { reason: ReactNode; hasReasonAnchor: boolean } {
	const hasReadOnlyTooltip = readOnly && hasTooltipContent(readOnlyTooltip);
	const hasDisabledTooltip = disabled && !readOnly && hasTooltipContent(disabledTooltip);

	return {
		reason: hasReadOnlyTooltip ? readOnlyTooltip : hasDisabledTooltip ? disabledTooltip : null,
		hasReasonAnchor: disabledTooltip != null || readOnlyTooltip != null,
	};
}

// What browsers draw for a `<textarea>` with a missing or invalid `rows` attribute.
const NATIVE_ROWS = 2;

/**
 * The limits of a text area that grows with its content, in lines, for the stylesheet to turn into
 * lengths. `undefined` when `maxRows` is missing or not a number of rows, and the field keeps its
 * fixed height.
 *
 * @access private
 */
export function getAutoGrowStyle({
	rows,
	maxRows,
}: {
	rows: number | undefined;
	maxRows: number | undefined;
}): CSSProperties | undefined {
	if (maxRows === undefined || !(maxRows > 0)) {
		return undefined;
	}

	return {
		// The browser writes a dragged height inline, where it would stop the growth. React sets this
		// once, when the style first appears, so a height dragged later on is kept.
		height: 'auto',
		// The attribute is an integer, so the browser draws `rows={2.5}` as 2.
		'--input-internal-rows':
			rows !== undefined && Number.isFinite(rows) && rows >= 1 ? Math.floor(rows) : NATIVE_ROWS,
		'--input-internal-max-rows': maxRows,
	} as CSSProperties;
}
