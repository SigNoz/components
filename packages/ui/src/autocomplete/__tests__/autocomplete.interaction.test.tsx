import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { required } from '../../__tests__/test-utils.js';
import { DialogHarness } from '../../dialog/__tests__/dialog.test-utils.js';
import { Popover } from '../../popover/index.js';
import { ForceOpenProvider } from '../../testing/index.js';
import { Autocomplete } from '../index.js';
import {
	expectClosed,
	field,
	highlightedRow,
	METRICS,
	rowNames,
} from './autocomplete.test-utils.js';

describe('Autocomplete opening', () => {
	it('opens on a click on the text', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await userEvent.click(field());

		expect(rowNames()).toEqual(['http.server.duration', 'http.server.requests', 'checkout.orders']);
		expect(highlightedRow()).toBeNull();
	});

	it('stays closed when the focus arrives by keyboard or by script', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await userEvent.tab();
		expect(field()).toHaveFocus();
		await expectClosed();

		field().blur();
		field().focus();
		await expectClosed();
	});

	it('opens while typing, and again after Escape', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await userEvent.tab();
		await userEvent.keyboard('http');
		expect(rowNames()).toEqual(['http.server.duration', 'http.server.requests']);

		await userEvent.keyboard('{Escape}');
		await expectClosed();

		await userEvent.keyboard('.');
		expect(rowNames()).toEqual(['http.server.duration', 'http.server.requests']);
	});

	it('opens again on the keystroke that empties the field', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} defaultValue="c" />);

		await userEvent.tab();
		await userEvent.keyboard('{Backspace}');

		expect(rowNames()).toHaveLength(3);
	});

	it('opens again on a click after a pick', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));
		await expectClosed();

		await userEvent.click(field());
		expect(rowNames()).toEqual(['checkout.orders']);
	});

	it('stays closed on autofill, and still reports the text', async () => {
		const onChange = vi.fn();
		render(<Autocomplete aria-label="Metric" items={METRICS} onChange={onChange} />);

		fireEvent.change(field(), { target: { value: 'http' } });

		expect(onChange).toHaveBeenCalledExactlyOnceWith('http');
		await expectClosed();
	});

	it('closes on a press outside', async () => {
		render(
			<>
				<Autocomplete aria-label="Metric" items={METRICS} />
				<p>Outside</p>
			</>,
		);

		await userEvent.click(field());
		await userEvent.click(screen.getByText('Outside'));

		await expectClosed();
	});

	it('is held open by a ForceOpenProvider', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />, { wrapper: ForceOpenProvider });

		await userEvent.click(field());
		await userEvent.keyboard('{Escape}');

		expect(rowNames()).toHaveLength(3);
	});
});

describe('Autocomplete keys', () => {
	it.each([['ArrowDown'], ['ArrowUp']])('opens a closed list with %s', async (key) => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await userEvent.tab();
		await userEvent.keyboard(`{${key}}`);

		expect(rowNames()).toHaveLength(3);
	});

	it('moves through the rows and wraps past the field', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await userEvent.click(field());
		await userEvent.keyboard('{ArrowDown}');
		expect(highlightedRow()).toBe('http.server.duration');

		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		expect(highlightedRow()).toBe('checkout.orders');

		await userEvent.keyboard('{ArrowDown}');
		expect(highlightedRow()).toBeNull();

		await userEvent.keyboard('{ArrowDown}');
		expect(highlightedRow()).toBe('http.server.duration');

		await userEvent.keyboard('{ArrowUp}{ArrowUp}');
		expect(highlightedRow()).toBe('checkout.orders');
	});

	it('skips a group heading', async () => {
		render(
			<Autocomplete
				aria-label="Metric"
				items={[
					{ type: 'group', value: 'http', label: 'HTTP', items: [METRICS[0] as never] },
					{ type: 'group', value: 'shop', label: 'Shop', items: [METRICS[2] as never] },
				]}
			/>,
		);

		await userEvent.click(field());
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');

		expect(highlightedRow()).toBe('checkout.orders');
	});

	it('picks the highlighted row with Enter, keeps the focus and puts the caret at the end', async () => {
		const onChange = vi.fn();
		render(<Autocomplete aria-label="Metric" items={METRICS} onChange={onChange} />);

		await userEvent.click(field());
		await userEvent.keyboard('{ArrowDown}{Enter}');

		expect(onChange).toHaveBeenCalledExactlyOnceWith('http.server.duration');
		expect(field()).toHaveValue('http.server.duration');
		expect(field()).toHaveFocus();
		expect(field().selectionStart).toBe('http.server.duration'.length);
		await expectClosed();
	});

	it('puts the caret at the end when the picked row is the text already there', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} defaultValue="checkout.orders" />);

		await userEvent.click(field());
		field().setSelectionRange(3, 3);
		await userEvent.keyboard('{ArrowDown}{Enter}');

		expect(field().selectionStart).toBe('checkout.orders'.length);
	});

	it('picks a row on click', async () => {
		const onChange = vi.fn();
		render(<Autocomplete aria-label="Metric" items={METRICS} onChange={onChange} />);

		await userEvent.click(field());
		await userEvent.click(screen.getByRole('option', { name: 'checkout.orders' }));

		expect(onChange).toHaveBeenCalledExactlyOnceWith('checkout.orders');
		expect(field()).toHaveValue('checkout.orders');
		expect(field()).toHaveFocus();
		await expectClosed();
	});

	it('picks the row where a press that started on the field ends', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} />);

		await browserUser.click(field());
		await browserUser.dragAndDrop(
			field(),
			screen.getByRole('option', { name: 'http.server.requests' }),
		);

		expect(field()).toHaveValue('http.server.requests');
	});

	it.each([['Control'], ['Meta'], ['Shift'], ['Alt']])(
		'keeps the typed text on Enter with %s, highlighted row or not',
		async (modifier) => {
			const onAfterChange = vi.fn();
			render(
				<Autocomplete
					aria-label="Metric"
					items={METRICS}
					autoHighlight
					onAfterChange={onAfterChange}
				/>,
			);

			await userEvent.click(field());
			await userEvent.keyboard('http');
			expect(highlightedRow()).toBe('http.server.duration');
			await userEvent.keyboard(`{${modifier}>}{Enter}{/${modifier}}`);

			expect(field()).toHaveValue('http');
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
			await expectClosed();
		},
	);

	it('closes on Escape and keeps the text, then does nothing on a closed list', async () => {
		const onChange = vi.fn();
		render(
			<Autocomplete aria-label="Metric" items={METRICS} defaultValue="http" onChange={onChange} />,
		);

		await userEvent.click(field());
		await userEvent.keyboard('{Escape}');
		await expectClosed();
		expect(field()).toHaveValue('http');

		await userEvent.keyboard('{Escape}');
		expect(field()).toHaveValue('http');
		expect(onChange).not.toHaveBeenCalled();
	});

	it('gives Escape on a closed list to the popover around it, not to the dialog behind', async () => {
		render(
			<DialogHarness defaultOpen>
				<Popover
					nativeButton
					side="bottom"
					align="start"
					aria-label="Filter"
					trigger={<button type="button">Filter</button>}
				>
					<Autocomplete aria-label="Metric" items={METRICS} />
				</Popover>
			</DialogHarness>,
		);
		await browserUser.click(screen.getByRole('button', { name: 'Filter' }));
		await screen.findByRole('dialog', { name: 'Filter' });
		await browserUser.click(field());
		await browserUser.keyboard('{Escape}');
		await expectClosed();
		expect(field()).toHaveFocus();

		await browserUser.keyboard('{Escape}');

		await waitFor(() => {
			expect(screen.queryByRole('dialog', { name: 'Filter' })).toBeNull();
		});
		expect(screen.getByTestId('dialog')).toBeInTheDocument();
	});

	it.each([
		['its rows', METRICS, undefined, false],
		['the empty row', [], 'Nothing here', false],
		['the loading row', METRICS, undefined, true],
	])(
		'closes a list showing %s before the dialog around it',
		async (_name, items, noContent, loading) => {
			render(
				<DialogHarness defaultOpen>
					<Autocomplete aria-label="Metric" items={items} noContent={noContent} loading={loading} />
				</DialogHarness>,
			);
			await userEvent.click(field());
			await waitFor(() => {
				expect(field()).toHaveAttribute('aria-expanded', 'true');
			});

			await userEvent.keyboard('{Escape}');
			expect(field()).toHaveAttribute('aria-expanded', 'false');
			expect(screen.getByTestId('dialog')).toBeInTheDocument();

			await userEvent.keyboard('{Escape}');
			await waitFor(() => {
				expect(screen.queryByTestId('dialog')).toBeNull();
			});
		},
	);

	it.each(['pointer', 'Enter'])('lets Escape close the dialog after a pick by %s', async (how) => {
		render(
			<DialogHarness defaultOpen>
				<Autocomplete aria-label="Metric" items={METRICS} />
			</DialogHarness>,
		);
		await browserUser.click(field());

		if (how === 'pointer') {
			await browserUser.click(screen.getByRole('option', { name: 'checkout.orders' }));
		} else {
			await browserUser.keyboard('{ArrowDown}{Enter}');
		}

		await expectClosed();
		expect(screen.getByTestId('dialog')).toBeInTheDocument();

		await browserUser.keyboard('{Escape}');
		await waitFor(() => {
			expect(screen.queryByTestId('dialog')).toBeNull();
		});
	});

	it('closes on Tab and moves on', async () => {
		render(
			<>
				<Autocomplete aria-label="Metric" items={METRICS} />
				<button type="button">Next</button>
			</>,
		);

		await userEvent.click(field());
		await userEvent.tab();

		await expectClosed();
		expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
	});

	it('leaves Home and End to the text', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} defaultValue="http" />);

		// Real events: `user-event` moves the caret itself, which would hide a cancelled default.
		await browserUser.click(field());
		await browserUser.keyboard('{ArrowDown}{Home}');
		expect(field().selectionStart).toBe(0);
		expect(highlightedRow()).toBe('http.server.duration');

		await browserUser.keyboard('{Shift>}{End}{/Shift}');
		expect(field().selectionStart).toBe(0);
		expect(field().selectionEnd).toBe(4);
		expect(highlightedRow()).toBe('http.server.duration');
	});

	it('does not pick, commit or close on the Enter that ends a composition', () => {
		const onChange = vi.fn();
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				autoHighlight
				onChange={onChange}
				onAfterChange={onAfterChange}
			/>,
		);
		const input = field();
		input.focus();

		fireEvent.compositionStart(input);
		fireEvent.input(input, { target: { value: 'htt' }, inputType: 'insertCompositionText' });
		expect(onChange).not.toHaveBeenCalled();

		fireEvent.keyDown(input, { key: 'Enter', keyCode: 229, isComposing: true });
		expect(input).toHaveValue('htt');
		expect(onAfterChange).not.toHaveBeenCalled();

		fireEvent.compositionEnd(input);
		expect(onChange).toHaveBeenCalledExactlyOnceWith('htt');
		expect(rowNames()).toHaveLength(2);
	});
});

describe('Autocomplete autoHighlight', () => {
	it('highlights the first row only while the user types', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} autoHighlight />);

		await userEvent.click(field());
		expect(highlightedRow()).toBeNull();

		await userEvent.keyboard('http');
		expect(highlightedRow()).toBe('http.server.duration');

		await userEvent.keyboard('{Enter}');
		expect(field()).toHaveValue('http.server.duration');
	});

	it('highlights nothing once the field is empty, so Enter keeps it empty', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} autoHighlight />);

		await userEvent.click(field());
		await userEvent.keyboard('h{Backspace}');
		await waitFor(() => {
			expect(highlightedRow()).toBeNull();
		});

		await userEvent.keyboard('{Enter}');
		expect(field()).toHaveValue('');
	});

	it('highlights the first of the rows that arrive after the keystroke', async () => {
		const props = { 'aria-label': 'Metric', filter: false, autoHighlight: true } as const;
		const { rerender } = render(<Autocomplete {...props} items={METRICS} />);

		await userEvent.click(field());
		await userEvent.keyboard('check');
		rerender(<Autocomplete {...props} items={[]} loading />);
		expect(highlightedRow()).toBeNull();

		rerender(<Autocomplete {...props} items={[required(METRICS[2])]} />);
		await waitFor(() => {
			expect(highlightedRow()).toBe('checkout.orders');
		});

		await userEvent.keyboard('{Enter}');
		expect(field()).toHaveValue('checkout.orders');
	});

	it('does not carry over to the next time the list opens', async () => {
		render(<Autocomplete aria-label="Metric" items={METRICS} autoHighlight />);

		await userEvent.click(field());
		await userEvent.keyboard('http{Escape}');
		await userEvent.click(field());

		expect(rowNames()).toHaveLength(2);
		expect(highlightedRow()).toBeNull();
	});
});

describe('Autocomplete onKeyDown', () => {
	it('skips the pick and the commit of a prevented Enter, and closes the list', async () => {
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				autoHighlight
				onAfterChange={onAfterChange}
				onKeyDown={(event) => {
					if (event.key === 'Enter') {
						event.preventDefault();
					}
				}}
			/>,
		);

		await userEvent.click(field());
		await userEvent.keyboard('http{Enter}');

		expect(field()).toHaveValue('http');
		expect(onAfterChange).not.toHaveBeenCalled();
		await expectClosed();
	});

	it.each([['ArrowDown'], ['Escape']])('leaves a prevented %s to the caller', async (key) => {
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				onKeyDown={(event) => event.preventDefault()}
			/>,
		);

		await userEvent.click(field());
		await userEvent.keyboard(`{${key}}`);

		expect(rowNames()).toHaveLength(3);
		expect(highlightedRow()).toBeNull();
	});
});
