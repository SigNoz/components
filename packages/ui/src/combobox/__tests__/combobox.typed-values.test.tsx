import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type FormEvent, type ReactElement, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cdp, userEvent as browserUser } from 'vitest/browser';
import { Combobox } from '../combobox.js';
import { ComboboxField } from '../presets/combobox-field.js';
import type { ComboboxItemType, ComboboxSearchInputProps } from '../types.js';
import { FRAMEWORKS, openCombobox, searchInput } from './combobox.test-utils.js';

const ROWS: ComboboxItemType[] = [
	...FRAMEWORKS,
	{ type: 'item', value: 'Ember', label: 'Ember' },
	{
		type: 'item',
		value: 'solid',
		label: 'Solid',
		disabled: true,
		disabledTooltip: 'Not supported yet',
	},
	{
		type: 'item',
		value: 'core',
		label: 'Core',
		removeDisabled: true,
		removeDisabledTooltip: 'Always on',
	},
	{ type: 'hint', value: 'team', label: 'team:', insertValue: 'team:' },
];

type HarnessProps = {
	items?: ComboboxItemType[];
	initial?: string[];
	onChange?: (values: string[]) => void;
	onBlur?: () => void;
	onSearch?: (query: string) => void;
	filter?: boolean;
	createOnBlur?: boolean;
	createSeparators?: readonly string[];
	/**
	 * A parent that refuses every change.
	 */
	rejects?: boolean;
	virtualized?: boolean;
	disabled?: boolean;
	readOnly?: boolean;
	onFooter?: () => void;
};

function Harness({
	items = ROWS,
	initial = [],
	onChange,
	onBlur,
	onSearch,
	filter,
	createOnBlur,
	createSeparators,
	rejects = false,
	virtualized = false,
	disabled = false,
	readOnly = false,
	onFooter,
}: HarnessProps): ReactElement {
	const [values, setValues] = useState(initial);
	const searchInputProps: ComboboxSearchInputProps = {
		placeholder: 'Search',
		onChange: onSearch,
		filter,
	};

	return (
		<div>
			{/* Above the field, where the popup does not cover it from a real pointer. */}
			<p>Outside text</p>
			<Combobox
				multiple
				allowCreate
				allowClear
				aria-label="Framework"
				placeholder="Pick some"
				testId="tags"
				items={items}
				noContent="Nothing"
				searchInputProps={searchInputProps}
				createOnBlur={createOnBlur}
				createSeparators={createSeparators}
				value={values}
				onChange={(next) => {
					onChange?.(next);

					if (!rejects) {
						setValues(next);
					}
				}}
				onBlur={onBlur}
				virtualized={virtualized}
				disabled={disabled}
				disabledTooltip={undefined}
				readOnly={readOnly}
				readOnlyTooltip={undefined}
				footerAction={onFooter && { label: 'Manage', onClick: onFooter }}
			/>
			<button type="button">After</button>
		</div>
	);
}

/**
 * Long enough for a second add, from the blur that follows a close, to have happened.
 */
function settle(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 50));
}

async function waitForClosed(): Promise<void> {
	await waitFor(() => {
		expect(screen.queryByRole('listbox')).toBeNull();
	});
	await settle();
}

/**
 * Text an IME is still composing. `userEvent` has no composition of its own.
 */
function compose(text: string): Promise<unknown> {
	return cdp().send('Input.imeSetComposition', {
		text,
		selectionStart: text.length,
		selectionEnd: text.length,
	});
}

const LEAVES: Array<[string, () => Promise<void>]> = [
	['Tab', () => userEvent.tab()],
	[
		'a press on another control',
		() => userEvent.click(screen.getByRole('button', { name: 'After' })),
	],
	['a press on plain text', () => userEvent.click(screen.getByText('Outside text'))],
	['a press on the trigger', () => userEvent.click(screen.getByTestId('tags'))],
];

describe('Combobox createOnBlur', () => {
	it.each(LEAVES)('adds the typed text once on %s', async (_name, leave) => {
		const onChange = vi.fn();
		const onSearch = vi.fn();
		render(<Harness createOnBlur initial={['vue']} onChange={onChange} onSearch={onSearch} />);

		await openCombobox();
		await userEvent.keyboard(' foo ');
		await leave();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([[['vue', 'foo']]]);
		expect(onSearch.mock.calls.filter(([query]) => query === '')).toHaveLength(1);
		expect(onSearch).toHaveBeenLastCalledWith('');
	});

	it.each(LEAVES)('drops the typed text on %s without the prop', async (_name, leave) => {
		const onChange = vi.fn();
		render(<Harness onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await leave();
		await waitForClosed();

		expect(onChange).not.toHaveBeenCalled();
	});

	it.each([
		['Tab', () => userEvent.tab()],
		['a press on plain text', () => userEvent.click(screen.getByText('Outside text'))],
	])('runs onChange before onBlur on %s', async (_name, leave) => {
		const calls: string[] = [];
		render(
			<Harness
				createOnBlur
				onChange={() => calls.push('change')}
				onBlur={() => calls.push('blur')}
			/>,
		);

		await openCombobox();
		await userEvent.keyboard('foo');
		await leave();
		await waitForClosed();

		expect(calls).toEqual(['change', 'blur']);
	});

	it('adds the text when the focus is lost and the popup stays open, once', async () => {
		const calls: string[] = [];
		render(
			<Harness
				createOnBlur
				onChange={(next) => calls.push(next.join())}
				onBlur={() => calls.push('blur')}
			/>,
		);

		await openCombobox();
		await userEvent.keyboard('foo');
		act(() => searchInput().blur());
		await settle();

		expect(calls).toEqual(['foo', 'blur']);
		expect(searchInput()).toHaveValue('');

		await userEvent.click(screen.getByText('Outside text'));
		await waitForClosed();

		expect(calls.filter((call) => call === 'foo')).toHaveLength(1);
	});

	it('keeps the text in the search row when Shift+Tab goes back to the trigger', async () => {
		const onChange = vi.fn();
		render(<Harness createOnBlur onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.tab({ shift: true });
		await settle();

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveValue('foo');

		await userEvent.click(screen.getByText('Outside text'));
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([[['foo']]]);
	});

	it('discards the text on Escape, also when the focus then leaves', async () => {
		const onChange = vi.fn();
		render(<Harness createOnBlur onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo{Escape}');
		await userEvent.tab();
		await waitForClosed();

		expect(onChange).not.toHaveBeenCalled();
	});

	it.each([
		['the mouse', () => userEvent.click(screen.getByRole('option', { name: 'Svelte' }))],
		['Enter', () => userEvent.keyboard('{ArrowDown}{Enter}')],
	])('does not add the text of a row picked with %s', async (_name, pick) => {
		const onChange = vi.fn();
		render(<Harness createOnBlur onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('sve');
		await pick();
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([[['svelte']]]);
	});

	it.each(['disabled', 'readOnly'] as const)('adds nothing when %s closes it', async (prop) => {
		const onChange = vi.fn();
		const { rerender } = render(<Harness createOnBlur onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		rerender(<Harness createOnBlur onChange={onChange} {...{ [prop]: true }} />);
		await waitForClosed();
		await userEvent.tab();
		await settle();

		expect(onChange).not.toHaveBeenCalled();
	});

	it.each([
		['a disabled row', 'solid', undefined],
		['a selected value', 'VUE', undefined],
		['a hint', 'team', undefined],
		['nothing but spaces', '   ', undefined],
		['a row, ignoring case', 'ember', ['vue', 'Ember']],
	])('treats text that is %s as the list does', async (_name, text, expected) => {
		const onChange = vi.fn();
		render(<Harness createOnBlur initial={['vue']} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard(text);
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual(expected === undefined ? [] : [[expected]]);
	});

	it.each([
		['adds nothing over a custom value', ['REACT'], 'react', undefined],
		['adds a row over another row', ['US'], 'us', ['US', 'us']],
	])('%s that differs only in case', async (_name, initial, text, expected) => {
		const items: ComboboxItemType[] = [
			...ROWS,
			{ type: 'item', value: 'US', label: 'United States' },
			{ type: 'item', value: 'us', label: 'Microseconds' },
		];
		const onChange = vi.fn();
		render(<Harness createOnBlur items={items} initial={initial} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard(text);
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual(expected === undefined ? [] : [[expected]]);
	});

	it('does not add the text a hint wrote, until the user types after it', async () => {
		const onChange = vi.fn();
		render(<Harness createOnBlur onChange={onChange} />);

		await openCombobox();
		await userEvent.click(screen.getByRole('option', { name: 'team:' }));
		await userEvent.tab();
		await waitForClosed();

		expect(onChange).not.toHaveBeenCalled();

		await openCombobox();
		await userEvent.click(screen.getByRole('option', { name: 'team:' }));
		await userEvent.type(searchInput(), 'web');
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([[['team:web']]]);
	});

	it('does not add the text a hint wrote once what was typed after it is deleted', async () => {
		const onChange = vi.fn();
		render(<Harness createOnBlur onChange={onChange} />);

		await openCombobox();
		await userEvent.click(screen.getByRole('option', { name: 'team:' }));
		await userEvent.type(searchInput(), 'w{Backspace}');
		await userEvent.tab();
		await waitForClosed();

		expect(onChange).not.toHaveBeenCalled();
	});

	it.each([
		['a press on plain text', () => browserUser.click(screen.getByText('Outside text'))],
		['a press on the trigger', () => browserUser.click(screen.getByTestId('tags'))],
		['a lost focus', async () => act(() => searchInput().blur())],
	])('adds the whole text of an IME once on %s', async (_name, leave) => {
		const onChange = vi.fn();
		const onSearch = vi.fn();
		render(<Harness createOnBlur onChange={onChange} onSearch={onSearch} />);

		await openCombobox();
		await compose('서');
		await cdp().send('Input.insertText', { text: '서' });
		await compose('울');

		expect(searchInput()).toHaveValue('서울');

		await leave();
		await settle();
		await browserUser.click(screen.getByText('Outside text'));
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([[['서울']]]);
		// The end of the composition does not bring the query back after the close.
		expect(onSearch.mock.calls.filter(([query]) => query === '')).toHaveLength(1);
		expect(onSearch).toHaveBeenLastCalledWith('');
	});

	it('keeps the text and the removal when a chip is removed over it', async () => {
		const onChange = vi.fn();
		render(<Harness createOnBlur initial={['vue', 'react']} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.click(screen.getByTestId('tags-chip-vue-remove'));
		await userEvent.click(screen.getByText('Outside text'));
		await waitForClosed();

		expect(onChange).toHaveBeenLastCalledWith(['react', 'foo']);
	});

	it('clears everything but locked values, the text included, from the clear button', async () => {
		const onChange = vi.fn();
		render(<Harness createOnBlur initial={['core', 'react']} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.click(screen.getByTestId('tags-clear'));
		await userEvent.click(screen.getByText('Outside text'));
		await waitForClosed();

		expect(onChange).toHaveBeenLastCalledWith(['core']);
	});

	it('adds the text before the footer action runs', async () => {
		const calls: string[] = [];
		render(
			<Harness
				createOnBlur
				onChange={(next) => calls.push(next.join())}
				onFooter={() => calls.push('footer')}
			/>,
		);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.click(screen.getByRole('button', { name: 'Manage' }));
		await waitForClosed();

		expect(calls).toEqual(['foo', 'footer']);
	});

	it('keeps the text next to a value the footer action adds', async () => {
		function Tags(): ReactElement {
			const [tags, setTags] = useState<string[]>([]);

			return (
				<Combobox
					multiple
					allowCreate
					createOnBlur
					aria-label="Tags"
					placeholder="Pick some"
					testId="tags"
					items={ROWS}
					searchInputProps={{ placeholder: 'Search' }}
					value={tags}
					onChange={setTags}
					footerAction={{
						label: 'Add default',
						onClick: () => setTags((current) => [...current, 'default']),
					}}
				/>
			);
		}

		render(<Tags />);

		await userEvent.click(screen.getByTestId('tags'));
		await waitFor(() => expect(searchInput()).toHaveFocus());
		await userEvent.keyboard('foo');
		await userEvent.click(screen.getByRole('button', { name: 'Add default' }));
		await waitForClosed();

		expect(screen.getByTestId('tags-chip-foo')).toBeInTheDocument();
		expect(screen.getByTestId('tags-chip-default')).toBeInTheDocument();
	});

	it('asks a parent that rejects the value once', async () => {
		const onChange = vi.fn();
		render(<Harness createOnBlur rejects onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.tab();
		await waitForClosed();

		expect(onChange).toHaveBeenCalledTimes(1);

		await openCombobox();

		expect(searchInput()).toHaveValue('');
	});

	it('works uncontrolled, through ComboboxField', async () => {
		render(
			<div>
				<ComboboxField
					multiple
					allowCreate
					createOnBlur
					createSeparators={[',']}
					label="Tags"
					testId="tags"
					placeholder="Pick some"
					searchInputProps={{ placeholder: 'Search' }}
					items={[]}
				/>
			</div>,
		);

		await openCombobox('Tags');
		await userEvent.keyboard('a,b');
		await userEvent.tab();
		await waitForClosed();

		expect(screen.getByTestId('tags-chip-a')).toBeInTheDocument();
		expect(screen.getByTestId('tags-chip-b')).toBeInTheDocument();
	});
});

type SingleHarnessProps = Pick<
	HarnessProps,
	'items' | 'onBlur' | 'onSearch' | 'filter' | 'rejects' | 'disabled' | 'readOnly' | 'onFooter'
> & {
	initial?: string | null;
	onChange?: (value: string | null) => void;
	createOnBlur?: boolean;
	loading?: boolean;
};

function SingleHarness({
	items = ROWS,
	initial = null,
	onChange,
	onBlur,
	onSearch,
	filter,
	createOnBlur = true,
	rejects = false,
	disabled = false,
	readOnly = false,
	loading = false,
	onFooter,
}: SingleHarnessProps): ReactElement {
	const [value, setValue] = useState(initial);

	return (
		<div>
			<p>Outside text</p>
			<Combobox
				allowCreate
				allowClear
				nullable
				aria-label="Framework"
				placeholder="Pick one"
				testId="tags"
				items={items}
				searchInputProps={{ placeholder: 'Search', onChange: onSearch, filter }}
				createOnBlur={createOnBlur}
				value={value}
				onChange={(next) => {
					onChange?.(next);

					if (!rejects) {
						setValue(next);
					}
				}}
				onBlur={onBlur}
				loading={loading}
				disabled={disabled}
				disabledTooltip={undefined}
				readOnly={readOnly}
				readOnlyTooltip={undefined}
				footerAction={onFooter && { label: 'Manage', onClick: onFooter }}
			/>
			<button type="button">After</button>
		</div>
	);
}

describe('Combobox createOnBlur, single', () => {
	it.each(LEAVES)('replaces the value with the typed text once on %s', async (_name, leave) => {
		const onChange = vi.fn();
		const onSearch = vi.fn();
		render(<SingleHarness initial="vue" onChange={onChange} onSearch={onSearch} />);

		await openCombobox();
		await userEvent.keyboard(' foo ');
		await leave();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([['foo']]);
		expect(onSearch.mock.calls.filter(([query]) => query === '')).toHaveLength(1);
		expect(screen.getByTestId('tags')).toHaveTextContent('foo');

		await openCombobox();

		expect(searchInput()).toHaveValue('');
	});

	it.each(LEAVES)('drops the typed text on %s without the prop', async (_name, leave) => {
		const onChange = vi.fn();
		render(<SingleHarness createOnBlur={false} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await leave();
		await waitForClosed();

		expect(onChange).not.toHaveBeenCalled();
	});

	it('takes the text before the footer action runs', async () => {
		const calls: string[] = [];
		render(
			<SingleHarness
				onChange={(next) => calls.push(String(next))}
				onFooter={() => calls.push('footer')}
			/>,
		);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.click(screen.getByRole('button', { name: 'Manage' }));
		await waitForClosed();

		expect(calls).toEqual(['foo', 'footer']);
	});

	it('runs onChange before onBlur', async () => {
		const calls: string[] = [];
		render(
			<SingleHarness
				onChange={(next) => calls.push(String(next))}
				onBlur={() => calls.push('blur')}
			/>,
		);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.tab();
		await waitForClosed();

		expect(calls).toEqual(['foo', 'blur']);
	});

	it.each([
		['a row, ignoring case', 'vue', 'ember', 'Ember'],
		['a row that differs from a custom value only in case', 'REACT', 'react', 'react'],
		['a custom value in another case', 'Foo', 'foo', 'foo'],
	])('takes text that is %s', async (_name, initial, text, expected) => {
		const onChange = vi.fn();
		render(<SingleHarness initial={initial} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard(text);
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([[expected]]);
	});

	it.each([
		['the current value', 'vue', 'vue'],
		['the current row in another case', 'vue', 'VUE'],
		['the current custom value, over a row in another case', 'REACT', 'REACT'],
		['nothing but spaces', 'vue', '   '],
		['a disabled row', 'vue', 'solid'],
		['a hint', 'vue', 'team'],
		['the text of a hint', 'vue', 'team:'],
		['typed over a locked row', 'core', 'foo'],
	])('does nothing with text that is %s', async (_name, initial, text) => {
		const onChange = vi.fn();
		render(<SingleHarness initial={initial} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard(text);
		await userEvent.tab();
		await waitForClosed();

		expect(onChange).not.toHaveBeenCalled();
	});

	it('discards the text on Escape, also when the focus then leaves', async () => {
		const onChange = vi.fn();
		render(<SingleHarness initial="vue" onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo{Escape}');
		await userEvent.tab();
		await waitForClosed();

		expect(onChange).not.toHaveBeenCalled();
		expect(screen.getByTestId('tags')).toHaveTextContent('Vue');
	});

	it.each([
		[
			'a row with the mouse',
			'sve',
			() => userEvent.click(screen.getByRole('option', { name: 'Svelte' })),
			'svelte',
		],
		['a row with Enter', 'sve', () => userEvent.keyboard('{ArrowDown}{Enter}'), 'svelte'],
		['the create row', 'foo', () => userEvent.keyboard('{Enter}'), 'foo'],
	])('reports only the pick after picking %s', async (_name, text, pick, expected) => {
		const onChange = vi.fn();
		render(<SingleHarness onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard(text);
		await pick();
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([[expected]]);
	});

	it('drops the text when a parent rejects the pick', async () => {
		const onChange = vi.fn();
		render(<SingleHarness rejects onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('sve');
		await userEvent.click(screen.getByRole('option', { name: 'Svelte' }));
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([['svelte']]);
	});

	it.each([
		['while loading', { loading: true }],
		['before a server has answered', { items: [], filter: false }],
	])('takes the text as typed %s', async (_name, props) => {
		const onChange = vi.fn();
		render(<SingleHarness {...props} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([['foo']]);
	});

	it('keeps the value, the text and the popup on Enter while loading, and takes the text on Tab', async () => {
		const onChange = vi.fn();
		render(<SingleHarness loading initial="vue" onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('sve{Enter}');
		await settle();

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveValue('sve');
		expect(searchInput()).toHaveFocus();

		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([['sve']]);
	});

	it('does not submit the form around the popup on Enter while loading', async () => {
		const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());

		function Form(): ReactElement {
			const [form, setForm] = useState<HTMLElement | null>(null);

			return (
				<form ref={setForm} onSubmit={onSubmit}>
					<Combobox
						loading
						aria-label="Framework"
						placeholder="Pick one"
						items={ROWS}
						searchInputProps={{ placeholder: 'Search' }}
						container={form}
					/>
					<button type="submit">Save</button>
				</form>
			);
		}

		render(<Form />);

		await openCombobox();
		await userEvent.keyboard('sve{Enter}');

		expect(onSubmit).not.toHaveBeenCalled();
		expect(searchInput()).toHaveValue('sve');
	});

	it('leaves the typeahead of the closed trigger alone', async () => {
		const onChange = vi.fn();
		render(<SingleHarness onChange={onChange} />);

		await userEvent.tab();
		await userEvent.keyboard('v');
		await userEvent.tab();
		await settle();

		expect(onChange.mock.calls).toEqual([['vue']]);
	});

	it.each(['disabled', 'readOnly'] as const)('drops the text when %s closes it', async (prop) => {
		const onChange = vi.fn();
		const { rerender } = render(<SingleHarness onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		rerender(<SingleHarness onChange={onChange} {...{ [prop]: true }} />);
		await waitForClosed();
		rerender(<SingleHarness onChange={onChange} />);
		await userEvent.tab();
		await settle();

		expect(onChange).not.toHaveBeenCalled();
	});

	it('ends with null when the clear button is pressed over the text', async () => {
		const onChange = vi.fn();
		render(<SingleHarness initial="vue" onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.click(screen.getByTestId('tags-clear'));
		await userEvent.click(screen.getByText('Outside text'));
		await waitForClosed();

		expect(onChange).toHaveBeenLastCalledWith(null);
	});

	it('takes the whole text of an IME cut by the blur, once', async () => {
		const onChange = vi.fn();
		render(<SingleHarness onChange={onChange} />);

		await openCombobox();
		await compose('서');
		await cdp().send('Input.insertText', { text: '서' });
		await compose('울');
		await browserUser.click(screen.getByText('Outside text'));
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([['서울']]);
	});

	it('gives the focus back to a trigger that holds the new value', async () => {
		render(<SingleHarness />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await userEvent.click(screen.getByTestId('tags'));
		await waitForClosed();

		expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveFocus();
		expect(screen.getByTestId('tags')).toHaveTextContent('foo');
	});
});

describe('Combobox createSeparators', () => {
	const SEPARATORS = [',', ' '];

	it('adds the text before a typed separator and empties the search row', async () => {
		const onChange = vi.fn();
		const onSearch = vi.fn();
		render(<Harness createSeparators={SEPARATORS} onChange={onChange} onSearch={onSearch} />);

		await openCombobox();
		await userEvent.keyboard('ab,');

		expect(onChange.mock.calls).toEqual([[['ab']]]);
		expect(onSearch.mock.calls).toEqual([['a'], ['ab'], ['']]);
		expect(searchInput()).toHaveValue('');
		expect(screen.getByRole('listbox')).toBeInTheDocument();

		await userEvent.keyboard('cd ');

		expect(onChange).toHaveBeenLastCalledWith(['ab', 'cd']);
	});

	it.each([true, false])('adds every part of a paste in one change, filter %s', async (filter) => {
		const onChange = vi.fn();
		render(
			<Harness
				createSeparators={SEPARATORS}
				filter={filter}
				initial={['core', 'vue']}
				onChange={onChange}
			/>,
		);

		await openCombobox();
		await userEvent.paste('a@example.com, b@example.com,, REACT solid vue A@example.com');

		expect(onChange.mock.calls).toEqual([
			[['core', 'vue', 'a@example.com', 'b@example.com', 'react']],
		]);
		expect(searchInput()).toHaveValue('');
	});

	describe('after a hint that holds a separator', () => {
		const HINTED: ComboboxItemType[] = [
			...FRAMEWORKS,
			{ type: 'hint', value: 'team', label: 'team', insertValue: 'team: ' },
		];

		it.each([
			['a typed separator', 'web,', 'team: web'],
			['a separator that the hint holds', 'web ', 'team: web'],
			['two values', 'web,api,', 'team: web', 'api'],
		])('keeps the hint in front of the value before %s', async (_name, keys, ...expected) => {
			const onChange = vi.fn();
			render(<Harness items={HINTED} createSeparators={SEPARATORS} onChange={onChange} />);

			await openCombobox();
			await userEvent.click(screen.getByRole('option', { name: 'team' }));
			await userEvent.keyboard('we');

			expect(onChange).not.toHaveBeenCalled();
			expect(searchInput()).toHaveValue('team: we');

			await userEvent.keyboard('{Backspace}{Backspace}');
			await userEvent.keyboard(keys);

			expect(onChange).toHaveBeenLastCalledWith(expected);
			expect(searchInput()).toHaveValue('');
		});

		it('keeps the hint in front of the value on leave', async () => {
			const onChange = vi.fn();
			render(
				<Harness items={HINTED} createOnBlur createSeparators={SEPARATORS} onChange={onChange} />,
			);

			await openCombobox();
			await userEvent.click(screen.getByRole('option', { name: 'team' }));
			await userEvent.keyboard('web');
			await userEvent.tab();
			await waitForClosed();

			expect(onChange.mock.calls).toEqual([[['team: web']]]);
		});

		it('splits the whole text once the hint is edited', async () => {
			const onChange = vi.fn();
			render(<Harness items={HINTED} createSeparators={SEPARATORS} onChange={onChange} />);

			await openCombobox();
			await userEvent.click(screen.getByRole('option', { name: 'team' }));
			await userEvent.keyboard('{Backspace}{Backspace}s api');

			expect(onChange.mock.calls).toEqual([[['teams']]]);
			expect(searchInput()).toHaveValue('api');
		});

		it('splits the same text typed by hand, also after the hint was used', async () => {
			const onChange = vi.fn();
			render(<Harness items={HINTED} createSeparators={SEPARATORS} onChange={onChange} />);

			await openCombobox();
			await userEvent.click(screen.getByRole('option', { name: 'team' }));
			await userEvent.keyboard('web,');
			await userEvent.paste('team: api');

			expect(onChange.mock.calls).toEqual([[['team: web']], [['team: web', 'api']]]);
		});
	});

	it('empties the search row without a change when no part is new', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={SEPARATORS} initial={['vue']} onChange={onChange} />);

		await openCombobox();
		await userEvent.paste('vue, solid,');

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveValue('');
	});

	it('splits on a separator of several characters, and ignores an empty one', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={['', '::']} onChange={onChange} />);

		await openCombobox();
		await userEvent.paste('a:b::c');

		expect(onChange.mock.calls).toEqual([[['a:b', 'c']]]);
	});

	it('leaves text without a separator as a query, dropped on leave without createOnBlur', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={SEPARATORS} onChange={onChange} />);

		await openCombobox();
		await userEvent.paste('foo');

		expect(searchInput()).toHaveValue('foo');

		await userEvent.tab();
		await waitForClosed();

		expect(onChange).not.toHaveBeenCalled();
	});

	it('asks a parent that rejects the values once', async () => {
		const onChange = vi.fn();
		render(<Harness createOnBlur createSeparators={SEPARATORS} rejects onChange={onChange} />);

		await openCombobox();
		await userEvent.paste('a,b');
		await userEvent.tab();
		await waitForClosed();

		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it('skips an empty part when a row has an empty value', async () => {
		const onChange = vi.fn();
		render(
			<Harness
				items={[{ type: 'item', value: '', label: 'None' }]}
				createSeparators={SEPARATORS}
				onChange={onChange}
			/>,
		);

		await openCombobox();
		await userEvent.paste('foo, ,');

		expect(onChange.mock.calls).toEqual([[['foo']]]);
	});

	describe.each([false, true])('Enter after a split, virtualized: %s', (virtualized) => {
		it.each([
			['typed', () => userEvent.keyboard('foo,')],
			['pasted', () => userEvent.paste('foo,react')],
		])('does nothing right after a %s one, until the highlight moves', async (_name, split) => {
			const onChange = vi.fn();
			render(
				<Harness
					items={FRAMEWORKS}
					virtualized={virtualized}
					createSeparators={SEPARATORS}
					onChange={onChange}
				/>,
			);

			const listbox = await openCombobox();
			await split();
			await settle();
			await userEvent.keyboard('{Enter}');
			await settle();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(listbox).toBeInTheDocument();
			expect(searchInput()).toHaveFocus();

			await userEvent.keyboard('{ArrowDown}{Enter}');

			expect(onChange).toHaveBeenCalledTimes(2);
		});

		it.each([
			['a space', ' '],
			['Backspace', '{Backspace}'],
			['Shift', '{Shift}'],
			['a caret move', '{ArrowLeft}'],
		])('leaves the selected values alone when %s came first', async (_name, keys) => {
			const onChange = vi.fn();
			render(
				<Harness
					items={FRAMEWORKS}
					virtualized={virtualized}
					createSeparators={[',']}
					initial={['vue']}
					onChange={onChange}
				/>,
			);

			await openCombobox();
			await userEvent.keyboard(`foo,${keys}`);
			await settle();
			await userEvent.keyboard('{Enter}');
			await settle();

			expect(onChange.mock.calls).toEqual([[['vue', 'foo']]]);
		});

		it('picks the row the pointer moved to', async () => {
			const onChange = vi.fn();
			render(
				<Harness
					items={FRAMEWORKS}
					virtualized={virtualized}
					createSeparators={SEPARATORS}
					onChange={onChange}
				/>,
			);

			await openCombobox();
			await userEvent.keyboard('foo,');
			await userEvent.hover(screen.getByRole('option', { name: 'Svelte' }));
			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenLastCalledWith(['foo', 'svelte']);
		});

		it('works again once a row was clicked', async () => {
			const onChange = vi.fn();
			render(
				<Harness
					items={FRAMEWORKS}
					virtualized={virtualized}
					createSeparators={SEPARATORS}
					onChange={onChange}
				/>,
			);

			await openCombobox();
			await userEvent.keyboard('foo,');
			// Only a click, as a screen reader sends it: the pointer moved no highlight.
			fireEvent.click(screen.getByRole('option', { name: 'Vue' }));

			expect(onChange).toHaveBeenLastCalledWith(['foo', 'vue']);

			await userEvent.keyboard('{Enter}');

			expect(onChange).toHaveBeenCalledTimes(3);
		});
	});

	it('still picks with the mouse and creates with Enter after a split', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={SEPARATORS} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('foo,');
		await userEvent.click(screen.getByRole('option', { name: 'Vue' }));

		expect(onChange).toHaveBeenLastCalledWith(['foo', 'vue']);

		await userEvent.keyboard('a,');
		// No keydown, as with a paste from the context menu.
		await userEvent.paste('bar');
		await userEvent.keyboard('{Enter}');

		expect(onChange).toHaveBeenLastCalledWith(['foo', 'vue', 'a', 'bar']);
	});

	it('does not split while an IME composes, and does once it commits', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={['、']} onChange={onChange} />);
		await openCombobox();
		const input = searchInput();

		fireEvent.compositionStart(input);
		fireEvent.input(input, { target: { value: 'か、' }, isComposing: true });

		expect(onChange).not.toHaveBeenCalled();
		expect(input).toHaveValue('か、');

		fireEvent.compositionEnd(input);

		expect(onChange.mock.calls).toEqual([[['か']]]);
		expect(input).toHaveValue('');
	});

	it('does not split a change reported during composition, as Android does', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={[',']} onChange={onChange} />);
		await openCombobox();

		// No compositionstart: Base UI skips its own composition handling on Android.
		fireEvent.input(searchInput(), { target: { value: 'a,' }, isComposing: true });

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveValue('a,');

		fireEvent.compositionEnd(searchInput());

		expect(onChange.mock.calls).toEqual([[['a']]]);
	});
});

describe('Combobox createSeparators, quotes', () => {
	it.each([
		['splits text without quotes', [','], 'a, b', ['a', 'b']],
		['keeps a separator inside quotes', [','], '"a, b", c', ['a, b', 'c']],
		['keeps a space that is a separator', [' '], 'x "a b" c', ['x', 'a b', 'c']],
		['keeps two quoted values apart', [',', ' '], '"a, b","c d"', ['a, b', 'c d']],
		['reads a quote inside a part as text', [','], '5" pipe, 6" pipe', ['5" pipe', '6" pipe']],
		['drops an empty pair of quotes', [','], '"", a', ['a']],
		['keeps quotes that do not wrap the whole part', [','], '"a" b, c', ['"a" b', 'c']],
		['splits on a separator that is a quote', ['"'], 'a"b', ['a', 'b']],
	])('%s', async (_name, createSeparators, text, expected) => {
		const onChange = vi.fn();
		render(<Harness createSeparators={createSeparators} onChange={onChange} />);

		await openCombobox();
		await userEvent.paste(text);

		expect(onChange.mock.calls).toEqual([[expected]]);
		expect(searchInput()).toHaveValue('');
	});

	it('splits nothing while a quote is open, then on the separator after it closes', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={[',']} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('"a, b');

		expect(searchInput()).toHaveValue('"a, b');

		await userEvent.keyboard('"');

		expect(searchInput()).toHaveValue('"a, b"');
		expect(onChange).not.toHaveBeenCalled();

		await userEvent.keyboard(',');

		expect(onChange.mock.calls).toEqual([[['a, b']]]);
	});

	it('leaves a paste with an open quote in the search row', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={[',']} onChange={onChange} />);

		await openCombobox();
		await userEvent.paste('c, "a, b');

		expect(onChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveValue('c, "a, b');
	});

	it('creates the value without its quotes from the create row', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={[',']} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('"a, b"');

		expect(screen.getByRole('option', { name: 'Create "a, b"' })).toBeInTheDocument();

		await userEvent.keyboard('{Enter}');

		expect(onChange.mock.calls).toEqual([[['a, b']]]);
	});

	it('creates the value without its quote while the quote is still open', async () => {
		const onChange = vi.fn();
		render(<Harness createSeparators={[',']} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('"a, b');

		expect(screen.getByRole('option', { name: 'Create "a, b"' })).toBeInTheDocument();

		await userEvent.keyboard('{Enter}');

		expect(onChange.mock.calls).toEqual([[['a, b']]]);
	});

	it('finds a row while its quote is still open', async () => {
		const items: ComboboxItemType[] = [{ type: 'item', value: 'a, b', label: 'Both' }];
		render(<Harness items={items} createSeparators={[',']} />);

		await openCombobox();
		await userEvent.keyboard('"a, b');

		expect(screen.getAllByRole('option')).toHaveLength(1);
		expect(screen.getByRole('option', { name: 'Both' })).toBeInTheDocument();
	});

	it('reads an empty pair of quotes as text, so Enter picks no row', async () => {
		const items: ComboboxItemType[] = [{ type: 'item', value: 'cart', label: 'cart' }];
		const onChange = vi.fn();
		render(<Harness items={items} createSeparators={[',']} onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('""');

		expect(screen.queryByRole('option', { name: 'cart' })).not.toBeInTheDocument();

		await userEvent.keyboard('{Enter}');

		expect(onChange).not.toHaveBeenCalledWith(['cart']);
	});

	it('finds a row by its quoted value, and does not offer to create it', async () => {
		const items: ComboboxItemType[] = [{ type: 'item', value: 'a, b', label: 'Both' }];
		render(<Harness items={items} createSeparators={[',']} />);

		await openCombobox();
		await userEvent.keyboard('"a, b"');

		expect(screen.getAllByRole('option')).toHaveLength(1);
		expect(screen.getByRole('option', { name: 'Both' })).toBeInTheDocument();
	});

	it.each([
		['a closed quote whole', '"a, b"', ['a, b']],
		['an open quote split as plain text', '"a, b', ['"a', 'b']],
		['quoted values whole before an open quote', '"a, b", c, "d, e', ['a, b', 'c', '"d', 'e']],
	])('adds %s on leave with createOnBlur', async (_name, text, expected) => {
		const onChange = vi.fn();
		render(<Harness createOnBlur createSeparators={[',']} onChange={onChange} />);

		await openCombobox();
		await userEvent.paste(text);
		await userEvent.tab();
		await waitForClosed();

		expect(onChange.mock.calls).toEqual([[expected]]);
	});

	it.each([
		['the create row', () => userEvent.keyboard('{Enter}')],
		['a leave', () => userEvent.tab()],
	])('never touches quotes without createSeparators, on %s', async (_name, add) => {
		const onChange = vi.fn();
		render(<Harness createOnBlur onChange={onChange} />);

		await openCombobox();
		await userEvent.keyboard('"a, b"');
		await add();
		await settle();

		expect(onChange.mock.calls).toEqual([[['"a, b"']]]);
	});
});
