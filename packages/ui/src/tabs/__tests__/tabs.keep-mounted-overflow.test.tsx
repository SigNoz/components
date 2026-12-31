import { act, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { required } from '../../__tests__/test-utils.js';
import { ToggleGroup } from '../../toggle-group/toggle-group.js';
import { Tabs } from '../tabs.js';

const KEYS = Array.from({ length: 12 }, (_, index) => `item-${index}`);

function NestedTabs({ value }: { value: string }): ReactElement {
	return (
		<Tabs
			variant="primary"
			orientation="horizontal"
			alignment="start"
			value={value}
			items={KEYS.map((key) => ({ key, label: `Nested ${key}`, children: key }))}
			testId="strip"
		/>
	);
}

function NestedToggleGroup({ value }: { value: string }): ReactElement {
	return (
		<ToggleGroup
			type="single"
			variant="outlined"
			color="secondary"
			size="md"
			width="100%"
			value={value}
			onChange={() => {}}
			items={KEYS.map((key) => ({ value: key, label: `Nested ${key}` }))}
			testId="strip"
		/>
	);
}

const STRIPS = [
	{
		name: 'Tabs',
		Strip: NestedTabs,
		viewport: '[data-slot="tabs-list-viewport"]',
		active: '[data-slot="tabs-item"][data-active]',
		arrow: '[data-slot="tabs-scroll-button"]',
	},
	{
		name: 'ToggleGroup',
		Strip: NestedToggleGroup,
		viewport: '[data-slot="toggle-group-viewport"]',
		active: '[data-slot="toggle-group-button"][data-pressed]',
		arrow: '[data-slot="toggle-group-scroll-button"]',
	},
];

describe.each(STRIPS)('$name nested in a kept panel', ({ Strip, viewport, active, arrow }) => {
	function renderNested(shown: 'first' | 'nested', value: string) {
		const ui = (outer: string, nested: string): ReactElement => (
			<div style={{ width: 360 }}>
				<Tabs
					variant="secondary"
					orientation="horizontal"
					alignment="start"
					value={outer}
					items={[
						{ key: 'first', label: 'First', children: 'First content' },
						{
							key: 'nested',
							label: 'Nested',
							keepMounted: true,
							children: <Strip value={nested} />,
						},
					]}
				/>
			</div>
		);
		const { rerender } = render(ui(shown, value));

		return (outer: 'first' | 'nested', nested: string): void => rerender(ui(outer, nested));
	}

	function strip(selector: string): HTMLElement {
		return required(screen.getByTestId('strip').querySelector<HTMLElement>(selector));
	}

	async function settle(): Promise<void> {
		await waitFor(() => expect(strip(arrow)).toBeVisible());
		await act(async () => {
			await new Promise((resolve) => {
				requestAnimationFrame(() => requestAnimationFrame(resolve));
			});
		});
	}

	function expectActiveInView(): void {
		const item = strip(active).getBoundingClientRect();
		const port = strip(viewport).getBoundingClientRect();

		expect(port.width).toBeGreaterThan(0);
		expect(item.left).toBeGreaterThanOrEqual(port.left - 1);
		expect(item.right).toBeLessThanOrEqual(port.right + 1);
	}

	it('opens with its active item in view, without an animation', async () => {
		const update = renderNested('first', 'item-8');

		update('nested', 'item-8');
		await settle();

		expectActiveInView();
	});

	it('follows a value that changed while the panel was hidden', async () => {
		const update = renderNested('nested', 'item-0');
		await settle();

		update('first', 'item-0');
		await waitFor(() => expect(screen.getByTestId('strip')).not.toBeVisible());
		update('first', 'item-8');
		update('nested', 'item-8');
		await settle();

		expectActiveInView();
	});

	it('keeps its last item in view when it comes back scrolled to the end', async () => {
		const update = renderNested('nested', 'item-11');
		await settle();
		expectActiveInView();

		update('first', 'item-11');
		await waitFor(() => expect(screen.getByTestId('strip')).not.toBeVisible());
		update('nested', 'item-11');
		await settle();

		expectActiveInView();
	});

	it.each(['first', 'nested'] as const)(
		'follows a value that changes in the update that shows it, after starting on %s',
		async (initial) => {
			const update = renderNested(initial, 'item-0');

			if (initial === 'nested') {
				await settle();
				update('first', 'item-0');
				await waitFor(() => expect(screen.getByTestId('strip')).not.toBeVisible());
			}

			update('nested', 'item-8');
			await settle();

			await waitFor(expectActiveInView);
		},
	);

	it('follows a value that changes in the update that hides it', async () => {
		const update = renderNested('nested', 'item-0');
		await settle();

		update('first', 'item-11');
		await waitFor(() => expect(screen.getByTestId('strip')).not.toBeVisible());
		update('nested', 'item-11');
		await settle();

		expectActiveInView();
	});

	it('stays where the user scrolled it when the value is the same', async () => {
		const update = renderNested('nested', 'item-0');
		await settle();
		strip(viewport).scrollTo({ left: 200, behavior: 'instant' });

		update('first', 'item-0');
		await waitFor(() => expect(screen.getByTestId('strip')).not.toBeVisible());
		update('nested', 'item-0');
		await settle();

		expect(strip(viewport).scrollLeft).toBeCloseTo(200, 0);
	});
});
