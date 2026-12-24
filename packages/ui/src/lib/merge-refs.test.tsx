import { render } from '@testing-library/react';
import { createRef, version } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { attachRef, getElementRef, mergeRefs } from './merge-refs.js';

const isReact19 = Number.parseInt(version, 10) >= 19;

describe('mergeRefs', () => {
	afterEach(() => vi.restoreAllMocks());

	it('points every ref at the node, and at null on unmount', () => {
		const object = createRef<HTMLDivElement>();
		const callback = vi.fn();

		const { unmount } = render(<div ref={mergeRefs(object, callback)} />);
		expect(object.current).toBeInstanceOf(HTMLDivElement);

		unmount();
		expect(object.current).toBeNull();
		expect(callback).toHaveBeenLastCalledWith(null);
	});

	it('runs the cleanup of a callback ref on React 19, which React 18 does not have', () => {
		const object = createRef<HTMLDivElement>();
		const cleanup = vi.fn();
		const callback = vi.fn(() => cleanup);
		const error = vi.spyOn(console, 'error');

		const { unmount } = render(<div ref={mergeRefs<HTMLDivElement>(callback, object)} />);
		unmount();

		expect(cleanup).toHaveBeenCalledTimes(isReact19 ? 1 : 0);
		expect(callback).toHaveBeenCalledTimes(isReact19 ? 1 : 2);
		expect(object.current).toBeNull();
		expect(error).not.toHaveBeenCalled();
	});

	it('lets go of a node attached by hand the way its ref expects', () => {
		const node = document.createElement('div');
		const cleanup = vi.fn();
		const callback = vi.fn(() => cleanup);

		attachRef(callback, node)();

		expect(cleanup).toHaveBeenCalledTimes(isReact19 ? 1 : 0);
		expect(callback).toHaveBeenCalledTimes(isReact19 ? 1 : 2);
	});

	it('reads the ref of an element without a warning', () => {
		const ref = createRef<HTMLDivElement>();
		const error = vi.spyOn(console, 'error');
		const warn = vi.spyOn(console, 'warn');

		expect(getElementRef(<div ref={ref} />)).toBe(ref);
		expect(error).not.toHaveBeenCalled();
		expect(warn).not.toHaveBeenCalled();
	});
});
