import { useEffect, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';
import { PAGINATION_DEFAULT_PAGE_SIZE, PAGINATION_PICK_TIMEOUT_MS } from './constants.js';
import {
	clampPage,
	getPageCount,
	isValidPageSize,
	normalizePageSize,
	normalizeTotal,
} from './utils.js';

type UsePaginationStateOptions = {
	/**
	 * `null` for a list that does not know its total, which has no last page.
	 */
	total: number | null;
	current: number | undefined;
	defaultCurrent: number | undefined;
	onPageChange: ((page: number, pageSize: number) => void) | undefined;
	pageSize: number | undefined;
	defaultPageSize: number | undefined;
	onPageSizeChange: ((pageSize: number) => void) | undefined;
};

/**
 * @access private
 */
export type PaginationState = {
	page: number;
	pageSize: number;
	total: number;
	pageCount: number;
	setPage: (page: number) => void;
	setPageSize: (pageSize: number) => void;
};

/**
 * @access private
 */
export function usePaginationState({
	total: rawTotal,
	current,
	defaultCurrent,
	onPageChange,
	pageSize: controlledPageSize,
	defaultPageSize,
	onPageSizeChange,
}: UsePaginationStateOptions): PaginationState {
	const [internalPage, setInternalPage] = useState(defaultCurrent ?? 1);
	const [internalPageSize, setInternalPageSize] = useState(
		defaultPageSize ?? PAGINATION_DEFAULT_PAGE_SIZE,
	);

	const isPageControlled = current !== undefined;
	const isPageSizeControlled = controlledPageSize !== undefined;

	const requestedPageSize = isPageSizeControlled ? controlledPageSize : internalPageSize;
	const pageSize = normalizePageSize(requestedPageSize);
	const hasInvalidPageSize = !isValidPageSize(requestedPageSize);

	const total = rawTotal === null ? 0 : normalizeTotal(rawTotal);
	const pageCount = rawTotal === null ? Number.POSITIVE_INFINITY : getPageCount(total, pageSize);

	const requestedPage = current ?? internalPage;
	// A total of 0 is often the total of a list that is still loading, so the page waits for a
	// total instead of going back to 1. The bar shows page 1 meanwhile.
	const pageLimit = total === 0 ? Number.POSITIVE_INFINITY : pageCount;
	const page = clampPage(requestedPage, pageLimit);

	const onPageChangeRef = useRef(onPageChange);
	useIsomorphicLayoutEffect(() => {
		onPageChangeRef.current = onPageChange;
	});

	useEffect(() => {
		if (hasInvalidPageSize) {
			console.warn(
				`Pagination: \`pageSize\` must be a positive integer, using ${PAGINATION_DEFAULT_PAGE_SIZE}.`,
			);
		}
	}, [hasInvalidPageSize]);

	// A pagination that keeps its own page moves it into range while rendering, which re-renders
	// before the commit, so the effect below has to be told through state.
	const [correction, setCorrection] = useState<{ page: number; pageSize: number } | null>(null);

	if (!isPageControlled && page !== internalPage) {
		setInternalPage(page);
		setCorrection({ page, pageSize });
	}

	useEffect(() => {
		if (correction !== null) {
			onPageChangeRef.current?.(correction.page, correction.pageSize);
		}
	}, [correction]);

	// The page size the user picked, until the consumer applies it or the wait ends. The pick
	// already asked for page 1 with that size, so correcting the page on screen meanwhile would put
	// the old size back.
	const pickedSizeRef = useRef<{ pageSize: number; expiresAt: number } | null>(null);
	const heldCorrectionRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	const lastRequestedPageRef = useRef(requestedPage);

	useEffect(() => {
		const hasPageMoved = lastRequestedPageRef.current !== requestedPage;
		lastRequestedPageRef.current = requestedPage;

		// The same size later on is not an answer to the pick.
		if (pickedSizeRef.current !== null && Date.now() >= pickedSizeRef.current.expiresAt) {
			pickedSizeRef.current = null;
		}

		if (pickedSizeRef.current?.pageSize === pageSize) {
			pickedSizeRef.current = null;

			// A consumer can apply the size first and move `current` later, so the old page is not
			// corrected here either.
			if (!hasPageMoved) {
				return;
			}
		}

		if (!isPageControlled || page === requestedPage) {
			return;
		}

		// A consumer that rejects the size changes no prop, so only time ends the wait for it.
		function correctPage(): void {
			const wait = (pickedSizeRef.current?.expiresAt ?? 0) - Date.now();

			if (wait > 0) {
				heldCorrectionRef.current = setTimeout(correctPage, wait);
				return;
			}

			pickedSizeRef.current = null;
			onPageChangeRef.current?.(page, pageSize);
		}

		correctPage();

		return () => clearTimeout(heldCorrectionRef.current);
	}, [isPageControlled, page, requestedPage, pageLimit, pageSize]);

	function setPage(next: number): void {
		// The page the user asks for replaces both the picked size and the correction it holds back.
		pickedSizeRef.current = null;
		clearTimeout(heldCorrectionRef.current);

		if (!isPageControlled) {
			setInternalPage(next);
		}

		onPageChange?.(next, pageSize);
	}

	function setPageSize(next: number): void {
		if (next === pageSize) {
			return;
		}

		if (!isPageSizeControlled) {
			setInternalPageSize(next);
		}

		onPageSizeChange?.(next);

		if (isPageControlled) {
			pickedSizeRef.current = {
				pageSize: next,
				expiresAt: Date.now() + PAGINATION_PICK_TIMEOUT_MS,
			};
		} else {
			setInternalPage(1);
		}

		onPageChange?.(1, next);
	}

	return { page, pageSize, total, pageCount, setPage, setPageSize };
}
