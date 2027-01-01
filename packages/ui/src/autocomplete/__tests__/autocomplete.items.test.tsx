import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { required } from '../../__tests__/test-utils.js';
import { Autocomplete, type AutocompleteItemType } from '../index.js';
import { expectClosed, field, METRICS, rowNames } from './autocomplete.test-utils.js';

const GROUPS: AutocompleteItemType[] = [
	{
		type: 'group',
		value: 'http',
		label: 'HTTP',
		items: [
			{ type: 'item', value: 'http.server.duration', label: 'Server duration' },
			{ type: 'item', value: 'http.client.duration', label: 'Client duration' },
		],
	},
	{
		type: 'group',
		value: 'shop',
		label: 'Shop',
		items: [{ type: 'item', value: 'checkout.orders', label: 'Café orders' }],
	},
];

describe('Autocomplete filter', () => {
	it.each([
		['the value', 'server.dur', ['Server duration']],
		['the label', 'client d', ['Client duration']],
		['the label, whatever the case and the accents', 'CAFE', ['Café orders']],
	])('matches %s', async (_name, query, expected) => {
		render(<Autocomplete aria-label="Metric" items={GROUPS} />);

		await userEvent.click(field());
		await userEvent.keyboard(query);

		expect(rowNames()).toEqual(expected);
	});

	it('matches the text of a node label', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				items={[
					{
						type: 'item',
						value: 'a',
						label: (
							<span>
								Checkout <b>orders</b>
							</span>
						),
					},
				]}
			/>,
		);

		await userEvent.click(field());
		await userEvent.keyboard('checkout ord');

		expect(rowNames()).toEqual(['Checkout orders']);
	});

	it('drops a group with no row left', async () => {
		render(<Autocomplete aria-label="Metric" items={GROUPS} />);

		await userEvent.click(field());
		expect(screen.getByRole('group', { name: 'HTTP' })).toBeInTheDocument();
		expect(screen.getByRole('group', { name: 'Shop' })).toBeInTheDocument();

		await userEvent.keyboard('http');
		expect(screen.getByRole('group', { name: 'HTTP' })).toBeInTheDocument();
		expect(screen.queryByRole('group', { name: 'Shop' })).toBeNull();
	});

	it('renders the rows as given with filter={false}', async () => {
		render(<Autocomplete aria-label="Metric" items={GROUPS} filter={false} />);

		await userEvent.click(field());
		await userEvent.keyboard('nothing like it');

		expect(rowNames()).toHaveLength(3);
	});
});

describe('Autocomplete rows', () => {
	it('shows <No label> for a label that renders nothing', async () => {
		render(<Autocomplete aria-label="Metric" items={[{ type: 'item', value: 'a', label: '' }]} />);

		await userEvent.click(field());

		expect(screen.getByRole('option', { name: '<No label>' })).toBeInTheDocument();
	});

	it('names the parts after testId, and a row or a group after its own', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				testId="metric"
				items={[
					{ type: 'item', value: 'a', label: 'A', prefix: <i />, suffix: <b>Sum</b> },
					{ type: 'item', value: 'b', label: 'B', testId: 'own-row' },
					{
						type: 'group',
						value: 'g',
						label: 'G',
						items: [{ type: 'item', value: 'c', label: 'C' }],
					},
					{
						type: 'group',
						value: 'h',
						label: 'H',
						testId: 'own-group',
						items: [{ type: 'item', value: 'd', label: 'D' }],
					},
				]}
			/>,
		);

		expect(screen.getByTestId('metric-field')).toBe(field());
		await userEvent.click(field());

		for (const id of [
			'metric-item-a',
			'metric-item-a-prefix',
			'metric-item-a-suffix',
			'own-row',
			'metric-group-g',
			'metric-item-c',
			'own-group',
		]) {
			expect(screen.getByTestId(id)).toBeInTheDocument();
		}
	});
});

describe('Autocomplete with no row to list', () => {
	it.each([
		['items is empty', [], ''],
		['nothing matches', METRICS, 'payments'],
		['a group is empty', [{ type: 'group', value: 'g', label: 'G', items: [] }], ''],
	] as Array<[string, AutocompleteItemType[], string]>)(
		'opens nothing when %s',
		async (_name, items, query) => {
			render(<Autocomplete aria-label="Metric" items={items} />);

			await userEvent.click(field());

			if (query !== '') {
				await userEvent.keyboard(query);
			}

			await expectClosed();
		},
	);

	it('shows noContent, which is not a row', async () => {
		render(
			<Autocomplete aria-label="Metric" testId="metric" items={[]} noContent="Failed to load" />,
		);

		await userEvent.click(field());

		expect(screen.getByTestId('metric-empty')).toHaveTextContent('Failed to load');
		expect(screen.queryByRole('option')).toBeNull();
	});

	it('shows the rows that arrive after the click', async () => {
		const { rerender } = render(<Autocomplete aria-label="Metric" items={[]} />);

		await userEvent.click(field());
		await expectClosed();

		rerender(<Autocomplete aria-label="Metric" items={METRICS} />);
		await waitFor(() => {
			expect(rowNames()).toHaveLength(3);
		});
	});

	it('stays closed when rows arrive after a pick that left none', async () => {
		function Server({ isLoaded }: { isLoaded: boolean }) {
			const [text, setText] = useState('');

			return (
				<Autocomplete
					aria-label="Metric"
					filter={false}
					items={text === '' || isLoaded ? METRICS : []}
					value={text}
					onChange={setText}
				/>
			);
		}

		const { rerender } = render(<Server isLoaded={false} />);
		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));

		rerender(<Server isLoaded />);
		await expectClosed();
	});

	it.each([['{Escape}'], ['{Enter}'], ['{Tab}']])(
		'keeps the list closed for rows that arrive after %s',
		async (keys) => {
			const { rerender } = render(<Autocomplete aria-label="Metric" items={[]} />);

			await userEvent.click(field());
			await userEvent.keyboard(keys);
			// The blur of `Tab` is judged one task later.
			await new Promise((resolve) => {
				window.setTimeout(resolve, 10);
			});
			rerender(<Autocomplete aria-label="Metric" items={METRICS} />);

			await expectClosed();
		},
	);
});

describe('Autocomplete loading', () => {
	it('swaps the rows for a spinner and still takes text', async () => {
		render(<Autocomplete aria-label="Metric" testId="metric" items={METRICS} loading />);

		await userEvent.click(field());
		await userEvent.keyboard('http');

		expect(screen.getByTestId('metric-loading')).toBeInTheDocument();
		expect(rowNames()).toEqual([]);
		expect(field()).toHaveValue('http');
	});

	it('shows loadingContent in place of the spinner', async () => {
		render(
			<Autocomplete aria-label="Metric" items={METRICS} loading loadingContent="Fetching names" />,
		);

		await userEvent.click(field());

		expect(screen.getByRole('status')).toHaveTextContent('Fetching names');
		expect(document.querySelector('[data-slot="spinner"]')).toBeNull();
	});
});

describe('Autocomplete long label', () => {
	it('truncates a label wider than the popup', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				width={120}
				contentMaxWidth={160}
				items={[{ type: 'item', value: 'a', label: 'checkout.latency.'.repeat(8) }]}
			/>,
		);

		await userEvent.click(field());
		const label = required(document.querySelector('[data-slot="autocomplete-item-label"]'));

		await waitFor(() => {
			expect(label).toHaveAttribute('data-truncated');
		});
	});
});
