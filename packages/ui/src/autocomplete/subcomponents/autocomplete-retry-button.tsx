import type { MutableRefObject, ReactNode } from 'react';
import { Button } from '../../button/button.js';
import { AUTOCOMPLETE_RETRY_LABEL } from '../constants.js';
import { useFocusHandoff } from '../use-focus-handoff.js';

/**
 * The button of the load error line. It has the lifetime of the button, so it can hand the focus
 * on when the button goes away.
 *
 * @access private
 */
export function AutocompleteRetryButton({
	inputRef,
	testId,
	onRetry,
}: {
	inputRef: MutableRefObject<HTMLInputElement | null>;
	testId: string | undefined;
	onRetry: () => void;
}): ReactNode {
	const ref = useFocusHandoff(inputRef);

	return (
		<Button
			ref={ref}
			type="button"
			variant="link"
			color="primary"
			size="sm"
			testId={testId}
			onClick={onRetry}
		>
			{AUTOCOMPLETE_RETRY_LABEL}
		</Button>
	);
}
