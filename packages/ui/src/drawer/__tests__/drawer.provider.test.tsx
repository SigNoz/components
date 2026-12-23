import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { Dialog } from '../../dialog/dialog.js';
import { Drawer } from '../drawer.js';
import { DrawerProvider } from '../drawer-provider.js';
import type { DrawerTypeType } from '../types.js';
import { DrawerHarness, waitForSettled } from './drawer.test-utils.js';

const GAP = 16;
const TOP = 40;
const BOTTOM = 32;
const DEFAULT_VIEWPORT = { width: 414, height: 896 };

beforeEach(async () => {
	await page.viewport(1280, 800);
	document.body.style.setProperty('--spacing-8', `${GAP}px`);
});

afterEach(async () => {
	await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
	document.body.style.removeProperty('--spacing-8');
	document.body.style.removeProperty('--drawer-viewport-page-inset-bottom');
});

/**
 * How far the panel is from the top and the bottom edge of the window.
 */
function distances(testId = 'drawer'): { top: number; bottom: number } {
	const { top, bottom } = screen.getByTestId(testId).getBoundingClientRect();

	return { top: Math.round(top), bottom: Math.round(window.innerHeight - bottom) };
}

describe('DrawerProvider', () => {
	it.each<DrawerTypeType>(['task', 'inspector'])(
		'gives its page inset to a %s that sets none',
		async (type) => {
			render(
				<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }}>
					<DrawerHarness defaultOpen type={type} />
				</DrawerProvider>,
			);
			await waitForSettled();

			expect(distances()).toEqual({ top: GAP + TOP, bottom: GAP + BOTTOM });
		},
	);

	it('gives its page inset to an inspector under disablePageInsetOnTask', async () => {
		render(
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }} disablePageInsetOnTask>
				<DrawerHarness defaultOpen type="inspector" />
			</DrawerProvider>,
		);
		await waitForSettled();

		expect(distances()).toEqual({ top: GAP + TOP, bottom: GAP + BOTTOM });
	});

	it('moves an open task when disablePageInsetOnTask changes', async () => {
		const tree = (disabled: boolean) => (
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }} disablePageInsetOnTask={disabled}>
				<DrawerHarness defaultOpen type="task" />
			</DrawerProvider>
		);
		const { rerender } = render(tree(true));
		await waitForSettled();
		expect(distances()).toEqual({ top: GAP, bottom: GAP });

		rerender(tree(false));
		expect(distances()).toEqual({ top: GAP + TOP, bottom: GAP + BOTTOM });
	});

	it('lets a task set its own inset under disablePageInsetOnTask', async () => {
		const tree = (pageInset?: { bottom: number }) => (
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }} disablePageInsetOnTask>
				<DrawerHarness defaultOpen type="task" pageInset={pageInset} />
			</DrawerProvider>
		);
		const { rerender } = render(tree());
		await waitForSettled();
		expect(distances()).toEqual({ top: GAP, bottom: GAP });

		rerender(tree({ bottom: 8 }));
		expect(distances()).toEqual({ top: GAP, bottom: GAP + 8 });
	});

	it.each<{ outer: DrawerTypeType; inner: DrawerTypeType; top: number; bottom: number }>([
		{ outer: 'inspector', inner: 'task', top: GAP + TOP, bottom: GAP + BOTTOM },
		{ outer: 'task', inner: 'inspector', top: GAP, bottom: GAP },
	])(
		'lines up a nested $inner with the $outer it opens from under disablePageInsetOnTask',
		async ({ outer, inner, top, bottom }) => {
			render(
				<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }} disablePageInsetOnTask>
					<DrawerHarness defaultOpen type={outer} testId="outer">
						<DrawerHarness defaultOpen type={inner} testId="inner" />
					</DrawerHarness>
				</DrawerProvider>,
			);
			await waitForSettled();

			expect(distances('outer')).toEqual({ top, bottom });
			expect(distances('inner')).toEqual({ top, bottom });
		},
	);

	it('lets the pageInset of a drawer replace its own at both edges', async () => {
		render(
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }}>
				<DrawerHarness defaultOpen type="inspector" pageInset={{ bottom: 8 }} />
			</DrawerProvider>,
		);
		await waitForSettled();

		expect(distances()).toEqual({ top: GAP, bottom: GAP + 8 });
	});

	it('lets --drawer-viewport-page-inset-<edge> beat its page inset', async () => {
		document.body.style.setProperty('--drawer-viewport-page-inset-bottom', '5px');
		render(
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }}>
				<DrawerHarness defaultOpen type="inspector" />
			</DrawerProvider>,
		);
		await waitForSettled();

		expect(distances()).toEqual({ top: GAP + TOP, bottom: GAP + 5 });
	});

	it('gives way to a provider closer to the drawer', async () => {
		render(
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }}>
				<DrawerProvider pageInset={{ bottom: 8 }}>
					<DrawerHarness defaultOpen type="inspector" />
				</DrawerProvider>
			</DrawerProvider>,
		);
		await waitForSettled();

		expect(distances()).toEqual({ top: GAP, bottom: GAP + 8 });
	});

	it('moves an open drawer when its page inset changes', async () => {
		const tree = (bottom: number) => (
			<DrawerProvider pageInset={{ bottom }}>
				<DrawerHarness defaultOpen type="inspector" />
			</DrawerProvider>
		);
		const { rerender } = render(tree(BOTTOM));
		await waitForSettled();
		expect(distances().bottom).toBe(GAP + BOTTOM);

		rerender(tree(8));
		expect(distances().bottom).toBe(GAP + 8);
	});

	it('leaves a drawer in a container at its own gap, unless the drawer sets an inset', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const tree = (pageInset?: { bottom: number }) => (
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }}>
				<DrawerHarness defaultOpen type="inspector" container={host} pageInset={pageInset} />
			</DrawerProvider>
		);
		const { rerender, unmount } = render(tree());
		await waitForSettled();
		expect(distances()).toEqual({ top: GAP, bottom: GAP });

		rerender(tree({ bottom: 8 }));
		expect(distances()).toEqual({ top: GAP, bottom: GAP + 8 });

		unmount();
		host.remove();
	});

	it('lines up a nested drawer with the outer one, whatever a provider between them says', async () => {
		render(
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }}>
				<Drawer
					type="inspector"
					stack="overlay"
					open
					onClose={() => {}}
					title="Node"
					testId="outer"
					pageInset={{ bottom: 8 }}
				>
					<DrawerProvider pageInset={{ bottom: 100 }}>
						<Drawer
							type="inspector"
							stack="overlay"
							open
							onClose={() => {}}
							title="Pod"
							testId="inner"
						>
							Details
						</Drawer>
					</DrawerProvider>
				</Drawer>
			</DrawerProvider>,
		);
		await waitForSettled();

		const expected = { top: GAP, bottom: GAP + 8 };
		expect(distances('outer')).toEqual(expected);
		expect(distances('inner')).toEqual(expected);
	});

	it('reaches a drawer opened from a dialog', async () => {
		render(
			<DrawerProvider pageInset={{ bottom: BOTTOM }}>
				<Dialog title="Edit view" open onClose={() => {}}>
					<DrawerHarness defaultOpen type="inspector" />
				</Dialog>
			</DrawerProvider>,
		);
		await waitForSettled();

		expect(distances().bottom).toBe(GAP + BOTTOM);
	});

	it('leaves a drawer alone when the dialog it opens from is in a container', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const { unmount } = render(
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }}>
				<Dialog title="Edit view" open onClose={() => {}} container={host}>
					<DrawerHarness defaultOpen type="inspector" />
				</Dialog>
			</DrawerProvider>,
		);
		await waitForSettled();

		expect(host).toContainElement(screen.getByTestId('drawer'));
		expect(distances()).toEqual({ top: GAP, bottom: GAP });

		unmount();
		host.remove();
	});

	it('leaves a drawer alone when the container is further up, past a dialog with none', async () => {
		const host = document.createElement('div');
		document.body.append(host);
		const { unmount } = render(
			<DrawerProvider pageInset={{ top: TOP, bottom: BOTTOM }}>
				<Drawer
					type="inspector"
					stack="overlay"
					open
					onClose={() => {}}
					title="Node"
					testId="outer"
					container={host}
				>
					<Dialog title="Edit view" open onClose={() => {}}>
						<DrawerHarness defaultOpen type="inspector" />
					</Dialog>
				</Drawer>
			</DrawerProvider>,
		);
		await waitForSettled();

		expect(host).toContainElement(screen.getByTestId('drawer'));
		expect(distances()).toEqual({ top: GAP, bottom: GAP });

		unmount();
		host.remove();
	});
});
