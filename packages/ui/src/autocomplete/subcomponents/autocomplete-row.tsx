import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import { type ReactNode, useId } from 'react';
import { useIsLabelTruncated } from '../../lib/useIsLabelTruncated.js';
import { hasRenderableContent, partTestId } from '../../lib/utils.js';
import { TooltipAnchor } from '../../tooltip/subcomponents/tooltip-anchor.js';
import styles from '../autocomplete.module.scss';
import { AUTOCOMPLETE_EMPTY_LABEL, AutocompleteItemKind } from '../constants.js';
import type { AutocompleteGroupChildType } from '../types.js';
import { registerAgain } from '../utils.js';

/**
 * @access private
 */
export type AutocompleteRowProps = {
	item: AutocompleteGroupChildType;
	isDroppingHighlight: boolean;
	autocompleteTestId: string | undefined;
};

/**
 * @access private
 */
export function AutocompleteRow({
	item,
	isDroppingHighlight,
	autocompleteTestId,
}: AutocompleteRowProps): ReactNode {
	const { value, prefix } = item;
	const isHint = item.type === AutocompleteItemKind.Hint;
	const suffix = isHint ? undefined : item.suffix;
	const testId =
		item.testId ?? partTestId(autocompleteTestId, `${isHint ? 'hint' : 'item'}-${value}`);
	const isLabelEmpty = !hasRenderableContent(item.label);
	const label = isLabelEmpty ? AUTOCOMPLETE_EMPTY_LABEL : item.label;
	const [isLabelTruncated, labelRef] = useIsLabelTruncated(true);
	const labelId = useId();
	const suffixId = useId();

	return (
		<BaseAutocomplete.Item
			value={value}
			// Dropping the highlight empties Base UI's list of row elements, which `Enter`, the pointer
			// and the scroll to a row go through. A row signs up when its ref changes, so this changes it
			// without unmounting the row.
			ref={isDroppingHighlight ? registerAgain : undefined}
			// Base UI sets `aria-selected` only on rows that hold a selection. The highlighted row
			// carries it here, so a screen reader announces the row `Enter` picks.
			//
			// The anchor goes inside: around the row, its `id` would replace the one the field's
			// `aria-activedescendant` points at.
			render={(props, state) => (
				<TooltipAnchor content={isLabelTruncated ? label : null} contentProps={{ side: 'left' }}>
					<div {...props} aria-selected={state.highlighted} />
				</TooltipAnchor>
			)}
			aria-labelledby={labelId}
			aria-describedby={suffix === undefined ? undefined : suffixId}
			data-slot="autocomplete-item"
			data-kind={isHint ? 'hint' : undefined}
			className={styles['autocomplete__item']}
			{...(testId === undefined ? {} : { 'data-testid': testId })}
		>
			{prefix !== undefined && (
				<span
					data-slot="autocomplete-item-prefix"
					data-testid={partTestId(testId, 'prefix')}
					className={styles['autocomplete__item-affix']}
				>
					{prefix}
				</span>
			)}
			<span
				ref={labelRef}
				id={labelId}
				data-slot="autocomplete-item-label"
				data-truncated={isLabelTruncated || undefined}
				data-empty-label={isLabelEmpty || undefined}
				className={styles['autocomplete__item-label']}
			>
				{label}
			</span>
			{suffix !== undefined && (
				<span
					id={suffixId}
					data-slot="autocomplete-item-suffix"
					data-testid={partTestId(testId, 'suffix')}
					className={styles['autocomplete__item-affix']}
				>
					{suffix}
				</span>
			)}
		</BaseAutocomplete.Item>
	);
}
