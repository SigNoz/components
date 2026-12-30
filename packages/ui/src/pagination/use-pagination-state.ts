import { useEffect, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../lib/use-isomorphic-layout-effect.js';
import { PAGINATION_DEFAULT_PAGE_SIZE } from './constants.js';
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

	// The page size this pagination just picked, along with a request for page 1. A consumer that
	// waits for a fetch before it moves `current` still renders the old page once the new size is
	// in, and that page can be out of range. Correcting it would ask for a second page on top of
	// page 1, so the commit that brings the new size skips the correction once.
	const sizeResetRef = useRef<number | null>(null);

	useEffect(() => {
		sizeResetRef.current = null;
	}, [requestedPage]);

	useEffect(() => {
		const isSizeReset = sizeResetRef.current === pageSize;

		if (isSizeReset) {
			sizeResetRef.current = null;
		}

		if (!isPageControlled || page === requestedPage || isSizeReset) {
			return;
		}

		onPageChangeRef.current?.(page, pageSize);
	}, [isPageControlled, page, requestedPage, pageLimit, pageSize]);

	function setPage(next: number): void {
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
			sizeResetRef.current = next;
		} else {
			setInternalPage(1);
		}

		onPageChange?.(1, next);
	}

	return { page, pageSize, total, pageCount, setPage, setPageSize };
}
