import { type ReactNode, useEffect, useRef } from 'react';
import { partTestId } from '../../lib/utils.js';
import styles from '../combobox.module.scss';
import { selectedValueLabel, selectedValueText } from '../labels.js';
import type { ComboboxOptionItemType } from '../types.js';
import { type ChipSelection, isChipSelected } from '../use-chip-selection.js';
import { valuesWithChip } from '../utils.js';
import { ComboboxChip } from './combobox-chip.js';
import { ComboboxChipOverflow } from './combobox-chip-overflow.js';

/**
 * @access private
 */
export type ComboboxChipsProps = {
	values: readonly string[];
	selection: ChipSelection;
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
 * Neither a chip nor its remove button is a focus stop, so the trigger stays the only one. The keys
 * act on the trigger, and `selection` says which chips to draw as active or selected.
 *
 * A value whose row is `removeDisabled` is locked: its chip has no remove button and shows the
 * row's `removeDisabledTooltip` instead.
 *
 * @access private
 */
export function ComboboxChips({
	values,
	selection,
	maxDisplayed,
	options,
	removable,
	triggerHasReason,
	onRemove,
	comboboxTestId,
}: ComboboxChipsProps): ReactNode {
	const shown = valuesWithChip(values, maxDisplayed);
	const hidden = values.slice(shown.length);
	const chipsRef = useRef<HTMLSpanElement>(null);
	const activeValue = selection.active === null ? undefined : shown[selection.active];

	// The focus stays on the trigger, so the browser does not follow the active chip on its own.
	useEffect(() => {
		if (activeValue !== undefined) {
			const chip = chipsRef.current?.querySelector('[data-active]');
			// jsdom has no `scrollIntoView`.
			chip?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
		}
	}, [activeValue]);

	return (
		<span
			ref={chipsRef}
			data-slot="combobox-chips"
			data-single-line={maxDisplayed === 1 || undefined}
			className={styles['combobox__chips']}
		>
			{shown.map((value, index) => {
				const option = options.get(value);

				return (
					<ComboboxChip
						key={value}
						value={value}
						label={selectedValueLabel(value, options)}
						text={selectedValueText(value, options)}
						active={selection.active === index}
						selected={isChipSelected(selection, index)}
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
						text: selectedValueText(value, options),
					}))}
					isInert={!removable}
					selected={selection.all}
					triggerHasReason={triggerHasReason}
					testId={partTestId(comboboxTestId, 'chip-overflow')}
				/>
			)}
		</span>
	);
}
