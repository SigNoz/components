import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, type ReactNode, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from '../combobox.js';
import { ComboboxField } from '../presets/combobox-field.js';
import type { ComboboxItemType, ComboboxLoadErrorType } from '../types.js';
import { openCombobox, searchInput } from './combobox.test-utils.js';

const SERVICES: ComboboxItemType[] = [
	{ type: 'item', value: 'checkout', label: 'checkout' },
	{ type: 'item', value: 'cart', label: 'cart' },
	{ type: 'item', value: 'billing', label: 'billing' },
];
const MESSAGE = 'Could not load the services.';
const INCOMPLETE = "Don't see the value? Search for it.";

type Overrides = {
	items?: ComboboxItemType[];
	loadError?: ComboboxLoadErrorType;
	incompleteContent?: ReactNode;
	loading?: boolean;
	searching?: boolean;
	virtualized?: boolean;
	footerAction?: { label: string; onClick: () => void };
	onBlur?: () => void;
};

function Services({ searching, items = SERVICES, ...props }: Overrides): ReactElement {
	return (
		<Combobox
			aria-label="Service"
			placeholder="Select a service..."
			searchInputProps={{ placeholder: 'Search', loading: searching }}
			testId="cb"
			items={items}
			{...props}
		/>
	);
}

/**
 * A list whose refresh fails until `settle` is called, with the request state the caller would hold.
 */
function Refreshing({ onRetry }: { onRetry: () => void }): ReactElement {
	const [fetching, setFetching] = useState(false);

	return (
		<>
			<Services
				searching={fetching}
				loadError={{
					message: MESSAGE,
					onRetry: () => {
						onRetry();
						setFetching(true);
					},
				}}
			/>
			<button type="button" data-testid="fail-again" onClick={() => setFetching(false)} />
		</>
	);
}

function precedes(first: Element, second: Element): boolean {
	return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe('Combobox loadError', () => {
	it('keeps the rows and pins the error between the viewport and the footer action', async () => {
		render(
			<Services
				loadError={{ message: MESSAGE, onRetry: vi.fn() }}
				incompleteContent={INCOMPLETE}
				footerAction={{ label: 'Add a service', onClick: vi.fn() }}
			/>,
		);
		await openCombobox('Service');

		const viewport = document.querySelector('[data-slot="combobox-viewport"]') as HTMLElement;
		const error = screen.getByTestId('cb-load-error');

		expect(screen.getAllByRole('option')).toHaveLength(3);
		expect(viewport).toContainElement(screen.getByTestId('cb-incomplete'));
		expect(viewport).not.toContainElement(error);
		expect(precedes(screen.getByRole('listbox'), screen.getByTestId('cb-incomplete'))).toBe(true);
		expect(precedes(viewport, error)).toBe(true);
		expect(precedes(error, screen.getByTestId('cb-footer-action'))).toBe(true);
	});

	it('announces the message as an alert, without the retry button in it', async () => {
		render(<Services loadError={{ message: MESSAGE, onRetry: vi.fn() }} />);
		await openCombobox('Service');

		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
		expect(screen.getByRole('alert')).not.toContainElement(
			screen.getByRole('button', { name: 'Retry' }),
		);
	});

	it('keeps one alert while the same message re-renders', async () => {
		const { rerender } = render(<Services loadError={{ message: MESSAGE }} />);
		await openCombobox('Service');
		const alert = screen.getByRole('alert');

		rerender(<Services loadError={{ message: MESSAGE }} />);

		expect(screen.getByRole('alert')).toBe(alert);
	});

	it('shows no button without onRetry', async () => {
		render(<Services loadError={{ message: MESSAGE }} />);
		await openCombobox('Service');

		expect(screen.getByRole('alert')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
	});

	it.each(['pointer', 'Enter'])(
		'moves the focus to the search row before onRetry, by %s, and keeps the popup and the query',
		async (how) => {
			const focused: (Element | null)[] = [];
			render(<Refreshing onRetry={() => focused.push(document.activeElement)} />);
			await openCombobox('Service');
			await userEvent.type(searchInput(), 'c');

			if (how === 'pointer') {
				await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
			} else {
				await userEvent.tab();
				await userEvent.keyboard('{Enter}');
			}

			expect(focused).toEqual([searchInput()]);
			expect(searchInput()).toHaveFocus();
			expect(searchInput()).toHaveValue('c');
			expect(screen.getByRole('listbox')).toBeInTheDocument();
			expect(screen.queryByRole('alert')).toBeNull();
		},
	);

	it('announces a second failure with the same text again', async () => {
		render(<Refreshing onRetry={vi.fn()} />);
		await openCombobox('Service');
		const first = screen.getByRole('alert');

		await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
		act(() => screen.getByTestId('fail-again').click());

		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
		expect(screen.getByRole('alert')).not.toBe(first);
	});

	it('is reached with Tab before the footer action', async () => {
		render(
			<Services
				loadError={{ message: MESSAGE, onRetry: vi.fn() }}
				footerAction={{ label: 'Add a service', onClick: vi.fn() }}
			/>,
		);
		await openCombobox('Service');

		await userEvent.tab();
		expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();

		await userEvent.tab();
		expect(screen.getByRole('button', { name: 'Add a service' })).toHaveFocus();

		await userEvent.tab();
		await waitFor(() => {
			expect(screen.queryByRole('listbox')).toBeNull();
		});
	});

	it('takes the place of the empty row, and logs no warning about empty items', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		render(<Services items={[]} loadError={{ message: MESSAGE }} />);
		await openCombobox('Service');

		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
		expect(screen.queryByTestId('cb-empty')).toBeNull();
		expect(warn).not.toHaveBeenCalled();
	});

	it('says nothing on the closed trigger', () => {
		render(<Services loadError={{ message: MESSAGE }} />);

		expect(screen.queryByRole('alert')).toBeNull();
		expect(screen.getByTestId('cb')).not.toHaveAttribute('aria-invalid');
		expect(screen.getByTestId('cb')).not.toHaveAttribute('aria-describedby');
	});

	it('does not count a retry as leaving the field', async () => {
		const onBlur = vi.fn();
		render(<Services onBlur={onBlur} loadError={{ message: MESSAGE, onRetry: vi.fn() }} />);
		await openCombobox('Service');

		await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
		// The blur is judged one task after the focus moved.
		await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

		expect(onBlur).not.toHaveBeenCalled();
	});

	it('reaches the combobox through ComboboxField', async () => {
		render(
			<ComboboxField
				label="Service"
				description="Where the traces come from"
				placeholder="Select a service..."
				searchInputProps={{ placeholder: 'Search' }}
				items={SERVICES}
				loadError={{ message: MESSAGE }}
				incompleteContent={INCOMPLETE}
			/>,
		);
		await openCombobox('Service');

		expect(screen.getByRole('alert')).toHaveTextContent(MESSAGE);
		expect(searchInput()).toHaveAccessibleDescription(INCOMPLETE);
	});
});

describe('Combobox incompleteContent', () => {
	it.each([false, true])(
		'follows the listbox and describes the search row, virtualized %s',
		async (virtualized) => {
			render(<Services virtualized={virtualized} incompleteContent={INCOMPLETE} />);
			const listbox = await openCombobox('Service');
			const line = screen.getByTestId('cb-incomplete');

			expect(line).toHaveTextContent(INCOMPLETE);
			expect(listbox).not.toContainElement(line);
			expect(precedes(listbox, line)).toBe(true);
			expect(searchInput()).toHaveAccessibleDescription(INCOMPLETE);
		},
	);

	it.each([undefined, false, ''])('renders no line for %j', async (incompleteContent) => {
		render(<Services incompleteContent={incompleteContent} />);
		await openCombobox('Service');

		expect(screen.queryByTestId('cb-incomplete')).toBeNull();
		expect(searchInput()).not.toHaveAttribute('aria-describedby');
	});

	it('gives way to the empty row when nothing matches', async () => {
		render(<Services incompleteContent={INCOMPLETE} />);
		await openCombobox('Service');
		await userEvent.type(searchInput(), 'zzz');

		expect(screen.getByTestId('cb-empty')).toBeInTheDocument();
		expect(screen.queryByTestId('cb-incomplete')).toBeNull();
		expect(searchInput()).not.toHaveAttribute('aria-describedby');
	});
});

describe('Combobox list messages while loading', () => {
	it('hides both lines while loading', async () => {
		render(<Services loading loadError={{ message: MESSAGE }} incompleteContent={INCOMPLETE} />);
		await openCombobox('Service');

		expect(screen.getByTestId('cb-loading')).toBeInTheDocument();
		expect(screen.queryByRole('alert')).toBeNull();
		expect(screen.queryByTestId('cb-incomplete')).toBeNull();
	});

	it('marks the listbox busy while the search row is loading', async () => {
		const { rerender } = render(<Services searching />);
		await openCombobox('Service');

		expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');

		rerender(<Services />);

		expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-busy');
		expect(screen.queryByRole('status')).toBeNull();
	});

	it('says "Loading results" politely, only after a second', async () => {
		const { rerender } = render(<Services />);
		await openCombobox('Service');

		vi.useFakeTimers();
		rerender(<Services searching />);

		act(() => vi.advanceTimersByTime(900));
		expect(screen.getByRole('status')).toBeEmptyDOMElement();

		act(() => vi.advanceTimersByTime(100));
		expect(screen.getByRole('status')).toHaveTextContent('Loading results');

		const status = screen.getByRole('status');
		rerender(<Services searching />);
		expect(screen.getByRole('status')).toBe(status);
	});
});
