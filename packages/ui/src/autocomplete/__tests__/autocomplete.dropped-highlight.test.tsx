import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { required } from '../../__tests__/test-utils.js';
import { Autocomplete } from '../index.js';
import { field, highlightedRow, METRICS, serverField } from './autocomplete.test-utils.js';

function viewport(): HTMLElement {
	return required(document.querySelector<HTMLElement>('[data-slot="autocomplete-viewport"]'));
}

describe('Autocomplete once a highlight was dropped', () => {
	const NAMES = Array.from({ length: 30 }, (_, index) => `http.${index}`);

	// Real keys and a real pointer: what breaks is what Base UI knows about the mounted rows.
	it('picks a row after the field was emptied', async () => {
		const onAfterChange = vi.fn();
		render(<Autocomplete aria-label="Metric" items={METRICS} onAfterChange={onAfterChange} />);

		await browserUser.click(field());
		await browserUser.keyboard('a{Backspace}{ArrowDown}');
		expect(highlightedRow()).toBe('http.server.duration');

		await browserUser.keyboard('{Enter}');
		expect(field()).toHaveValue('http.server.duration');
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http.server.duration');
	});

	it.each([false, true])(
		'picks a row after the rows changed, autoHighlight=%s',
		async (autoHighlight) => {
			const onAfterChange = vi.fn();
			const ui = serverField({ autoHighlight, onAfterChange });
			const { rerender } = render(ui(['http.a', 'http.b', 'http.c']));

			await browserUser.click(field());
			await browserUser.keyboard('http{ArrowDown}{ArrowDown}');
			rerender(ui(['http.0', 'http.a', 'http.b', 'http.c']));
			expect(highlightedRow()).toBeNull();

			await browserUser.keyboard('{ArrowDown}{ArrowDown}');
			expect(highlightedRow()).toBe('http.a');

			await browserUser.keyboard('{Enter}');
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http.a');
		},
	);

	it('still follows the pointer', async () => {
		const ui = serverField();
		const { rerender } = render(ui(NAMES));

		await browserUser.click(field());
		await browserUser.keyboard('h{ArrowDown}');
		rerender(ui(['http.new', ...NAMES]));
		expect(highlightedRow()).toBeNull();

		await browserUser.hover(screen.getByRole('option', { name: 'http.1' }));
		await expect.poll(highlightedRow).toBe('http.1');
	});

	it('still scrolls to the row the arrows reach', async () => {
		const ui = serverField();
		const { rerender } = render(ui(NAMES));

		await browserUser.click(field());
		await browserUser.keyboard('h{ArrowDown}');
		rerender(ui(['http.new', ...NAMES]));
		expect(highlightedRow()).toBeNull();

		await browserUser.keyboard('{ArrowUp}');
		expect(highlightedRow()).toBe('http.29');
		await expect.poll(() => viewport().scrollTop).toBeGreaterThan(0);
	});

	it('keeps the rows, the scroll and the live region as they were', async () => {
		const ui = serverField({ noContent: 'No metric' });
		const { rerender } = render(ui(NAMES));

		await browserUser.click(field());
		await browserUser.keyboard('h{ArrowUp}');
		expect(highlightedRow()).toBe('http.29');
		await expect.poll(() => viewport().scrollTop).toBeGreaterThan(0);

		const { scrollTop } = viewport();
		const rows = screen.getAllByRole('option');
		const announced = vi.fn();
		const observer = new MutationObserver(announced);
		observer.observe(screen.getByRole('status'), {
			childList: true,
			characterData: true,
			subtree: true,
		});

		rerender(ui([...NAMES.slice(0, -1), 'http.new', 'http.29']));
		expect(highlightedRow()).toBeNull();
		await new Promise((resolve) => requestAnimationFrame(resolve));
		observer.disconnect();

		expect(screen.getByRole('option', { name: 'http.0' })).toBe(rows[0]);
		expect(screen.getByRole('option', { name: 'http.29' })).toBe(rows[29]);
		expect(viewport().scrollTop).toBe(scrollTop);
		expect(announced).not.toHaveBeenCalled();
	});
});
