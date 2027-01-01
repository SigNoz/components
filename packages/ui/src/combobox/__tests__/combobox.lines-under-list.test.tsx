import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { required } from '../../__tests__/test-utils.js';
import { Combobox } from '../index.js';
import type { ComboboxAllItemType, ComboboxItemType, ComboboxProps } from '../types.js';
import { openCombobox, searchInput } from './combobox.test-utils.js';

const ALL: ComboboxAllItemType = { value: '__all__', label: 'All services' };
const SERVICES: ComboboxItemType[] = [
	{ type: 'item', value: 'checkout', label: 'checkout' },
	{ type: 'item', value: 'cart', label: 'cart' },
];
const MESSAGE = 'Could not load the services.';
const DEFAULT_VIEWPORT = { width: 414, height: 896 };

type MultipleProps = Extract<ComboboxProps, { multiple: true; nullable?: false }>;

function Services({
	searching,
	...rest
}: { searching?: boolean } & Partial<
	Omit<MultipleProps, 'multiple' | 'disabled' | 'readOnly'>
>): ReactElement {
	return (
		<Combobox
			multiple
			allowOnly
			aria-label="Service"
			placeholder="Select services..."
			searchInputProps={{ placeholder: 'Search', loading: searching }}
			testId="cb"
			items={SERVICES}
			loadError={{ message: MESSAGE, onRetry: vi.fn() }}
			{...rest}
		/>
	);
}

function slot(name: string): HTMLElement {
	return required(document.querySelector<HTMLElement>(`[data-slot="${name}"]`));
}

afterEach(async () => {
	await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
});

describe('Combobox lines under the list', () => {
	it('stacks the load error, the allowOnly hint and the footer action', async () => {
		// The hint hides on a small screen.
		await page.viewport(1280, 800);
		render(
			<Services
				incompleteContent="Search for the rest."
				footerAction={{ label: 'Add a service', onClick: vi.fn() }}
			/>,
		);
		await openCombobox('Service');

		const tops = [
			'combobox-incomplete',
			'combobox-load-error',
			'combobox-shortcut-hint',
			'combobox-footer',
		].map((name) => slot(name).getBoundingClientRect());

		for (const [index, rect] of tops.entries()) {
			expect(rect.height).toBeGreaterThan(0);
			expect(rect.top).toBeGreaterThanOrEqual(tops[index - 1]?.bottom ?? 0);
		}
	});

	it('describes the search row by the incomplete line, then the hint', async () => {
		render(<Services loadError={undefined} incompleteContent="Search for the rest." />);
		await openCombobox('Service');

		expect(searchInput()).toHaveAccessibleDescription(
			/^Search for the rest\. \S+ \+ click to select only one$/,
		);
	});

	it('leaves out the hint, and the empty row, when a failed list has no rows', async () => {
		render(<Services items={[]} />);
		await openCombobox('Service');

		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
		expect(document.querySelector('[data-slot="combobox-shortcut-hint"]')).toBeNull();
		expect(document.querySelector('[data-slot="combobox-empty"]')).toBeNull();
	});

	it('counts a list with only the "all" row as empty', async () => {
		const { rerender } = render(
			<Services
				items={[]}
				allItem={ALL}
				value={[ALL.value]}
				incompleteContent="Search for the rest."
			/>,
		);
		await openCombobox('Service');

		expect(screen.getAllByRole('option').map((row) => row.textContent)).toEqual(['All services']);
		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
		expect(document.querySelector('[data-slot="combobox-empty"]')).toBeNull();
		expect(document.querySelector('[data-slot="combobox-incomplete"]')).toBeNull();
		// The line touches the "all" row here, not the divider of the search row.
		expect(slot('combobox-load-error')).not.toHaveAttribute('data-list-empty');

		rerender(
			<Services items={[]} allItem={ALL} value={[ALL.value]} searching loadError={undefined} />,
		);

		expect(screen.getByRole('option')).toHaveTextContent('All services');
		expect(slot('combobox-loading')).toBeVisible();

		rerender(<Services items={[]} allItem={ALL} value={[ALL.value]} loadError={undefined} />);

		expect(slot('combobox-empty')).toBeVisible();
	});

	it('keeps Alt+Enter on the rows of a list whose refresh failed', async () => {
		const onChange = vi.fn();
		render(<Services defaultValue={['checkout', 'cart']} onChange={onChange} />);
		await openCombobox('Service');
		await userEvent.hover(screen.getByRole('option', { name: 'cart' }));
		await waitFor(() => {
			expect(screen.getByRole('option', { name: 'cart' })).toHaveAttribute('data-highlighted');
		});

		await userEvent.keyboard('{Alt>}{Enter}{/Alt}');

		expect(onChange).toHaveBeenCalledExactlyOnceWith(['cart']);
		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
	});
});
