import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { Dialog } from '../../dialog/dialog.js';
import { Drawer } from '../drawer.js';
import type { DrawerPageInsetType, DrawerStackType, DrawerTypeType } from '../types.js';
import { renderOpenDrawer, slot, waitForSettled } from './drawer.test-utils.js';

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
	for (const name of [
		'--spacing-8',
		'--bottom-strip-height',
		'--drawer-viewport-page-inset-top',
		'--drawer-viewport-page-inset-bottom',
	]) {
		document.body.style.removeProperty(name);
	}
});

/**
 * How far the panel is from the top and the bottom edge of the window.
 */
function distances(testId = 'drawer'): { top: number; bottom: number } {
	const { top, bottom } = screen.getByTestId(testId).getBoundingClientRect();

	return { top: Math.round(top), bottom: Math.round(window.innerHeight - bottom) };
}

describe('Drawer page inset', () => {
	it.each<DrawerTypeType>(['task', 'inspector'])(
		'keeps the gap of a %s beyond the inset at each edge',
		async (type) => {
			await renderOpenDrawer({ type, pageInset: { top: TOP, bottom: BOTTOM } });

			expect(distances()).toEqual({ top: GAP + TOP, bottom: GAP + BOTTOM });
		},
	);

	it('leaves an edge the inset does not name', async () => {
		await renderOpenDrawer({ pageInset: { bottom: BOTTOM } });

		expect(distances()).toEqual({ top: GAP, bottom: GAP + BOTTOM });
	});

	it('keeps the backdrop of a task over the whole window', async () => {
		await renderOpenDrawer({ type: 'task', pageInset: { top: TOP, bottom: BOTTOM } });

		const backdrop = slot('drawer-backdrop').getBoundingClientRect();
		expect(backdrop.top).toBe(0);
		expect(backdrop.bottom).toBe(window.innerHeight);
	});

	it.each<[string, DrawerPageInsetType, number]>([
		['a string as a CSS length', { bottom: '2rem' }, 32],
		['a unitless number in a string as px', { bottom: '24' }, 24],
		['0 as a distance', { bottom: 0 }, 0],
		['null as no inset', { bottom: null } as unknown as DrawerPageInsetType, 0],
		['a variable the page never published as no inset', { bottom: 'var(--never-published)' }, 0],
	])('takes %s', async (_name, pageInset, expected) => {
		await renderOpenDrawer({ pageInset });

		expect(distances().bottom).toBe(GAP + expected);
	});

	it('follows a variable the page publishes on body', async () => {
		document.body.style.setProperty('--bottom-strip-height', '24px');
		await renderOpenDrawer({ pageInset: { bottom: 'var(--bottom-strip-height, 0px)' } });
		expect(distances().bottom).toBe(GAP + 24);

		document.body.style.setProperty('--bottom-strip-height', '32px');
		expect(distances().bottom).toBe(GAP + 32);

		document.body.style.removeProperty('--bottom-strip-height');
		expect(distances().bottom).toBe(GAP);
	});

	it('lets --drawer-viewport-page-inset-<edge> beat the prop, and apply with no prop', async () => {
		document.body.style.setProperty('--drawer-viewport-page-inset-top', '12px');
		document.body.style.setProperty('--drawer-viewport-page-inset-bottom', '5px');
		await renderOpenDrawer({ pageInset: { bottom: BOTTOM } });

		expect(distances()).toEqual({ top: GAP + 12, bottom: GAP + 5 });
	});
});

describe('Drawer page inset of nested drawers', () => {
	it.each<DrawerStackType>(['breadcrumb', 'overlay'])(
		'lines up a drawer nested with stack="%s" with the outer one, whatever its own inset',
		async (stack) => {
			render(
				<Drawer
					type="inspector"
					stack={stack}
					open
					onClose={() => {}}
					title="Node"
					testId="outer"
					pageInset={{ top: TOP, bottom: BOTTOM }}
				>
					<Drawer
						type="inspector"
						stack={stack}
						open
						onClose={() => {}}
						title="Pod"
						testId="middle"
						pageInset={{ bottom: 100 }}
					>
						<Drawer
							type="inspector"
							stack={stack}
							open
							onClose={() => {}}
							title="Trace"
							testId="inner"
						>
							Details
						</Drawer>
					</Drawer>
				</Drawer>,
			);
			await waitForSettled();

			const expected = { top: GAP + TOP, bottom: GAP + BOTTOM };
			expect(distances('outer')).toEqual(expected);
			expect(distances('middle')).toEqual(expected);
			expect(distances('inner')).toEqual(expected);
		},
	);

	it('ignores the inset of a nested drawer when the outer one has none', async () => {
		render(
			<Drawer type="inspector" stack="overlay" open onClose={() => {}} title="Node" testId="outer">
				<Drawer
					type="inspector"
					stack="overlay"
					open
					onClose={() => {}}
					title="Pod"
					testId="inner"
					pageInset={{ top: TOP, bottom: BOTTOM }}
				>
					Details
				</Drawer>
			</Drawer>,
		);
		await waitForSettled();

		expect(distances('outer')).toEqual({ top: GAP, bottom: GAP });
		expect(distances('inner')).toEqual({ top: GAP, bottom: GAP });
	});

	it('takes its own inset when it opens from a dialog, as a drawer of its own', async () => {
		render(
			<Drawer
				type="inspector"
				stack="overlay"
				open
				onClose={() => {}}
				title="Node"
				testId="outer"
				pageInset={{ bottom: BOTTOM }}
			>
				<Dialog title="Edit view" open onClose={() => {}}>
					<Drawer
						type="inspector"
						stack="overlay"
						open
						onClose={() => {}}
						title="Pod"
						testId="inner"
						pageInset={{ bottom: 8 }}
					>
						Details
					</Drawer>
				</Dialog>
			</Drawer>,
		);
		await waitForSettled();

		expect(distances('outer').bottom).toBe(GAP + BOTTOM);
		expect(distances('inner').bottom).toBe(GAP + 8);
	});
});
