import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete';
import type { ReactNode } from 'react';
import { partTestId } from '../../lib/utils.js';
import styles from '../autocomplete.module.scss';
import { AutocompleteItemKind } from '../constants.js';
import type { AutocompleteItemType } from '../types.js';
import { AutocompleteRow } from './autocomplete-row.js';

/**
 * @access private
 */
export type AutocompleteRowsProps = {
	items: readonly AutocompleteItemType[];
	autocompleteTestId: string | undefined;
};

/**
 * @access private
 */
export function AutocompleteRows({ items, autocompleteTestId }: AutocompleteRowsProps): ReactNode {
	return items.map((entry) =>
		entry.type === AutocompleteItemKind.Group ? (
			<BaseAutocomplete.Group
				key={`group-${entry.value}`}
				data-slot="autocomplete-group"
				data-testid={entry.testId ?? partTestId(autocompleteTestId, `group-${entry.value}`)}
				className={styles['autocomplete__group']}
			>
				<BaseAutocomplete.GroupLabel
					data-slot="autocomplete-group-label"
					className={styles['autocomplete__group-label']}
				>
					{entry.label}
				</BaseAutocomplete.GroupLabel>
				{entry.items.map((row) => (
					<AutocompleteRow key={row.value} item={row} autocompleteTestId={autocompleteTestId} />
				))}
			</BaseAutocomplete.Group>
		) : (
			<AutocompleteRow
				key={`item-${entry.value}`}
				item={entry}
				autocompleteTestId={autocompleteTestId}
			/>
		),
	);
}
