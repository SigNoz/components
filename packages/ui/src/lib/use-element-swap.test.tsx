import { render } from '@testing-library/react';
import { type ReactElement, type Ref, useLayoutEffect, version } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useElementSwap } from './use-element-swap.js';

const isReact19 = Number.parseInt(version, 10) >= 19;

function Swapping({
	isLink,
	nodeRef,
	onCommit,
}: {
	isLink: boolean;
	nodeRef: Ref<HTMLElement>;
	onCommit?: (swapped: boolean) => void;
}): ReactElement {
	const { ref, swapped } = useElementSwap(nodeRef);

	useLayoutEffect(() => {
		onCommit?.(swapped);
	});

	return isLink ? <a ref={ref} href="#key" /> : <button ref={ref} type="button" />;
}

describe('useElementSwap', () => {
	it('reports a replaced element for one commit, and a changed ref not at all', () => {
		const commits: boolean[] = [];
		const ui = (isLink: boolean): ReactElement => (
			<Swapping isLink={isLink} nodeRef={() => {}} onCommit={(swapped) => commits.push(swapped)} />
		);
		const { rerender } = render(ui(false));

		rerender(ui(false));
		expect(commits).not.toContain(true);

		commits.length = 0;
		rerender(ui(true));
		expect(commits.filter(Boolean)).toHaveLength(1);
		expect(commits.at(-1)).toBe(false);

		commits.length = 0;
		rerender(ui(true));
		expect(commits).not.toContain(true);
	});

	it('runs the cleanup of a callback ref on React 19, which React 18 does not have', () => {
		const cleanup = vi.fn();
		const callback = vi.fn(() => cleanup);

		const { unmount } = render(<Swapping isLink={false} nodeRef={callback} />);
		unmount();

		expect(cleanup).toHaveBeenCalledTimes(isReact19 ? callback.mock.calls.length : 0);
		expect(callback.mock.calls.some(([node]: unknown[]) => node === null)).toBe(!isReact19);
	});
});
