import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { Dialog } from '../dialog.js';

let error: MockInstance<typeof console.error>;

beforeEach(() => {
	error = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('Dialog on the server', () => {
	it.each([true, false])('renders with no warning when open is %s', (open) => {
		renderToString(
			<Dialog open={open} blocking title="Suspended">
				Body
			</Dialog>,
		);

		expect(error).not.toHaveBeenCalled();
	});
});
