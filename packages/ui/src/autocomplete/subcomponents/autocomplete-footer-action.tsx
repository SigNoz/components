import type { MutableRefObject, ReactNode } from 'react';
import { partTestId } from '../../lib/utils.js';
import styles from '../autocomplete.module.scss';
import type { AutocompleteFooterActionType } from '../types.js';
import { useFocusHandoff } from '../use-focus-handoff.js';

/**
 * The action row pinned under the list. A plain button, outside the listbox: it is not a value, so
 * it takes no `role="option"`, and `Tab` from the field reaches it.
 *
 * @access private
 */
export function AutocompleteFooterAction({
	action,
	autocompleteTestId,
	inputRef,
	onPress,
}: {
	action: AutocompleteFooterActionType;
	autocompleteTestId: string | undefined;
	inputRef: MutableRefObject<HTMLInputElement | null>;
	onPress: () => void;
}): ReactNode {
	const ref = useFocusHandoff(inputRef);

	return (
		<div data-slot="autocomplete-footer" className={styles['autocomplete__footer']}>
			<button
				ref={ref}
				type="button"
				data-slot="autocomplete-footer-action"
				data-testid={action.testId ?? partTestId(autocompleteTestId, 'footer-action')}
				className={styles['autocomplete__item']}
				onClick={onPress}
			>
				{action.prefix !== undefined && (
					<span
						data-slot="autocomplete-footer-action-prefix"
						className={styles['autocomplete__item-affix']}
					>
						{action.prefix}
					</span>
				)}
				<span
					data-slot="autocomplete-footer-action-label"
					className={styles['autocomplete__item-label']}
				>
					{action.label}
				</span>
			</button>
		</div>
	);
}
