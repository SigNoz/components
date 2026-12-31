import type { BaseUIEvent } from '@base-ui/react/types';
import { Ellipsis } from '@signozhq/icons';
import type { MouseEvent, ReactElement } from 'react';
import { Dropdown } from '../../dropdown/dropdown.js';
import {
	hasTooltipContent,
	type TooltipContentStackEntry,
} from '../../tooltip/tooltip-content-stack-context.js';
import type {
	ButtonGroupJoinType,
	ButtonGroupPositionType,
	ButtonGroupResolvedItem,
	ButtonGroupState,
} from '../types.js';
import { toMenuRow } from '../utils.js';
import { ButtonGroupMember } from './button-group-member.js';

/**
 * @access private
 */
export type ButtonGroupOverflowProps = {
	collapsed: ButtonGroupResolvedItem[];
	group: ButtonGroupState;
	/**
	 * Presses the hidden button of the member at `index` of `collapsed`.
	 */
	onPressCollapsed: (index: number) => void;
	position: ButtonGroupPositionType;
	/**
	 * How the ellipsis meets the last visible member, `undefined` when nothing is visible.
	 */
	joinStart: ButtonGroupJoinType | undefined;
	/**
	 * How the ellipsis meets the suffix, `undefined` without one.
	 */
	joinEnd: ButtonGroupJoinType | undefined;
};

/**
 * The ellipsis member and the menu it opens, listing exactly the members that did not fit.
 *
 * @access private
 */
export function ButtonGroupOverflow({
	collapsed,
	group,
	onPressCollapsed,
	position,
	joinStart,
	joinEnd,
}: ButtonGroupOverflowProps): ReactElement {
	const tooltipEntries: TooltipContentStackEntry[] =
		group.loading && hasTooltipContent(group.loadingTooltip)
			? [{ id: 'group-loading-tooltip', content: group.loadingTooltip }]
			: [];

	// The menu owns its trigger's disabled state and tooltip. While loading, the member already
	// says why, so the menu is only blocked. `false` rather than `undefined` keeps the menu's
	// tooltip trigger mounted, so the ellipsis keeps focus when `loading` toggles.
	const menuDisabled = group.disabled || group.loading;
	const menuDisabledTooltip =
		group.loading && group.disabledTooltip != null ? false : group.disabledTooltip;

	function pressMember(event: MouseEvent, index: number): void {
		// Base UI focuses the row once this handler returns. That would take the focus back from the
		// field the browser moved it to for failing validation, and its message down with it.
		(event as BaseUIEvent<MouseEvent>).preventBaseUIHandler();
		onPressCollapsed(index);
	}

	return (
		<Dropdown
			nativeButton
			side="bottom"
			align="end"
			items={collapsed.map((member, index) =>
				toMenuRow(member, (event) => pressMember(event, index)),
			)}
			disabled={menuDisabled}
			disabledTooltip={menuDisabledTooltip}
			{...(group.testId === undefined ? {} : { testId: `${group.testId}-overflow` })}
		>
			<ButtonGroupMember
				icon
				aria-label={`Show ${collapsed.length} more ${collapsed.length === 1 ? 'option' : 'options'}`}
				data-overflow="true"
				look={group.look}
				size={group.size}
				position={position}
				joinStart={joinStart}
				joinEnd={joinEnd}
				textOverflow={group.textOverflow}
				disabled={group.loading}
				loading={group.loading}
				tooltipEntries={tooltipEntries}
			>
				<Ellipsis />
			</ButtonGroupMember>
		</Dropdown>
	);
}
