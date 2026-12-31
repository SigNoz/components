import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, type ReactNode, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Combobox } from '../combobox.js';
import { ComboboxField } from '../presets/combobox-field.js';
import type { ComboboxItemType, ComboboxLoadErrorType, ComboboxProps } from '../types.js';
import { openCombobox, searchInput } from './combobox.test-utils.js';

const SERVICES: ComboboxItemType[] = [
	{ type: 'item', value: 'checkout', label: 'checkout' },
	{ type: 'item', value: 'cart', label: 'cart' },
	{ type: 'item', value: 'billing', label: 'billing' },
];
const MESSAGE = 'Could not load the services.';
const INCOMPLETE = "Don't see the value? Search for it.";

const LONG_LIST: ComboboxItemType[] = Array.from({ length: 60 }, (_, index) => ({
	type: 'item',
	value: `service-${index}`,
	label: `service-${index}`,
}));

type Overrides = {
	items?: ComboboxItemType[];
	loadError?: ComboboxLoadErrorType;
	incompleteContent?: ReactNode;
	loading?: boolean;
	searching?: boolean;
	virtualized?: boolean;
	footerAction?: { label: string; onClick: () => void };
	onBlur?: () => void;
	onChange?: (value: string | undefined) => void;
	noContent?: ReactNode;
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

function isInViewport(element: Element): boolean {
	const viewport = document.querySelector('[data-slot="combobox-viewport"]') as HTMLElement;
	const outer = viewport.getBoundingClientRect();
	const inner = element.getBoundingClientRect();

	return inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
}

function listMessages(): string[] {
	return ['cb-loading', 'cb-empty', 'cb-load-error'].filter(
		(testId) => screen.queryByTestId(testId) !== null,
	);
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

	it.each([
		['with a row highlighted', 'c'],
		['with no row highlighted', ''],
	])('ignores an Enter held on after the retry, %s', async (_name, query) => {
		const onChange = vi.fn();
		render(<Services loadError={{ message: MESSAGE, onRetry: vi.fn() }} onChange={onChange} />);
		await openCombobox('Service');

		if (query !== '') {
			await userEvent.keyboard(query);
		}

		await userEvent.tab();
		await userEvent.keyboard('{Enter}');
		fireEvent.keyDown(searchInput(), { key: 'Enter', repeat: true });
		fireEvent.keyDown(searchInput(), { key: 'Enter', repeat: true });

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveFocus();
		expect(screen.getByTestId('cb')).toHaveAttribute('aria-expanded', 'true');
	});

	it('picks the highlighted row on a new Enter after the retry', async () => {
		const onChange = vi.fn();
		render(<Services loadError={{ message: MESSAGE, onRetry: vi.fn() }} onChange={onChange} />);
		await openCombobox('Service');
		await userEvent.keyboard('c');
		await userEvent.tab();
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard('{Enter}');

		expect(onChange.mock.calls).toEqual([['checkout']]);
	});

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

	it.each<[string, Overrides]>([
		[
			'a background refetch',
			{ searching: true, loadError: { message: MESSAGE, onRetry: vi.fn() } },
		],
		['loadError cleared', {}],
		['onRetry dropped', { loadError: { message: MESSAGE } }],
	])('gives the focus of the retry button to the search row on %s', async (_, next) => {
		const onBlur = vi.fn();
		const { rerender } = render(
			<Services onBlur={onBlur} loadError={{ message: MESSAGE, onRetry: vi.fn() }} />,
		);
		await openCombobox('Service');
		await userEvent.tab();
		expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();

		rerender(<Services onBlur={onBlur} {...next} />);

		expect(searchInput()).toHaveFocus();
		// The blur is judged one task after the focus moved.
		await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
		expect(searchInput()).toHaveFocus();
		expect(onBlur).not.toHaveBeenCalled();
	});

	it('leaves the focus alone when the retry button goes away without it', async () => {
		const footerAction = { label: 'Add a service', onClick: vi.fn() };
		const { rerender } = render(
			<Services footerAction={footerAction} loadError={{ message: MESSAGE, onRetry: vi.fn() }} />,
		);
		await openCombobox('Service');
		await userEvent.tab();
		await userEvent.tab();

		rerender(<Services footerAction={footerAction} />);

		expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
		expect(screen.getByRole('button', { name: 'Add a service' })).toHaveFocus();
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

	it.each([false, true])(
		'scrolls into view when a key highlights the last row, virtualized %s',
		async (virtualized) => {
			render(
				<Services items={LONG_LIST} virtualized={virtualized} incompleteContent={INCOMPLETE} />,
			);
			await openCombobox('Service');
			expect(isInViewport(screen.getByTestId('cb-incomplete'))).toBe(false);

			await userEvent.keyboard('{ArrowUp}');

			await waitFor(() => {
				expect(screen.getByRole('option', { name: 'service-59' })).toHaveAttribute(
					'data-highlighted',
				);
				expect(isInViewport(screen.getByTestId('cb-incomplete'))).toBe(true);
			});
		},
	);

	it.each([false, true])(
		'scrolls into view when the last row was in view already, virtualized %s',
		async (virtualized) => {
			render(
				<Services
					items={LONG_LIST.slice(0, 5)}
					virtualized={virtualized}
					incompleteContent={<div style={{ blockSize: 240 }}>{INCOMPLETE}</div>}
				/>,
			);
			await openCombobox('Service');
			expect(isInViewport(screen.getByRole('option', { name: 'service-4' }))).toBe(true);
			expect(isInViewport(screen.getByTestId('cb-incomplete'))).toBe(false);

			await userEvent.keyboard('{ArrowUp}');

			await waitFor(() => {
				expect(isInViewport(screen.getByRole('option', { name: 'service-4' }))).toBe(true);
				expect(isInViewport(screen.getByTestId('cb-incomplete'))).toBe(true);
			});
		},
	);

	it.each([false, true])(
		'keeps the highlighted row in view when the line is taller than the list, virtualized %s',
		async (virtualized) => {
			render(
				<Services
					items={LONG_LIST}
					virtualized={virtualized}
					incompleteContent={<div style={{ blockSize: 1000 }}>{INCOMPLETE}</div>}
				/>,
			);
			await openCombobox('Service');

			await userEvent.keyboard('{ArrowUp}');

			await waitFor(() => {
				expect(isInViewport(screen.getByRole('option', { name: 'service-59' }))).toBe(true);
			});
		},
	);

	it('fades the end of a list scrolled to its end when a line that came later grows', async () => {
		const withLine = (blockSize: number): ReactElement => (
			<Services
				items={LONG_LIST}
				incompleteContent={<div style={{ blockSize }}>{INCOMPLETE}</div>}
			/>
		);
		const { rerender } = render(<Services items={LONG_LIST} />);
		await openCombobox('Service');
		const viewport = document.querySelector('[data-slot="combobox-viewport"]') as HTMLElement;

		rerender(withLine(20));
		viewport.scrollTop = viewport.scrollHeight;
		await waitFor(() => {
			expect(viewport).not.toHaveAttribute('data-scroll-end');
		});

		rerender(withLine(100));
		await waitFor(() => {
			expect(viewport).toHaveAttribute('data-scroll-end');
		});

		rerender(withLine(20));
		await waitFor(() => {
			expect(viewport).not.toHaveAttribute('data-scroll-end');
		});
	});

	it('reaches the last row without scrollIntoView, which jsdom does not have', async () => {
		const { scrollIntoView } = Element.prototype;
		Object.assign(Element.prototype, { scrollIntoView: undefined });

		try {
			render(<Services incompleteContent={INCOMPLETE} />);
			await openCombobox('Service');
			await userEvent.keyboard('{ArrowUp}');

			expect(screen.getByRole('option', { name: 'billing' })).toHaveAttribute('data-highlighted');
		} finally {
			Object.assign(Element.prototype, { scrollIntoView });
		}
	});

	it('does not scroll when the pointer highlights the last row', async () => {
		render(<Services items={LONG_LIST} incompleteContent={INCOMPLETE} />);
		await openCombobox('Service');
		const last = screen.getByRole('option', { name: 'service-59' });
		last.scrollIntoView({ block: 'end' });
		const viewport = document.querySelector('[data-slot="combobox-viewport"]') as HTMLElement;
		viewport.scrollTop -= 30;
		const before = viewport.scrollTop;

		await userEvent.hover(last);

		expect(last).toHaveAttribute('data-highlighted');
		expect(viewport.scrollTop).toBe(before);
	});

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
	it.each([true, false])(
		'shows the loading row while a list that failed with no rows is fetched again, loadError kept %s',
		async (isKept) => {
			const loadError = { message: MESSAGE, onRetry: vi.fn() };
			const { rerender } = render(<Services items={[]} loadError={loadError} />);
			await openCombobox('Service');
			expect(listMessages()).toEqual(['cb-load-error']);

			rerender(<Services items={[]} searching loadError={isKept ? loadError : undefined} />);
			expect(listMessages()).toEqual(['cb-loading']);

			rerender(<Services items={[]} loadError={loadError} />);
			expect(listMessages()).toEqual(['cb-load-error']);

			rerender(<Services items={[]} searching loadError={isKept ? loadError : undefined} />);
			expect(listMessages()).toEqual(['cb-loading']);

			rerender(<Services />);
			expect(listMessages()).toEqual([]);
			expect(screen.getAllByRole('option')).toHaveLength(3);
		},
	);

	it.each<[string, Partial<ComboboxProps>, string]>([
		['a selected value it does not have', { value: 'legacy' }, 'cb-custom-legacy'],
		['a create row', { allowCreate: true }, 'cb-create'],
	])('keeps %s in place of the loading row on a retry', async (_, props, rowTestId) => {
		const retried = (loadError?: ComboboxLoadErrorType): ReactElement => (
			<Combobox
				{...(props as object)}
				aria-label="Service"
				placeholder="Select a service..."
				searchInputProps={{ placeholder: 'Search', loading: loadError === undefined }}
				testId="cb"
				items={[]}
				loadError={loadError}
			/>
		);
		const { rerender } = render(retried({ message: MESSAGE }));
		await openCombobox('Service');
		await userEvent.type(searchInput(), 'leg');

		rerender(retried());

		expect(screen.getByTestId(rowTestId)).toBeInTheDocument();
		expect(listMessages()).toEqual([]);
		expect(searchInput().parentElement?.querySelector('[data-slot="spinner"]')).not.toBeNull();
	});

	it('warns about empty items once the list settles, not during a retry', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const { rerender } = render(<Services items={[]} loadError={{ message: MESSAGE }} />);

		rerender(<Services items={[]} searching />);
		expect(warn).not.toHaveBeenCalled();

		rerender(<Services items={[]} />);
		expect(warn).toHaveBeenCalledExactlyOnceWith(
			'Combobox: `items` is empty, showing the empty row.',
		);

		rerender(<Services items={[]} searching />);
		rerender(<Services items={[]} />);
		expect(warn).toHaveBeenCalledTimes(1);
	});

	it('keeps the empty row during a search that follows no failure', async () => {
		const { rerender } = render(<Services items={[]} noContent="Nothing" />);
		await openCombobox('Service');

		rerender(<Services items={[]} noContent="Nothing" searching />);
		expect(listMessages()).toEqual(['cb-empty']);

		rerender(<Services items={[]} noContent="Nothing" loadError={{ message: MESSAGE }} />);
		rerender(<Services items={[]} noContent="Nothing" searching />);
		rerender(<Services items={[]} noContent="Nothing" />);
		rerender(<Services items={[]} noContent="Nothing" searching />);
		expect(listMessages()).toEqual(['cb-empty']);
	});

	it('keeps the empty row on a retry when rows did load and the query matches none', async () => {
		const loadError = { message: MESSAGE, onRetry: vi.fn() };
		const { rerender } = render(<Services loadError={loadError} />);
		await openCombobox('Service');
		await userEvent.type(searchInput(), 'zzz');

		rerender(<Services searching loadError={loadError} />);

		expect(listMessages()).toEqual(['cb-empty']);
	});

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
