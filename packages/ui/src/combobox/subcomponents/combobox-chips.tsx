import type { ReactNode } from 'react';
import { toSearchText } from '../../lib/search-text.js';
import { partTestId } from '../../lib/utils.js';
import styles from '../combobox.module.scss';
import type { ComboboxOptionItemType } from '../types.js';
import { ComboboxChip } from './combobox-chip.js';
import { ComboboxChipOverflow } from './combobox-chip-overflow.js';

/**
 * @access private
 */
export type ComboboxChipsProps = {
	values: readonly string[];
	resolveLabel: (value: string) => ReactNode;
	maxDisplayed: number | undefined;
	options: ReadonlyMap<string, ComboboxOptionItemType>;
	/**
	 * False while the whole combobox is disabled or read-only.
	 */
	removable: boolean;
	/**
	 * True while the trigger shows a disabled or read-only reason. A chip then adds no tooltip of its
	 * own, and the names behind `+N` join the reason.
	 */
	triggerHasReason: boolean;
	onRemove: (value: string) => void;
	comboboxTestId: string | undefined;
};

/**
 * The selected values of a multiple combobox, as chips inside the trigger.
 *
 * A remove button is not a focus stop, so the trigger stays the only one. From the keyboard, a
 * value is removed by unticking its row in the popup.
 *
 * A value whose row is `removeDisabled` is locked: its chip has no remove button and shows the
 * row's `removeDisabledTooltip` instead.
 *
 * @access private
 */
export function ComboboxChips({
	values,
	resolveLabel,
	maxDisplayed,
	options,
	removable,
	triggerHasReason,
	onRemove,
	comboboxTestId,
}: ComboboxChipsProps): ReactNode {
	const shown = maxDisplayed === undefined ? values : values.slice(0, Math.max(0, maxDisplayed));
	const hidden = values.slice(shown.length);

	return (
		<span
			data-slot="combobox-chips"
			data-single-line={maxDisplayed === 1 || undefined}
			className={styles['combobox__chips']}
		>
			{shown.map((value) => {
				const option = options.get(value);

				return (
					<ComboboxChip
						key={value}
						value={value}
						label={resolveLabel(value)}
						locked={option?.removeDisabled === true}
						lockedTooltip={option?.removeDisabledTooltip}
						removable={removable}
						hasTooltip={!triggerHasReason}
						onRemove={onRemove}
						testId={partTestId(comboboxTestId, `chip-${value}`)}
					/>
				);
			})}
			{hidden.length > 0 && (
				<ComboboxChipOverflow
					hidden={hidden.map((value) => ({
						value,
						text: toSearchText(resolveLabel(value)) || value,
					}))}
					isInert={!removable}
					triggerHasReason={triggerHasReason}
					testId={partTestId(comboboxTestId, 'chip-overflow')}
				/>
			)}
		</span>
	);
}
