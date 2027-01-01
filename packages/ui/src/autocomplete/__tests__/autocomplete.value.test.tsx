import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { Autocomplete } from '../index.js';
import { field, METRICS } from './autocomplete.test-utils.js';

let warn: MockInstance;

beforeEach(() => {
	warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
	warn.mockRestore();
});

describe('Autocomplete value', () => {
	it('starts at defaultValue and keeps its own text', async () => {
		const onChange = vi.fn();
		render(
			<Autocomplete aria-label="Metric" items={METRICS} defaultValue="http" onChange={onChange} />,
		);

		await userEvent.click(field());
		await userEvent.keyboard('.s');

		expect(field()).toHaveValue('http.s');
		expect(onChange.mock.calls).toEqual([['http.'], ['http.s']]);
	});

	it('follows value', async () => {
		function Metric() {
			const [text, setText] = useState('http');

			return <Autocomplete aria-label="Metric" items={METRICS} value={text} onChange={setText} />;
		}

		render(<Metric />);

		await userEvent.click(field());
		await userEvent.paste('.server');

		expect(field()).toHaveValue('http.server');
	});

	it('follows a value that arrives late, with a warning', () => {
		const { rerender } = render(<Autocomplete aria-label="Metric" items={METRICS} />);

		rerender(<Autocomplete aria-label="Metric" items={METRICS} value="http" />);

		expect(field()).toHaveValue('http');
		expect(warn).toHaveBeenCalledExactlyOnceWith(
			expect.stringContaining('Autocomplete: `value` was `undefined` on the first render'),
		);
	});

	it.each([
		['a typed letter', 'x'],
		['Backspace', '{Backspace}'],
		['Delete', '{Delete}'],
	])('keeps the text and the caret of a parent that refuses %s', async (_name, keys) => {
		render(
			<Autocomplete
				aria-label="Metric"
				items={METRICS}
				value="http.server"
				onChange={() => undefined}
			/>,
		);

		// Real keys: `user-event` keeps a caret of its own.
		field().focus();
		field().setSelectionRange(4, 4);
		await browserUser.keyboard(keys);

		expect(field()).toHaveValue('http.server');
		expect(field().selectionStart).toBe(4);
		expect(field().selectionEnd).toBe(4);
	});
});

describe('Autocomplete in a form', () => {
	it('submits its text once, under its name', async () => {
		render(
			<form data-testid="form">
				<Autocomplete aria-label="Metric" name="metric" items={METRICS} defaultValue="http" />
			</form>,
		);

		const data = new FormData(screen.getByTestId<HTMLFormElement>('form'));

		expect([...data.entries()]).toEqual([['metric', 'http']]);
		expect(field()).toHaveAttribute('name', 'metric');
	});

	it('restores defaultValue on a form reset, without onChange', async () => {
		const onChange = vi.fn();
		render(
			<form>
				<Autocomplete aria-label="Metric" items={METRICS} defaultValue="http" onChange={onChange} />
				<button type="reset">Reset</button>
			</form>,
		);

		await userEvent.click(field());
		await userEvent.keyboard('x');
		onChange.mockClear();
		await userEvent.click(screen.getByRole('button', { name: 'Reset' }));

		await waitFor(() => {
			expect(field()).toHaveValue('http');
		});
		expect(onChange).not.toHaveBeenCalled();
	});

	it('puts one text field in the form, whose reset leaves no stale text behind', async () => {
		render(
			<form data-testid="form">
				<Autocomplete aria-label="Metric" name="metric" items={METRICS} defaultValue="http" />
			</form>,
		);
		const form = screen.getByTestId<HTMLFormElement>('form');
		const textFields = [...form.elements].filter(
			(element) => (element as HTMLInputElement).type === 'text',
		);

		expect(textFields).toEqual([field()]);

		await userEvent.click(field());
		await userEvent.keyboard('x');
		expect([...new FormData(form).entries()]).toEqual([['metric', 'httpx']]);

		form.reset();
		await waitFor(() => {
			expect(field()).toHaveValue('http');
		});
		expect([...new FormData(form).entries()]).toEqual([['metric', 'http']]);
	});

	it('belongs to the form its form attribute names', () => {
		render(
			<>
				<form id="query" data-testid="form" />
				<Autocomplete
					aria-label="Metric"
					name="metric"
					form="query"
					items={METRICS}
					defaultValue="http"
				/>
			</>,
		);
		const form = screen.getByTestId<HTMLFormElement>('form');

		expect([...form.elements]).toEqual([field()]);
		expect([...new FormData(form).entries()]).toEqual([['metric', 'http']]);
	});

	it('submits an autofilled text', () => {
		render(
			<form data-testid="form">
				<Autocomplete aria-label="Metric" name="metric" items={METRICS} />
			</form>,
		);

		fireEvent.input(field(), { target: { value: 'http' } });

		expect([...new FormData(screen.getByTestId<HTMLFormElement>('form')).entries()]).toEqual([
			['metric', 'http'],
		]);
	});

	it('blocks the submit with a native required', () => {
		render(
			<form data-testid="form">
				<Autocomplete aria-label="Metric" items={METRICS} required />
			</form>,
		);

		expect(field()).toBeRequired();
		expect(screen.getByTestId<HTMLFormElement>('form').checkValidity()).toBe(false);
	});
});
