import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as realUserEvent } from 'vitest/browser';
import { Combobox } from '../index.js';
import type { ComboboxItemType, ComboboxOptionItemType } from '../types.js';
import { openCombobox, searchInput } from './combobox.test-utils.js';

const SERVICES = ['checkout', 'billing', 'cart', 'search'];

function row(value: string): ComboboxOptionItemType {
	return { type: 'item', value, label: value };
}

function rowTexts(): string[] {
	return screen.queryAllByRole('option').map((option) => option.textContent ?? '');
}

function highlighted(): string[] {
	return screen
		.queryAllByRole('option')
		.filter((option) => option.hasAttribute('data-highlighted'))
		.map((option) => option.textContent ?? '');
}

async function reach(name: string): Promise<void> {
	for (let step = 0; step < 12 && highlighted()[0] !== name; step += 1) {
		await userEvent.keyboard('{ArrowDown}');
	}

	expect(highlighted()).toEqual([name]);
}

type Answer = { items: ComboboxItemType[]; loading?: boolean; rootLoading?: boolean };

/**
 * A combobox whose rows a server filters. `answer` lands a response.
 */
function renderServer(
	first: Answer,
	props: {
		multiple?: boolean;
		virtualized?: boolean;
		allowCreate?: boolean;
		start?: string[];
		filter?: boolean;
	} = {},
): { onChange: ReturnType<typeof vi.fn>; answer: (next: Answer) => void } {
	const onChange = vi.fn();
	const { multiple = true, start = [], filter = false, ...rest } = props;
	let land: (next: Answer) => void = () => {};

	function Server(): ReactNode {
		const [{ items, loading, rootLoading }, setAnswer] = useState(first);
		land = setAnswer;

		const shared = {
			...rest,
			'aria-label': 'Framework',
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search', filter, loading },
			loading: rootLoading,
			items,
			testId: 'cb',
			onChange,
		};

		return multiple ? (
			<Combobox {...shared} multiple defaultValue={start} />
		) : (
			<Combobox {...shared} defaultValue={start[0]} />
		);
	}

	render(<Server />);

	return { onChange, answer: (next) => act(() => land(next)) };
}

describe('Combobox rows it adds itself to a server-side search', () => {
	it('picks the match on Enter, not the selected row the answer left out', async () => {
		const { onChange, answer } = renderServer(
			{ items: SERVICES.map(row) },
			{ start: ['checkout'] },
		);
		await openCombobox();
		await userEvent.keyboard('cart');
		answer({ items: [row('cart')] });

		expect(rowTexts()).toEqual(['cart']);
		expect(screen.getByTestId('cb-chip-checkout')).toHaveTextContent('checkout');

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(['checkout', 'cart']);
	});

	it('lists the ones that match the query after the rows of the answer', async () => {
		const labelled: ComboboxOptionItemType = {
			type: 'item',
			value: 'svc-1',
			label: 'Café cart',
		};
		const { answer } = renderServer(
			{ items: [...SERVICES.map(row), labelled] },
			{ start: ['svc-1', 'checkout', 'cart-custom', 'other'] },
		);
		await openCombobox();

		// Without a query they lead the list.
		expect(rowTexts()).toEqual(['cart-custom', 'other', ...SERVICES, 'Café cart']);

		await userEvent.keyboard('ca');
		answer({ items: [row('cart')] });

		expect(rowTexts()).toEqual(['cart', 'Café cart', 'cart-custom']);
		expect(highlighted()).toEqual(['cart']);

		await userEvent.clear(searchInput());

		expect(rowTexts()).toEqual(['Café cart', 'checkout', 'cart-custom', 'other', 'cart']);
	});

	it('hides them while the answer to a query is on its way', async () => {
		const { answer } = renderServer(
			{ items: SERVICES.map(row) },
			{ start: ['cart', 'cart-custom'] },
		);
		await openCombobox();
		await userEvent.keyboard('car');
		answer({ items: [], loading: true });

		expect(rowTexts()).toEqual([]);

		answer({ items: [row('carbon')] });

		expect(rowTexts()).toEqual(['carbon', 'cart', 'cart-custom']);
		expect(highlighted()).toEqual(['carbon']);
	});

	it('keeps them while loading with no query', async () => {
		renderServer({ items: [row('billing')], loading: true }, { start: ['cart-custom'] });
		await openCombobox();

		expect(rowTexts()).toEqual(['cart-custom', 'billing']);
	});

	it('keeps the create row first', async () => {
		const { answer } = renderServer(
			{ items: SERVICES.map(row) },
			{ start: ['cart-custom'], allowCreate: true },
		);
		await openCombobox();
		await userEvent.keyboard('car');
		answer({ items: [row('cart')] });

		expect(rowTexts()).toEqual(['Create "car"', 'cart', 'cart-custom']);
	});

	it('keeps the order of a list that filters itself', async () => {
		renderServer({ items: SERVICES.map(row) }, { start: ['cart-custom'], filter: true });
		await openCombobox();
		await userEvent.keyboard('cart');

		expect(rowTexts()).toEqual(['cart-custom', 'cart']);
	});
});

const NAMES = ['http.a', 'http.b', 'http.c'];

describe.each([{ virtualized: false }, { virtualized: true }])(
	'Combobox highlight while rows change, virtualized: $virtualized',
	({ virtualized }) => {
		it.each([{ multiple: true }, { multiple: false }])(
			'follows the row reached with a key, multiple: $multiple',
			async ({ multiple }) => {
				const { onChange, answer } = renderServer(
					{ items: NAMES.map(row) },
					{ virtualized, multiple },
				);
				await openCombobox();
				await reach('http.c');
				answer({ items: ['http.new', ...NAMES].map(row) });

				expect(highlighted()).toEqual(['http.c']);

				await userEvent.keyboard('{Enter}');

				expect(onChange).toHaveBeenLastCalledWith(multiple ? ['http.c'] : 'http.c');
			},
		);

		it('follows it when rows above it leave, and when the rows are reordered', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await reach('http.c');
			answer({ items: [row('http.c')] });

			expect(highlighted()).toEqual(['http.c']);

			answer({ items: ['http.b', 'http.c', 'http.a'].map(row) });

			expect(highlighted()).toEqual(['http.c']);

			answer({ items: ['http.c', 'http.b', 'http.a'].map(row) });

			expect(highlighted()).toEqual(['http.c']);

			await userEvent.keyboard('{ArrowDown}');

			expect(highlighted()).toEqual(['http.b']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.b']);
		});

		it('follows it into a group', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await reach('http.b');
			answer({
				items: [
					{ type: 'group', value: 'new', label: 'New', items: [row('http.x'), row('http.y')] },
					{ type: 'group', value: 'old', label: 'Old', items: NAMES.map(row) },
				],
			});

			expect(highlighted()).toEqual(['http.b']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.b']);
		});

		it('follows the row reached with the pointer', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await userEvent.hover(screen.getByRole('option', { name: 'http.b' }));

			expect(highlighted()).toEqual(['http.b']);

			answer({ items: ['http.new', ...NAMES].map(row) });

			expect(highlighted()).toEqual(['http.b']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.b']);
		});

		it('follows it while the rows move under a pointer at rest', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await realUserEvent.hover(screen.getByRole('option', { name: 'http.b' }));

			expect(highlighted()).toEqual(['http.b']);

			// The browser tells the page the row left the pointer one frame after the change.
			for (const names of [['http.new', ...NAMES], ['http.b'], ['x', 'y', 'z', 'http.b']]) {
				answer({ items: names.map(row) });
				await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

				expect(highlighted()).toEqual(['http.b']);
			}

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.b']);
		});

		it('drops the highlight when the pointer leaves the rows after they change', async () => {
			const { answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await realUserEvent.hover(screen.getByRole('option', { name: 'http.b' }));
			answer({ items: ['http.new', ...NAMES].map(row) });
			await realUserEvent.hover(screen.getByRole('option', { name: 'http.c' }));

			expect(highlighted()).toEqual(['http.c']);

			await realUserEvent.hover(searchInput());

			expect(highlighted()).toEqual([]);
		});

		it('highlights nothing once it is gone, and Enter picks nothing', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await reach('http.b');
			answer({ items: ['http.a', 'http.c', 'http.d'].map(row) });

			expect(highlighted()).toEqual([]);
			expect(searchInput()).not.toHaveAttribute('aria-activedescendant');

			// It does not come back on its own either.
			answer({ items: NAMES.map(row) });

			expect(highlighted()).toEqual([]);

			await userEvent.keyboard('{Enter}');

			expect(onChange).not.toHaveBeenCalled();
		});

		it('picks the row the user reaches after that', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await reach('http.b');
			answer({ items: ['http.a', 'http.c', 'http.d'].map(row) });
			await userEvent.keyboard('{ArrowDown}');

			expect(highlighted()).toEqual(['http.a']);

			await userEvent.keyboard('{ArrowDown}');

			expect(highlighted()).toEqual(['http.c']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.c']);
		});

		it('highlights the first row again on the next keystroke after that', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await reach('http.b');
			answer({ items: ['http.a', 'http.c'].map(row) });
			await userEvent.keyboard('h');

			expect(highlighted()).toEqual(['http.a']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.a']);
		});

		it('picks a row reached after the query was typed and cleared', async () => {
			const { onChange } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await userEvent.keyboard('a{Backspace}{ArrowDown}');

			expect(highlighted()).toEqual(['http.b']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.b']);
		});

		it('keeps the first row highlighted while the user only types', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await userEvent.keyboard('h');
			answer({ items: ['http.new', ...NAMES].map(row) });

			expect(highlighted()).toEqual(['http.new']);

			answer({ items: [], loading: true });
			answer({ items: ['http.late', ...NAMES].map(row) });

			expect(highlighted()).toEqual(['http.late']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.late']);
		});

		it('keeps the first row highlighted while a selected row changes place', async () => {
			const { onChange, answer } = renderServer(
				{ items: NAMES.map(row) },
				{ virtualized, start: ['http.b'] },
			);
			await openCombobox();
			await userEvent.keyboard('h');
			answer({ items: ['http.new', ...NAMES].map(row) });

			expect(highlighted()).toEqual(['http.new']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.b', 'http.new']);
		});

		it('follows the reached row past a selected one that changes place, then drops it', async () => {
			const { answer } = renderServer(
				{ items: NAMES.map(row) },
				{ virtualized, start: ['http.b'] },
			);
			await openCombobox();
			await reach('http.c');
			answer({ items: ['http.new', ...NAMES].map(row) });

			expect(highlighted()).toEqual(['http.c']);

			answer({ items: ['http.new', 'http.newer', 'http.a', 'http.b'].map(row) });

			expect(highlighted()).toEqual([]);
		});

		it('stays on the selected row it opened on', async () => {
			const { answer } = renderServer(
				{ items: NAMES.map(row) },
				{ virtualized, start: ['http.b'] },
			);
			await openCombobox();

			await waitFor(() => {
				expect(highlighted()).toEqual(['http.b']);
			});

			answer({ items: ['http.new', ...NAMES].map(row) });

			expect(highlighted()).toEqual(['http.b']);
		});

		it('keeps the picked row highlighted when the whole list comes back', async () => {
			const { onChange, answer } = renderServer({ items: SERVICES.map(row) }, { virtualized });
			await openCombobox();
			await userEvent.keyboard('cart');
			answer({ items: [row('cart')] });
			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['cart']);

			answer({ items: SERVICES.map(row) });

			expect(highlighted()).toEqual(['cart']);
		});

		it('keeps the reached row over the loading row', async () => {
			const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized });
			await openCombobox();
			await reach('http.b');
			answer({ items: NAMES.map(row), rootLoading: true });
			answer({ items: ['http.new', ...NAMES].map(row) });

			expect(highlighted()).toEqual(['http.b']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['http.b']);
		});
	},
);

describe.each([
	{ virtualized: false, multiple: true },
	{ virtualized: false, multiple: false },
	{ virtualized: true, multiple: true },
	{ virtualized: true, multiple: false },
])(
	'Combobox Enter before the answer lands, virtualized: $virtualized, multiple: $multiple',
	({ virtualized, multiple }) => {
		const pending = { items: SERVICES.map(row), loading: true };
		const picked = (value: string): string | string[] => (multiple ? [value] : value);

		it('picks nothing from the old list, keeps the popup open, then picks the first answer', async () => {
			const { onChange, answer } = renderServer(pending, { virtualized, multiple });
			await openCombobox();
			await userEvent.keyboard('cart');

			expect(rowTexts()).toEqual(SERVICES);
			expect(highlighted()).toEqual([]);
			expect(searchInput()).not.toHaveAttribute('aria-activedescendant');

			await userEvent.keyboard('{Enter}{Enter}');

			expect(onChange).not.toHaveBeenCalled();
			expect(searchInput()).toHaveValue('cart');
			expect(searchInput()).toHaveFocus();

			answer({ items: ['cart', 'cartography'].map(row) });

			expect(highlighted()).toEqual(['cart']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(picked('cart'));
		});

		it('drops the first row when the request starts after the keystroke', async () => {
			const { onChange, answer } = renderServer(
				{ items: SERVICES.map(row) },
				{ virtualized, multiple },
			);
			await openCombobox();
			await userEvent.keyboard('c');

			expect(highlighted()).toEqual(['checkout']);

			answer(pending);

			expect(highlighted()).toEqual([]);

			await userEvent.keyboard('{Enter}');

			expect(onChange).not.toHaveBeenCalled();
			expect(searchInput()).toBeInTheDocument();
		});

		it('picks a row reached with a key', async () => {
			const { onChange } = renderServer(pending, { virtualized, multiple });
			await openCombobox();
			await userEvent.keyboard('c{ArrowDown}{ArrowDown}');

			expect(highlighted()).toEqual(['billing']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledWith(picked('billing'));
		});

		it('picks a row reached with the pointer', async () => {
			const { onChange, answer } = renderServer(pending, { virtualized, multiple });
			await openCombobox();
			await userEvent.keyboard('c');
			await userEvent.hover(screen.getByRole('option', { name: 'cart' }));

			expect(highlighted()).toEqual(['cart']);

			answer({ items: ['carbon', 'cart'].map(row) });

			expect(highlighted()).toEqual(['cart']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledWith(picked('cart'));
		});

		it('adds the create row', async () => {
			const { onChange } = renderServer(pending, { virtualized, multiple, allowCreate: true });
			await openCombobox();
			await userEvent.keyboard('new');

			expect(highlighted()).toEqual(['Create "new"']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledWith(picked('new'));
		});

		it('picks the first row when nothing says an answer is on its way', async () => {
			const { onChange } = renderServer({ items: SERVICES.map(row) }, { virtualized, multiple });
			await openCombobox();
			await userEvent.keyboard('cart{Enter}');

			expect(onChange).toHaveBeenCalledWith(picked('checkout'));
		});

		it('closes on Enter with nothing highlighted once the answer is in', async () => {
			const { onChange, answer } = renderServer(pending, { virtualized, multiple });
			await openCombobox();
			await userEvent.keyboard('c{ArrowDown}');
			answer({ items: [row('cart')] });

			expect(highlighted()).toEqual([]);

			await userEvent.keyboard('{Enter}');

			await waitFor(() => {
				expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveAttribute(
					'aria-expanded',
					'false',
				);
			});
			expect(onChange).not.toHaveBeenCalled();
		});
	},
);

describe('Combobox highlight in a long virtual list', () => {
	it('scrolls to the reached row when it lands outside the rows in view', async () => {
		const many = Array.from({ length: 300 }, (_, index) => `new.${index}`);
		const { onChange, answer } = renderServer({ items: NAMES.map(row) }, { virtualized: true });
		await openCombobox();
		await reach('http.c');
		answer({ items: [...many, ...NAMES].map(row) });

		await waitFor(() => {
			expect(highlighted()).toEqual(['http.c']);
		});

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenLastCalledWith(['http.c']);
	});
});
