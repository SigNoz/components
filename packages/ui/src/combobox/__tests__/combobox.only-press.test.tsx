import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from '../index.js';
import type { ComboboxAllItemType, ComboboxItemType, ComboboxProps } from '../types.js';
import { FRAMEWORKS, openCombobox, searchInput } from './combobox.test-utils.js';

const ALL: ComboboxAllItemType = { value: '__all__', label: 'All frameworks' };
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

function option(name: string): HTMLElement {
	return screen.getByRole('option', { name });
}

function rows(): string[] {
	return screen.getAllByRole('option').map((row) => row.textContent ?? '');
}

function ticked(): string[] {
	return screen.getAllByRole('option', { selected: true }).map((row) => row.textContent ?? '');
}

async function altPress(name: string): Promise<void> {
	const user = userEvent.setup();

	await user.keyboard('{Alt>}');
	await user.click(option(name));
	await user.keyboard('{/Alt}');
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
])('Combobox allowOnly, rows that are not in items, %s', (_, virtualized) => {
	it('leaves every row in its place, so the same press twice lands on the same row', async () => {
		render(<Only initial={['zig', 'elm', 'vue']} allItem={ALL} virtualized={virtualized} />);
		await openCombobox();
		const before = rows();
		const { top } = option('Vue').getBoundingClientRect();

		await altPress('Vue');

		expect(onChange).toHaveBeenLastCalledWith(['vue']);
		expect(rows()).toEqual(before);
		expect(ticked()).toEqual(['Vue']);
		expect(option('Vue').getBoundingClientRect().top).toBe(top);

		await altPress('Vue');

		expect(onChange).toHaveBeenLastCalledWith(['__all__']);
		expect(rows()).toEqual(before);
		expect(option('zig')).toHaveAttribute('aria-selected', 'false');
		expect(option('Vue').getBoundingClientRect().top).toBe(top);
	});

	it('keeps the highlight on the row through Alt+Enter, and Enter acts on it', async () => {
		render(<Only initial={['zig', 'elm', 'vue']} allItem={ALL} virtualized={virtualized} />);
		await openCombobox();
		await highlight('Vue');

		for (const expected of [['vue'], ['__all__'], ['vue'], []]) {
			await userEvent.keyboard(expected.length === 0 ? '{Enter}' : '{Alt>}{Enter}{/Alt}');

			expect(onChange).toHaveBeenLastCalledWith(expected);
			expect(option('Vue')).toHaveAttribute('data-highlighted');
		}
	});

	it('brings a dropped value back in its place, and a plain untick then removes the row', async () => {
		render(<Only initial={['zig', 'elm', 'vue']} virtualized={virtualized} />);
		await openCombobox();
		const before = rows();
		await altPress('Vue');

		await userEvent.click(option('elm'));

		expect(onChange).toHaveBeenLastCalledWith(['vue', 'elm']);
		expect(rows()).toEqual(before);
		expect(ticked()).toEqual(['elm', 'Vue']);

		await userEvent.click(option('elm'));

		expect(onChange).toHaveBeenLastCalledWith(['vue']);
		expect(rows()).toEqual(before.filter((row) => row !== 'elm'));
	});

	it('drops the row of a plain untick', async () => {
		render(<Only initial={['zig', 'elm', 'vue']} virtualized={virtualized} />);
		await openCombobox();

		await userEvent.click(option('zig'));

		expect(screen.queryByRole('option', { name: 'zig' })).toBeNull();
	});

	it('forgets the dropped rows once the popup closes', async () => {
		render(<Only initial={['zig', 'vue']} virtualized={virtualized} />);
		await openCombobox();
		await altPress('Vue');
		expect(option('zig')).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		await openCombobox();

		expect(rows()).toEqual(FRAMEWORKS.map((item) => ('label' in item ? item.label : '')));
	});
});

describe.each([
	['plain', false],
	['virtualized', true],
])('Combobox allowOnly, a row found by a query, %s', (_, virtualized) => {
	const LOCKED: ComboboxItemType = {
		type: 'item',
		value: 'core',
		label: 'Core',
		removeDisabled: true,
		removeDisabledTooltip: 'Every project runs Core',
	};

	it.each([
		['a press', altPress],
		[
			'Alt+Enter',
			async () => {
				// The create row comes first.
				await userEvent.keyboard('{ArrowDown}{Alt>}{Enter}{/Alt}');
			},
		],
	])('clears the query on %s that changes nothing', async (__, press) => {
		render(<Only initial={['vue']} allowCreate createOnBlur virtualized={virtualized} />);
		await openCombobox();
		await userEvent.keyboard('vu');

		await press('Vue');

		expect(searchInput()).toHaveValue('');
		await waitFor(() => {
			expect(option('Vue')).toHaveAttribute('data-highlighted');
		});

		await userEvent.click(document.body);
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});

		expect(onChange).not.toHaveBeenCalled();
	});

	it('clears the query on a press on a locked row that changes nothing', async () => {
		render(
			<Only
				initial={['core']}
				items={[...FRAMEWORKS, LOCKED]}
				allowCreate
				createOnBlur
				virtualized={virtualized}
			/>,
		);
		await openCombobox();
		await userEvent.keyboard('cor{ArrowDown}{Alt>}{Enter}{/Alt}');

		expect(searchInput()).toHaveValue('');
		await waitFor(() => {
			expect(option('Core')).toHaveAttribute('data-highlighted');
		});

		await userEvent.click(document.body);

		expect(onChange).not.toHaveBeenCalled();
	});

	it('keeps the highlight on the row below a locked one, and the next press acts on it', async () => {
		render(
			<Only
				initial={['core', 'react', 'vue']}
				items={[LOCKED, ...FRAMEWORKS]}
				allItem={ALL}
				virtualized={virtualized}
			/>,
		);
		await openCombobox();
		await userEvent.keyboard('vu{Alt>}{Enter}{/Alt}');

		expect(onChange).toHaveBeenLastCalledWith(['core', 'vue']);
		await waitFor(() => {
			expect(option('Vue')).toHaveAttribute('data-highlighted');
		});

		await userEvent.keyboard('{Alt>}{Enter}{/Alt}');

		expect(onChange).toHaveBeenLastCalledWith(['__all__']);

		await userEvent.keyboard('{ArrowDown}');

		expect(option('Angular')).toHaveAttribute('data-highlighted');
	});

	it('keeps the highlight on a locked row', async () => {
		render(
			<Only
				initial={['react', 'core']}
				items={[...FRAMEWORKS, LOCKED]}
				allItem={ALL}
				virtualized={virtualized}
			/>,
		);
		await openCombobox();
		await userEvent.keyboard('cor{Alt>}{Enter}{/Alt}');

		expect(onChange).toHaveBeenLastCalledWith(['core']);
		await waitFor(() => {
			expect(option('Core')).toHaveAttribute('data-highlighted');
		});
		expect(screen.queryByRole('tooltip')).toBeNull();
	});
});

describe('Combobox allowOnly, a row far down a virtual list', () => {
	it('scrolls to the row a query found, highlights it, and leaves it once the user moves', async () => {
		const items = Array.from({ length: 300 }, (_, index): ComboboxItemType => {
			const name = `service-${String(index).padStart(3, '0')}`;

			return { type: 'item', value: name, label: name };
		});
		render(<Only initial={['service-001']} items={items} virtualized />);
		await openCombobox();
		await userEvent.keyboard('service-200{Alt>}{Enter}{/Alt}');

		expect(onChange).toHaveBeenLastCalledWith(['service-200']);
		await waitFor(() => {
			expect(option('service-200')).toHaveAttribute('data-highlighted');
		});

		await userEvent.keyboard('{ArrowDown}');

		await waitFor(() => {
			expect(option('service-201')).toHaveAttribute('data-highlighted');
		});
	});
});

describe('Combobox allowOnly, removing a custom value it brought back', () => {
	async function bringBack(): Promise<void> {
		render(<Only initial={['zig', 'elm', 'vue']} allowClear />);
		await openCombobox();
		await altPress('Vue');
		await userEvent.click(option('zig'));
		await userEvent.click(option('elm'));

		expect(ticked()).toEqual(['zig', 'elm', 'Vue']);
	}

	it('drops every row on a clear', async () => {
		await bringBack();

		await userEvent.click(screen.getByTestId('cb-clear'));

		expect(onChange).toHaveBeenLastCalledWith([]);
		expect(screen.getByRole('listbox')).toBeInTheDocument();
		expect(rows()).toEqual(['React', 'Vue', 'Angular', 'Svelte']);
	});

	it('drops the row of a removed chip', async () => {
		await bringBack();

		await userEvent.click(screen.getByRole('button', { name: /zig/ }));

		expect(onChange).toHaveBeenLastCalledWith(['vue', 'elm']);
		expect(screen.getByRole('listbox')).toBeInTheDocument();
		expect(rows()).toEqual(['elm', 'React', 'Vue', 'Angular', 'Svelte']);
	});

	it('drops the row of a plain untick', async () => {
		await bringBack();

		await userEvent.click(option('zig'));

		expect(rows()).toEqual(['elm', 'React', 'Vue', 'Angular', 'Svelte']);
	});
});

describe('Combobox allowOnly, dropped rows', () => {
	it('selects a dropped custom value typed in another case with a separator', async () => {
		render(<Only initial={['zig', 'vue']} allowCreate createSeparators={[',']} />);
		await openCombobox();
		await altPress('Vue');

		await userEvent.keyboard('ZIG,');

		expect(onChange).toHaveBeenLastCalledWith(['vue', 'zig']);
		expect(ticked()).toEqual(['zig', 'Vue']);
	});

	it('selects a dropped custom value typed in another case on blur', async () => {
		render(<Only initial={['zig', 'vue']} allowCreate createOnBlur />);
		await openCombobox();
		await altPress('Vue');

		await userEvent.keyboard('ZIG');
		await userEvent.click(document.body);

		expect(onChange).toHaveBeenLastCalledWith(['vue', 'zig']);
	});

	it('finds the "all" row by its name with only dropped rows in the list', async () => {
		render(<Only initial={['zig', 'elm']} items={[]} allowCreate allItem={ALL} />);
		await openCombobox();
		await altPress('zig');
		await altPress('zig');
		await userEvent.click(option('All frameworks'));
		expect(onChange).toHaveBeenLastCalledWith([]);

		await userEvent.keyboard('all fr');

		expect(option('All frameworks')).toBeInTheDocument();
	});

	it('does not find the "all" row in an empty list', async () => {
		render(<Only items={[]} allowCreate allItem={ALL} />);
		await openCombobox();

		await userEvent.keyboard('all fr');

		expect(screen.queryByRole('option', { name: 'All frameworks' })).toBeNull();
	});

	it('forgets them on a reopen while the popup is still closing', async () => {
		const style = document.createElement('style');
		style.textContent =
			'@keyframes slow-exit { to { opacity: 0.5 } } [role="dialog"][data-closed] { animation: slow-exit 5s !important }';
		document.head.append(style);

		try {
			render(<Only initial={['zig', 'vue']} />);
			await openCombobox();
			await altPress('Vue');
			await userEvent.keyboard('{Escape}');
			await waitFor(() => {
				expect(screen.getByRole('dialog')).toHaveAttribute('data-closed');
			});

			await userEvent.click(screen.getByRole('combobox', { name: 'Framework' }));
			await waitFor(() => {
				expect(screen.getByRole('dialog')).toHaveAttribute('data-open');
			});

			expect(screen.queryByRole('option', { name: 'zig' })).toBeNull();
		} finally {
			style.remove();
		}
	});

	it('selects a dropped custom value alone', async () => {
		render(<Only initial={['zig', 'elm', 'vue']} />);
		await openCombobox();
		await altPress('Vue');

		await altPress('zig');

		expect(onChange).toHaveBeenLastCalledWith(['zig']);
		expect(ticked()).toEqual(['zig']);
	});

	it('finds a dropped custom value by query, and does not offer to create it', async () => {
		render(<Only initial={['zig', 'vue']} allowCreate />);
		await openCombobox();
		await altPress('Vue');

		await userEvent.keyboard('zig');

		expect(rows()).toEqual(['zig']);

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenLastCalledWith(['vue', 'zig']);
	});

	describe('a selected row the server left out', () => {
		const SERVER = { placeholder: 'Search', filter: false };
		const [REACT, ...OTHERS] = FRAMEWORKS as [ComboboxItemType, ...ComboboxItemType[]];

		it('keeps its label, and comes back when ticked', async () => {
			const props = { initial: ['react', 'vue'], allItem: ALL, searchInputProps: SERVER };
			const { rerender } = render(<Only {...props} items={[REACT, ...OTHERS]} />);
			await openCombobox();
			rerender(<Only {...props} items={OTHERS} />);
			const before = rows();

			await altPress('Vue');
			await altPress('Vue');

			expect(onChange).toHaveBeenLastCalledWith(['__all__']);
			expect(rows()).toEqual(before);
			expect(option('React')).toHaveAttribute('aria-selected', 'false');

			await userEvent.click(option('React'));

			expect(onChange).toHaveBeenLastCalledWith(['react']);
			expect(rows()).toEqual(before);
		});

		it('stays unticked when the press clears the query that listed it', async () => {
			const props = { initial: ['react', 'vue'], searchInputProps: SERVER };
			const [vue, ...page] = OTHERS;
			const { rerender } = render(<Only {...props} items={[REACT, vue as ComboboxItemType]} />);
			await openCombobox();
			await userEvent.keyboard('e');
			await altPress('Vue');
			expect(rows()).toEqual(['React', 'Vue']);

			rerender(<Only {...props} items={page} />);

			expect(rows()).toEqual(['React', 'Vue', 'Angular', 'Svelte']);
			expect(ticked()).toEqual(['Vue']);

			rerender(<Only {...props} items={FRAMEWORKS} />);

			expect(rows()).toEqual(['React', 'Vue', 'Angular', 'Svelte']);
		});

		it('is not listed for a query it does not match', async () => {
			const props = { initial: ['react', 'vue'], searchInputProps: SERVER };
			const { rerender } = render(<Only {...props} items={[REACT, ...OTHERS]} />);
			await openCombobox();
			rerender(<Only {...props} items={OTHERS} />);
			await altPress('Vue');

			await userEvent.keyboard('sv');

			expect(screen.queryByRole('option', { name: 'React' })).toBeNull();
		});

		it('cannot be ticked back while it is disabled', async () => {
			const disabled = { ...REACT, disabled: true } as ComboboxItemType;
			const props = { initial: ['react', 'vue'], searchInputProps: SERVER };
			const { rerender } = render(<Only {...props} items={[disabled, ...OTHERS]} />);
			await openCombobox();
			rerender(<Only {...props} items={OTHERS} />);
			expect(option('React')).not.toHaveAttribute('aria-disabled');

			await altPress('Vue');

			expect(option('React')).toHaveAttribute('aria-disabled', 'true');
		});
	});

	it.each([
		['on', []],
		['off', ['__all__']],
	])(
		'does not turn the "all" row %s with Alt+Enter after an erased query, until the user moves to it',
		async (_, initial) => {
			render(<Only initial={initial} allItem={ALL} />);
			await openCombobox();
			await userEvent.keyboard('v{Backspace}');
			await waitFor(() => {
				expect(option('All frameworks')).toHaveAttribute('data-highlighted');
			});

			await userEvent.keyboard('{Alt>}{Enter}{/Alt}');

			expect(onChange).not.toHaveBeenCalled();

			await userEvent.keyboard('{ArrowDown}{ArrowUp}');
			await waitFor(() => {
				expect(option('All frameworks')).toHaveAttribute('data-highlighted');
			});
			await userEvent.keyboard('{Alt>}{Enter}{/Alt}');

			expect(onChange.mock.calls).toEqual([[initial.length === 0 ? ['__all__'] : []]]);
		},
	);

	it('acts once for a held Alt+Enter, and keeps its default from running', async () => {
		render(<Only initial={['react', 'vue']} allItem={ALL} />);
		await openCombobox();
		await highlight('Vue');

		fireEvent.keyDown(searchInput(), { key: 'Enter', altKey: true });
		const repeated = createEvent.keyDown(searchInput(), {
			key: 'Enter',
			altKey: true,
			repeat: true,
		});
		fireEvent(searchInput(), repeated);

		expect(onChange.mock.calls).toEqual([[['vue']]]);
		expect(repeated.defaultPrevented).toBe(true);
	});
});
