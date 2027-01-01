import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { required } from '../../__tests__/test-utils.js';
import { Autocomplete } from '../index.js';
import { field, METRICS } from './autocomplete.test-utils.js';

/**
 * The spacing and text style tokens live in `@signozhq/design-tokens` and are not loaded here.
 */
let tokens: HTMLStyleElement;

beforeEach(() => {
	tokens = document.createElement('style');
	tokens.textContent = `:root {
		--label-base-400-font-size: 13px;
		--label-base-400-line-height: 1;
		--spacing-1: 2px;
		--spacing-4: 8px;
		--spacing-6: 12px;
		--spacing-16: 32px;
	}`;
	document.head.append(tokens);
});

afterEach(() => {
	tokens.remove();
});

describe('Autocomplete frame', () => {
	it('is the Input frame, marked as an autocomplete', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				testId="metric"
				items={METRICS}
				size="lg"
				variant="unstyled"
				status="danger"
				noFocusRing
				prefix={<i />}
				data-section="query"
			/>,
		);
		const frame = screen.getByTestId('metric');

		expect(frame).toHaveAttribute('data-slot', 'input');
		expect(frame).toHaveAttribute('data-member', 'autocomplete');
		expect(frame).toHaveAttribute('data-size', 'lg');
		expect(frame).toHaveAttribute('data-variant', 'unstyled');
		expect(frame).toHaveAttribute('data-status', 'danger');
		expect(frame).toHaveAttribute('data-no-focus-ring', 'true');
		expect(frame).toHaveAttribute('data-section', 'query');
		expect(screen.getByTestId('metric-prefix')).toBeInTheDocument();
		expect(field()).toHaveAttribute('data-slot', 'input-field');
		expect(frame).not.toHaveAttribute('data-popup-open');

		await userEvent.click(field());
		expect(frame).toHaveAttribute('data-popup-open', 'true');
	});

	it('keeps the attributes it owns whatever the caller passes', () => {
		render(
			<Autocomplete
				aria-label="Metric"
				testId="metric"
				items={METRICS}
				data-slot="mine"
				data-member="mine"
				data-popup-open="mine"
				data-loading="mine"
			/>,
		);
		const frame = screen.getByTestId('metric');

		expect(frame).toHaveAttribute('data-slot', 'input');
		expect(frame).toHaveAttribute('data-member', 'autocomplete');
		expect(frame).not.toHaveAttribute('data-popup-open');
		expect(frame).not.toHaveAttribute('data-loading');
	});

	it('drops a className and a style that get past the types', () => {
		const stray = { className: 'mine', style: { color: 'red' } };
		render(
			<Autocomplete aria-label="Metric" testId="metric" items={METRICS} {...(stray as object)} />,
		);

		for (const element of [screen.getByTestId('metric'), field()]) {
			expect(element).not.toHaveClass('mine');
			expect(element.style.color).toBe('');
		}
	});
});

describe('Autocomplete popup', () => {
	it('lines up with the frame, prefix included, and is as wide', async () => {
		render(
			<div style={{ width: 300, padding: 20 }}>
				<Autocomplete
					aria-label="Metric"
					testId="metric"
					items={METRICS}
					prefix={<span style={{ width: 60 }}>Name</span>}
				/>
			</div>,
		);

		await userEvent.click(field());
		const popup = required(document.querySelector('[data-slot="autocomplete-popup"]'));
		const frame = screen.getByTestId('metric').getBoundingClientRect();
		const box = popup.getBoundingClientRect();

		expect(box.left).toBeCloseTo(frame.left, 0);
		expect(box.width).toBeCloseTo(frame.width, 0);
		expect(box.top - frame.bottom).toBeCloseTo(4, 0);
	});

	it('keeps a row at 34px', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await userEvent.click(field());

		expect(required(screen.getAllByRole('option')[0]).getBoundingClientRect().height).toBe(34);
	});
});
