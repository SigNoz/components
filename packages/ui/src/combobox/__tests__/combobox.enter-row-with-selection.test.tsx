import { act, render, screen, waitFor } from '@testing-library/react';
import { type ReactElement, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { Combobox } from '../index.js';
import type {
	ComboboxAllItemType,
	ComboboxItemType,
	ComboboxOptionItemType,
	ComboboxProps,
} from '../types.js';
import { openCombobox, searchInput } from './combobox.test-utils.js';

const ALL: ComboboxAllItemType = { value: '__all__', label: 'All services', displayValue: 'All' };
const SERVICES = ['checkout', 'billing', 'cart', 'search'];
const onChange = vi.fn<(values: string[]) => void>();

type MultipleProps = Extract<ComboboxProps, { multiple: true; nullable?: false }>;
type Extra = Partial<
	Omit<MultipleProps, 'multiple' | 'value' | 'onChange' | 'disabled' | 'readOnly'>
>;
type Answer = { items: ComboboxItemType[]; loading?: boolean };

function row(value: string): ComboboxOptionItemType {
	return { type: 'item', value, label: value };
}

function trigger(): HTMLElement {
	return screen.getByRole('combobox', { name: 'Service' });
}

/**
 * A combobox whose rows a server filters. What it returns lands an answer.
 */
function renderServer(
	initial: string[],
	props: Extra,
): (names: string[], loading?: boolean) => void {
	let land: (next: Answer) => void = () => {};

	function Services(): ReactElement {
		const [{ items, loading = false }, setAnswer] = useState<Answer>({ items: SERVICES.map(row) });
		const [values, setValues] = useState(initial);
		land = setAnswer;

		return (
			<Combobox
				multiple
				aria-label="Service"
				placeholder="Select services..."
				searchInputProps={{ placeholder: 'Search', filter: false, loading }}
				items={items}
				{...props}
				value={values}
				onChange={(next) => {
					onChange(next);
					setValues(next);
				}}
			/>
		);
	}

	render(<Services />);

	return (names, loading) => {
		act(() => {
			land({ items: names.map(row), loading });
		});
	};
}

function rowTexts(): (string | null)[] {
	return screen.queryAllByRole('option').map((option) => option.textContent);
}

function highlighted(): (string | null)[] {
	return screen
		.queryAllByRole('option')
		.filter((option) => option.hasAttribute('data-highlighted'))
		.map((option) => option.textContent);
}

async function reach(name: string): Promise<void> {
	for (let step = 0; step < 8 && highlighted()[0] !== name; step += 1) {
		await userEvent.keyboard('{ArrowDown}');
	}

	expect(highlighted()).toEqual([name]);
}

async function removeLastChip(): Promise<void> {
	act(() => {
		trigger().focus();
	});
	await userEvent.keyboard('{ArrowLeft}{Delete}');

	expect(onChange).toHaveBeenCalledExactlyOnceWith(['checkout']);
	onChange.mockClear();
}

beforeEach(() => {
	onChange.mockClear();
});

type Case = {
	name: string;
	initial: string[];
	props: Extra;
	before?: () => Promise<void>;
	/** What was selected before the pick and stays selected after it. */
	kept: string[];
	/** The rows above those of `items` with no query. */
	lead: string[];
};

const CASES: Case[] = [
	{
		name: 'allItem on',
		initial: [ALL.value],
		props: { allItem: ALL },
		kept: [],
		lead: ['All services'],
	},
	{
		name: 'selectedFirst',
		initial: ['checkout'],
		props: { selectedFirst: true },
		kept: ['checkout'],
		lead: ['checkout'],
	},
	{
		name: 'a chip removed by keyboard',
		initial: ['checkout', 'cart'],
		props: {},
		before: removeLastChip,
		kept: ['checkout'],
		lead: ['checkout'],
	},
];

describe.each(CASES)('Combobox Enter on a server-side list with $name', (testCase) => {
	const { initial, props, before, kept, lead } = testCase;

	describe.each([
		['plain', false],
		['virtualized', true],
	])('%s', (_name, virtualized) => {
		async function open(extra: Extra = {}): Promise<(names: string[], loading?: boolean) => void> {
			const answer = renderServer(initial, { ...props, ...extra, virtualized });
			await before?.();
			await openCombobox('Service');

			return answer;
		}

		it('picks the answer to the query', async () => {
			const answer = await open();
			await userEvent.keyboard('cart');
			answer(['cart']);

			expect(rowTexts()).toEqual(['cart']);
			expect(highlighted()).toEqual(['cart']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledExactlyOnceWith([...kept, 'cart']);
		});

		it('picks the reached row after another lands above it', async () => {
			const answer = await open();
			await reach('search');
			answer(['new', ...SERVICES]);

			await waitFor(() => {
				expect(highlighted()).toEqual(['search']);
			});
			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledExactlyOnceWith([...kept, 'search']);
		});

		it('picks nothing once the reached row is gone, until the user moves', async () => {
			const answer = await open();
			await reach('billing');
			answer(['cart', 'search', 'new']);

			expect(rowTexts()).toEqual([...lead, 'cart', 'search', 'new']);
			expect(highlighted()).toEqual([]);

			await userEvent.keyboard('{ArrowDown}');
			expect(highlighted()).toEqual([lead[0]]);

			await userEvent.keyboard('{ArrowDown}{Enter}');
			expect(onChange).toHaveBeenCalledExactlyOnceWith([...kept, 'cart']);
		});

		it('picks nothing while the answer is pending, then the answer', async () => {
			const answer = await open();
			await userEvent.keyboard('cart');
			answer(SERVICES, true);

			expect(rowTexts()).toEqual(SERVICES);
			expect(highlighted()).toEqual([]);

			await userEvent.keyboard('{Enter}');
			expect(onChange).not.toHaveBeenCalled();
			expect(searchInput()).toHaveValue('cart');

			answer(['cart']);
			await waitFor(() => {
				expect(highlighted()).toEqual(['cart']);
			});
			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledExactlyOnceWith([...kept, 'cart']);
		});

		it('adds the created value while the answer is pending', async () => {
			const answer = await open({ allowCreate: true });
			await userEvent.keyboard('new');
			answer(SERVICES, true);
			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledExactlyOnceWith([...kept, 'new']);
		});
	});
});

describe('Combobox order of the rows of a server-side query', () => {
	it('is the create row, the answer, the selected values that match, then the "all" row', async () => {
		const answer = renderServer(['checkout', 'all-custom', 'other'], {
			allItem: ALL,
			allowCreate: true,
		});
		await openCombobox('Service');
		await userEvent.keyboard('al');
		answer(['alerts'], true);

		expect(rowTexts()).toEqual(['Create "al"', 'alerts']);

		answer(['alerts']);

		expect(rowTexts()).toEqual(['Create "al"', 'alerts', 'all-custom', 'All services']);
	});
});

describe.each([
	['plain', false],
	['virtualized', true],
])('Combobox highlight on a row a pending answer hides (%s)', (_name, virtualized) => {
	it.each([
		{ kind: 'selected value', initial: ['sea'], query: 's', name: 'sea', picked: [] },
		{ kind: '"all" row', initial: [], query: 'se', name: 'All services', picked: [ALL.value] },
	])('comes back with the $kind', async ({ initial, query, name, picked }) => {
		const answer = renderServer(initial, { allItem: ALL, virtualized });
		await openCombobox('Service');
		await userEvent.keyboard(query);
		answer(['search']);
		await reach(name);
		answer(['search'], true);

		expect(rowTexts()).toEqual(['search']);
		expect(highlighted()).toEqual([]);

		await userEvent.keyboard('{Enter}');

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveValue(query);

		answer(['search']);

		expect(highlighted()).toEqual([name]);

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenCalledExactlyOnceWith(picked);
	});

	it('goes to the first match when the user types meanwhile', async () => {
		const answer = renderServer(['sea'], { virtualized });
		await openCombobox('Service');
		await userEvent.keyboard('s');
		answer(['search']);
		await reach('sea');
		answer(['search'], true);
		await userEvent.keyboard('e');
		answer(['search']);

		expect(rowTexts()).toEqual(['search', 'sea']);
		expect(highlighted()).toEqual(['search']);
	});

	it('stays where the user moves meanwhile', async () => {
		const answer = renderServer(['sea'], { virtualized });
		await openCombobox('Service');
		await userEvent.keyboard('s');
		answer(['search', 'sessions']);
		await reach('sea');
		answer(['search', 'sessions'], true);
		await reach('sessions');
		answer(['search', 'sessions']);

		expect(highlighted()).toEqual(['sessions']);
	});

	it('does not come back when the answer leaves the row out, and Enter closes', async () => {
		const answer = renderServer([], { virtualized });
		await openCombobox('Service');
		await userEvent.keyboard('c');
		await reach('billing');
		answer(['cart'], true);
		answer(['cart']);
		answer(SERVICES);

		expect(highlighted()).toEqual([]);

		await userEvent.keyboard('{Enter}');
		await waitFor(() => {
			expect(trigger()).toHaveAttribute('aria-expanded', 'false');
		});

		expect(onChange).not.toHaveBeenCalled();
	});
});

describe('Combobox Enter with a selected row that holds an empty string', () => {
	const EVERY: ComboboxOptionItemType = { type: 'item', value: '', label: 'All services' };

	it.each([
		['plain', false],
		['virtualized', true],
	])('picks the answer, not that row (%s)', async (_name, virtualized) => {
		const onPick = vi.fn();

		function Service(): ReactElement {
			const [query, setQuery] = useState('');
			const [value, setValue] = useState<string | undefined>('');

			return (
				<Combobox
					aria-label="Service"
					placeholder="Select a service..."
					virtualized={virtualized}
					searchInputProps={{ placeholder: 'Search', filter: false, onChange: setQuery }}
					items={query === '' ? [EVERY, ...SERVICES.map(row)] : [row('cart')]}
					value={value}
					onChange={(next) => {
						onPick(next);
						setValue(next);
					}}
				/>
			);
		}

		render(<Service />);
		await openCombobox('Service');
		expect(highlighted()).toEqual(['All services']);

		await userEvent.keyboard('cart');
		expect(rowTexts()).toEqual(['cart']);

		await userEvent.keyboard('{Enter}');

		expect(onPick).toHaveBeenCalledExactlyOnceWith('cart');
		expect(trigger()).toHaveTextContent('cart');
	});
});

describe('Combobox Enter after a separator turned the query into values', () => {
	it('stays idle when an answer moves the highlight', async () => {
		const answer = renderServer([], { allowCreate: true, createSeparators: [','] });
		await openCombobox('Service');
		await userEvent.keyboard('cart,');

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['cart']);

		answer(['new', ...SERVICES]);
		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(searchInput()).toHaveFocus();
	});
});

describe('Combobox highlight of a list that filters itself', () => {
	const LOCAL = { placeholder: 'Search' };

	it('goes back to the "all" row that is on when the query is cleared', async () => {
		renderServer([ALL.value], { allItem: ALL, searchInputProps: LOCAL });
		await openCombobox('Service');
		await userEvent.keyboard('c');
		expect(highlighted()).toEqual(['checkout']);

		await userEvent.keyboard('{Backspace}');

		expect(highlighted()).toEqual(['All services']);
	});

	it('stays on a locked row after an "only" press on it cleared the query', async () => {
		const locked = (value: string): ComboboxOptionItemType => ({
			...row(value),
			removeDisabled: true,
		});
		renderServer(['checkout', 'billing', 'cart'], {
			allowOnly: true,
			searchInputProps: LOCAL,
			items: [locked('checkout'), locked('billing'), row('cart'), row('search')],
		});
		await openCombobox('Service');
		await userEvent.keyboard('bill');
		expect(highlighted()).toEqual(['billing']);
		// Not a real press, which waits for the row to be enabled.
		act(() => {
			screen
				.getByRole('option', { name: 'billing' })
				.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, altKey: true }));
		});

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['checkout', 'billing']);
		expect(searchInput()).toHaveValue('');
		await waitFor(() => {
			expect(highlighted()).toEqual(['billing']);
		});
	});
});
