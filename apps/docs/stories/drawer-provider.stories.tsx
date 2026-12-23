import { Button, Drawer, DrawerProvider, Input, Typography } from '@signozhq/ui';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ReactElement, useEffect, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import styles from './drawer.stories.module.css';
import { waitForEffects } from './shared/play.js';

const meta: Meta<typeof DrawerProvider> = {
	title: 'Composed Components/Drawer/DrawerProvider',
	component: DrawerProvider,
	argTypes: {
		pageInset: {
			control: 'object',
			description:
				'The `pageInset` of every drawer below that sets none of its own. A drawer with a `container` does not take it.',
			table: {
				category: 'Appearance',
				type: { summary: '{ top?: number | string; bottom?: number | string }' },
			},
		},
		disablePageInsetOnTask: {
			control: 'boolean',
			description:
				'Keeps the `pageInset` of this provider from the `task` drawers below, so they reach the edge of the window with their usual gap. A `pageInset` set on the `task` itself still applies. A nested drawer follows the outer one, whatever its own `type`.',
			table: {
				category: 'Appearance',
				type: { summary: 'boolean' },
				defaultValue: { summary: 'false' },
			},
		},
		children: {
			control: false,
			description: 'The tree holding the drawers.',
			table: { category: 'Content', type: { summary: 'ReactNode' } },
		},
	},
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof DrawerProvider>;

function getNode(testId: string): HTMLElement {
	// The drawers portal to `document.body`, so they are not inside the canvas element.
	const node = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

	if (node === null) {
		throw new Error(`DrawerProvider story: no node named "${testId}".`);
	}

	return node;
}

function gapAboveStrip(testId: string): number {
	return Math.round(
		getNode('app-strip').getBoundingClientRect().top -
			getNode(testId).getBoundingClientRect().bottom,
	);
}

function gapAboveWindowEdge(testId: string): number {
	return Math.round(window.innerHeight - getNode(testId).getBoundingClientRect().bottom);
}

function BottomStrip(): ReactElement {
	useEffect(() => {
		document.body.style.setProperty('--story-strip-height', '34px');

		return () => {
			document.body.style.removeProperty('--story-strip-height');
		};
	}, []);

	return (
		<div className={styles.strip} data-testid="app-strip">
			Bottom strip
		</div>
	);
}

function App(): ReactElement {
	const [layer, setLayer] = useState<'pod' | 'member' | null>('pod');
	const close = (): void => setLayer(null);

	return (
		<>
			<div className={styles.page}>
				<Button variant="solid" color="primary" size="md" onClick={() => setLayer('pod')}>
					Open pod
				</Button>
				<Button variant="outlined" color="secondary" size="md" onClick={() => setLayer('member')}>
					Edit member
				</Button>
			</div>
			<BottomStrip />
			<Drawer
				type="inspector"
				stack="overlay"
				open={layer === 'pod'}
				onClose={close}
				title="payments-checkout"
				testId="provider-pod"
			>
				<Typography
					variant="paragraph"
					size="base"
					weight="regular"
					color="secondary"
					as="p"
					textOverflow="wrap"
				>
					This drawer sets no pageInset. It ends above the strip because the app is wrapped in a
					DrawerProvider.
				</Typography>
			</Drawer>
			<Drawer
				type="task"
				stack="overlay"
				open={layer === 'member'}
				onClose={close}
				title="Edit member"
				testId="provider-member"
				footerSuffix={
					<Button variant="solid" color="primary" size="md" onClick={close}>
						Save changes
					</Button>
				}
			>
				<Input aria-label="Name" defaultValue="Jane Doe" />
			</Drawer>
		</>
	);
}

/**
 * The app is wrapped once, and neither drawer sets a `pageInset`. Both end 16px above the strip.
 */
export const Default: Story = {
	args: {
		pageInset: { bottom: 'var(--story-strip-height, 0px)' },
	},
	render: (args) => (
		<DrawerProvider {...args}>
			<App />
		</DrawerProvider>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await waitForEffects();
		await waitFor(() => expect(getNode('provider-pod')).toBeVisible());
		await expect(gapAboveStrip('provider-pod')).toBe(16);

		await userEvent.click(canvas.getByRole('button', { name: 'Edit member' }));
		await waitFor(() => expect(getNode('provider-member')).toBeVisible());
		await expect(gapAboveStrip('provider-member')).toBe(16);

		await userEvent.click(getNode('provider-member-close'));
		await userEvent.click(await canvas.findByRole('button', { name: 'Open pod' }));
		await waitFor(() => expect(getNode('provider-pod')).toBeVisible());
	},
};

/**
 * With `disablePageInsetOnTask`, the `inspector` still ends 16px above the strip, which stays usable.
 * The `task` covers the strip with its backdrop, so it ends 16px above the bottom of the window.
 */
export const DisablePageInsetOnTask: Story = {
	args: {
		pageInset: { bottom: 'var(--story-strip-height, 0px)' },
		disablePageInsetOnTask: true,
	},
	render: (args) => (
		<DrawerProvider {...args}>
			<App />
		</DrawerProvider>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await waitForEffects();
		await waitFor(() => expect(getNode('provider-pod')).toBeVisible());
		await expect(gapAboveStrip('provider-pod')).toBe(16);

		await userEvent.click(canvas.getByRole('button', { name: 'Edit member' }));
		await waitFor(() => expect(getNode('provider-member')).toBeVisible());
		await expect(gapAboveWindowEdge('provider-member')).toBe(16);
	},
};

function AppWithNestedDrawers(): ReactElement {
	const [outer, setOuter] = useState<'pod' | 'member' | null>('pod');
	const [nestedOpen, setNestedOpen] = useState(false);
	const closeOuter = (): void => setOuter(null);
	const closeNested = (): void => setNestedOpen(false);

	return (
		<>
			<div className={styles.page}>
				<Button variant="solid" color="primary" size="md" onClick={() => setOuter('pod')}>
					Open pod
				</Button>
				<Button variant="outlined" color="secondary" size="md" onClick={() => setOuter('member')}>
					Edit member
				</Button>
			</div>
			<BottomStrip />
			<Drawer
				type="inspector"
				stack="overlay"
				open={outer === 'pod'}
				onClose={closeOuter}
				title="payments-checkout"
				testId="nested-pod"
			>
				<Button variant="outlined" color="secondary" size="md" onClick={() => setNestedOpen(true)}>
					Edit labels
				</Button>
				<Drawer
					type="task"
					stack="overlay"
					open={outer === 'pod' && nestedOpen}
					onClose={closeNested}
					title="Edit labels"
					testId="nested-labels"
				>
					<Input aria-label="Team" defaultValue="payments" />
				</Drawer>
			</Drawer>
			<Drawer
				type="task"
				stack="overlay"
				open={outer === 'member'}
				onClose={closeOuter}
				title="Edit member"
				testId="nested-member"
			>
				<Button variant="outlined" color="secondary" size="md" onClick={() => setNestedOpen(true)}>
					View activity
				</Button>
				<Drawer
					type="inspector"
					stack="overlay"
					open={outer === 'member' && nestedOpen}
					onClose={closeNested}
					title="Activity"
					testId="nested-activity"
				>
					Signed in 5 minutes ago.
				</Drawer>
			</Drawer>
		</>
	);
}

/**
 * Under `disablePageInsetOnTask` a nested drawer still follows the outer one, whatever its own
 * `type`, so the two panels line up. The `task` opened from the pod stays above the strip with it,
 * and the `inspector` opened from the member reaches the bottom of the window with it.
 */
export const NestedDrawers: Story = {
	args: {
		pageInset: { bottom: 'var(--story-strip-height, 0px)' },
		disablePageInsetOnTask: true,
	},
	render: (args) => (
		<DrawerProvider {...args}>
			<AppWithNestedDrawers />
		</DrawerProvider>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await waitForEffects();
		await waitFor(() => expect(getNode('nested-pod')).toBeVisible());
		await userEvent.click(
			within(getNode('nested-pod')).getByRole('button', { name: 'Edit labels' }),
		);
		for (const testId of ['nested-pod', 'nested-labels']) {
			await waitFor(() => expect(gapAboveStrip(testId)).toBe(16));
		}

		await userEvent.click(getNode('nested-labels-close'));
		await userEvent.click(getNode('nested-pod-close'));
		await userEvent.click(await canvas.findByRole('button', { name: 'Edit member' }));
		await waitFor(() => expect(getNode('nested-member')).toBeVisible());
		await userEvent.click(
			within(getNode('nested-member')).getByRole('button', { name: 'View activity' }),
		);
		for (const testId of ['nested-member', 'nested-activity']) {
			await waitFor(() => expect(gapAboveWindowEdge(testId)).toBe(16));
		}
	},
};
