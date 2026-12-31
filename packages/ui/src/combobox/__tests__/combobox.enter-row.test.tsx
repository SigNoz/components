import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cdp, userEvent as realUserEvent } from 'vitest/browser';
import { required } from '../../__tests__/test-utils.js';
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
		createOnBlur?: boolean;
		start?: string[];
		filter?: boolean;
		inForm?: () => void;
	} = {},
): { onChange: ReturnType<typeof vi.fn>; answer: (next: Answer) => void } {
	const onChange = vi.fn();
	const { multiple = true, start = [], filter = false, inForm, ...rest } = props;
	let land: (next: Answer) => void = () => {};

	function Server(): ReactNode {
		const [{ items, loading, rootLoading }, setAnswer] = useState(first);
		const [host, setHost] = useState<HTMLElement | null>(null);
		land = setAnswer;

		const shared = {
			...rest,
			'aria-label': 'Framework',
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search', filter, loading },
			loading: rootLoading,
			items,
			testId: 'cb',
			container: inForm === undefined ? undefined : host,
			onChange,
		};

		const combobox = multiple ? (
			<Combobox {...shared} multiple defaultValue={start} />
		) : (
			<Combobox {...shared} defaultValue={start[0]} />
		);

		return inForm === undefined ? (
			combobox
		) : (
			<form
				onSubmit={(event) => {
					event.preventDefault();
					inForm();
				}}
			>
				{combobox}
				<div ref={setHost} />
				<button type="submit">Save</button>
			</form>
		);
	}

	render(
		<>
			{/* Above the field, where the popup does not cover it from a real pointer. */}
			<p>Outside text</p>
			<Server />
		</>,
	);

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

		it.each([{ leaves: false }, { leaves: true }])(
			'picks the answer that lands with the pointer over the rows, which leaves them: $leaves',
			async ({ leaves }) => {
				const { onChange, answer } = renderServer(
					{ items: SERVICES.map(row) },
					{ virtualized, multiple },
				);
				await openCombobox();
				await realUserEvent.hover(screen.getByRole('option', { name: 'cart' }));
				await userEvent.keyboard('cart');
				answer({ items: SERVICES.map(row), loading: true });

				expect(highlighted()).toEqual([]);

				answer({ items: [row('cart')] });

				if (leaves) {
					await realUserEvent.hover(searchInput());
				}

				// The browser tells the page the row left the pointer one frame after the change.
				await act(() => new Promise((resolve) => setTimeout(resolve, 100)));

				expect(highlighted()).toEqual(['cart']);

				await userEvent.keyboard('{Enter}');

				expect(onChange).toHaveBeenLastCalledWith(picked('cart'));
			},
		);

		it('picks the answer when the pointer leaves the rows before it lands', async () => {
			const { onChange, answer } = renderServer(
				{ items: SERVICES.map(row) },
				{ virtualized, multiple },
			);
			await openCombobox();
			await realUserEvent.hover(screen.getByRole('option', { name: 'cart' }));
			await userEvent.keyboard('cart');
			answer({ items: SERVICES.map(row), loading: true });
			await realUserEvent.hover(searchInput());
			answer({ items: [row('cart')] });

			expect(highlighted()).toEqual(['cart']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(picked('cart'));
		});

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

		it('submits no form around the popup on that Enter', async () => {
			const onSubmit = vi.fn();
			const { onChange, answer } = renderServer(pending, {
				virtualized,
				multiple,
				inForm: onSubmit,
			});
			await openCombobox();
			await userEvent.keyboard('c');
			await reach('billing');
			answer({ items: [row('cart')] });

			expect(highlighted()).toEqual([]);

			// A real key, since only that one submits a form.
			await realUserEvent.keyboard('{Enter}');

			await waitFor(() => {
				expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveAttribute(
					'aria-expanded',
					'false',
				);
			});
			expect(onSubmit).not.toHaveBeenCalled();
			expect(onChange).not.toHaveBeenCalled();
		});

		describe('with typed text and the reached row gone', () => {
			async function loseReachedRow(createOnBlur: boolean): Promise<ReturnType<typeof vi.fn>> {
				const { onChange, answer } = renderServer(pending, {
					virtualized,
					multiple,
					allowCreate: true,
					createOnBlur,
				});
				await openCombobox();
				await userEvent.keyboard('car');
				await reach('billing');
				answer({ items: [row('cart')] });

				expect(highlighted()).toEqual([]);

				return onChange;
			}

			async function expectClosed(): Promise<void> {
				await waitFor(() => {
					expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveAttribute(
						'aria-expanded',
						'false',
					);
				});
			}

			it.each([true, false])(
				'closes on Enter and adds nothing, createOnBlur: %s',
				async (createOnBlur) => {
					const onChange = await loseReachedRow(createOnBlur);
					await userEvent.keyboard('{Enter}');
					await expectClosed();
					// The field loses the focus after the popup is gone.
					await userEvent.tab();

					expect(onChange).not.toHaveBeenCalled();
				},
			);

			it.each([
				['a press outside', () => userEvent.click(screen.getByText('Outside text'))],
				['Tab', () => userEvent.tab()],
			])('adds the text on %s with createOnBlur', async (_name, leave) => {
				const onChange = await loseReachedRow(true);
				await leave();
				await expectClosed();

				expect(onChange.mock.calls).toEqual([[picked('car')]]);
			});

			it('picks the create row on Enter once the user types on', async () => {
				const onChange = await loseReachedRow(true);
				await userEvent.keyboard('d{Enter}');

				expect(onChange.mock.calls).toEqual([[picked('card')]]);
			});
		});
	},
);

describe.each([
	{ virtualized: false, multiple: true },
	{ virtualized: false, multiple: false },
	{ virtualized: true, multiple: true },
	{ virtualized: true, multiple: false },
])(
	'Combobox Enter after a cleared query, virtualized: $virtualized, multiple: $multiple',
	({ virtualized, multiple }) => {
		it.each([{ start: [] }, { start: ['billing'] }])(
			'picks nothing until the answer lands, selected: $start',
			async ({ start }) => {
				const { onChange, answer } = renderServer(
					{ items: SERVICES.map(row) },
					{ virtualized, multiple, start },
				);
				await openCombobox();
				await userEvent.keyboard('b');
				answer({ items: ['billing', 'bin'].map(row) });
				await userEvent.keyboard('{Backspace}');
				answer({ items: ['billing', 'bin'].map(row), loading: true });

				expect(highlighted()).toEqual([]);

				await userEvent.keyboard('{Enter}');

				expect(onChange).not.toHaveBeenCalled();
				expect(searchInput()).toHaveFocus();

				answer({ items: SERVICES.map(row) });

				expect(highlighted()).toEqual([start[0] ?? 'checkout']);
			},
		);

		it('keeps the highlight over a later load when the answer came with no loading', async () => {
			const { onChange, answer } = renderServer(
				{ items: SERVICES.map(row) },
				{ virtualized, multiple },
			);
			await openCombobox();
			await userEvent.keyboard('b{Backspace}');
			answer({ items: SERVICES.map(row) });
			answer({ items: SERVICES.map(row), loading: true });

			expect(highlighted()).toEqual(['checkout']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledWith(multiple ? ['checkout'] : 'checkout');
		});

		it('picks a row the user reaches before it lands', async () => {
			const { onChange } = renderServer(
				{ items: SERVICES.map(row), loading: true },
				{ virtualized, multiple },
			);
			await openCombobox();
			await userEvent.keyboard('b{Backspace}');

			expect(highlighted()).toEqual([]);

			await userEvent.keyboard('{ArrowDown}{Enter}');

			expect(onChange).toHaveBeenCalledWith(multiple ? ['checkout'] : 'checkout');
		});

		it('leaves the selected row highlighted on an open that is still loading', async () => {
			renderServer(
				{ items: SERVICES.map(row), loading: true },
				{ virtualized, multiple, start: ['billing'] },
			);
			await openCombobox();

			await waitFor(() => {
				expect(highlighted()).toEqual(['billing']);
			});
		});
	},
);

describe.each([
	{ virtualized: false, filter: true },
	{ virtualized: false, filter: false },
	{ virtualized: true, filter: true },
	{ virtualized: true, filter: false },
])(
	'Combobox Enter on a settled list, virtualized: $virtualized, filter: $filter',
	({ virtualized, filter }) => {
		it.each([{ multiple: true }, { multiple: false }])(
			'keeps the popup and the query over an empty list, multiple: $multiple',
			async ({ multiple }) => {
				const onSubmit = vi.fn();
				const { onChange, answer } = renderServer(
					{ items: SERVICES.map(row) },
					{ virtualized, filter, multiple, inForm: onSubmit },
				);
				await openCombobox();
				await userEvent.keyboard('zz');

				if (!filter) {
					answer({ items: [] });
				}

				expect(rowTexts()).toEqual([]);

				// A real key, since only that one submits a form.
				await realUserEvent.keyboard('{Enter}');

				expect(searchInput()).toHaveValue('zz');
				expect(searchInput()).toHaveFocus();
				expect(onChange).not.toHaveBeenCalled();
				expect(onSubmit).not.toHaveBeenCalled();
			},
		);

		it('moves to the next row when the user unticks one that leaves with it', async () => {
			const { onChange } = renderServer(
				{ items: SERVICES.map(row) },
				{ virtualized, filter, start: ['aa', 'bb', 'cc', 'cart'] },
			);
			await openCombobox();
			await reach('bb');
			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['aa', 'cc', 'cart']);
			expect(highlighted()).toEqual(['cc']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['aa', 'cart']);
			expect(highlighted()).toEqual(['checkout']);

			await userEvent.keyboard('{ArrowDown}');

			expect(highlighted()).toEqual(['billing']);
		});

		it('moves to the last row when that one was the last', async () => {
			const { onChange } = renderServer(
				{ items: [] },
				{ virtualized, filter, start: ['aa', 'bb'] },
			);
			await openCombobox();
			await reach('bb');
			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['aa']);
			expect(highlighted()).toEqual(['aa']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith([]);
		});

		it.each([{ multiple: true }, { multiple: false }])(
			'picks the first match over the selected one, multiple: $multiple',
			async ({ multiple }) => {
				const { onChange } = renderServer(
					{ items: ['search', 'sea'].map(row) },
					{ virtualized, filter, multiple, start: ['sea'] },
				);
				await openCombobox();
				await userEvent.keyboard('s');

				expect(highlighted()).toEqual(['search']);

				await userEvent.keyboard('{Enter}');

				expect(onChange).toHaveBeenCalledWith(multiple ? ['sea', 'search'] : 'search');
			},
		);

		it('highlights the first row after a hint is picked', async () => {
			renderServer(
				{
					items: [
						{ type: 'hint', value: 'h1', label: 'H1', insertValue: 'zz' },
						{ type: 'hint', value: 'h2', label: 'H2', insertValue: 'c' },
						...['cart', 'carbon', 'card'].map(row),
					],
				},
				{ virtualized, filter },
			);
			await openCombobox();
			await reach('H2');
			await userEvent.keyboard('{Enter}');

			expect(searchInput()).toHaveValue('c');
			expect(highlighted()).toEqual(['cart']);
		});

		it('highlights the first row after the query is cleared', async () => {
			renderServer({ items: SERVICES.map(row) }, { virtualized, filter });
			await openCombobox();
			await userEvent.keyboard('c{ArrowDown}');

			expect(highlighted()).not.toEqual(['checkout']);

			await userEvent.keyboard('{Backspace}');

			expect(highlighted()).toEqual(['checkout']);
		});

		it('stays on a row unticked after the query is cleared', async () => {
			const { onChange } = renderServer(
				{ items: SERVICES.map(row) },
				{ virtualized, filter, start: ['cart'] },
			);
			await openCombobox();
			await userEvent.keyboard('c{Backspace}');

			expect(highlighted()).toEqual(['cart']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith([]);
			expect(highlighted()).toEqual(['cart']);
		});

		it('starts at the top after a query is used to untick the only value', async () => {
			const { onChange, answer } = renderServer(
				{ items: SERVICES.map(row) },
				{ virtualized, filter, start: ['cart'] },
			);
			await openCombobox();
			await userEvent.keyboard('cart');

			if (!filter) {
				answer({ items: [row('cart')] });
			}

			expect(highlighted()).toEqual(['cart']);

			await userEvent.keyboard('{Enter}');
			answer({ items: SERVICES.map(row) });

			expect(onChange).toHaveBeenLastCalledWith([]);
			expect(highlighted()).toEqual([]);

			await userEvent.keyboard('{ArrowDown}');

			expect(highlighted()).toEqual(['checkout']);
		});

		it('moves on the first arrow key after a keystroke', async () => {
			const { answer } = renderServer(
				{
					items: [
						{ type: 'group', value: 'g', label: 'G', items: ['cart', 'bill'].map(row) },
						row('carbon'),
					],
				},
				{ virtualized, filter },
			);
			await openCombobox();
			await userEvent.keyboard('b');

			if (!filter) {
				answer({ items: ['bill', 'carbon'].map(row) });
			}

			expect(highlighted()).toEqual(['bill']);

			await userEvent.keyboard('{ArrowDown}');

			expect(highlighted()).toEqual(['carbon']);
		});
	},
);

describe('Combobox highlight in a long virtual list', () => {
	it.each([
		// As after each `onRenderedItemsChange`.
		{ change: 'the same rows, mapped again', added: [], deltaY: 635 },
		// A short turn, which leaves the row mounted.
		{ change: 'a new row above them', added: [row('new')], deltaY: 150 },
	])('stays where the wheel scrolled it over $change', async ({ added, deltaY }) => {
		let hosts = Array.from({ length: 1000 }, (_, index) => row(`host.${index}`));
		const { answer } = renderServer({ items: hosts }, { virtualized: true });
		await openCombobox();
		const hovered = await screen.findByRole('option', { name: 'host.4' });
		await realUserEvent.hover(hovered);

		expect(highlighted()).toEqual(['host.4']);

		const { x, y, height } = hovered.getBoundingClientRect();
		const viewport = required(document.querySelector('[data-slot="combobox-viewport"]'));

		for (let turn = 1; turn <= 4; turn += 1) {
			hosts = [...added.map(({ value }) => row(`${value}.${turn}`)), ...hosts];
			answer({ items: hosts });
			await cdp().send('Input.dispatchMouseEvent', {
				type: 'mouseWheel',
				x: x + 20,
				y: y + height / 2,
				deltaX: 0,
				deltaY,
			});
			// The jump back came a few frames after the wheel.
			await act(() => new Promise((resolve) => setTimeout(resolve, 250)));

			expect(viewport.scrollTop).toBeGreaterThan(0.8 * deltaY * turn);
		}
	});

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
