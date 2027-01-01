import { createContext, type ReactNode, useContext } from 'react';

/**
 * Which `PAGE_KEYS` the modals around an element keep from the page.
 *
 * - `all`: those of everything declared inside.
 * - `popups`: those of its popups, but not of a drawer nested in it, which decides for itself.
 * - `none`: no modal around, or one that leaves the page usable.
 *
 * @access private
 */
export type PageKeysKeptType = 'all' | 'popups' | 'none';

const PageKeysKeptContext = createContext<PageKeysKeptType>('none');

/**
 * Set by the layer of every dialog, drawer and palette. In a context, not read off the DOM: a
 * popup can be portalled out of the modal it is declared in.
 *
 * @access private
 */
export function PageKeysKeeper({
	keeps,
	children,
}: {
	keeps: PageKeysKeptType;
	children: ReactNode;
}): ReactNode {
	const inherited = useContext(PageKeysKeptContext);

	return (
		<PageKeysKeptContext.Provider value={inherited === 'all' ? 'all' : keeps}>
			{children}
		</PageKeysKeptContext.Provider>
	);
}

/**
 * @access private
 */
export function usePageKeysKept(): PageKeysKeptType {
	return useContext(PageKeysKeptContext);
}
