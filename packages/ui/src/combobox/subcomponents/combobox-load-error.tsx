import { CircleAlert } from '@signozhq/icons';
import type { MutableRefObject, ReactNode } from 'react';
import { partTestId } from '../../lib/utils.js';
import styles from '../combobox.module.scss';
import type { ComboboxLoadErrorType } from '../types.js';
import { ComboboxRetryButton } from './combobox-retry-button.js';

/**
 * The line pinned under the list when the rows could not be loaded. Outside the listbox, like the
 * footer action, so `Tab` from the search row reaches the retry button.
 *
 * @access private
 */
export function ComboboxLoadError({
	error,
	isListEmpty,
	comboboxTestId,
	searchInputRef,
	onRetry,
}: {
	error: ComboboxLoadErrorType;
	isListEmpty: boolean;
	comboboxTestId: string | undefined;
	searchInputRef: MutableRefObject<HTMLInputElement | null>;
	onRetry: () => void;
}): ReactNode {
	const testId = partTestId(comboboxTestId, 'load-error');

	return (
		<div
			data-slot="combobox-load-error"
			data-list-empty={isListEmpty || undefined}
			data-testid={testId}
			className={styles['combobox__load-error']}
		>
			<span aria-hidden="true" className={styles['combobox__load-error-icon']}>
				<CircleAlert />
			</span>
			{/* Only the message is the alert: with the button in it, "Retry" would be read as part of
			    the error. */}
			<span
				role="alert"
				data-slot="combobox-load-error-message"
				className={styles['combobox__load-error-message']}
			>
				{error.message}
			</span>
			{error.onRetry !== undefined && (
				<ComboboxRetryButton
					searchInputRef={searchInputRef}
					testId={partTestId(testId, 'retry')}
					onRetry={onRetry}
				/>
			)}
		</div>
	);
}
