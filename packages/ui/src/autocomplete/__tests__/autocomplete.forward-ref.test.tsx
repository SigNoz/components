import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { Autocomplete } from '../index.js';
import { METRICS } from './autocomplete.test-utils.js';

describe('Autocomplete forwardRef', () => {
	it('forwards the ref to the input', () => {
		const ref = createRef<HTMLInputElement>();
		render(<Autocomplete aria-label="Metric" items={METRICS} ref={ref} testId="metric" />);

		expect(ref.current).toBeInstanceOf(HTMLInputElement);
		expect(ref.current).toBe(screen.getByTestId('metric-field'));
		expect(ref.current).toHaveAttribute('data-slot', 'input-field');
	});

	it('calls a callback ref with the input and with null on unmount', () => {
		const seen: Array<HTMLInputElement | null> = [];
		const { unmount } = render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				testId="metric"
				ref={(node) => {
					seen.push(node);
				}}
			/>,
		);
		const input = screen.getByTestId('metric-field');

		unmount();

		expect(seen[0]).toBe(input);
		expect(seen.at(-1)).toBeNull();
	});
});
