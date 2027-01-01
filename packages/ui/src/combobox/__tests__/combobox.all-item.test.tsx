import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { queryOpenTooltip } from '../../__tests__/test-utils.js';
import { Combobox } from '../combobox.js';
import { ComboboxField } from '../presets/combobox-field.js';
import type {
	ComboboxAllItemType,
	ComboboxItemType,
	ComboboxOptionItemType,
	ComboboxProps,
} from '../types.js';
import { searchInput } from './combobox.test-utils.js';

const ALL = '__all__';

const ALL_ITEM: ComboboxAllItemType = { value: ALL, label: 'All services', displayValue: 'All' };

function row(value: string, extra?: Partial<ComboboxOptionItemType>): ComboboxOptionItemType {
	return { type: 'item', value, label: value, ...extra } as ComboboxOptionItemType;
}

const DISABLED = row('legacy', { disabled: true, disabledTooltip: 'Retired' });
const LOCKED = row('core', { removeDisabled: true, removeDisabledTooltip: 'Always on' });
const SERVICES = [row('checkout'), row('cart'), row('billing')];

const onChange = vi.fn<(values: string[]) => void>();

type HarnessProps = {
	initial?: string[];
	items?: ComboboxItemType[];
	/**
	 * `whole` filters `items` itself, `part` passes `searchInputProps.filter: false`.
	 */
	list?: 'whole' | 'part';
	allItem?: ComboboxAllItemType;
	virtualized?: boolean;
	loading?: boolean;
	noContent?: string;
	disabled?: boolean;
	readOnly?: boolean;
	name?: string;
	allowCreate?: boolean;
	createOnBlur?: boolean;
	createSeparators?: string[];
	maxDisplayedPills?: number;
	onAfterChange?: (values: string[]) => void;
	onRenderedItemsChange?: (values: string[]) => void;
};

function Harness({
	initial = [],
	items = SERVICES,
	list = 'whole',
	allItem = ALL_ITEM,
	disabled = false,
	readOnly = false,
	...rest
}: HarnessProps): ReactElement {
	const [values, setValues] = useState(initial);

	return (
		<form data-testid="form">
			{/* Above the field, where the popup does not cover it from a real pointer. */}
			<p>Outside text</p>
			<Combobox
				multiple
				allowClear
				allowCreate
				aria-label="Service"
				placeholder="Select services"
				testId="services"
				allItem={allItem}
				items={items}
				searchInputProps={{ placeholder: 'Search', filter: list === 'whole' }}
				value={values}
				onChange={(next) => {
					onChange(next);
					setValues(next);
				}}
				disabled={disabled}
				disabledTooltip={undefined}
				readOnly={readOnly}
				readOnlyTooltip={undefined}
				{...rest}
			/>
			<button type="button">After</button>
		</form>
	);
}

function trigger(): HTMLElement {
	return screen.getByTestId('services');
}

function allRow(): HTMLElement {
	return screen.getByRole('option', { name: 'All services' });
}

function option(name: string): HTMLElement {
	return screen.getByRole('option', { name });
}

/**
 * The rows drawn ticked, by both the attribute the styles read and the one a screen reader does.
 */
function ticked(): (string | null)[] {
	return screen.getAllByRole('option', { selected: true }).map((entry) => {
		expect(entry).toHaveAttribute('data-selected');

		return entry.textContent;
	});
}

async function open(): Promise<HTMLElement> {
	await userEvent.click(trigger());
	const listbox = await screen.findByRole('listbox');

	await waitFor(() => {
		expect(searchInput()).toHaveFocus();
	});

	return listbox;
}

async function close(): Promise<void> {
	await userEvent.keyboard('{Escape}');
	await waitFor(() => {
		expect(screen.queryByRole('listbox')).toBeNull();
	});
}

beforeEach(() => {
	onChange.mockClear();
});

describe.each(['whole', 'part'] as const)('Combobox allItem, %s list', (list) => {
	const ALL_ROWS = [...SERVICES, DISABLED];

	it('selects everything as one value, and drops the values picked before', async () => {
		render(<Harness list={list} items={ALL_ROWS} initial={['cart', 'typed-by-hand']} />);
		await open();

		expect(allRow()).toHaveAttribute('aria-selected', 'false');

		await userEvent.click(allRow());

		expect(onChange.mock.calls).toEqual([[[ALL]]]);
		expect(allRow()).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByRole('listbox')).toBeInTheDocument();
		expect(screen.queryByText('Custom')).toBeNull();
	});

	it('selects nothing when the row is pressed again', async () => {
		render(<Harness list={list} items={ALL_ROWS} initial={[ALL]} />);
		await open();
		await userEvent.click(allRow());

		expect(onChange.mock.calls).toEqual([[[]]]);
		expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(0);
	});

	it('leaves only the created value when the create row is picked while on', async () => {
		render(<Harness list={list} items={ALL_ROWS} initial={[ALL]} />);
		await open();
		await userEvent.keyboard('returns');
		await userEvent.click(screen.getByTestId('services-create'));

		expect(onChange.mock.calls).toEqual([[['returns']]]);
	});

	it('leaves only the parts createSeparators splits while on', async () => {
		render(<Harness list={list} items={ALL_ROWS} initial={[ALL]} createSeparators={[',']} />);
		await open();
		await userEvent.paste('returns,refunds');

		expect(onChange.mock.calls).toEqual([[['returns', 'refunds']]]);
	});

	it.each(['returns', 'cart'])('stays on when the user leaves over the text %s', async (text) => {
		render(<Harness list={list} items={ALL_ROWS} initial={[ALL]} createOnBlur />);
		await open();
		await userEvent.keyboard(text);
		await userEvent.tab();
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
		// Long enough for an add from the blur that follows the close to have happened.
		await new Promise((resolve) => setTimeout(resolve, 50));

		expect(onChange).not.toHaveBeenCalled();
		expect(trigger()).toHaveTextContent(/^All$/);

		await open();

		expect(searchInput()).toHaveValue('');
	});

	it('leaves only the row a typed text names while on', async () => {
		render(<Harness list={list} items={ALL_ROWS} initial={[ALL]} createSeparators={[',']} />);
		await open();
		await userEvent.paste('CART,');

		expect(onChange.mock.calls).toEqual([[['cart']]]);
	});

	it('stays on when the typed text adds nothing', async () => {
		render(<Harness list={list} items={ALL_ROWS} initial={[ALL]} createSeparators={[',']} />);
		await open();
		await userEvent.paste(`legacy, ,${ALL.toUpperCase()}`);

		expect(searchInput()).toHaveValue('');
		expect(onChange).not.toHaveBeenCalled();
		expect(trigger()).toHaveTextContent(/^All$/);
	});

	it('selects nothing from the clear button and from Delete on the trigger', async () => {
		const { unmount } = render(<Harness list={list} items={ALL_ROWS} initial={[ALL]} />);
		await userEvent.click(screen.getByTestId('services-clear'));

		expect(onChange.mock.calls).toEqual([[[]]]);
		unmount();
		onChange.mockClear();

		render(<Harness list={list} items={ALL_ROWS} initial={[ALL]} />);
		act(() => trigger().focus());
		await userEvent.keyboard('{Delete}');

		expect(onChange.mock.calls).toEqual([[[]]]);
		expect(screen.getByText('Select services')).toBeInTheDocument();
	});

	it('reports the values, not the row, when every row is ticked by hand', async () => {
		render(<Harness list={list} />);
		await open();

		for (const name of ['checkout', 'cart', 'billing']) {
			await userEvent.click(option(name));
		}

		expect(onChange).toHaveBeenLastCalledWith(['checkout', 'cart', 'billing']);
		expect(ticked()).toEqual(['checkout', 'cart', 'billing']);
	});

	it('keeps every removeDisabled row in what turns it off', async () => {
		const items = [...SERVICES, LOCKED];
		const { unmount } = render(<Harness list={list} items={items} initial={[ALL]} />);
		await open();
		await userEvent.click(allRow());

		expect(onChange).toHaveBeenLastCalledWith(['core']);
		unmount();

		const cleared = render(<Harness list={list} items={items} initial={[ALL]} />);
		await userEvent.click(screen.getByTestId('services-clear'));

		expect(onChange).toHaveBeenLastCalledWith(['core']);
		cleared.unmount();

		const deleted = render(<Harness list={list} items={items} initial={[ALL]} />);
		act(() => trigger().focus());
		await userEvent.keyboard('{Backspace}');

		expect(onChange).toHaveBeenLastCalledWith(['core']);
		deleted.unmount();

		const created = render(<Harness list={list} items={items} initial={[ALL]} />);
		await open();
		await userEvent.keyboard('returns');
		await userEvent.click(screen.getByTestId('services-create'));

		expect(onChange).toHaveBeenLastCalledWith(['core', 'returns']);
		created.unmount();

		render(<Harness list={list} items={items} initial={[ALL]} createSeparators={[',']} />);
		await open();
		await userEvent.paste('returns,core');

		expect(onChange).toHaveBeenLastCalledWith(['core', 'returns']);
	});

	it('replaces a locked value with the whole when the row is pressed', async () => {
		render(<Harness list={list} items={[...SERVICES, LOCKED]} initial={['core', 'cart']} />);
		await open();
		await userEvent.click(allRow());

		expect(onChange.mock.calls).toEqual([[[ALL]]]);
	});

	it('reads its value next to others as the row alone', async () => {
		render(<Harness list={list} initial={[ALL, 'x']} />);

		expect(trigger()).toHaveTextContent(/^All$/);

		await open();

		expect(allRow()).toHaveAttribute('aria-selected', 'true');
		expect(screen.queryByText('Custom')).toBeNull();

		await userEvent.click(allRow());

		expect(onChange.mock.calls).toEqual([[[]]]);
	});

	it('is hidden while the query matches neither its label nor its displayValue', async () => {
		render(<Harness list={list} initial={[ALL]} />);
		await open();
		await userEvent.keyboard('k');

		expect(screen.queryByRole('option', { name: 'All services' })).toBeNull();
		expect(option('checkout')).toBeInTheDocument();

		await userEvent.keyboard('{Backspace}');

		expect(screen.getAllByRole('option')[0]).toBe(allRow());
	});

	it.each(['ll serv', 'every one', 'ÀLL'])('is the last row for the query %s', async (query) => {
		const items = [row('ll services'), row('every one'), row('all')];
		render(
			<Harness
				list={list}
				items={items}
				allItem={{ value: ALL, label: 'All services', displayValue: 'Every one' }}
			/>,
		);
		await open();
		await userEvent.keyboard(query);

		const options = screen.getAllByRole('option');

		expect(options.length).toBeGreaterThan(1);
		expect(options.at(-1)).toBe(allRow());
		expect(allRow().previousElementSibling).toHaveAttribute('data-slot', 'combobox-separator');
	});

	it('is never what Enter picks while another row matches', async () => {
		render(<Harness list={list} items={[row('wallet'), row('small')]} />);
		await open();
		await userEvent.keyboard('al');

		expect(allRow()).toBeInTheDocument();

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).not.toHaveBeenCalledWith([ALL]);
	});

	it('is not what Enter picks after an erased query, until the user moves to it', async () => {
		render(<Harness list={list} allowCreate={false} />);
		await open();
		await userEvent.keyboard('c');
		await waitFor(() => {
			expect(option('checkout')).toHaveAttribute('data-highlighted');
		});
		await userEvent.keyboard('{Backspace}');
		await waitFor(() => {
			expect(allRow()).toHaveAttribute('data-highlighted');
		});

		await userEvent.keyboard('{Enter}');

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveFocus();

		await userEvent.keyboard('{ArrowDown}{ArrowUp}');
		await waitFor(() => {
			expect(allRow()).toHaveAttribute('data-highlighted');
		});
		await userEvent.keyboard('{Enter}');

		expect(onChange.mock.calls).toEqual([[[ALL]]]);
	});

	it('stays on after an erased query, until the user moves to it', async () => {
		render(<Harness list={list} initial={[ALL]} allowCreate={false} />);
		await open();
		await userEvent.keyboard('c{Backspace}');
		await waitFor(() => {
			expect(allRow()).toHaveAttribute('data-highlighted');
		});
		await userEvent.keyboard('{Enter}');

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveFocus();

		await userEvent.keyboard('{ArrowDown}{ArrowUp}');
		await waitFor(() => {
			expect(allRow()).toHaveAttribute('data-highlighted');
		});
		await userEvent.keyboard('{Enter}');

		expect(onChange.mock.calls).toEqual([[[]]]);
	});

	it('is picked by a press after an erased query', async () => {
		render(<Harness list={list} />);
		await open();
		await userEvent.keyboard('c{Backspace}');
		await userEvent.click(allRow());

		expect(onChange.mock.calls).toEqual([[[ALL]]]);
	});

	it.each(['all SERVICES', ' all ', ALL.toUpperCase()])(
		'is not offered as a value to create for the text "%s"',
		async (text) => {
			render(<Harness list={list} />);
			await open();
			await userEvent.keyboard(text);

			expect(screen.queryByTestId('services-create')).toBeNull();
		},
	);

	it.each(['all SERVICES', ' all ', ALL.toUpperCase()])(
		'turns on when createSeparators splits "%s" off',
		async (text) => {
			render(<Harness list={list} initial={['cart']} createSeparators={[',']} />);
			await open();
			await userEvent.paste(`returns,${text}`);

			expect(onChange.mock.calls).toEqual([[[ALL]]]);
			expect(trigger()).toHaveTextContent(/^All$/);
		},
	);

	it('turns on when the user leaves over its label with createOnBlur', async () => {
		render(<Harness list={list} createOnBlur />);
		await open();
		await userEvent.keyboard('All services');
		await userEvent.tab();

		await waitFor(() => {
			expect(onChange.mock.calls).toEqual([[[ALL]]]);
		});
	});

	it('leaves a row of items its own text', async () => {
		render(<Harness list={list} items={[...SERVICES, row('all')]} createSeparators={[',']} />);
		await open();
		await userEvent.paste('all,');

		expect(onChange.mock.calls).toEqual([[['all']]]);
	});
});

describe('Combobox allItem over the whole list', () => {
	it('turns on and off with each Enter once a search picked it', async () => {
		render(<Harness />);
		await open();
		await userEvent.keyboard('all services{Enter}');
		await waitFor(() => {
			expect(allRow()).toHaveAttribute('data-highlighted');
		});
		await userEvent.keyboard('{Enter}{Enter}');

		expect(onChange.mock.calls).toEqual([[[ALL]], [[]], [[ALL]]]);
	});

	it('is picked by its label and Enter, with nothing else to match', async () => {
		render(<Harness />);
		await open();
		await userEvent.keyboard('All services');

		expect(screen.getAllByRole('option')).toEqual([allRow()]);
		expect(screen.queryByTestId('services-empty')).toBeNull();

		await userEvent.keyboard('{Enter}');

		expect(onChange.mock.calls).toEqual([[[ALL]]]);
		expect(searchInput()).toHaveValue('');
	});

	it('is not found by a query while there is nothing to select', async () => {
		render(<Harness items={[]} noContent="No services" />);
		await open();
		await userEvent.keyboard('All services');

		expect(screen.getByText('No services')).toBeInTheDocument();
		expect(screen.queryAllByRole('option')).toHaveLength(0);
	});

	it('draws every row ticked, and unticks one into every other row in list order', async () => {
		render(<Harness initial={[ALL]} items={[...SERVICES, DISABLED, row('search')]} />);
		await open();

		expect(ticked()).toEqual(['All services', 'checkout', 'cart', 'billing', 'legacy', 'search']);

		await userEvent.click(option('cart'));

		expect(onChange.mock.calls).toEqual([[['checkout', 'billing', 'search']]]);
		expect(ticked()).toEqual(['checkout', 'billing', 'search']);
	});

	it('unticks a row found by search into every other row, not the other matches', async () => {
		render(<Harness initial={[ALL]} />);
		await open();
		await userEvent.keyboard('c');

		expect(ticked()).toEqual(['checkout', 'cart', 'All services']);

		await userEvent.click(option('cart'));

		expect(onChange.mock.calls).toEqual([[['checkout', 'billing']]]);
	});

	it('draws a disabled row ticked and unpressable, with its reason', async () => {
		render(<Harness initial={[ALL]} items={[...SERVICES, DISABLED]} />);
		await open();

		expect(option('legacy')).toHaveAttribute('aria-disabled', 'true');

		await userEvent.click(option('legacy'), { pointerEventsCheck: 0 });

		expect(onChange).not.toHaveBeenCalled();

		await userEvent.hover(option('legacy'));

		expect(await screen.findByText('Retired')).toBeInTheDocument();
	});

	it('does not untick a removeDisabled row, and keeps it when another row is', async () => {
		render(<Harness initial={[ALL]} items={[LOCKED, ...SERVICES]} />);
		await open();

		expect(option('core')).toHaveAttribute('aria-disabled', 'true');

		await userEvent.click(option('core'), { pointerEventsCheck: 0 });

		expect(onChange).not.toHaveBeenCalled();

		await userEvent.hover(option('core'));

		expect(await screen.findByText('Always on')).toBeInTheDocument();

		await userEvent.click(option('cart'));

		expect(onChange.mock.calls).toEqual([[['core', 'checkout', 'billing']]]);
	});

	it('keeps a row that is both disabled and removeDisabled', async () => {
		const both = row('audit', {
			disabled: true,
			disabledTooltip: 'You cannot attach it',
			removeDisabled: true,
			removeDisabledTooltip: 'You cannot detach it',
		});
		render(<Harness initial={[ALL]} items={[...SERVICES, both]} />);
		await open();
		await userEvent.click(option('cart'));

		expect(onChange.mock.calls).toEqual([[['checkout', 'billing', 'audit']]]);
	});

	it('unticks a row inside a group into the rows of every group', async () => {
		render(
			<Harness
				initial={[ALL]}
				items={[
					{ type: 'group', value: 'web', label: 'Web', items: [row('checkout'), row('cart')] },
					{ type: 'group', value: 'jobs', label: 'Jobs', items: [row('billing')] },
				]}
			/>,
		);
		await open();
		await userEvent.click(option('checkout'));

		expect(onChange.mock.calls).toEqual([[['cart', 'billing']]]);
	});
});

describe('Combobox allItem over a part of the list', () => {
	const PART_SEARCH = { placeholder: 'Search', filter: false };

	it('is found by its label when the server answers with no row', async () => {
		render(<Harness list="part" items={[]} />);
		await open();
		await userEvent.keyboard('All services');

		expect(screen.queryByTestId('services-empty')).toBeNull();

		await userEvent.keyboard('{Enter}');

		expect(onChange.mock.calls).toEqual([[[ALL]]]);
	});

	it.each([
		['no row', []],
		['the rows of the last query', SERVICES],
	])('is not what Enter picks while the answer is loading over %s', async (_, items) => {
		render(<Harness items={items} searchInputProps={{ ...PART_SEARCH, loading: true }} />);
		await open();
		await userEvent.keyboard('All services');

		expect(screen.queryByRole('option', { name: 'All services' })).toBeNull();

		await userEvent.keyboard('{Enter}');

		expect(onChange).not.toHaveBeenCalledWith([ALL]);
	});

	it('is found once the answer has arrived', async () => {
		const { rerender } = render(
			<Harness items={[]} searchInputProps={{ ...PART_SEARCH, loading: true }} />,
		);
		await open();
		await userEvent.keyboard('All services');
		rerender(<Harness items={[]} searchInputProps={{ ...PART_SEARCH, loading: false }} />);

		expect(screen.getAllByRole('option')).toEqual([allRow()]);
	});

	it('leads the list while loading without a query', async () => {
		render(<Harness searchInputProps={{ ...PART_SEARCH, loading: true }} />);
		await open();

		expect(screen.getAllByRole('option')[0]).toBe(allRow());
	});

	it('is found while a list filtered here is loading more', async () => {
		render(<Harness searchInputProps={{ placeholder: 'Search', loading: true }} />);
		await open();
		await userEvent.keyboard('All services');

		expect(allRow()).toBeInTheDocument();
	});

	it('draws the rows unticked, and picks the one pressed', async () => {
		render(<Harness list="part" initial={[ALL]} />);
		await open();

		expect(ticked()).toEqual(['All services']);

		await userEvent.click(option('cart'));

		expect(onChange.mock.calls).toEqual([[['cart']]]);
		expect(ticked()).toEqual(['cart']);
	});

	it('picks a row found by search', async () => {
		render(<Harness list="part" initial={[ALL]} />);
		await open();
		await userEvent.keyboard('cart');
		await userEvent.click(option('cart'));

		expect(onChange.mock.calls).toEqual([[['cart']]]);
	});

	it('leaves a disabled row unpressable', async () => {
		render(<Harness list="part" initial={[ALL]} items={[...SERVICES, DISABLED]} />);
		await open();

		expect(option('legacy')).toHaveAttribute('aria-selected', 'false');
		expect(option('legacy')).toHaveAttribute('aria-disabled', 'true');
	});

	it('keeps a removeDisabled row the server has since left out of items', async () => {
		const { rerender } = render(
			<Harness list="part" initial={[ALL]} items={[...SERVICES, LOCKED]} />,
		);
		await open();
		rerender(<Harness list="part" initial={[ALL]} items={SERVICES} />);

		expect(screen.queryByRole('option', { name: 'core' })).toBeNull();

		await userEvent.click(option('cart'));

		expect(onChange.mock.calls).toEqual([[['core', 'cart']]]);
	});

	it('redraws and calls nothing when the filter changes while on', async () => {
		const { rerender } = render(<Harness list="part" initial={[ALL]} />);
		await open();
		rerender(<Harness list="whole" initial={[ALL]} />);

		expect(ticked()).toEqual(['All services', 'checkout', 'cart', 'billing']);

		rerender(<Harness list="part" initial={[ALL]} />);

		expect(ticked()).toEqual(['All services']);
		expect(onChange).not.toHaveBeenCalled();
	});
});

describe('Combobox allItem trigger', () => {
	it('shows displayValue as plain text, with no chip and no remove button', () => {
		render(<Harness initial={[ALL]} maxDisplayedPills={1} />);

		expect(trigger()).toHaveTextContent(/^All$/);
		expect(within(trigger()).getByText('All')).toHaveAttribute('data-slot', 'combobox-value');
		expect(within(trigger()).queryByRole('button')).toBeNull();
		expect(trigger().querySelector('[data-slot="combobox-chip"]')).toBeNull();
	});

	it('shows the label without a displayValue, and <No label> when that renders nothing', () => {
		const { unmount } = render(
			<Harness initial={[ALL]} allItem={{ value: ALL, label: 'All services' }} />,
		);

		expect(trigger()).toHaveTextContent(/^All services$/);
		unmount();

		render(<Harness initial={[ALL]} allItem={{ value: ALL, label: '' }} />);

		expect(trigger()).toHaveTextContent(/^<No label>$/);
	});

	it('reads right with no items, while they load', () => {
		render(<Harness initial={[ALL]} items={[]} loading />);

		expect(trigger()).toHaveTextContent(/^All$/);
	});

	it('keeps the focus of a trigger that turns from the text to a placeholder', async () => {
		render(<Harness initial={[ALL]} />);
		act(() => trigger().focus());
		const before = trigger();
		await userEvent.keyboard('{Delete}');

		expect(trigger()).toBe(before);
		expect(trigger()).toHaveFocus();
	});

	it('shows a text that does not fit in a tooltip', async () => {
		const label = 'All services of every environment and region';
		render(
			<div style={{ inlineSize: 120 }}>
				<Harness initial={[ALL]} allItem={{ value: ALL, label }} />
			</div>,
		);

		// The text is measured after the first paint, and the tooltip mounts with it. A pointer that
		// was already over the trigger by then would never have entered it.
		await waitFor(() => {
			expect(trigger()).toHaveAttribute('aria-describedby');
		});
		await userEvent.hover(trigger());

		await waitFor(() => {
			expect(queryOpenTooltip()).toHaveTextContent(label);
		});
	});

	it.each(['disabled', 'readOnly'] as const)('shows only the text while %s', async (state) => {
		render(<Harness initial={[ALL]} {...{ [state]: true }} />);

		expect(trigger()).toHaveTextContent(/^All$/);
		expect(screen.queryByTestId('services-clear')).toBeNull();

		await userEvent.click(trigger());

		expect(screen.queryByRole('listbox')).toBeNull();
	});
});

describe('Combobox allItem row', () => {
	it('leads the list, above the custom values, the hints and the groups, with a separator', async () => {
		render(
			<Harness
				initial={['typed']}
				items={[
					{ type: 'hint', value: 'team', label: 'team:', insertValue: 'team:' },
					{ type: 'group', value: 'web', label: 'Web', items: SERVICES },
				]}
			/>,
		);
		const listbox = await open();
		const [first, second, third] = listbox.children;

		expect(first).toBe(allRow());
		expect(first).toHaveAttribute('data-kind', 'all');
		expect(second).toHaveAttribute('data-slot', 'combobox-separator');
		expect(third).toHaveAttribute('data-testid', 'services-group-custom');
		expect(screen.getAllByRole('option').map((entry) => entry.textContent)).toEqual([
			'All services',
			'typed',
			'team:',
			'checkout',
			'cart',
			'billing',
		]);
	});

	it('is the first stop of the arrow keys, and Enter toggles it from the search row', async () => {
		render(<Harness />);
		await open();
		await userEvent.keyboard('{ArrowDown}');

		await waitFor(() => {
			expect(allRow()).toHaveAttribute('data-highlighted');
		});

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenLastCalledWith([ALL]);
		expect(searchInput()).toHaveFocus();

		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenLastCalledWith([]);
		expect(searchInput()).toHaveFocus();
	});

	it('is highlighted when the popup opens while on', async () => {
		render(<Harness initial={[ALL]} />);
		await open();

		await waitFor(() => {
			expect(allRow()).toHaveAttribute('data-highlighted');
		});
	});

	it('takes its test id from the combobox, or its own', async () => {
		const { unmount } = render(<Harness />);
		await open();

		expect(screen.getByTestId('services-all')).toBe(allRow());
		unmount();

		render(<Harness allItem={{ ...ALL_ITEM, testId: 'every-service' }} />);
		await open();

		expect(screen.getByTestId('every-service')).toBe(allRow());
	});

	it('is hidden with nothing to list, unless it is on', async () => {
		const { unmount } = render(<Harness items={[]} noContent="No services" />);
		await open();

		expect(screen.getByText('No services')).toBeInTheDocument();
		expect(screen.queryAllByRole('option')).toHaveLength(0);
		unmount();

		render(<Harness items={[]} noContent="No services" initial={[ALL]} />);
		await open();

		expect(screen.getByText('No services')).toBeInTheDocument();
		expect(screen.getAllByRole('option')).toEqual([allRow()]);

		await userEvent.click(allRow());

		expect(onChange.mock.calls).toEqual([[[]]]);
		expect(screen.queryAllByRole('option')).toHaveLength(0);
	});

	it('is hidden with the rows while loading', async () => {
		render(<Harness initial={[ALL]} loading />);
		await open();

		expect(screen.queryAllByRole('option')).toHaveLength(0);
	});

	it('is never in onRenderedItemsChange', async () => {
		const onRenderedItemsChange = vi.fn();
		render(<Harness initial={[ALL]} onRenderedItemsChange={onRenderedItemsChange} />);
		await open();

		expect(onRenderedItemsChange.mock.calls).toEqual([[['checkout', 'cart', 'billing']]]);
	});

	it('is row 0 of a virtual list, and counts in its size', async () => {
		const many = Array.from({ length: 500 }, (_, index) => row(`service-${index}`));
		render(<Harness initial={[ALL]} items={many} virtualized />);
		await open();

		expect(screen.getAllByRole('option')[0]).toBe(allRow());
		expect(allRow()).toHaveAttribute('aria-posinset', '1');
		expect(allRow()).toHaveAttribute('aria-setsize', '501');
		expect(option('service-1')).toHaveAttribute('aria-selected', 'true');

		await userEvent.click(option('service-1'));

		expect(onChange.mock.lastCall?.[0]).toHaveLength(499);
		expect(onChange.mock.lastCall?.[0]).not.toContain('service-1');
	});
});

describe('Combobox allItem value', () => {
	it('submits the one value under name, over a list of thousands', () => {
		const many = Array.from({ length: 5000 }, (_, index) => row(`service-${index}`));
		render(<Harness initial={[ALL]} items={many} name="service" />);

		const form = screen.getByTestId<HTMLFormElement>('form');

		expect(new FormData(form).getAll('service')).toEqual([ALL]);
		expect(form.querySelectorAll('input[name="service"]')).toHaveLength(1);
	});

	it('reports once through onAfterChange, and nothing when it ends where it started', async () => {
		const onAfterChange = vi.fn();
		render(<Harness initial={[ALL, 'x']} onAfterChange={onAfterChange} />);
		await open();
		await userEvent.click(allRow());
		await userEvent.click(allRow());
		await close();

		expect(onChange.mock.calls).toEqual([[[]], [[ALL]]]);
		expect(onAfterChange).not.toHaveBeenCalled();

		await open();
		await userEvent.click(option('cart'));
		await close();

		expect(onAfterChange.mock.calls).toEqual([[['checkout', 'billing']]]);
	});

	it('reports the row once when the parent passes an earlier pick back first', async () => {
		const onAfterChange = vi.fn();
		const props: ComboboxProps = {
			multiple: true,
			'aria-label': 'Service',
			placeholder: 'Select services',
			testId: 'services',
			allItem: ALL_ITEM,
			items: SERVICES,
			searchInputProps: { placeholder: 'Search' },
			onChange,
			onAfterChange,
		};
		const { rerender } = render(<Combobox {...props} value={[]} />);
		await open();
		await userEvent.click(option('cart'));
		await userEvent.click(allRow());

		expect(onChange.mock.calls).toEqual([[['cart']], [[ALL]]]);

		rerender(<Combobox {...props} value={['cart']} />);
		rerender(<Combobox {...props} value={[ALL]} />);

		expect(trigger()).toHaveTextContent(/^All$/);
		expect(ticked()).toEqual(['All services', 'checkout', 'cart', 'billing']);

		await close();

		expect(onAfterChange.mock.calls).toEqual([[[ALL]]]);
	});

	it('warns once about an empty value, which can never be on', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { rerender } = render(<Harness allItem={{ value: '', label: 'All services' }} />);
		rerender(<Harness allItem={{ value: '', label: 'All services' }} />);

		expect(warn.mock.calls).toEqual([
			['Combobox: `allItem.value` is empty, so the row can never be on.'],
		]);
		warn.mockRestore();
	});

	it('works uncontrolled', async () => {
		render(
			<Combobox
				multiple
				aria-label="Service"
				placeholder="Select services"
				testId="services"
				allItem={ALL_ITEM}
				items={SERVICES}
				searchInputProps={{ placeholder: 'Search' }}
				defaultValue={[ALL]}
			/>,
		);
		await open();
		await userEvent.click(option('billing'));

		expect(ticked()).toEqual(['checkout', 'cart']);
	});

	it('is forwarded by ComboboxField', () => {
		render(
			<ComboboxField
				label="Service"
				multiple
				placeholder="Select services"
				allItem={ALL_ITEM}
				items={SERVICES}
				searchInputProps={{ placeholder: 'Search' }}
				defaultValue={[ALL]}
			/>,
		);

		expect(screen.getByRole('combobox', { name: 'Service' })).toHaveTextContent(/^All$/);
	});

	it('is ignored by a single combobox an untyped caller passes it to', async () => {
		const props = {
			'aria-label': 'Service',
			placeholder: 'Select a service',
			testId: 'services',
			allItem: ALL_ITEM,
			items: SERVICES,
			searchInputProps: { placeholder: 'Search' },
		} as unknown as ComboboxProps;
		render(<Combobox {...props} />);
		await open();

		expect(screen.getAllByRole('option')).toHaveLength(3);
	});
});
