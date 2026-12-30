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

describe('Combobox allowOnly, dropped rows', () => {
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
