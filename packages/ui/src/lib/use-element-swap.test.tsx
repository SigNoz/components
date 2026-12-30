import { render } from '@testing-library/react';
import { type ReactElement, type Ref, version } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useElementSwap } from './use-element-swap.js';

const isReact19 = Number.parseInt(version, 10) >= 19;

function Swapping({
	isLink,
	nodeRef,
}: {
	isLink: boolean;
	nodeRef: Ref<HTMLElement>;
}): ReactElement {
	const { ref } = useElementSwap(nodeRef);

	return isLink ? <a ref={ref} href="#key" /> : <button ref={ref} type="button" />;
}

describe('useElementSwap', () => {
	it('runs the cleanup of a callback ref on React 19, which React 18 does not have', () => {
		const cleanup = vi.fn();
		const callback = vi.fn(() => cleanup);

		const { unmount } = render(<Swapping isLink={false} nodeRef={callback} />);
		unmount();

		expect(cleanup).toHaveBeenCalledTimes(isReact19 ? callback.mock.calls.length : 0);
		expect(callback.mock.calls.some(([node]: unknown[]) => node === null)).toBe(!isReact19);
	});
});
