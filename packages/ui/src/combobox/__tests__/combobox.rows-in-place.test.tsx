import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from '../index.js';
import type { ComboboxAllItemType, ComboboxItemType, ComboboxProps } from '../types.js';
import { openCombobox } from './combobox.test-utils.js';

const ALL: ComboboxAllItemType = { value: '__all__', label: 'All services' };
const SERVICES: ComboboxItemType[] = ['checkout', 'cart', 'billing', 'shipping'].map((name) => ({
	type: 'item',
	value: name,
	label: name,
}));
const WITH_EMPTY_VALUE: ComboboxItemType[] = [
	...SERVICES,
	{ type: 'item', value: '', label: 'No service', testId: 'no-service' },
];
const onChange = vi.fn<(values: string[]) => void>();

type MultipleProps = Extract<ComboboxProps, { multiple: true; nullable?: false }>;
type Extra = Partial<
	Omit<MultipleProps, 'multiple' | 'value' | 'onChange' | 'disabled' | 'readOnly'>
>;

function Services({ initial, ...rest }: { initial: string[] } & Extra): ReactElement {
	const [values, setValues] = useState(initial);

	return (
		<Combobox
			multiple
			selectedFirst
			allowOnly
			allItem={ALL}
			aria-label="Service"
			placeholder="Select services..."
			searchInputProps={{ placeholder: 'Search' }}
			items={SERVICES}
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

function places(): [string, number][] {
	return screen
		.getAllByRole('option')
		.map((row) => [row.textContent ?? '', row.getBoundingClientRect().top]);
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

beforeEach(() => {
	onChange.mockClear();
});

const WITH: [string, Extra][] = [
	['checkboxPosition="start"', { checkboxPosition: 'start' }],
	['variant="unstyled"', { variant: 'unstyled' }],
	['a row that holds an empty string', { items: WITH_EMPTY_VALUE }],
	[
		'a load error and an incomplete line',
		{
			loadError: { message: 'Could not load the services.', onRetry: vi.fn() },
			incompleteContent: 'Search for the rest.',
		},
	],
];

describe.each([
	['plain', false],
	['virtualized', true],
])('Combobox selectedFirst and allowOnly keep every row in place, %s', (_, virtualized) => {
	it.each(WITH)('with %s', async (__, extra) => {
		// `legacy` has no row in `items`, so an "only" press would drop it.
		render(<Services initial={['shipping', 'legacy']} virtualized={virtualized} {...extra} />);
		await openCombobox('Service');
		const before = places();

		expect(before.slice(0, 4).map(([name]) => name)).toEqual([
			'All services',
			'shipping',
			'legacy',
			'checkout',
		]);

		await userEvent.click(option('billing'));

		expect(places()).toEqual(before);

		await altPress('billing');

		expect(onChange).toHaveBeenLastCalledWith(['billing']);
		expect(ticked()).toEqual(['billing']);
		expect(places()).toEqual(before);

		await altPress('billing');

		expect(onChange).toHaveBeenLastCalledWith([ALL.value]);
		expect(places()).toEqual(before);
	});

	it('leads with a selected row that holds an empty string, and selects it alone', async () => {
		render(
			<Services
				initial={['cart', '']}
				items={WITH_EMPTY_VALUE}
				checkboxPosition="start"
				virtualized={virtualized}
			/>,
		);
		await openCombobox('Service');
		const before = places();

		expect(before.map(([name]) => name)).toEqual([
			'All services',
			'cart',
			'No service',
			'checkout',
			'billing',
			'shipping',
		]);

		await altPress('No service');

		expect(onChange).toHaveBeenLastCalledWith(['']);
		expect(ticked()).toEqual(['No service']);
		expect(places()).toEqual(before);

		await altPress('No service');

		expect(onChange).toHaveBeenLastCalledWith([ALL.value]);

		await userEvent.click(option('No service'));

		expect(onChange).toHaveBeenLastCalledWith(['checkout', 'cart', 'billing', 'shipping']);
		expect(places()).toEqual(before);
	});
});
