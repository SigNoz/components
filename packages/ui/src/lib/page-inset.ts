import type { CSSProperties } from 'react';
import { toCssLength } from './css-length.js';

const INSET_EDGES = ['top', 'bottom'] as const;

type PageInset = { [Edge in (typeof INSET_EDGES)[number]]?: number | string };

/**
 * Writes `pageInset` as the `--<component>-internal-viewport-page-inset-*` properties the
 * stylesheet of the component reads, for the edges it names.
 */
export function viewportPageInsetStyle(
	component: 'drawer' | 'toast',
	pageInset: PageInset | undefined,
): CSSProperties {
	if (pageInset == null) {
		return {};
	}

	// `0` is a distance, so only `null` and `undefined` leave an edge out.
	return Object.fromEntries(
		INSET_EDGES.filter((edge) => pageInset[edge] != null).map((edge) => [
			`--${component}-internal-viewport-page-inset-${edge}`,
			toCssLength(pageInset[edge] as number | string),
		]),
	) as CSSProperties;
}
