import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { ForceOpenProvider } from '../../lib/force-open.js';
import { Combobox, ComboboxField } from '../index.js';
import type { ComboboxAllItemType, ComboboxItemType, ComboboxProps } from '../types.js';
import { FRAMEWORKS, openCombobox, searchInput } from './combobox.test-utils.js';

function trigger(): HTMLElement {
	return screen.getByRole('combobox', { name: 'Framework' });
}

describe('Combobox single selection', () => {
	it('reports the picked value and closes', async () => {
		const onChange = vi.fn();
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				onChange={onChange}
			/>,
		);
		await openCombobox();

		await userEvent.click(screen.getByRole('option', { name: 'Vue' }));

		expect(onChange).toHaveBeenCalledWith('vue');
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		expect(trigger()).toHaveTextContent('Vue');
	});

	it('shows the placeholder while nothing is selected', () => {
		render(
			<Combobox
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				placeholder="Pick one"
			/>,
		);

		expect(trigger()).toHaveTextContent('Pick one');
		expect(trigger().querySelector('[data-slot="combobox-placeholder"]')).not.toBeNull();
	});

	it('starts from defaultValue and keeps its own state', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				defaultValue="svelte"
			/>,
		);

		expect(trigger()).toHaveTextContent('Svelte');

		await openCombobox();
		await userEvent.click(screen.getByRole('option', { name: 'React' }));

		await waitFor(() => {
			expect(trigger()).toHaveTextContent('React');
		});
	});

	it('follows a controlled value and leaves it to the parent', async () => {
		const onChange = vi.fn();
		const { rerender } = render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				value="react"
				onChange={onChange}
			/>,
		);
		await openCombobox();
		await userEvent.click(screen.getByRole('option', { name: 'Vue' }));

		expect(onChange).toHaveBeenCalledWith('vue');
		expect(trigger()).toHaveTextContent('React');

		rerender(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				value="angular"
				onChange={onChange}
			/>,
		);
		expect(trigger()).toHaveTextContent('Angular');
	});

	it('marks the selected row', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				defaultValue="vue"
			/>,
		);
		await openCombobox();

		expect(screen.getByRole('option', { name: 'Vue' })).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByRole('option', { name: 'React' })).toHaveAttribute('aria-selected', 'false');
	});

	it('shows the displayValue of the row in the trigger', () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[{ type: 'item', value: '25', label: 'Auto (25)', displayValue: '25' }]}
				defaultValue="25"
			/>,
		);

		expect(trigger()).toHaveTextContent(/^25$/);
	});

	it('hands the selected row to the displayValue prop, and undefined when nothing is selected', () => {
		const displayValue = vi.fn((item?: { value: string }) => (item ? `#${item.value}` : 'None'));
		const { rerender } = render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				displayValue={displayValue}
			/>,
		);

		expect(trigger()).toHaveTextContent('None');
		expect(displayValue).toHaveBeenLastCalledWith(undefined);

		rerender(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				displayValue={displayValue}
				value="vue"
			/>,
		);

		expect(trigger()).toHaveTextContent('#vue');
	});

	it('shows the prefix of the selected row before the value, and none while nothing is selected', () => {
		const items: ComboboxItemType[] = [
			{ type: 'item', value: 'react', label: 'React', prefix: <svg data-testid="react-icon" /> },
			{ type: 'item', value: 'vue', label: 'Vue' },
		];
		const { rerender } = render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={items}
				value="react"
			/>,
		);

		const prefix = trigger().querySelector('[data-slot="combobox-value-prefix"]');
		expect(prefix).toContainElement(screen.getByTestId('react-icon'));
		expect(prefix?.nextElementSibling).toHaveAttribute('data-slot', 'combobox-value');

		for (const value of ['vue', undefined]) {
			rerender(
				<Combobox
					placeholder="Select a framework..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Framework"
					items={items}
					value={value}
				/>,
			);

			expect(trigger().querySelector('[data-slot="combobox-value-prefix"]')).toBeNull();
		}
	});

	it('drops the row prefix when the displayValue prop decides the trigger', () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[{ type: 'item', value: 'react', label: 'React', prefix: <svg /> }]}
				defaultValue="react"
				displayValue={(item) => item?.value}
			/>,
		);

		expect(trigger().querySelector('[data-slot="combobox-value-prefix"]')).toBeNull();
		expect(trigger()).toHaveTextContent(/^react$/);
	});

	it('shows a selected value that is not in items, and lists it under Custom', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				defaultValue="solid"
				testId="cb"
			/>,
		);

		expect(trigger()).toHaveTextContent('solid');

		await openCombobox();
		const custom = screen.getByTestId('cb-custom-solid');

		expect(custom).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByText('Custom')).toBeInTheDocument();
	});

	it('falls back to <No label> for a row whose label renders nothing', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[{ type: 'item', value: 'blank', label: '' }]}
			/>,
		);
		await openCombobox();

		const label = screen.getByText('<No label>');

		expect(label).toHaveAttribute('data-empty-label');
	});

	it('does not pick a disabled row', async () => {
		const onChange = vi.fn();
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={[
					{
						type: 'item',
						value: 'react',
						label: 'React',
						disabled: true,
						disabledTooltip: 'Not available',
					},
				]}
				onChange={onChange}
			/>,
		);
		await openCombobox();

		const row = screen.getByRole('option', { name: 'React' });
		await userEvent.click(row);

		expect(onChange).not.toHaveBeenCalled();
		expect(row).toHaveAttribute('aria-disabled', 'true');
	});

	it.each([false, true])(
		'picks a row from a letter typed on the closed trigger (virtualized: %s)',
		async (virtualized) => {
			const onChange = vi.fn();
			render(
				<Combobox
					placeholder="Select a framework..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Framework"
					items={FRAMEWORKS}
					virtualized={virtualized}
					onChange={onChange}
				/>,
			);
			trigger().focus();

			await userEvent.keyboard('v');

			expect(onChange).toHaveBeenCalledWith('vue');
		},
	);

	it.each([false, true])(
		'does not pick a disabled row from a letter typed on the closed trigger (virtualized: %s)',
		async (virtualized) => {
			const onChange = vi.fn();
			render(
				<Combobox
					placeholder="Select a framework..."
					searchInputProps={{ placeholder: 'Search' }}
					aria-label="Framework"
					items={[
						{ type: 'item', value: 'react', label: 'React' },
						{
							type: 'item',
							value: 'vue',
							label: 'Vue',
							disabled: true,
							disabledTooltip: 'Not available',
						},
					]}
					virtualized={virtualized}
					onChange={onChange}
				/>,
			);
			trigger().focus();

			await userEvent.keyboard('v');

			expect(onChange).not.toHaveBeenCalled();
			expect(trigger()).not.toHaveTextContent('Vue');
		},
	);
});

describe('Combobox multiple selection', () => {
	function Controlled({ initial = [] }: { initial?: string[] }) {
		const [values, setValues] = useState(initial);

		return (
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				aria-label="Framework"
				items={FRAMEWORKS}
				value={values}
				onChange={setValues}
				testId="cb"
			/>
		);
	}

	it('keeps row prefixes out of the chips', () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				aria-label="Framework"
				items={[{ type: 'item', value: 'react', label: 'React', prefix: <svg /> }]}
				defaultValue={['react']}
			/>,
		);

		expect(screen.getByText('React')).toBeInTheDocument();
		expect(trigger().querySelector('[data-slot="combobox-value-prefix"]')).toBeNull();
	});

	it('toggles values and stays open', async () => {
		const onChange = vi.fn();
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				aria-label="Framework"
				items={FRAMEWORKS}
				onChange={onChange}
			/>,
		);
		await openCombobox();

		await userEvent.click(screen.getByRole('option', { name: 'React' }));
		await userEvent.click(screen.getByRole('option', { name: 'Vue' }));

		expect(onChange).toHaveBeenLastCalledWith(['react', 'vue']);
		expect(screen.getByRole('listbox')).toBeInTheDocument();

		await userEvent.click(screen.getByRole('option', { name: 'React' }));

		expect(onChange).toHaveBeenLastCalledWith(['vue']);
	});

	it('shows one chip per value, in the order they were picked', () => {
		render(<Controlled initial={['vue', 'react']} />);

		const chips = within(trigger()).getAllByText(/Vue|React/);

		expect(chips.map((chip) => chip.textContent)).toEqual(['Vue', 'React']);
	});

	it('removes a value from its chip without opening the popup', async () => {
		render(<Controlled initial={['vue', 'react']} />);

		await userEvent.click(screen.getByTestId('cb-chip-vue-remove'));

		expect(screen.queryByTestId('cb-chip-vue')).toBeNull();
		expect(screen.getByTestId('cb-chip-react')).toBeInTheDocument();
		expect(screen.queryByRole('listbox')).toBeNull();
	});

	it('names the chip remove button after the value', () => {
		render(<Controlled initial={['vue']} />);

		expect(screen.getByRole('button', { name: 'Remove Vue' })).toHaveAttribute('tabindex', '-1');
	});

	it('collapses the chips past maxDisplayedPills into a +N chip', () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				aria-label="Framework"
				items={FRAMEWORKS}
				defaultValue={['react', 'vue', 'angular']}
				maxDisplayedPills={1}
				testId="cb"
			/>,
		);

		expect(screen.getByTestId('cb-chip-react')).toBeInTheDocument();
		expect(screen.queryByTestId('cb-chip-vue')).toBeNull();
		expect(screen.getByTestId('cb-chip-overflow')).toHaveTextContent('+2');
	});

	it('does not nest a button inside a button', () => {
		render(<Controlled initial={['vue']} />);

		expect(trigger().tagName).toBe('DIV');
		expect(trigger().querySelector('button')).not.toBeNull();
	});

	it('ticks the checkbox of every selected row', async () => {
		render(<Controlled initial={['vue']} />);
		await openCombobox();

		expect(screen.getByRole('option', { name: 'Vue' })).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
	});

	it('clears the query after a pick and keeps the popup open', async () => {
		render(<Controlled />);
		await openCombobox();

		await userEvent.keyboard('vu');
		await userEvent.click(screen.getByRole('option', { name: 'Vue' }));

		await waitFor(() => {
			expect(screen.getByRole('combobox', { name: 'Search' })).toHaveValue('');
		});
		expect(screen.getAllByRole('option')).toHaveLength(FRAMEWORKS.length);
	});
});

describe('Combobox groups and separators', () => {
	const GROUPED: ComboboxItemType[] = [
		{
			type: 'group',
			value: 'frontend',
			label: 'Frontend',
			items: [
				{ type: 'item', value: 'react', label: 'React' },
				{ type: 'item', value: 'vue', label: 'Vue' },
			],
		},
		{ type: 'separator', value: 'between' },
		{
			type: 'group',
			value: 'backend',
			label: 'Backend',
			items: [{ type: 'item', value: 'go', label: 'Go' }],
		},
	];

	it('renders each group with its heading, named by it', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={GROUPED}
				testId="cb"
			/>,
		);
		await openCombobox();

		const frontend = screen.getByRole('group', { name: 'Frontend' });

		expect(within(frontend).getAllByRole('option')).toHaveLength(2);
		expect(screen.getByTestId('cb-group-frontend')).toBe(frontend);
		// Base UI gives a separator inside a listbox `role="presentation"`.
		expect(document.querySelectorAll('[data-slot="combobox-separator"]')).toHaveLength(1);
	});

	it('drops a group whose rows are all filtered out, and the separator next to it', async () => {
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={GROUPED}
			/>,
		);
		await openCombobox();

		await userEvent.keyboard('go');

		expect(screen.queryByRole('group', { name: 'Frontend' })).toBeNull();
		expect(screen.getByRole('group', { name: 'Backend' })).toBeInTheDocument();
		expect(document.querySelector('[data-slot="combobox-separator"]')).toBeNull();
	});
});

describe('Combobox allowOnly', () => {
	const ALL: ComboboxAllItemType = { value: '__all__', label: 'All frameworks' };
	const LOCKED: ComboboxItemType = {
		type: 'item',
		value: 'core',
		label: 'Core',
		removeDisabled: true,
		removeDisabledTooltip: 'Always on',
	};
	const DISABLED: ComboboxItemType = {
		type: 'item',
		value: 'ember',
		label: 'Ember',
		disabled: true,
		disabledTooltip: 'Retired',
	};
	const onChange = vi.fn<(values: string[]) => void>();

	type MultipleProps = Extract<ComboboxProps, { multiple: true; nullable?: false }>;

	function Only({
		initial = [],
		...rest
	}: { initial?: string[] } & Partial<
		Omit<MultipleProps, 'multiple' | 'value' | 'onChange' | 'disabled' | 'readOnly'>
	>): ReactElement {
		const [values, setValues] = useState(initial);

		return (
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				allowOnly
				aria-label="Framework"
				items={FRAMEWORKS}
				testId="cb"
				{...rest}
				value={values}
				onChange={(next) => {
					onChange(next);
					setValues(next);
				}}
			/>
		);
	}

	async function altPress(name: string): Promise<void> {
		const user = userEvent.setup();

		await user.keyboard('{Alt>}');
		await user.click(screen.getByRole('option', { name }));
		await user.keyboard('{/Alt}');
	}

	async function altEnterOn(name: string): Promise<void> {
		await userEvent.hover(screen.getByRole('option', { name }));
		await waitFor(() => {
			expect(screen.getByRole('option', { name })).toHaveAttribute('data-highlighted');
		});
		await userEvent.keyboard('{Alt>}{Enter}{/Alt}');
	}

	function hint(): HTMLElement | null {
		return screen.queryByTestId('cb-shortcut-hint');
	}

	beforeEach(() => {
		onChange.mockClear();
	});

	describe.each([
		['Alt and a press', altPress],
		['Alt+Enter', altEnterOn],
	])('%s', (_, pressOnly) => {
		it('selects that row alone and keeps the popup open', async () => {
			render(<Only initial={['react', 'vue', 'angular']} />);
			await openCombobox();

			await pressOnly('Vue');

			expect(onChange.mock.calls).toEqual([[['vue']]]);

			await pressOnly('Svelte');

			expect(onChange).toHaveBeenLastCalledWith(['svelte']);
			expect(screen.getByRole('listbox')).toBeInTheDocument();
			expect(searchInput()).toHaveFocus();
		});

		it('turns allItem on from the only selected row, and does nothing without it', async () => {
			const { unmount } = render(<Only initial={['vue']} allItem={ALL} />);
			await openCombobox();
			await pressOnly('Vue');

			expect(onChange.mock.calls).toEqual([[['__all__']]]);

			unmount();
			onChange.mockClear();
			render(<Only initial={['vue']} />);
			await openCombobox();
			await pressOnly('Vue');

			expect(onChange).not.toHaveBeenCalled();
			expect(screen.getByRole('listbox')).toBeInTheDocument();
		});

		it.each([true, false])(
			'selects the row alone while allItem is on, filter %s',
			async (filter) => {
				render(
					<Only
						initial={['__all__']}
						allItem={ALL}
						searchInputProps={{ placeholder: 'Search', filter }}
					/>,
				);
				await openCombobox();

				await pressOnly('Vue');

				expect(onChange.mock.calls).toEqual([[['vue']]]);
			},
		);

		it('acts as a plain press on the "all" row, a hint and the create row', async () => {
			render(
				<Only
					initial={['vue']}
					allItem={ALL}
					allowCreate
					items={[
						...FRAMEWORKS,
						{ type: 'hint', value: 'by-tag', label: 'By tag', insertValue: 'tag:' },
					]}
				/>,
			);
			await openCombobox();

			await pressOnly('By tag');

			expect(onChange).not.toHaveBeenCalled();
			expect(searchInput()).toHaveValue('tag:');

			await userEvent.type(searchInput(), 'web');
			await pressOnly('Create "tag:web"');

			expect(onChange).toHaveBeenLastCalledWith(['vue', 'tag:web']);

			await pressOnly('All frameworks');

			expect(onChange).toHaveBeenLastCalledWith(['__all__']);

			await pressOnly('All frameworks');

			expect(onChange).toHaveBeenLastCalledWith([]);
		});

		it('does nothing on a disabled row', async () => {
			render(<Only initial={['vue']} items={[...FRAMEWORKS, DISABLED]} />);
			await openCombobox();

			await pressOnly('Ember');

			expect(onChange).not.toHaveBeenCalled();
		});

		it('keeps every selected removeDisabled value', async () => {
			render(<Only initial={['core', 'react', 'vue']} items={[...FRAMEWORKS, LOCKED]} />);
			await openCombobox();

			await pressOnly('Vue');

			expect(onChange.mock.calls).toEqual([[['core', 'vue']]]);
		});

		it('leaves a selected removeDisabled row alone when it is the one pressed', async () => {
			render(
				<Only initial={['core', 'react', 'vue']} items={[...FRAMEWORKS, LOCKED]} allItem={ALL} />,
			);
			await openCombobox();
			await userEvent.keyboard('cor');

			await pressOnly('Core');

			expect(onChange.mock.calls).toEqual([[['core']]]);
			expect(searchInput()).toHaveValue('');
			expect(screen.getByRole('listbox')).toBeInTheDocument();

			await pressOnly('Core');

			expect(onChange).toHaveBeenLastCalledWith(['__all__']);

			await pressOnly('Core');

			expect(onChange).toHaveBeenLastCalledWith(['core']);
		});

		it('clears the query after the pick', async () => {
			render(<Only initial={['react', 'vue']} />);
			await openCombobox();
			await userEvent.keyboard('vu');

			await pressOnly('Vue');

			expect(onChange.mock.calls).toEqual([[['vue']]]);
			await waitFor(() => {
				expect(searchInput()).toHaveValue('');
			});
			expect(screen.getAllByRole('option')).toHaveLength(FRAMEWORKS.length);
		});

		it('selects a value that is not in items alone', async () => {
			render(<Only initial={['react', 'solid']} />);
			await openCombobox();

			await pressOnly('solid');

			expect(onChange.mock.calls).toEqual([[['solid']]]);
		});
	});

	it('ignores Alt+Enter during an IME composition', async () => {
		render(<Only initial={['react', 'vue']} />);
		await openCombobox();
		await userEvent.hover(screen.getByRole('option', { name: 'Vue' }));

		fireEvent.keyDown(searchInput(), { key: 'Enter', altKey: true, isComposing: true });

		expect(onChange).not.toHaveBeenCalled();
	});

	it('ignores Alt+Enter right after a separator emptied the search row', async () => {
		render(<Only initial={['react']} allowCreate createSeparators={[',']} />);
		await openCombobox();
		await userEvent.keyboard('vue,');
		onChange.mockClear();

		await userEvent.keyboard('{Alt>}{Enter}{/Alt}');

		expect(onChange).not.toHaveBeenCalled();
	});

	it('keeps the default of Alt+Enter from running, such as a new line or a submit', async () => {
		render(<Only />);
		await openCombobox();
		const event = createEvent.keyDown(searchInput(), { key: 'Enter', altKey: true });

		fireEvent(searchInput(), event);

		expect(event.defaultPrevented).toBe(true);
	});

	it('leaves a press without Alt as it is', async () => {
		render(<Only initial={['react']} />);
		await openCombobox();

		await userEvent.click(screen.getByRole('option', { name: 'Vue' }));
		await userEvent.keyboard('{Enter}');

		expect(onChange.mock.calls).toEqual([[['react', 'vue']], [['react']]]);
	});

	it('toggles as usual with Alt when allowOnly is off, and shows no hint', async () => {
		render(<Only initial={['react']} allowOnly={false} />);
		await openCombobox();

		await altPress('Vue');
		await userEvent.keyboard('{Alt>}{Enter}{/Alt}');

		expect(onChange.mock.calls).toEqual([[['react', 'vue']]]);
		expect(hint()).toBeNull();
		expect(searchInput()).not.toHaveAttribute('aria-keyshortcuts');
		expect(searchInput()).not.toHaveAttribute('aria-describedby');
	});

	it('works on a virtual list', async () => {
		render(<Only initial={['react', 'vue']} virtualized />);
		await openCombobox();

		await altPress('Vue');

		expect(onChange.mock.calls).toEqual([[['vue']]]);
	});

	it('reports once through onAfterChange', async () => {
		const onAfterChange = vi.fn();
		render(<Only initial={['react', 'vue']} onAfterChange={onAfterChange} />);
		await openCombobox();
		await altPress('Vue');

		expect(onAfterChange).not.toHaveBeenCalled();

		await userEvent.keyboard('{Escape}');

		expect(onAfterChange.mock.calls).toEqual([[['vue']]]);
	});

	it('says so in a line outside the listbox, which describes the search input', async () => {
		render(
			<Only footerAction={{ label: 'Create a framework', onClick: vi.fn() }} initial={['vue']} />,
		);
		const listbox = await openCombobox();
		const line = hint();

		expect(line).toHaveTextContent('Alt + click to select only one');
		expect(listbox).not.toContainElement(line);
		expect(searchInput()).toHaveAccessibleDescription('Alt + click to select only one');
		expect(searchInput()).toHaveAttribute('aria-keyshortcuts', 'Alt+Enter');
		expect(
			line?.compareDocumentPosition(screen.getByRole('button', { name: 'Create a framework' })),
		).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	it('hides the hint on a small screen, and keeps the description whole', async () => {
		const { innerWidth, innerHeight } = window;
		render(<Only />);
		await openCombobox();

		try {
			await page.viewport(1280, 800);
			expect(hint()).toBeVisible();

			await page.viewport(414, 800);
			expect(hint()).not.toBeVisible();
			expect(searchInput()).toHaveAccessibleDescription('Alt + click to select only one');
		} finally {
			await page.viewport(innerWidth, innerHeight);
		}
	});

	it('keeps the focus in the search input when the hint is pressed', async () => {
		render(<Only />);
		await openCombobox();

		await userEvent.click(hint() as HTMLElement);

		expect(searchInput()).toHaveFocus();
	});

	it('hides the hint while loading, and with no row to select', async () => {
		const { rerender } = render(<Only loading />);
		await openCombobox();

		expect(hint()).toBeNull();
		expect(searchInput()).not.toHaveAttribute('aria-describedby');

		rerender(<Only />);

		expect(hint()).toBeInTheDocument();

		await userEvent.keyboard('nothing');

		expect(screen.getByTestId('cb-empty')).toBeInTheDocument();
		expect(hint()).toBeNull();
	});

	it('hides the hint while every row found is disabled', async () => {
		render(
			<Only
				items={[
					...FRAMEWORKS,
					{
						type: 'item',
						value: 'ember',
						label: 'Ember',
						disabled: true,
						disabledTooltip: 'Not supported',
					},
				]}
			/>,
		);
		await openCombobox();
		expect(hint()).toBeInTheDocument();

		await userEvent.keyboard('ember');

		expect(screen.getByRole('option', { name: 'Ember' })).toBeInTheDocument();
		expect(hint()).toBeNull();
	});

	it.each([
		['its own value', ['core']],
		['the "all" row', ['__all__']],
	])('shows the hint for a locked row selected by %s', async (_, initial) => {
		render(
			<Only
				initial={initial}
				allItem={{ value: '__all__', label: 'All frameworks' }}
				items={[
					{
						type: 'item',
						value: 'core',
						label: 'Core',
						disabled: true,
						disabledTooltip: 'Not supported',
						removeDisabled: true,
						removeDisabledTooltip: 'Every project runs Core',
					},
				]}
			/>,
		);
		await openCombobox();

		expect(hint()).toBeInTheDocument();
	});

	it('hides the hint while only the create row is listed', async () => {
		render(<Only allowCreate />);
		await openCombobox();
		await userEvent.keyboard('nothing');

		expect(screen.getByRole('option', { name: 'Create "nothing"' })).toBeInTheDocument();
		expect(hint()).toBeNull();
	});

	it('is forwarded by ComboboxField', async () => {
		render(
			<ComboboxField
				label="Framework"
				description="Pick some"
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				allowOnly
				items={FRAMEWORKS}
				defaultValue={['react', 'vue']}
				onChange={onChange}
			/>,
		);
		await openCombobox();

		await altPress('Vue');

		expect(onChange.mock.calls).toEqual([[['vue']]]);
	});

	it('is ignored by a single combobox an untyped caller passes it to', async () => {
		const props = { allowOnly: true } as object;
		render(
			<Combobox
				placeholder="Select a framework..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={FRAMEWORKS}
				testId="cb"
				{...props}
			/>,
		);
		await openCombobox();

		expect(hint()).toBeNull();
		expect(trigger()).not.toHaveAttribute('allowOnly');
	});
});

describe('Combobox selectedFirst', () => {
	const GROUPED: ComboboxItemType[] = [
		{
			type: 'group',
			value: 'web',
			label: 'Web',
			items: [
				{ type: 'item', value: 'react', label: 'React' },
				{ type: 'item', value: 'vue', label: 'Vue' },
			],
		},
		{
			type: 'group',
			value: 'server',
			label: 'Server',
			items: [
				{ type: 'item', value: 'go', label: 'Go' },
				{ type: 'item', value: 'rust', label: 'Rust' },
			],
		},
	];
	const ALL: ComboboxAllItemType = { value: '__all__', label: 'All tools' };

	type MultipleProps = Extract<ComboboxProps, { multiple: true; nullable?: false }>;
	type HarnessProps = { initial?: string[] } & Partial<
		Omit<MultipleProps, 'multiple' | 'value' | 'onChange' | 'disabled' | 'readOnly'>
	>;

	function Sorted({ initial = [], ...rest }: HarnessProps): ReactElement {
		const [values, setValues] = useState(initial);

		return (
			<Combobox
				placeholder="Select tools..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				selectedFirst
				aria-label="Framework"
				items={GROUPED}
				testId="cb"
				{...rest}
				value={values}
				onChange={setValues}
			/>
		);
	}

	/**
	 * What the list shows, top to bottom: rows by name, headings in brackets, `-` for a separator.
	 */
	function layout(): string[] {
		return [
			...document.querySelectorAll(
				'[data-slot="combobox-item"], [data-slot="combobox-group-label"], [data-slot="combobox-separator"]',
			),
		].map((part) => {
			switch (part.getAttribute('data-slot')) {
				case 'combobox-separator':
					return '-';
				case 'combobox-group-label':
					return `[${part.textContent}]`;
				default:
					return part.textContent ?? '';
			}
		});
	}

	function press(name: string): Promise<void> {
		return userEvent.click(screen.getByRole('option', { name }));
	}

	async function closePopup(): Promise<void> {
		await userEvent.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
	}

	const LED_BY_RUST_AND_VUE = [
		'[Selected]',
		'Rust',
		'Vue',
		'-',
		'[Web]',
		'React',
		'[Server]',
		'Go',
	];
	const AS_GIVEN = ['[Web]', 'React', 'Vue', '[Server]', 'Go', 'Rust'];

	it('leads the list with the selected rows, in the order picked, in a group of their own', async () => {
		render(<Sorted initial={['rust', 'vue']} />);
		await openCombobox();

		expect(layout()).toEqual(LED_BY_RUST_AND_VUE);
		expect(
			within(screen.getByRole('group', { name: 'Selected' })).getAllByRole('option', {
				selected: true,
			}),
		).toHaveLength(2);
	});

	it('keeps the order of items without selectedFirst', async () => {
		render(<Sorted initial={['rust', 'vue']} selectedFirst={false} />);
		await openCombobox();

		expect(layout()).toEqual(AS_GIVEN);
	});

	it('sits under the "all" row, and stays when that row is turned on', async () => {
		render(<Sorted initial={['rust', 'vue']} allItem={ALL} />);
		await openCombobox();

		expect(layout()).toEqual(['All tools', '-', ...LED_BY_RUST_AND_VUE]);

		await press('All tools');

		expect(layout()).toEqual(['All tools', '-', ...LED_BY_RUST_AND_VUE]);

		await closePopup();
		await openCombobox();

		expect(layout()).toEqual(['All tools', '-', ...AS_GIVEN]);
	});

	it('shows no group when it opens with the "all" row on, also once that is turned off', async () => {
		render(<Sorted initial={['__all__']} allItem={ALL} />);
		await openCombobox();
		await press('Vue');

		expect(layout()).toEqual(['All tools', '-', ...AS_GIVEN]);
	});

	it('lists the values items does not have in the same group', async () => {
		render(<Sorted initial={['zig', 'vue']} allowCreate />);
		await openCombobox();

		expect(layout()).toEqual([
			'[Selected]',
			'zig',
			'Vue',
			'-',
			'[Web]',
			'React',
			'[Server]',
			'Go',
			'Rust',
		]);

		await userEvent.keyboard('nim{Enter}');

		await waitFor(() => {
			expect(layout().slice(0, 5)).toEqual(['[Selected]', 'zig', 'Vue', 'nim', '-']);
		});
	});

	it('keeps a row where it is when it is ticked or unticked, until the next open', async () => {
		render(<Sorted initial={['rust', 'vue']} />);
		await openCombobox();

		await press('Rust');
		await press('Go');

		expect(layout()).toEqual(LED_BY_RUST_AND_VUE);
		expect(screen.getByRole('option', { name: 'Rust' })).toHaveAttribute('aria-selected', 'false');

		await closePopup();
		await openCombobox();

		expect(layout()).toEqual([
			'[Selected]',
			'Vue',
			'Go',
			'-',
			'[Web]',
			'React',
			'[Server]',
			'Rust',
		]);
	});

	it('does not reorder while the popup closes', async () => {
		render(<Sorted initial={['rust', 'vue']} />);
		await openCombobox();
		await press('Go');
		const seen = new Set<string>();
		const observer = new MutationObserver(() => {
			if (screen.queryByRole('listbox') !== null) {
				seen.add(layout().join());
			}
		});
		observer.observe(document.body, { childList: true, subtree: true });

		await closePopup();
		observer.disconnect();

		expect([...seen].filter((order) => order !== LED_BY_RUST_AND_VUE.join())).toEqual([]);
	});

	it('keeps an unticked custom value until the popup closes, and then drops the group with its last row', async () => {
		render(<Sorted initial={['zig']} />);
		await openCombobox();

		expect(layout().slice(0, 3)).toEqual(['[Selected]', 'zig', '-']);

		await press('zig');

		expect(layout().slice(0, 3)).toEqual(['[Selected]', 'zig', '-']);

		await closePopup();
		await openCombobox();

		expect(layout()).toEqual(AS_GIVEN);
	});

	it('puts the rows back in their groups for a query, then brings the group back', async () => {
		render(<Sorted initial={['rust', 'vue']} />);
		await openCombobox();

		await userEvent.keyboard('u');

		expect(layout()).toEqual(['[Web]', 'Vue', '[Server]', 'Rust']);

		await userEvent.keyboard('{Backspace}');

		expect(layout()).toEqual(LED_BY_RUST_AND_VUE);
	});

	it('moves a selected row up as it arrives', async () => {
		const { rerender } = render(
			<Sorted
				initial={['rust', 'vue']}
				items={GROUPED.slice(0, 1)}
				searchInputProps={{ placeholder: 'Search', filter: false }}
			/>,
		);
		await openCombobox();

		expect(layout()).toEqual(['[Selected]', 'rust', 'Vue', '-', '[Web]', 'React']);

		rerender(
			<Sorted
				initial={['rust', 'vue']}
				searchInputProps={{ placeholder: 'Search', filter: false }}
			/>,
		);

		expect(layout()).toEqual(LED_BY_RUST_AND_VUE);
	});

	it('shows no group when nothing was selected on open', async () => {
		render(<Sorted />);
		await openCombobox();

		expect(layout()).toEqual(AS_GIVEN);

		await press('Vue');

		expect(layout()).toEqual(AS_GIVEN);
	});

	it('lists every row in the group when all of them are selected', async () => {
		render(<Sorted initial={['go', 'react', 'vue', 'rust']} />);
		await openCombobox();

		expect(layout()).toEqual(['[Selected]', 'Go', 'React', 'Vue', 'Rust']);
	});

	it('brings the same order back after loading', async () => {
		const { rerender } = render(<Sorted initial={['rust', 'vue']} loading />);
		await openCombobox();

		expect(layout()).toEqual([]);

		rerender(<Sorted initial={['rust', 'vue']} />);

		expect(layout()).toEqual(LED_BY_RUST_AND_VUE);
	});

	it('starts the highlight on the first selected row, and moves in the order shown', async () => {
		render(<Sorted initial={['rust', 'vue']} />);
		await openCombobox();

		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'Rust' })).toHaveAttribute('data-highlighted');
		});

		await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

		expect(screen.getByRole('option', { name: 'React' })).toHaveAttribute('aria-selected', 'true');
	});

	it('reports the new order through onRenderedItemsChange', async () => {
		const onRenderedItemsChange = vi.fn();
		render(<Sorted initial={['rust', 'vue']} onRenderedItemsChange={onRenderedItemsChange} />);
		await openCombobox();

		expect(onRenderedItemsChange.mock.calls).toEqual([[['rust', 'vue', 'react', 'go']]]);
	});

	it('leads the list of a popup held open', () => {
		render(
			<ForceOpenProvider>
				<Sorted initial={['rust', 'vue']} />
			</ForceOpenProvider>,
		);

		expect(layout()).toEqual(LED_BY_RUST_AND_VUE);
	});

	it('follows the picks of a combobox that writes its value in onAfterChange only', async () => {
		render(
			<Combobox
				placeholder="Select tools..."
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				selectedFirst
				aria-label="Framework"
				items={GROUPED}
				value={['rust', 'vue']}
				onAfterChange={() => {}}
			/>,
		);
		await openCombobox();
		await press('Go');

		expect(layout()).toEqual(LED_BY_RUST_AND_VUE);
	});

	it('is ignored by a single combobox an untyped caller passes it to', async () => {
		const props = { selectedFirst: true } as object;
		render(
			<Combobox
				placeholder="Select a tool..."
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
				items={GROUPED}
				defaultValue="rust"
				{...props}
			/>,
		);
		await openCombobox();

		expect(layout()).toEqual(AS_GIVEN);
	});
});
