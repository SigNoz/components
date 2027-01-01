import { CircleAlert } from '@signozhq/icons';
import type { MutableRefObject, ReactNode } from 'react';
import { partTestId } from '../../lib/utils.js';
import styles from '../autocomplete.module.scss';
import type { AutocompleteLoadErrorType } from '../types.js';
import { AutocompleteRetryButton } from './autocomplete-retry-button.js';

/**
 * The line pinned under the list when the rows could not be loaded. Outside the listbox, like the
 * footer action, so `Tab` from the field reaches the retry button.
 *
 * @access private
 */
export function AutocompleteLoadError({
	error,
	isListEmpty,
	autocompleteTestId,
	inputRef,
	onRetry,
}: {
	error: AutocompleteLoadErrorType;
	isListEmpty: boolean;
	autocompleteTestId: string | undefined;
	inputRef: MutableRefObject<HTMLInputElement | null>;
	onRetry: () => void;
}): ReactNode {
	const testId = partTestId(autocompleteTestId, 'load-error');

	return (
		<div
			data-slot="autocomplete-load-error"
			data-list-empty={isListEmpty || undefined}
			data-testid={testId}
			className={styles['autocomplete__load-error']}
		>
			<span aria-hidden="true" className={styles['autocomplete__load-error-icon']}>
				<CircleAlert />
			</span>
			{/* Only the message is the alert: with the button in it, "Retry" would be read as part of
			    the error. */}
			<span
				role="alert"
				data-slot="autocomplete-load-error-message"
				className={styles['autocomplete__load-error-message']}
			>
				{error.message}
			</span>
			{error.onRetry !== undefined && (
				<AutocompleteRetryButton
					inputRef={inputRef}
					testId={partTestId(testId, 'retry')}
					onRetry={onRetry}
				/>
			)}
		</div>
	);
}
