import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { cdp } from 'vitest/browser';
import { Combobox } from '../index.js';
import type { ComboboxItemType } from '../types.js';
import { openCombobox, searchInput } from './combobox.test-utils.js';

const ROWS: ComboboxItemType[] = [
	{ type: 'item', value: 'react', label: 'React' },
	{
		type: 'item',
		value: 'vue',
		label: 'Vue',
		disabled: true,
		disabledTooltip: 'Not supported yet',
	},
	{ type: 'hint', value: 'more', label: 'More', insertValue: 'more ' },
	{
		type: 'group',
		value: 'compiled',
		label: 'Compiled',
		items: [{ type: 'item', value: 'svelte', label: 'Svelte' }],
	},
];

/**
 * A screen reader finds the highlighted row through this id alone: the focus stays in the search
 * row.
 */
async function expectActiveRow(testId: string): Promise<void> {
	await waitFor(() => {
		expect(screen.getByTestId(testId)).toHaveAttribute('data-highlighted');
	});

	const row = screen.getByTestId(testId);

	expect(row.id).not.toBe('');
	expect(searchInput()).toHaveAttribute('aria-activedescendant', row.id);
	expect(document.querySelectorAll('[data-highlighted]')).toHaveLength(1);
	expect(searchInput()).toHaveFocus();
}

describe.each([
	{ list: 'plain', virtualized: false },
	{ list: 'virtualized', virtualized: true },
])('Combobox active row, $list list', ({ virtualized }) => {
	it('points the search row at every kind of row the arrow keys reach', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={ROWS}
				virtualized={virtualized}
				testId="cb"
			/>,
		);
		await openCombobox();

		for (const testId of ['cb-item-react', 'cb-item-vue', 'cb-hint-more', 'cb-item-svelte']) {
			await userEvent.keyboard('{ArrowDown}');
			await expectActiveRow(testId);
		}
	});

	it('points the search row at the create row', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={ROWS}
				virtualized={virtualized}
				allowCreate
				testId="cb"
			/>,
		);
		await openCombobox();

		await userEvent.keyboard('solid');

		await expectActiveRow('cb-create');
	});

	it('points the search row at a custom value', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={ROWS}
				virtualized={virtualized}
				allowCreate
				defaultValue="solid"
				testId="cb"
			/>,
		);
		await openCombobox();

		await expectActiveRow('cb-custom-solid');
	});

	it('points the search row at the row under the pointer', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={ROWS}
				virtualized={virtualized}
				testId="cb"
			/>,
		);
		await openCombobox();

		await userEvent.hover(screen.getByTestId('cb-item-svelte'));

		await expectActiveRow('cb-item-svelte');
	});

	it('opens the disabled reason on hover, and describes the row with it', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={ROWS}
				virtualized={virtualized}
				testId="cb"
			/>,
		);
		await openCombobox();

		await userEvent.hover(screen.getByTestId('cb-item-vue'));

		expect(await screen.findByRole('tooltip')).toHaveTextContent('Not supported yet');
		expect(screen.getByTestId('cb-item-vue')).toHaveAccessibleDescription('Not supported yet');
		await expectActiveRow('cb-item-vue');
	});

	it('opens the whole label of a cut row on hover', async () => {
		const label = 'A framework with a name much too long for the popup it is listed in';
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[{ type: 'item', value: 'long', label }]}
				virtualized={virtualized}
				contentMaxWidth={200}
				testId="cb"
			/>,
		);
		await openCombobox();

		await userEvent.hover(screen.getByTestId('cb-item-long'));

		expect(await screen.findByRole('tooltip')).toHaveTextContent(label);
		await expectActiveRow('cb-item-long');
	});
});

describe('Combobox active row, forced colors', () => {
	it('outlines the highlighted row and no other, a disabled one included', async () => {
		await cdp().send('Emulation.setEmulatedMedia', {
			features: [{ name: 'forced-colors', value: 'active' }],
		});

		try {
			render(
				<Combobox
					placeholder="Select a framework..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Framework"
					items={ROWS}
					testId="cb"
				/>,
			);
			await openCombobox();

			for (const testId of ['cb-item-react', 'cb-item-vue']) {
				await userEvent.keyboard('{ArrowDown}');
				await expectActiveRow(testId);

				const outlined = screen
					.getAllByRole('option')
					.filter((option) => getComputedStyle(option).outlineStyle !== 'none');

				expect(outlined).toEqual([screen.getByTestId(testId)]);
			}
		} finally {
			await cdp().send('Emulation.setEmulatedMedia', {
				features: [{ name: 'forced-colors', value: 'none' }],
			});
		}
	});
});
