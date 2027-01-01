import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Tabs } from '../tabs.js';
import type { TabsItemProps } from '../types.js';

function Editor({ name, onMount }: { name: string; onMount?: () => void }): ReactElement {
	const [isExpanded, setIsExpanded] = useState(false);

	useEffect(() => onMount?.(), [onMount]);

	return (
		<div data-testid={`${name}-content`}>
			<input aria-label={`${name} field`} />
			<button type="button" aria-expanded={isExpanded} onClick={() => setIsExpanded(true)}>
				{`${name} section`}
			</button>
		</div>
	);
}

const ITEMS: TabsItemProps[] = [
	{ key: 'kept', label: 'Kept', children: <Editor name="Kept" />, keepMounted: true },
	{ key: 'plain', label: 'Plain', children: <Editor name="Plain" /> },
	{ key: 'other', label: 'Other', children: 'Other content' },
];

function renderTabs(items: TabsItemProps[], defaultValue: string) {
	return render(
		<Tabs
			variant="primary"
			orientation="horizontal"
			alignment="start"
			items={items}
			defaultValue={defaultValue}
		/>,
	);
}

function panelOf(name: string): HTMLElement {
	return screen.getByTestId(`${name}-content`).closest('[role="tabpanel"]') as HTMLElement;
}

describe('Tabs keepMounted', () => {
	it('keeps field values and local state across a switch, only for the item that sets it', async () => {
		const user = userEvent.setup();
		renderTabs(ITEMS, 'kept');

		await user.type(screen.getByRole('textbox', { name: 'Kept field' }), 'draft');
		await user.click(screen.getByRole('button', { name: 'Kept section' }));

		await user.click(screen.getByRole('tab', { name: 'Plain' }));
		await user.type(screen.getByRole('textbox', { name: 'Plain field' }), 'draft');
		await user.click(screen.getByRole('button', { name: 'Plain section' }));

		await user.click(screen.getByRole('tab', { name: 'Other' }));
		await waitFor(() => expect(screen.queryByTestId('Plain-content')).not.toBeInTheDocument());
		expect(screen.getByTestId('Kept-content')).toBeInTheDocument();

		await user.click(screen.getByRole('tab', { name: 'Kept' }));
		expect(screen.getByRole('textbox', { name: 'Kept field' })).toHaveValue('draft');
		expect(screen.getByRole('button', { name: 'Kept section' })).toHaveAttribute(
			'aria-expanded',
			'true',
		);

		await user.click(screen.getByRole('tab', { name: 'Plain' }));
		expect(screen.getByRole('textbox', { name: 'Plain field' })).toHaveValue('');
		expect(screen.getByRole('button', { name: 'Plain section' })).toHaveAttribute(
			'aria-expanded',
			'false',
		);
	});

	it('mounts the panel before the first visit, and once', async () => {
		const user = userEvent.setup();
		const onKeptMount = vi.fn();
		const onPlainMount = vi.fn();
		renderTabs(
			[
				{ key: 'other', label: 'Other', children: 'Other content' },
				{
					key: 'kept',
					label: 'Kept',
					children: <Editor name="Kept" onMount={onKeptMount} />,
					keepMounted: true,
				},
				{
					key: 'plain',
					label: 'Plain',
					children: <Editor name="Plain" onMount={onPlainMount} />,
				},
			],
			'other',
		);

		expect(onKeptMount).toHaveBeenCalledTimes(1);
		expect(onPlainMount).not.toHaveBeenCalled();

		await user.click(screen.getByRole('tab', { name: 'Kept' }));
		await user.click(screen.getByRole('tab', { name: 'Other' }));
		await user.click(screen.getByRole('tab', { name: 'Kept' }));

		expect(onKeptMount).toHaveBeenCalledTimes(1);
	});

	it('hides a kept panel from sight, from the accessibility tree and from Tab', async () => {
		const user = userEvent.setup();
		render(
			<>
				<Tabs
					variant="primary"
					orientation="horizontal"
					alignment="start"
					items={ITEMS}
					defaultValue="other"
				/>
				<button type="button">After</button>
			</>,
		);

		expect(panelOf('Kept')).toHaveAttribute('hidden');
		expect(panelOf('Kept')).not.toBeVisible();
		expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
		expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

		await user.click(screen.getByRole('tab', { name: 'Other' }));
		await user.tab();
		expect(screen.getByRole('tabpanel', { name: 'Other' })).toHaveFocus();
		await user.tab();
		expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
	});

	it('pairs every kept tab with its panel, active or not', async () => {
		const user = userEvent.setup();
		renderTabs(ITEMS, 'other');

		const tab = screen.getByRole('tab', { name: 'Kept' });
		const expectPaired = (): void => {
			expect(panelOf('Kept').id).not.toBe('');
			expect(tab).toHaveAttribute('aria-controls', panelOf('Kept').id);
			expect(panelOf('Kept')).toHaveAttribute('aria-labelledby', tab.id);
		};

		expectPaired();
		expect(screen.getByRole('tab', { name: 'Plain' })).not.toHaveAttribute('aria-controls');

		await user.click(tab);
		expectPaired();
		expect(screen.getByRole('tabpanel', { name: 'Kept' })).toBe(panelOf('Kept'));
	});

	it('renders the bar children once when an item sets keepMounted without a panel of its own', () => {
		render(
			<Tabs
				variant="primary"
				orientation="horizontal"
				alignment="start"
				value="other"
				items={[
					{ key: 'other', label: 'Other', render: <a href="#other" /> },
					{ key: 'kept', label: 'Kept', children: undefined, keepMounted: true },
				]}
			>
				<div data-testid="outlet" />
			</Tabs>,
		);

		expect(screen.getAllByTestId('outlet')).toHaveLength(1);
	});

	it('keeps the panel of a disabled item mounted and hidden', async () => {
		const user = userEvent.setup();
		renderTabs(
			[
				{ key: 'other', label: 'Other', children: 'Other content' },
				{
					key: 'kept',
					label: 'Kept',
					children: <Editor name="Kept" />,
					keepMounted: true,
					disabled: true,
					disabledTooltip: 'Ask an admin for access',
				},
			],
			'other',
		);

		expect(panelOf('Kept')).not.toBeVisible();

		await user.click(screen.getByRole('tab', { name: 'Kept' }));

		expect(panelOf('Kept')).not.toBeVisible();
		expect(screen.getByRole('tabpanel', { name: 'Other' })).toBeVisible();
	});

	it('keeps the state while the item turns disabled and back', () => {
		const itemsWith = (disabled: boolean): TabsItemProps[] => [
			{ key: 'other', label: 'Other', children: 'Other content' },
			{
				key: 'kept',
				label: 'Kept',
				children: <Editor name="Kept" />,
				keepMounted: true,
				disabled,
				disabledTooltip: 'Ask an admin for access',
			},
		];
		const bar = (disabled: boolean): ReactElement => (
			<Tabs
				variant="primary"
				orientation="horizontal"
				alignment="start"
				items={itemsWith(disabled)}
				value="other"
			/>
		);
		const { rerender } = render(bar(false));
		const content = screen.getByTestId('Kept-content');

		rerender(bar(true));
		expect(screen.getByTestId('Kept-content')).toBe(content);

		rerender(bar(false));
		expect(screen.getByTestId('Kept-content')).toBe(content);
	});
});
