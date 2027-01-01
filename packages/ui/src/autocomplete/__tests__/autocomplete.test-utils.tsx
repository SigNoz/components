import { screen, waitFor } from '@testing-library/react';
import { expect } from 'vitest';
import { Autocomplete } from '../index.js';
import type { AutocompleteItemType, AutocompleteProps } from '../types.js';

export const METRICS: AutocompleteItemType[] = [
	{ type: 'item', value: 'http.server.duration', label: 'http.server.duration' },
	{ type: 'item', value: 'http.server.requests', label: 'http.server.requests' },
	{ type: 'item', value: 'checkout.orders', label: 'checkout.orders' },
];

export function field(name = 'Metric'): HTMLInputElement {
	return screen.getByRole<HTMLInputElement>('combobox', { name });
}

export function rowNames(): Array<string | null> {
	return screen.queryAllByRole('option').map((row) => row.textContent);
}

export function highlightedRow(): string | null {
	const id = screen.getByRole('combobox').getAttribute('aria-activedescendant');

	return id === null ? null : (document.getElementById(id)?.textContent ?? null);
}

/**
 * The input says so at once. Base UI unmounts the popup a frame later.
 */
export async function expectClosed(): Promise<void> {
	expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');

	await waitFor(() => {
		expect(screen.queryByRole('listbox')).toBeNull();
	});
}

/**
 * A field whose rows a server filters, as a function of the rows it sent.
 */
export function serverField(props: Partial<Exclude<AutocompleteProps, { nullable: true }>> = {}) {
	return (names: string[]) => (
		<Autocomplete
			aria-label="Metric"
			filter={false}
			items={names.map((name) => ({ type: 'item', value: name, label: name }))}
			{...props}
		/>
	);
}
