import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Combobox } from '../index.js';
import type { ComboboxItemType, ComboboxOptionItemType, ComboboxProps } from '../types.js';
import { openCombobox, searchInput } from './combobox.test-utils.js';

const ROWS: ComboboxOptionItemType[] = Array.from({ length: 24 }, (_, index) => ({
	type: 'item',
	value: `service-${index + 1}`,
	label: `service-${index + 1}`,
}));
const GROUPED: ComboboxItemType[] = [
	{ type: 'group', value: 'web', label: 'Web', items: ROWS.slice(0, 12) },
	{ type: 'group', value: 'jobs', label: 'Jobs', items: ROWS.slice(12) },
];

/**
 * The design tokens are not loaded here, so the spacing the list reads is declared in the test with
 * the numbers `@signozhq/design-tokens` ships.
 */
let tokens: HTMLStyleElement;

beforeEach(() => {
	tokens = document.createElement('style');
	tokens.textContent = `:root {
		--spacing-1: 2px;
		--spacing-2: 4px;
		--spacing-3: 6px;
		--spacing-4: 8px;
		--spacing-6: 12px;
		--spacing-10: 20px;
		--spacing-12: 24px;
		--spacing-16: 32px;
		--spacing-20: 40px;
	}`;
	document.head.append(tokens);
});

afterEach(() => {
	tokens.remove();
});

type MultipleProps = Extract<ComboboxProps, { multiple: true; nullable?: false }>;
type HarnessProps = { initial: string[] } & Partial<
	Omit<MultipleProps, 'multiple' | 'value' | 'onChange' | 'disabled' | 'readOnly'>
>;

function Harness({ initial, ...rest }: HarnessProps): ReactElement {
	const [values, setValues] = useState(initial);

	return (
		<Combobox
			multiple
			aria-label="Framework"
			testId="cb"
			placeholder="Select services"
			searchInputProps={{ placeholder: 'Search' }}
			items={ROWS}
			{...rest}
			value={values}
			onChange={setValues}
		/>
	);
}

function viewport(): HTMLElement {
	const element = document.querySelector<HTMLElement>('[data-slot="combobox-viewport"]');

	if (element === null) {
		throw new Error('The popup is not mounted');
	}

	return element;
}

/**
 * Two frames and a little more, past the scroll that brings the highlighted row into view.
 */
async function settle(): Promise<void> {
	await new Promise((resolve) => {
		setTimeout(resolve, 150);
	});
}

async function scrollTo(offset: number): Promise<void> {
	viewport().scrollTop = offset;
	await settle();
	expect(viewport().scrollTop).toBeGreaterThan(100);
}

async function close(): Promise<void> {
	await userEvent.keyboard('{Escape}');
	await waitFor(() => {
		expect(screen.queryByRole('listbox')).toBeNull();
	});
}

/**
 * Closes the popup and opens it again while a slow exit animation runs.
 */
async function reopenDuringExit(): Promise<void> {
	const slow = document.createElement('style');
	slow.textContent = `
		@keyframes slow-exit { to { opacity: 0; } }
		[data-slot='combobox-popup'][data-ending-style] { animation: slow-exit 5s; }
	`;
	document.head.append(slow);

	try {
		const popup = document.querySelector('[data-slot="combobox-popup"]');
		await userEvent.keyboard('{Escape}');

		expect(popup).toHaveAttribute('data-ending-style');

		await userEvent.click(screen.getByTestId('cb'));
		await waitFor(() => {
			expect(popup).toHaveAttribute('data-open');
		});
		await settle();
	} finally {
		slow.remove();
	}
}

function isWhole(element: HTMLElement): boolean {
	const box = element.getBoundingClientRect();
	const frame = viewport().getBoundingClientRect();

	return box.top >= frame.top - 0.5 && box.bottom <= frame.bottom + 0.5;
}

describe.each([false, true])('Combobox scroll on open, virtualized %s', (virtualized) => {
	const SELECTED = ['service-20', 'service-9'];

	it.each<[string, Partial<HarnessProps>]>([
		['selectedFirst', { selectedFirst: true }],
		['selectedFirst with groups', { selectedFirst: true, items: GROUPED }],
		['selectedFirst under allItem', { selectedFirst: true, allItem: { value: '*', label: 'All' } }],
		['allItem on', { initial: ['*'], allItem: { value: '*', label: 'All' } }],
		['a heading over the first selected row', { initial: ['service-1'], items: GROUPED }],
		['nothing selected, under a heading', { initial: [], items: GROUPED }],
	])('starts at the top on every open: %s', async (_, props) => {
		render(<Harness initial={SELECTED} virtualized={virtualized} {...props} />);
		await openCombobox();
		await settle();

		expect(viewport().scrollTop).toBe(0);

		await scrollTo(400);
		await close();
		await openCombobox();
		await settle();

		expect(viewport().scrollTop).toBe(0);

		await scrollTo(400);
		await close();
		await openCombobox();
		await settle();

		expect(viewport().scrollTop).toBe(0);
	});

	it('starts at the top after the create row added a value', async () => {
		render(<Harness initial={SELECTED} virtualized={virtualized} selectedFirst allowCreate />);
		await openCombobox();
		await userEvent.keyboard('extra{Enter}');
		await waitFor(() => {
			expect(searchInput()).toHaveValue('');
		});
		await scrollTo(400);
		await close();
		await openCombobox();
		await settle();

		expect(viewport().scrollTop).toBe(0);
		expect(screen.getByRole('option', { name: 'extra' })).toBeInTheDocument();
	});

	it('starts at the top when it opens again during the exit animation', async () => {
		render(<Harness initial={SELECTED} virtualized={virtualized} selectedFirst />);
		await openCombobox();
		await userEvent.click(screen.getByRole('option', { name: 'service-1' }));
		await scrollTo(400);

		await reopenDuringExit();

		expect(viewport().scrollTop).toBe(0);
		expect(isWhole(screen.getByText('Selected'))).toBe(true);
	});

	it('highlights the row that leads the new order when it opens again during the exit animation', async () => {
		render(<Harness initial={[]} virtualized={virtualized} selectedFirst />);
		await openCombobox();
		await userEvent.click(screen.getByRole('option', { name: 'service-3' }));

		await reopenDuringExit();

		expect(screen.getAllByRole('option')[0]).toHaveTextContent('service-3');
		expect(screen.getByRole('option', { name: 'service-3' })).toHaveAttribute('data-highlighted');

		await userEvent.keyboard('{Enter}');

		expect(screen.queryAllByRole('option', { selected: true })).toHaveLength(0);
	});

	it('shows a selected row far down when it opens again during the exit animation', async () => {
		render(
			<Harness
				initial={['service-200']}
				virtualized={virtualized}
				items={Array.from({ length: 300 }, (_, index) => ({
					type: 'item',
					value: `service-${index}`,
					label: `service-${index}`,
				}))}
			/>,
		);
		await openCombobox();
		await settle();

		await reopenDuringExit();

		const row = screen.getByRole('option', { name: 'service-200' });
		expect(row).toHaveAttribute('data-highlighted');
		expect(isWhole(row)).toBe(true);
	});

	it.each([
		['plain rows', ROWS],
		['groups', GROUPED],
	])(
		'opens with a selected row further down in view, scrolled away before or not: %s',
		async (_, items) => {
			render(<Harness initial={['service-20']} virtualized={virtualized} items={items} />);
			await openCombobox();
			await settle();
			const first = viewport().scrollTop;

			expect(first).toBeGreaterThan(0);
			expect(isWhole(screen.getByRole('option', { name: 'service-20' }))).toBe(true);

			viewport().scrollTop = 0;
			await settle();
			await close();
			await openCombobox();
			await settle();

			expect(isWhole(screen.getByRole('option', { name: 'service-20' }))).toBe(true);

			viewport().scrollTop = 9999;
			await settle();
			await close();
			await openCombobox();
			await settle();

			expect(isWhole(screen.getByRole('option', { name: 'service-20' }))).toBe(true);
		},
	);
});
