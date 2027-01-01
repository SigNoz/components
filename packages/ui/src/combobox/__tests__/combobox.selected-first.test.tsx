import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from '../index.js';
import type { ComboboxAllItemType, ComboboxItemType, ComboboxProps } from '../types.js';
import { openCombobox } from './combobox.test-utils.js';

const ALL: ComboboxAllItemType = { value: '__all__', label: 'All tools' };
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
const onChange = vi.fn<(values: string[]) => void>();

type MultipleProps = Extract<ComboboxProps, { multiple: true; nullable?: false }>;

function Sorted({
	initial = [],
	...rest
}: { initial?: string[] } & Partial<
	Omit<MultipleProps, 'multiple' | 'value' | 'onChange' | 'disabled' | 'readOnly'>
>): ReactElement {
	const [values, setValues] = useState(initial);

	return (
		<Combobox
			placeholder="Select tools..."
			searchInputProps={{ placeholder: 'Search' }}
			multiple
			selectedFirst
			allItem={ALL}
			aria-label="Framework"
			items={GROUPED}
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

function option(name: string): HTMLElement {
	return screen.getByRole('option', { name });
}

function rows(): string[] {
	return screen.getAllByRole('option').map((row) => row.textContent ?? '');
}

function ticked(): string[] {
	return screen.getAllByRole('option', { selected: true }).map((row) => row.textContent ?? '');
}

async function highlight(name: string): Promise<void> {
	await userEvent.hover(option(name));
	await waitFor(() => {
		expect(option(name)).toHaveAttribute('data-highlighted');
	});
}

beforeEach(() => {
	onChange.mockClear();
});

describe.each([
	['plain', false],
	['virtualized', true],
])('Combobox selectedFirst, no row moves while the popup is open, %s', (_, virtualized) => {
	it('keeps the group while the "all" row goes on and off', async () => {
		render(<Sorted initial={['rust', 'vue']} virtualized={virtualized} />);
		await openCombobox();
		const before = rows();
		const { top } = option('Go').getBoundingClientRect();

		await userEvent.click(option('All tools'));

		expect(rows()).toEqual(before);
		expect(ticked()).toEqual(before);

		await userEvent.click(option('Go'));

		expect(onChange).toHaveBeenLastCalledWith(['react', 'vue', 'rust']);
		expect(option('Go').getBoundingClientRect().top).toBe(top);

		await userEvent.click(option('Go'));

		expect(onChange).toHaveBeenLastCalledWith(['react', 'vue', 'rust', 'go']);
		expect(rows()).toEqual(before);
	});

	it('leaves the highlight on a row of the group that turns the "all" row off', async () => {
		render(<Sorted initial={['rust', 'vue']} virtualized={virtualized} />);
		await openCombobox();
		await userEvent.click(option('All tools'));
		await highlight('Vue');

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenLastCalledWith(['react', 'go', 'rust']);

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenLastCalledWith(['react', 'go', 'rust', 'vue']);
		expect(option('Vue')).toHaveAttribute('data-highlighted');
	});

	it('leaves the highlight on the row through Alt+Enter, with allowOnly', async () => {
		render(<Sorted initial={['rust', 'vue']} allowOnly virtualized={virtualized} />);
		await openCombobox();
		await highlight('Vue');

		for (const expected of [['vue'], ['__all__'], ['vue'], []]) {
			await userEvent.keyboard(expected.length === 0 ? '{Enter}' : '{Alt>}{Enter}{/Alt}');

			expect(onChange).toHaveBeenLastCalledWith(expected);
			expect(option('Vue')).toHaveAttribute('data-highlighted');
		}
	});

	it('keeps the custom rows an "only" press unselects in the group, unticked', async () => {
		render(<Sorted initial={['zig', 'rust', 'elm', 'vue']} allowOnly virtualized={virtualized} />);
		await openCombobox();
		const before = rows();
		expect(before.slice(0, 5)).toEqual(['All tools', 'zig', 'Rust', 'elm', 'Vue']);
		await highlight('Rust');

		await userEvent.keyboard('{Alt>}{Enter}{/Alt}');

		expect(onChange).toHaveBeenLastCalledWith(['rust']);
		expect(rows()).toEqual(before);
		expect(ticked()).toEqual(['Rust']);
		expect(option('Rust')).toHaveAttribute('data-highlighted');

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenLastCalledWith([]);

		await userEvent.click(option('elm'));

		expect(onChange).toHaveBeenLastCalledWith(['elm']);
		expect(rows()).toEqual(before);
	});

	it('drops them, and sorts again, on the next open', async () => {
		render(<Sorted initial={['zig', 'rust', 'elm', 'vue']} allowOnly virtualized={virtualized} />);
		await openCombobox();
		await highlight('Vue');
		await userEvent.keyboard('{Alt>}{Enter}{/Alt}{Escape}');
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		await openCombobox();

		expect(rows()).toEqual(['All tools', 'Vue', 'React', 'Go', 'Rust']);
	});

	it('keeps a custom row the "all" row takes over, or the user unticks, until the next open', async () => {
		render(<Sorted initial={['zig']} virtualized={virtualized} />);
		await openCombobox();
		const before = rows();
		expect(before.slice(0, 2)).toEqual(['All tools', 'zig']);

		await userEvent.click(option('All tools'));

		expect(onChange).toHaveBeenLastCalledWith(['__all__']);
		expect(rows()).toEqual(before);
		expect(screen.getByText('Selected')).toBeInTheDocument();

		await userEvent.click(option('zig'));

		expect(onChange).toHaveBeenLastCalledWith(['zig']);
		expect(rows()).toEqual(before);

		await userEvent.click(option('zig'));

		expect(onChange).toHaveBeenLastCalledWith([]);
		expect(rows()).toEqual(before);
		expect(option('zig')).toHaveAttribute('aria-selected', 'false');

		await userEvent.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		await openCombobox();

		expect(rows()).toEqual(['All tools', 'React', 'Vue', 'Go', 'Rust']);
		expect(screen.queryByText('Selected')).toBeNull();
	});

	it('keeps a created row in its place, whatever unselects it, until the next open', async () => {
		render(<Sorted initial={['zig', 'vue']} allowCreate virtualized={virtualized} />);
		await openCombobox();
		await userEvent.keyboard('nim{Enter}');
		await userEvent.keyboard('elm{Enter}');
		const before = rows();
		expect(before.slice(0, 5)).toEqual(['All tools', 'zig', 'Vue', 'nim', 'elm']);

		await userEvent.click(option('nim'));

		expect(onChange).toHaveBeenLastCalledWith(['zig', 'vue', 'elm']);
		expect(rows()).toEqual(before);
		expect(option('nim')).toHaveAttribute('aria-selected', 'false');

		await userEvent.click(option('nim'));

		expect(onChange).toHaveBeenLastCalledWith(['zig', 'vue', 'elm', 'nim']);
		expect(rows()).toEqual(before);

		await userEvent.click(option('All tools'));

		expect(onChange).toHaveBeenLastCalledWith(['__all__']);
		expect(rows()).toEqual(before);

		await userEvent.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		await openCombobox();

		expect(rows()).toEqual(['All tools', 'React', 'Vue', 'Go', 'Rust']);
	});

	it('keeps a row ticked from a search once the next answer leaves it out and it is unticked', async () => {
		const search = { placeholder: 'Search', filter: false };
		const props = { initial: ['vue'], searchInputProps: search, virtualized };
		const { rerender } = render(<Sorted {...props} />);
		await openCombobox();
		await userEvent.click(option('Rust'));

		rerender(<Sorted {...props} items={GROUPED.slice(0, 1)} />);

		expect(rows()).toEqual(['All tools', 'Vue', 'Rust', 'React']);

		await userEvent.click(option('Rust'));

		expect(onChange).toHaveBeenLastCalledWith(['vue']);
		expect(rows()).toEqual(['All tools', 'Vue', 'Rust', 'React']);
		expect(option('Rust')).toHaveAttribute('aria-selected', 'false');
	});

	it('keeps the row and the label of a value a server left out, whatever unselects it', async () => {
		const search = { placeholder: 'Search', filter: false };
		const props = { initial: ['rust', 'vue'], searchInputProps: search, virtualized };
		const { rerender } = render(<Sorted {...props} />);
		await openCombobox();
		const before = rows();
		await userEvent.click(option('Rust'));

		rerender(<Sorted {...props} items={GROUPED.slice(0, 1)} />);

		expect(rows()).toEqual(['All tools', 'Rust', 'Vue', 'React']);
		expect(option('Rust')).toHaveAttribute('aria-selected', 'false');

		await userEvent.click(option('All tools'));

		expect(rows()).toEqual(['All tools', 'Rust', 'Vue', 'React']);

		await userEvent.click(option('Rust'));

		expect(onChange).toHaveBeenLastCalledWith(['rust']);

		rerender(<Sorted {...props} />);

		expect(rows()).toEqual(before);
	});

	it('opens in the order of items with the "all" row on', async () => {
		render(<Sorted initial={['rust', 'vue']} virtualized={virtualized} />);
		await openCombobox();
		await userEvent.click(option('All tools'));
		await userEvent.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		await openCombobox();

		expect(rows()).toEqual(['All tools', 'React', 'Vue', 'Go', 'Rust']);
	});
});

it('draws the group unticked under the "all" row while a server filters the rows', async () => {
	render(
		<Sorted
			initial={['rust', 'vue']}
			searchInputProps={{ placeholder: 'Search', filter: false }}
		/>,
	);
	await openCombobox();
	const before = rows();

	await userEvent.click(option('All tools'));

	expect(rows()).toEqual(before);
	expect(ticked()).toEqual(['All tools']);
});

it('gives its group a test id no group of items can have', async () => {
	render(
		<Sorted
			initial={['go']}
			items={[
				{
					type: 'group',
					value: 'selected',
					label: 'Picked by the team',
					items: [{ type: 'item', value: 'react', label: 'React' }],
				},
				{ type: 'item', value: 'go', label: 'Go' },
			]}
		/>,
	);
	await openCombobox();

	expect(screen.getByTestId('cb-selected-group')).toContainElement(option('Go'));
	expect(screen.getByTestId('cb-group-selected')).toContainElement(option('React'));
});
