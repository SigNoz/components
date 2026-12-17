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
