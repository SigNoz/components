import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Check, Plus } from '@signozhq/icons';
import { type MouseEvent, type ReactNode, useMemo, useRef } from 'react';
import { useIsLabelTruncated } from '../../lib/useIsLabelTruncated.js';
import { hasRenderableContent, partTestId } from '../../lib/utils.js';
import { TooltipAnchor } from '../../tooltip/subcomponents/tooltip-anchor.js';
import { TooltipStack } from '../../tooltip/subcomponents/tooltip-stack.js';
import {
	hasTooltipContent,
	type TooltipContentStackEntry,
} from '../../tooltip/tooltip-content-stack-context.js';
import { COMBOBOX_EMPTY_LABEL } from '../constants.js';
import styles from '../combobox.module.scss';
import type { ComboboxAllItemType } from '../types.js';
import type { ComboboxOptionEntry } from '../utils.js';
import { ComboboxRowHighlight } from './combobox-row-highlight.js';

/**
 * @access private
 */
export type ComboboxRowProps = {
	entry: ComboboxOptionEntry;
	comboboxTestId: string | undefined;
	multiple: boolean;
	/**
	 * Draws the checkbox before the label. The row's `prefix` then takes the end, unless a `suffix`
	 * holds it. Only true with `multiple`.
	 */
	checkboxAtStart: boolean;
	createLabel: ((query: string) => ReactNode) | undefined;
	allItem: ComboboxAllItemType | undefined;
	/**
	 * Called for an `Alt` press on a selected row that cannot be removed, with `allowOnly`.
	 */
	onLockedOnlyPress: ((value: string) => void) | undefined;
	/**
	 * The `value` of the row that takes the highlight as soon as it is in the list.
	 */
	rowToHighlight: string | null;
	onRowHighlighted: () => void;
	/**
	 * The row's position among the rows the user can pick. Without it Base UI reads it off the DOM,
	 * and learns of a reorder only after the commit.
	 */
	index: number | undefined;
	/**
	 * How many rows the user can pick in the whole list, for the virtual list, where most of them
	 * are not mounted.
	 */
	setSize?: number;
};

type RowContent = {
	label: ReactNode;
	prefix: ReactNode;
	suffix: ReactNode;
	testId: string | undefined;
	disabled: boolean;
	disabledTooltip: ReactNode;
	selectable: boolean;
};

function describeRow(
	entry: ComboboxOptionEntry,
	comboboxTestId: string | undefined,
	createLabel: ((query: string) => ReactNode) | undefined,
	allItem: ComboboxAllItemType | undefined,
): RowContent {
	switch (entry.kind) {
		case 'item': {
			// A selected row is locked by what removing it needs, an unselected one by what picking
			// it needs: its own `disabled`, or room the locked value of a single combobox holds.
			// Under the "all" row a `disabled` row is ticked without having been picked, and unticking it
			// would leave a row nobody can tick again.
			const isPickDisabled = entry.item.disabled === true;
			const isRemoveDisabled = entry.item.removeDisabled === true;

			return {
				label: entry.item.label,
				prefix: entry.item.prefix,
				suffix: entry.item.suffix,
				testId: entry.item.testId ?? partTestId(comboboxTestId, `item-${entry.item.value}`),
				disabled: entry.selected
					? isRemoveDisabled || (entry.coveredByAll && isPickDisabled)
					: isPickDisabled || entry.lockedBy !== undefined,
				disabledTooltip:
					entry.selected && (isRemoveDisabled || !entry.coveredByAll)
						? entry.item.removeDisabledTooltip
						: isPickDisabled
							? entry.item.disabledTooltip
							: entry.lockedBy?.removeDisabledTooltip,
				selectable: true,
			};
		}
		case 'all':
			return {
				label: allItem?.label,
				prefix: undefined,
				suffix: undefined,
				testId: allItem?.testId ?? partTestId(comboboxTestId, 'all'),
				disabled: false,
				disabledTooltip: undefined,
				selectable: true,
			};
		case 'hint':
			return {
				label: entry.item.label,
				prefix: entry.item.prefix,
				suffix: undefined,
				testId: entry.item.testId ?? partTestId(comboboxTestId, `hint-${entry.item.value}`),
				disabled: false,
				disabledTooltip: undefined,
				selectable: false,
			};
		case 'create':
			return {
				label: createLabel ? createLabel(entry.query) : `Create "${entry.query}"`,
				prefix: <Plus />,
				suffix: undefined,
				testId: partTestId(comboboxTestId, 'create'),
				disabled: entry.lockedBy !== undefined,
				disabledTooltip: entry.lockedBy?.removeDisabledTooltip,
				selectable: false,
			};
		case 'remembered':
			return {
				label: entry.item.label,
				prefix: entry.item.prefix,
				suffix: entry.item.suffix,
				testId: entry.item.testId ?? partTestId(comboboxTestId, `item-${entry.item.value}`),
				disabled: (entry.selected ? entry.item.removeDisabled : entry.item.disabled) === true,
				disabledTooltip: entry.selected
					? entry.item.removeDisabledTooltip
					: entry.item.disabledTooltip,
				selectable: true,
			};
		case 'custom':
			return {
				label: entry.value,
				prefix: undefined,
				suffix: undefined,
				testId: partTestId(comboboxTestId, `custom-${entry.value}`),
				disabled: false,
				disabledTooltip: undefined,
				selectable: true,
			};
	}
}

/**
 * One row the user can pick: an `item`, the "all" row, a hint, the create row, a remembered row or
 * a custom value.
 *
 * @access private
 */
export function ComboboxRow({
	entry,
	comboboxTestId,
	multiple,
	checkboxAtStart,
	createLabel,
	allItem,
	onLockedOnlyPress,
	rowToHighlight,
	onRowHighlighted,
	index,
	setSize,
}: ComboboxRowProps): ReactNode {
	const rowRef = useRef<HTMLDivElement>(null);
	const row = describeRow(entry, comboboxTestId, createLabel, allItem);
	const isLocked =
		(entry.kind === 'remembered' || entry.kind === 'item') &&
		entry.selected &&
		entry.item.removeDisabled === true;
	const isLabelEmpty = !hasRenderableContent(row.label);
	const label = isLabelEmpty ? COMBOBOX_EMPTY_LABEL : row.label;
	const [isLabelTruncated, labelRef] = useIsLabelTruncated(true);
	const hasDisabledTooltip = row.disabled && hasTooltipContent(row.disabledTooltip);

	const tooltipContent = useMemo(() => {
		const entries: TooltipContentStackEntry[] = [];

		if (hasDisabledTooltip) {
			entries.push({ id: 'disabled-tooltip', content: row.disabledTooltip });
		}

		if (isLabelTruncated) {
			entries.push({ id: 'label', content: label });
		}

		return entries.length === 0 ? null : <TooltipStack items={entries} />;
	}, [hasDisabledTooltip, row.disabledTooltip, isLabelTruncated, label]);

	const prefix =
		row.prefix === undefined ? null : (
			<span
				data-slot="combobox-item-prefix"
				data-testid={partTestId(row.testId, 'prefix')}
				className={styles['combobox__item-affix']}
			>
				{row.prefix}
			</span>
		);
	const suffix =
		row.suffix === undefined ? null : (
			<span
				data-slot="combobox-item-suffix"
				data-testid={partTestId(row.testId, 'suffix')}
				className={styles['combobox__item-affix']}
			>
				{row.suffix}
			</span>
		);
	const control = row.selectable ? (
		<span
			data-slot="combobox-item-indicator"
			aria-hidden
			className={multiple ? styles['combobox__item-control'] : styles['combobox__item-indicator']}
		>
			<Check
				className={
					multiple
						? styles['combobox__item-control-check']
						: styles['combobox__item-indicator-check']
				}
			/>
		</span>
	) : null;

	return (
		<BaseCombobox.Item
			ref={rowRef}
			value={entry.value}
			index={index}
			disabled={row.disabled}
			aria-setsize={setSize}
			aria-posinset={setSize === undefined || index === undefined ? undefined : index + 1}
			data-slot="combobox-item"
			data-kind={entry.kind}
			aria-disabled={row.disabled || undefined}
			className={styles['combobox__item']}
			// Base UI knows only the value of the "all" row. Handed every value it covers, it would
			// render a hidden input for each.
			{...(entry.kind === 'item' &&
				entry.coveredByAll && { 'aria-selected': true, 'data-selected': '' })}
			// Base UI drops the `onClick` of a disabled row, but not the capture one.
			{...(isLocked &&
				onLockedOnlyPress !== undefined && {
					onClickCapture: (event: MouseEvent<HTMLElement>) => {
						if (event.altKey) {
							onLockedOnlyPress(entry.value);
						}
					},
				})}
			// The anchor sits inside the row, never around it: around it, the id of the tooltip trigger
			// replaces the one Base UI gives the row, and the `aria-activedescendant` of the search input
			// points at nothing.
			render={(props) => (
				<>
					<TooltipAnchor content={tooltipContent} contentProps={{ side: 'left' }}>
						<div {...props} />
					</TooltipAnchor>
					{entry.value === rowToHighlight && (
						<ComboboxRowHighlight
							rowRef={rowRef}
							onMouseMove={props.onMouseMove}
							onHighlighted={onRowHighlighted}
						/>
					)}
				</>
			)}
			{...(row.testId === undefined ? {} : { 'data-testid': row.testId })}
		>
			{checkboxAtStart
				? (control ?? (
						<span
							data-slot="combobox-item-control-slot"
							className={styles['combobox__item-control-slot']}
						>
							{entry.kind === 'create' && prefix}
						</span>
					))
				: prefix}
			<span
				ref={labelRef}
				data-slot="combobox-item-label"
				data-truncated={isLabelTruncated || undefined}
				data-empty-label={isLabelEmpty || undefined}
				className={styles['combobox__item-label']}
			>
				{label}
			</span>
			{suffix}
			{checkboxAtStart ? suffix === null && entry.kind !== 'create' && prefix : control}
		</BaseCombobox.Item>
	);
}
