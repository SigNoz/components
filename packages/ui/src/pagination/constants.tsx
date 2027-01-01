/**
 * @access private
 */
export const PAGINATION_DEFAULT_PAGE_SIZE = 10;

/**
 * @access private
 */
export const PAGINATION_DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50];

/**
 * @access private
 */
export const PAGINATION_DEFAULT_PAGE_SIZE_LABEL = 'Rows per page';

/**
 * @access private
 */
export const PAGINATION_DEFAULT_LABEL = 'Pagination';

/**
 * @access private
 */
export const PAGINATION_SLOT_COUNT = 7;

/**
 * How long an out-of-range page waits for a page size the user picked. It is long enough for a
 * consumer that applies the size after a fetch, and it ends the wait for one that rejects it.
 *
 * @access private
 */
export const PAGINATION_PICK_TIMEOUT_MS = 10_000;
