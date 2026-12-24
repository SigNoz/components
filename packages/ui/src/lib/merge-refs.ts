import { type ReactElement, type Ref, type RefCallback, version } from 'react';

const ReactMajor = Number.parseInt(version, 10);

/**
 * Point several refs at the same node, for a component that keeps a ref of its own on the element
 * the consumer's `ref` has to reach too.
 *
 * @access private
 */
export function mergeRefs<T>(...refs: Array<Ref<T> | undefined>): RefCallback<T> {
	return (node) => {
		const cleanups = refs.map((ref) => setRef(ref, node));

		// Without a cleanup of its own, React calls this callback again with `null`.
		if (cleanups.every((cleanup) => cleanup === undefined)) {
			return;
		}

		return () => {
			refs.forEach((ref, index) => {
				const cleanup = cleanups[index];

				if (cleanup) {
					cleanup();
				} else {
					setRef(ref, null);
				}
			});
		};
	};
}

/**
 * Point one ref at a node, from inside a callback ref that serves several.
 *
 * Returns the cleanup of a React 19 callback ref, which replaces the call with `null`. React 18
 * ignores what a callback ref returns, so nothing is returned there.
 *
 * @access private
 */
export function setRef<T>(ref: Ref<T> | undefined, node: T | null): (() => void) | undefined {
	if (typeof ref === 'function') {
		const cleanup: unknown = ref(node);

		return ReactMajor >= 19 && typeof cleanup === 'function' ? (cleanup as () => void) : undefined;
	}

	if (ref != null) {
		(ref as { current: T | null }).current = node;
	}

	return undefined;
}

/**
 * Point one ref at a node, for code that attaches it by hand. Returns what lets go of the node.
 *
 * @access private
 */
export function attachRef<T>(ref: Ref<T> | undefined, node: T): () => void {
	const cleanup = setRef(ref, node);

	return (
		cleanup ??
		(() => {
			setRef(ref, null);
		})
	);
}

/**
 * The `ref` an element was created with, for a component that clones the element with a ref of
 * its own: `cloneElement` replaces that ref, so the two have to be merged first.
 *
 * @access private
 */
export function getElementRef<T>(element: ReactElement): Ref<T> | undefined {
	// React 18 keeps the ref of an element next to its props, React 19 inside them. Probing both
	// flags it as accessed: React 18 warns on `props.ref`, React 19 on `element.ref`. So pick the
	// one the running version owns instead.
	if (ReactMajor >= 19) {
		return (element.props as { ref?: Ref<T> }).ref;
	}

	return (element as { ref?: Ref<T> }).ref;
}
