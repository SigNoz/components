import { CircleAlert } from '@signozhq/icons';
import type { ReactNode } from 'react';
import { Button } from '../../button/button.js';
import { partTestId } from '../../lib/utils.js';
import { COMBOBOX_RETRY_LABEL } from '../constants.js';
import styles from '../combobox.module.scss';
import type { ComboboxLoadErrorType } from '../types.js';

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
	onRetry,
}: {
	error: ComboboxLoadErrorType;
	isListEmpty: boolean;
	comboboxTestId: string | undefined;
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
				<Button
					type="button"
					variant="link"
					color="primary"
					size="sm"
					testId={partTestId(testId, 'retry')}
					onClick={onRetry}
				>
					{COMBOBOX_RETRY_LABEL}
				</Button>
			)}
		</div>
	);
}
