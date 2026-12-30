import { type MutableRefObject, type ReactNode, useLayoutEffect, useRef } from 'react';
import { Button } from '../../button/button.js';
import { AUTOCOMPLETE_RETRY_LABEL } from '../constants.js';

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
	const ref = useRef<HTMLButtonElement>(null);

	// The error can clear without a press. A layout effect's cleanup runs while the button is still
	// in the DOM. Any later and the focus has already dropped to the body.
	useLayoutEffect(() => {
		const button = ref.current;
		const input = inputRef.current;

		return () => {
			if (button !== null && button.ownerDocument.activeElement === button) {
				input?.focus();
			}
		};
	}, [inputRef]);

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
