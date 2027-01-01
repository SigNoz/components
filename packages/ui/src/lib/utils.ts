import { type ClassValue, clsx } from 'clsx';
import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';

export function cn(...inputs: ClassValue[]) {
	return clsx(inputs);
}

/**
 * Whether a node puts anything on the screen. `null`, `undefined`, both booleans and the empty
 * string all render nothing, and so does an array or a fragment holding only those, so a component
 * holding one of them has been handed no content at all.
 *
 * Any other element counts as content, since what a component renders is only known once it has
 * rendered. A component that returns `null` still counts.
 *
 * `wrappers` names the components that show nothing but their children, which are looked into the
 * way a fragment is.
 */
export function hasRenderableContent(
	content: ReactNode,
	wrappers: readonly ReactElement['type'][] = [],
): boolean {
	if (Array.isArray(content)) {
		return content.some((node) => hasRenderableContent(node, wrappers));
	}

	if (
		isValidElement<{ children?: ReactNode }>(content) &&
		(content.type === Fragment || wrappers.includes(content.type))
	) {
		return hasRenderableContent(content.props.children, wrappers);
	}

	// `true` is a valid node that renders nothing, the same as `false`.
	return content != null && typeof content !== 'boolean' && content !== '';
}

/**
 * The `data-testid` of one part of a component, `{testId}-{part}`, or `undefined` when the
 * component was given no `testId`.
 *
 * @access private
 */
export function partTestId(testId: string | undefined, part: string): string | undefined {
	return testId === undefined ? undefined : `${testId}-${part}`;
}

/**
 * Space-separated id lists joined into one, without repeats, for `aria-describedby` and the
 * other attributes that take a list of ids. `undefined` when no list holds an id.
 *
 * @access private
 */
export function joinIdRefs(...lists: Array<string | undefined>): string | undefined {
	const ids = new Set(lists.flatMap((list) => list?.split(/\s+/).filter(Boolean) ?? []));

	return ids.size === 0 ? undefined : [...ids].join(' ');
}

/**
 * Whether the element is rendered and visible. `checkVisibility` is missing in jsdom and older
 * engines, where everything counts as visible.
 *
 * @access private
 */
export function isVisible(element: Element): boolean {
	return typeof element.checkVisibility === 'function'
		? element.checkVisibility({ visibilityProperty: true })
		: true;
}

// https://github.com/sindresorhus/type-fest/blob/main/source/simplify.d.ts
export type Simplify<T> = { [KeyType in keyof T]: T[KeyType] } & {};

/**
 * `className` and `style` as optional unknowns, for a component whose types reject both and that
 * spreads the rest onto its element. Widening its props with this lets it destructure the two away,
 * so a value that gets past the types (a cast, an untyped spread, a JavaScript caller) does not
 * replace the component's own class or inline style.
 *
 * @access private
 */
export type RejectedProps<K extends PropertyKey = 'className' | 'style'> = Partial<
	Record<K, unknown>
>;
