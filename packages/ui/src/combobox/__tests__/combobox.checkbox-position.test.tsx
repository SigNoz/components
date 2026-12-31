import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { required } from '../../__tests__/test-utils.js';
import { Combobox, ComboboxField } from '../index.js';
import type { ComboboxItemType } from '../types.js';
import { openCombobox } from './combobox.test-utils.js';

const SERVICES: ComboboxItemType[] = [
	{ type: 'hint', value: 'team', label: 'team:', insertValue: 'team:' },
	{ type: 'item', value: 'checkout', label: 'checkout' },
	{ type: 'item', value: 'cart', label: 'cart', prefix: <span>P</span> },
	{ type: 'item', value: 'billing', label: 'billing', suffix: <span>S</span> },
	{
		type: 'item',
		value: 'shipping',
		label: 'shipping',
		disabled: true,
		disabledTooltip: 'No data',
	},
];

const BOTH_AFFIXES: ComboboxItemType[] = [
	{
		type: 'group',
		value: 'services',
		label: 'Services',
		items: [
			{
				type: 'item',
				value: 'search',
				label: 'search',
				prefix: <span>P</span>,
				suffix: <span>S</span>,
			},
			{
				type: 'item',
				value: 'inventory',
				label: 'inventory',
				prefix: <span>P</span>,
				suffix: <span>S</span>,
			},
		],
	},
];

const BASE = {
	multiple: true,
	'aria-label': 'Services',
	placeholder: 'Select services...',
	searchInputProps: { placeholder: 'Search' },
	testId: 'cb',
} as const;

/**
 * The `data-slot` of each part of a row, in DOM order.
 */
function parts(testId: string): (string | null)[] {
	return Array.from(screen.getByTestId(testId).children, (part) => part.getAttribute('data-slot'));
}

let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
	warn.mockRestore();
});

describe('Combobox checkboxPosition', () => {
	it('draws the checkbox before the label at the start', async () => {
		render(<Combobox {...BASE} items={SERVICES} checkboxPosition="start" />);
		await openCombobox('Services');

		expect(parts('cb-item-checkout')).toEqual(['combobox-item-indicator', 'combobox-item-label']);
	});

	it.each([undefined, 'end'] as const)(
		'keeps the row and the attributes as they were with %s',
		async (checkboxPosition) => {
			render(<Combobox {...BASE} items={SERVICES} checkboxPosition={checkboxPosition} />);
			await openCombobox('Services');

			expect(parts('cb-item-checkout')).toEqual(['combobox-item-label', 'combobox-item-indicator']);
			expect(parts('cb-item-cart')).toEqual([
				'combobox-item-prefix',
				'combobox-item-label',
				'combobox-item-indicator',
			]);
			expect(parts('cb-hint-team')).toEqual(['combobox-item-label']);
			expect(document.querySelector('[data-checkbox-position]')).toBeNull();
		},
	);

	it('marks the root and the popup, whatever the caller passes', async () => {
		render(
			<Combobox
				{...BASE}
				items={SERVICES}
				checkboxPosition="start"
				data-slot="mine"
				data-checkbox-position="mine"
			/>,
		);
		await openCombobox('Services');

		const root = required(document.querySelector('[data-slot="combobox"]'));
		const popup = required(document.querySelector('[data-slot="combobox-popup"]'));

		expect(root).toHaveAttribute('data-checkbox-position', 'start');
		expect(popup).toHaveAttribute('data-checkbox-position', 'start');
	});

	it('moves the prefix to the end of the row', async () => {
		render(<Combobox {...BASE} items={SERVICES} checkboxPosition="start" />);
		await openCombobox('Services');

		expect(parts('cb-item-cart')).toEqual([
			'combobox-item-indicator',
			'combobox-item-label',
			'combobox-item-prefix',
		]);
		expect(screen.getByTestId('cb-item-cart-prefix')).toHaveTextContent('P');
		expect(parts('cb-item-billing')).toEqual([
			'combobox-item-indicator',
			'combobox-item-label',
			'combobox-item-suffix',
		]);
	});

	it('shows only the suffix of a row that has both, and warns once', async () => {
		const { rerender } = render(
			<Combobox {...BASE} items={BOTH_AFFIXES} checkboxPosition="start" />,
		);
		await openCombobox('Services');

		expect(parts('cb-item-search')).toEqual([
			'combobox-item-indicator',
			'combobox-item-label',
			'combobox-item-suffix',
		]);

		rerender(<Combobox {...BASE} items={[...BOTH_AFFIXES]} checkboxPosition="start" />);

		expect(warn).toHaveBeenCalledTimes(1);
		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining('a row has both a `prefix` and a `suffix`'),
		);
	});

	it('does not warn again when the rows go and come back', () => {
		const { rerender } = render(
			<Combobox {...BASE} items={BOTH_AFFIXES} checkboxPosition="start" />,
		);

		rerender(<Combobox {...BASE} items={SERVICES} checkboxPosition="start" />);
		rerender(<Combobox {...BASE} items={BOTH_AFFIXES} checkboxPosition="start" />);

		expect(warn).toHaveBeenCalledTimes(1);
	});

	it('does not warn about a row that has both with the checkbox at the end', async () => {
		render(<Combobox {...BASE} items={BOTH_AFFIXES} />);
		await openCombobox('Services');

		expect(warn).not.toHaveBeenCalled();
	});

	it('keeps an empty slot at the start of a hint', async () => {
		render(<Combobox {...BASE} items={SERVICES} checkboxPosition="start" />);
		await openCombobox('Services');

		expect(parts('cb-hint-team')).toEqual(['combobox-item-control-slot', 'combobox-item-label']);
		expect(screen.getByTestId('cb-hint-team').firstElementChild).toBeEmptyDOMElement();
	});

	it('puts the plus of the create row in the slot', async () => {
		render(<Combobox {...BASE} items={SERVICES} checkboxPosition="start" allowCreate />);
		await openCombobox('Services');
		await userEvent.keyboard('c');

		expect(parts('cb-create')).toEqual(['combobox-item-control-slot', 'combobox-item-label']);
		expect(screen.getByTestId('cb-create').firstElementChild).toContainElement(
			screen.getByTestId('cb-create-prefix'),
		);
	});

	it('draws a custom value like any other row', async () => {
		render(
			<Combobox {...BASE} items={SERVICES} checkboxPosition="start" defaultValue={['legacy']} />,
		);
		await openCombobox('Services');

		expect(parts('cb-custom-legacy')).toEqual(['combobox-item-indicator', 'combobox-item-label']);
	});

	it('lines every label up, the rows without a checkbox included', async () => {
		render(<Combobox {...BASE} items={SERVICES} checkboxPosition="start" allowCreate />);
		await openCombobox('Services');
		// In the hint and in `checkout`, so both stay next to the create row.
		await userEvent.keyboard('e');

		const control = required(screen.getByTestId('cb-item-checkout').firstElementChild);

		expect(getComputedStyle(control).inlineSize).toBe('16px');

		for (const testId of ['cb-hint-team', 'cb-create']) {
			const slot = required(screen.getByTestId(testId).firstElementChild);

			expect(getComputedStyle(slot).inlineSize).toBe('16px');
			expect(getComputedStyle(slot).flexShrink).toBe(getComputedStyle(control).flexShrink);
		}
	});

	it('renders the same rows when virtualized', async () => {
		render(<Combobox {...BASE} items={SERVICES} checkboxPosition="start" virtualized />);
		await openCombobox('Services');

		expect(parts('cb-item-cart')).toEqual([
			'combobox-item-indicator',
			'combobox-item-label',
			'combobox-item-prefix',
		]);
		expect(parts('cb-hint-team')).toEqual(['combobox-item-control-slot', 'combobox-item-label']);
	});

	it('picks a row from its checkbox, and leaves a disabled one alone', async () => {
		const onChange = vi.fn();
		render(<Combobox {...BASE} items={SERVICES} checkboxPosition="start" onChange={onChange} />);
		await openCombobox('Services');

		const row = screen.getByRole('option', { name: 'checkout' });
		const control = required(row.firstElementChild);

		expect(control).toHaveAttribute('aria-hidden', 'true');
		await userEvent.click(control);

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['checkout']);
		expect(row).toHaveAttribute('aria-selected', 'true');

		await userEvent.click(required(screen.getByTestId('cb-item-shipping').firstElementChild));

		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it('reaches the combobox through ComboboxField', async () => {
		render(
			<ComboboxField
				multiple
				label="Services"
				placeholder="Select services..."
				searchInputProps={{ placeholder: 'Search' }}
				testId="cb"
				items={SERVICES}
				checkboxPosition="start"
			/>,
		);
		await openCombobox('Services');

		expect(parts('cb-item-checkout')).toEqual(['combobox-item-indicator', 'combobox-item-label']);
	});
});
