/**
 * The keys Base UI stops at the popup of every dialog and drawer, so a composite the popup is
 * declared in keeps its roving focus.
 *
 * @access private
 */
export const PAGE_KEYS: ReadonlySet<string> = new Set([
	'ArrowUp',
	'ArrowDown',
	'ArrowLeft',
	'ArrowRight',
	'Home',
	'End',
]);
