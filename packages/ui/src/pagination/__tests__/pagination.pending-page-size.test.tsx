import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PAGINATION_PICK_TIMEOUT_MS } from '../constants.js';
import { Pagination } from '../pagination.js';
import type { PaginationProps } from '../types.js';

const onPageChange = vi.fn();

/**
 * A controlled bar whose props only change on `update`, like a consumer that waits for a fetch.
 */
function renderDeferred(initial: Partial<PaginationProps> = {}): {
	update: (next: Partial<PaginationProps>) => void;
	unmount: () => void;
} {
	let props: PaginationProps = {
		total: 100,
		current: 10,
		pageSize: 10,
		pageSizeOptions: true,
		onPageChange,
		...initial,
	};
	const { rerender, unmount } = render(<Pagination {...props} />);

	return {
		unmount,
		update: (next) => {
			props = { ...props, ...next };
			rerender(<Pagination {...props} />);
		},
	};
}

function pick(size: number): void {
	fireEvent.click(screen.getByRole('combobox', { name: 'Rows per page' }));
	const option = within(screen.getByRole('listbox')).getByRole('option', { name: String(size) });
	// The list only takes a click that started on the option.
	fireEvent.pointerDown(option);
	fireEvent.click(option);
}

function wait(ms: number): void {
	act(() => {
		vi.advanceTimersByTime(ms);
	});
}

beforeEach(() => {
	vi.useFakeTimers();
	onPageChange.mockClear();
});

afterEach(() => {
	vi.useRealTimers();
});

describe('Pagination while a picked page size is not applied yet', () => {
	it('does not correct the page when the total shrinks before the size arrives', () => {
		const { update } = renderDeferred();
		pick(50);
		update({ total: 30 });
		wait(PAGINATION_PICK_TIMEOUT_MS - 1);
		update({ pageSize: 50, current: 1 });
		wait(PAGINATION_PICK_TIMEOUT_MS);

		expect(onPageChange.mock.calls).toEqual([[1, 50]]);
	});

	it('does not correct the page when the size arrives before current', () => {
		const { update } = renderDeferred();
		pick(50);
		update({ total: 60 });
		update({ pageSize: 50 });
		wait(PAGINATION_PICK_TIMEOUT_MS);
		update({ current: 1 });

		expect(onPageChange.mock.calls).toEqual([[1, 50]]);
	});

	it('keeps waiting when an earlier page request lands first', () => {
		const { update } = renderDeferred({ current: 8 });
		pick(50);
		update({ current: 9, total: 30 });
		update({ current: 1, pageSize: 50 });
		wait(PAGINATION_PICK_TIMEOUT_MS);

		expect(onPageChange.mock.calls).toEqual([[1, 50]]);
	});

	it('corrects the page after the wait when the consumer rejects the size', () => {
		const { update } = renderDeferred();
		pick(50);
		update({ total: 30 });
		wait(PAGINATION_PICK_TIMEOUT_MS - 1);

		expect(onPageChange.mock.calls).toEqual([[1, 50]]);

		wait(1);

		expect(onPageChange.mock.calls).toEqual([
			[1, 50],
			[3, 10],
		]);

		wait(PAGINATION_PICK_TIMEOUT_MS);

		expect(onPageChange).toHaveBeenCalledTimes(2);
	});

	it('does not extend the wait each time the total changes', () => {
		const { update } = renderDeferred();
		pick(50);
		update({ total: 50 });
		wait(PAGINATION_PICK_TIMEOUT_MS - 1);
		update({ total: 30 });
		wait(1);

		expect(onPageChange.mock.calls).toEqual([
			[1, 50],
			[3, 10],
		]);
	});

	it('corrects at once when the total shrinks after a rejected size', () => {
		const { update } = renderDeferred();
		pick(50);
		wait(PAGINATION_PICK_TIMEOUT_MS);

		expect(onPageChange).toHaveBeenCalledTimes(1);

		update({ total: 30 });

		expect(onPageChange).toHaveBeenLastCalledWith(3, 10);
	});

	it('corrects at once when the rejected size is set from outside after the wait', () => {
		const { update } = renderDeferred();
		pick(50);
		update({ current: 1 });
		wait(PAGINATION_PICK_TIMEOUT_MS);
		update({ current: 10 });
		update({ pageSize: 50 });

		expect(onPageChange.mock.calls).toEqual([
			[1, 50],
			[2, 50],
		]);
	});

	it('waits again from a second pick', () => {
		const { update } = renderDeferred();
		pick(50);
		update({ total: 30 });
		wait(PAGINATION_PICK_TIMEOUT_MS - 1);
		pick(20);
		wait(PAGINATION_PICK_TIMEOUT_MS - 1);

		expect(onPageChange.mock.calls).toEqual([
			[1, 50],
			[1, 20],
		]);

		wait(1);

		expect(onPageChange).toHaveBeenLastCalledWith(3, 10);
	});

	it('drops the held correction when the user picks a page, and reports the size on screen', () => {
		const { update } = renderDeferred();
		pick(50);
		update({ total: 30 });
		fireEvent.click(screen.getByRole('button', { name: 'Page 2' }));
		wait(PAGINATION_PICK_TIMEOUT_MS);

		expect(onPageChange.mock.calls).toEqual([
			[1, 50],
			[2, 10],
		]);
	});

	it('corrects at once again after the user picks a page', () => {
		const { update } = renderDeferred();
		pick(50);
		fireEvent.click(screen.getByRole('button', { name: 'Page 9' }));
		update({ total: 30 });

		expect(onPageChange.mock.calls).toEqual([
			[1, 50],
			[9, 10],
			[3, 10],
		]);
	});

	it('corrects at once after the size was applied', () => {
		const { update } = renderDeferred();
		pick(20);
		update({ pageSize: 20, current: 1 });
		update({ current: 5 });
		update({ total: 30 });

		expect(onPageChange.mock.calls).toEqual([
			[1, 20],
			[2, 20],
		]);
	});

	it('does not call onPageChange after it unmounts', () => {
		const { update, unmount } = renderDeferred();
		pick(50);
		update({ total: 30 });
		unmount();
		wait(PAGINATION_PICK_TIMEOUT_MS);

		expect(onPageChange.mock.calls).toEqual([[1, 50]]);
	});
});
