import { act, render, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';
import { Autocomplete, type AutocompleteItemType, type AutocompleteTokenType } from '../index.js';
import { expectClosed, field, highlightedRow, rowNames } from './autocomplete.test-utils.js';

// Real keys and clicks throughout: `@testing-library/user-event` keeps a caret of its own.

const VARIABLES: AutocompleteItemType[] = ['service', 'service.version', 'region', 'env'].map(
	(name) => ({ type: 'item', value: `$${name}`, label: name }),
);

function variableToken(text: string, caret: number): AutocompleteTokenType | null {
	const before = /\$[\w.]*$/.exec(text.slice(0, caret));

	if (before === null) {
		return null;
	}

	const after = /^[\w.]+/.exec(text.slice(caret))?.[0].length ?? 0;

	return { start: before.index, end: caret + after };
}

function atCaret(_text: string, caret: number): AutocompleteTokenType {
	return { start: caret, end: caret };
}

/**
 * Focused with the caret at `caret`, list closed.
 */
async function placeCaret(start: number, end = start): Promise<void> {
	await act(async () => {
		field('Title').focus();
		field('Title').setSelectionRange(start, end);
		// `selectionchange` is a task of its own.
		await new Promise((resolve) => {
			setTimeout(resolve, 0);
		});
	});
}

/**
 * How far from the left edge of the input the caret is, measured with its font.
 */
function caretX(caret: number): number {
	const input = field('Title');
	const style = getComputedStyle(input);
	const context = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
	context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

	return (
		Number.parseFloat(style.paddingLeft) + context.measureText(input.value.slice(0, caret)).width
	);
}

/**
 * A press on the text at `caret`.
 */
async function clickAt(caret: number): Promise<void> {
	const input = field('Title');

	await userEvent.click(page.elementLocator(input), {
		position: { x: Math.max(1, caretX(caret)), y: input.clientHeight / 2 },
	});
	expect(input.selectionStart).toBe(caret);
}

/**
 * For what `userEvent` has no call for.
 */
async function sendInput(method: string, params: object): Promise<void> {
	await (cdp() as unknown as { send: (method: string, params: object) => Promise<unknown> }).send(
		method,
		params,
	);
}

function expectCaret(caret: number): void {
	expect([field('Title').selectionStart, field('Title').selectionEnd]).toEqual([caret, caret]);
}

describe('Autocomplete getToken, opening', () => {
	it('opens on a keystroke in a token only, and closes on the one that ends it', async () => {
		render(<Autocomplete aria-label="Title" items={VARIABLES} getToken={variableToken} />);

		await placeCaret(0);
		await userEvent.keyboard('p99 ');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');

		await userEvent.keyboard('$');
		expect(rowNames()).toEqual(['service', 'service.version', 'region', 'env']);

		await userEvent.keyboard(' ');
		await expectClosed();
	});

	it('filters by the text from the start of the token to the caret', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={variableToken}
				defaultValue="p99 for $service.version"
			/>,
		);

		await placeCaret(8);
		await userEvent.keyboard('{Delete}$');
		expect(rowNames()).toHaveLength(4);

		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		await waitFor(() => {
			expect(rowNames()).toEqual(['service', 'service.version']);
		});
	});

	it('renders the rows as given with filter={false}', async () => {
		render(
			<Autocomplete aria-label="Title" items={VARIABLES} getToken={variableToken} filter={false} />,
		);

		await placeCaret(0);
		await userEvent.keyboard('$zzz');

		expect(rowNames()).toHaveLength(4);
	});

	it('opens on a click in a token, not on one next to it', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={variableToken}
				defaultValue="latency for $ser"
			/>,
		);

		await clickAt(3);
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');

		await clickAt(14);
		expect(rowNames()).toEqual(['service', 'service.version']);

		await clickAt(3);
		await expectClosed();
	});

	it('does not open when the arrows move the caret into a token, even after a click', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={variableToken}
				defaultValue="for $ser"
			/>,
		);

		await clickAt(3);
		await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
		expectCaret(6);
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');

		await userEvent.keyboard('{ArrowDown}');
		expect(rowNames()).toHaveLength(2);
	});

	it('closes when the caret leaves the token, and stays closed when it comes back', async () => {
		render(<Autocomplete aria-label="Title" items={VARIABLES} getToken={variableToken} />);

		await placeCaret(0);
		await userEvent.keyboard('a $');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'true');

		await userEvent.keyboard('{Home}');
		await expectClosed();

		await userEvent.keyboard('{End}');
		expectCaret(3);
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');
	});

	it('shows nothing on focus alone, nor on ArrowDown outside a token', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={variableToken}
				noContent="No variables"
				defaultValue="$ser for"
			/>,
		);

		await userEvent.tab();
		expect(field('Title')).toHaveFocus();
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');

		await placeCaret(8);
		await userEvent.keyboard('{ArrowDown}');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');
	});

	it('focuses on a click on its label, without opening', async () => {
		render(
			<>
				<label htmlFor="title">Title</label>
				<Autocomplete id="title" items={VARIABLES} getToken={atCaret} />
			</>,
		);

		await userEvent.click(page.getByText('Title'));

		expect(field('Title')).toHaveFocus();
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');
	});

	it('does not open on a click on its label after a right click in the field', async () => {
		render(
			<>
				<label htmlFor="title">Title</label>
				<Autocomplete id="title" items={VARIABLES} getToken={atCaret} />
			</>,
		);

		await userEvent.click(page.elementLocator(field('Title')), { button: 'right' });
		await userEvent.click(page.getByText('Title', { exact: true }));

		expect(field('Title')).toHaveFocus();
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');
	});

	it('stays closed while read-only, and calls the onClick of the caller', async () => {
		const onClick = vi.fn();
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={atCaret}
				onClick={onClick}
				readOnly
				readOnlyTooltip="Saving"
			/>,
		);

		await userEvent.click(page.elementLocator(field('Title')));

		expect(onClick).toHaveBeenCalledOnce();
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');
	});
});

describe('Autocomplete getToken, moving between tokens', () => {
	it('keeps the list open when the parent refuses the keystroke that would end the token', async () => {
		function Title() {
			const [title, setTitle] = useState('');

			return (
				<Autocomplete
					aria-label="Title"
					items={VARIABLES}
					getToken={variableToken}
					value={title}
					onChange={(next) => setTitle(next.replaceAll(' ', ''))}
				/>
			);
		}

		render(<Title />);

		await placeCaret(0);
		await userEvent.keyboard('$ser ');

		expect(field('Title')).toHaveValue('$ser');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'true');
		expect(rowNames()).toEqual(['service', 'service.version']);
	});

	it.each([
		['the first row autoHighlight marks', '$ser'],
		['a row the arrows reached', '$ser{ArrowDown}'],
	])('drops %s on a click into another token', async (_name, keys) => {
		const onAfterChange = vi.fn();
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={variableToken}
				autoHighlight
				defaultValue="$region by "
				onAfterChange={onAfterChange}
			/>,
		);

		await placeCaret(11);
		await userEvent.keyboard(keys);
		expect(highlightedRow()).not.toBeNull();

		await clickAt(1);
		expect(rowNames()).toHaveLength(4);
		expect(highlightedRow()).toBeNull();

		await userEvent.keyboard('{Enter}');
		expect(field('Title')).toHaveValue('$region by $ser');
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('$region by $ser');
	});

	it('keeps the highlight while the user types and moves in one token', async () => {
		render(
			<Autocomplete aria-label="Title" items={VARIABLES} getToken={variableToken} autoHighlight />,
		);

		await placeCaret(0);
		await userEvent.keyboard('$ser');
		expect(highlightedRow()).toBe('service');
		await userEvent.keyboard('v');
		expect(highlightedRow()).toBe('service');
		await userEvent.keyboard('{ArrowLeft}');
		expect(highlightedRow()).toBe('service');
	});

	it('lists the rows of the token a composition is in', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={variableToken}
				defaultValue="$ $ser"
			/>,
		);

		await placeCaret(1);
		await sendInput('Input.imeSetComposition', {
			text: 'reg',
			selectionStart: 3,
			selectionEnd: 3,
		});
		expect(field('Title')).toHaveValue('$reg $ser');
		await waitFor(() => {
			expect(rowNames()).toHaveLength(4);
		});

		await sendInput('Input.insertText', { text: 'reg' });
		await waitFor(() => {
			expect(rowNames()).toEqual(['region']);
		});
	});
});

describe('Autocomplete getToken, picking', () => {
	it.each(['uncontrolled', 'controlled'])(
		'replaces the token, the letters after the caret included, and puts the caret after it (%s)',
		async (mode) => {
			const onAfterChange = vi.fn();

			function Title() {
				const [title, setTitle] = useState('');
				const value = mode === 'controlled' ? { value: title, onChange: setTitle } : {};

				return (
					<Autocomplete
						aria-label="Title"
						items={VARIABLES}
						getToken={variableToken}
						autoHighlight
						onAfterChange={onAfterChange}
						{...value}
					/>
				);
			}

			render(<Title />);

			await placeCaret(0);
			await userEvent.keyboard('p99 for $rgion today');
			await userEvent.keyboard('{ArrowLeft>10/}{Backspace}re');
			expect(field('Title')).toHaveValue('p99 for $region today');
			expect(highlightedRow()).toBe('region');

			await userEvent.keyboard('{Backspace}{Enter}');
			expect(field('Title')).toHaveValue('p99 for $region today');
			expectCaret(15);
			expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('p99 for $region today');
			await expectClosed();
		},
	);

	it('inserts between two characters', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={[{ type: 'item', value: '{{service}}', label: 'service' }]}
				getToken={atCaret}
				defaultValue="/orders?service=&page=1"
			/>,
		);

		await placeCaret(16);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

		expect(field('Title')).toHaveValue('/orders?service={{service}}&page=1');
		expectCaret(27);
	});

	it('inserts a row clicked with the pointer, and keeps the focus', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={atCaret}
				defaultValue="for  now"
			/>,
		);

		await clickAt(4);
		await userEvent.click(page.getByRole('option', { name: 'env' }));

		expect(field('Title')).toHaveValue('for $env now');
		expect(field('Title')).toHaveFocus();
		expectCaret(8);
	});

	it('stays closed after a pick, though the caret is in a token, until the next keystroke', async () => {
		render(
			<Autocomplete aria-label="Title" items={VARIABLES} getToken={variableToken} autoHighlight />,
		);

		await placeCaret(0);
		await userEvent.keyboard('$ser{Enter}');
		expect(field('Title')).toHaveValue('$service');
		await expectClosed();

		await userEvent.keyboard('{ArrowLeft}{ArrowRight}');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');

		await userEvent.keyboard('.');
		expect(rowNames()).toEqual(['service.version']);
	});

	it('replaces the selected text with the token', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={atCaret}
				defaultValue="for all now"
			/>,
		);

		await placeCaret(4, 7);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

		expect(field('Title')).toHaveValue('for $service now');
		expectCaret(12);
	});

	it('picks at the caret after the parent changes the text under an open list', async () => {
		let write = (_text: string): void => undefined;

		function Title() {
			const [text, setText] = useState('abcdef');
			write = setText;

			return (
				<Autocomplete
					aria-label="Title"
					items={VARIABLES}
					getToken={atCaret}
					value={text}
					onChange={setText}
				/>
			);
		}

		render(<Title />);
		await clickAt(3);
		expect(rowNames()).toHaveLength(4);

		act(() => write('NEW abcdef'));
		const caret = field('Title').selectionStart as number;
		await userEvent.click(page.getByRole('option', { name: 'env' }));

		expect(field('Title')).toHaveValue(
			`${'NEW abcdef'.slice(0, caret)}$env${'NEW abcdef'.slice(caret)}`,
		);
		expectCaret(caret + '$env'.length);
	});

	it('picks where the caret went back to after the parent refused a keystroke', async () => {
		function Url() {
			const [url, setUrl] = useState('/orders?service=&page=1');

			return (
				<Autocomplete
					aria-label="Title"
					items={[{ type: 'item', value: '{{service}}', label: 'service' }]}
					getToken={atCaret}
					value={url}
					onChange={(next) => setUrl(next.replaceAll(' ', ''))}
				/>
			);
		}

		render(<Url />);

		await clickAt(16);
		await userEvent.keyboard(' ');
		expectCaret(16);
		await userEvent.click(page.getByRole('option', { name: 'service' }));

		expect(field('Title')).toHaveValue('/orders?service={{service}}&page=1');
	});

	it('picks where a press on the text started, when it ends on a row', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={atCaret}
				defaultValue="for all now"
			/>,
		);

		await clickAt(4);
		const input = field('Title').getBoundingClientRect();
		const row = page.getByRole('option', { name: 'env' }).element().getBoundingClientRect();
		const x = input.x + caretX(8);
		const press = { x, y: input.y + input.height / 2, button: 'left', clickCount: 1 } as const;
		const release = { ...press, y: row.y + row.height / 2 };

		// React reports no selection until the button goes up.
		await sendInput('Input.dispatchMouseEvent', { type: 'mousePressed', ...press });
		expectCaret(8);
		await sendInput('Input.dispatchMouseEvent', { type: 'mouseMoved', ...release, buttons: 1 });
		await sendInput('Input.dispatchMouseEvent', { type: 'mouseReleased', ...release });

		expect(field('Title')).toHaveValue('for all $envnow');
	});

	it('leaves the caret alone when the parent writes another text', async () => {
		function Title() {
			const [title, setTitle] = useState('');

			return (
				<Autocomplete
					aria-label="Title"
					items={VARIABLES}
					getToken={variableToken}
					autoHighlight
					value={title}
					onChange={(next) => setTitle(next.replace('$service', 'the service'))}
				/>
			);
		}

		render(<Title />);

		await placeCaret(0);
		await userEvent.keyboard('$ser for');
		await userEvent.keyboard('{ArrowLeft>4/}');
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

		expect(field('Title')).toHaveValue('the service for');
		// Where the browser leaves it, not after a `$service` that is not there.
		expectCaret('the service for'.length);
	});

	it('waits for a parent that updates late, then places the caret and commits', async () => {
		const onAfterChange = vi.fn();
		let answer = (): void => undefined;

		function Title() {
			const [title, setTitle] = useState('for $ser now');

			return (
				<Autocomplete
					aria-label="Title"
					items={VARIABLES}
					getToken={variableToken}
					value={title}
					onChange={(next) => {
						answer = () => setTitle(next);
					}}
					onAfterChange={onAfterChange}
				/>
			);
		}

		render(<Title />);

		await placeCaret(6);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
		expect(field('Title')).toHaveValue('for $ser now');
		expect(onAfterChange).not.toHaveBeenCalled();
		await expectClosed();

		act(() => answer());
		expect(field('Title')).toHaveValue('for $service now');
		expectCaret(12);
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('for $service now');
	});

	it('lets a pick pass maxLength', async () => {
		render(
			<Autocomplete
				aria-label="Title"
				items={VARIABLES}
				getToken={variableToken}
				autoHighlight
				maxLength={5}
			/>,
		);

		await placeCaret(0);
		await userEvent.keyboard('$serv{Enter}');

		expect(field('Title')).toHaveValue('$service');
	});
});

describe('Autocomplete getToken, a parent that shows the typed text late', () => {
	/**
	 * Returns what makes the parent show the typed text, or another one.
	 */
	function renderLate(initial: string): (text?: string) => void {
		let write = (_text: string): void => undefined;
		let asked = initial;

		function Title() {
			const [title, setTitle] = useState(initial);
			write = setTitle;

			return (
				<Autocomplete
					aria-label="Title"
					items={VARIABLES}
					getToken={variableToken}
					autoHighlight
					value={title}
					onChange={(next) => {
						asked = next;
					}}
				/>
			);
		}

		render(<Title />);

		return (text = asked) => {
			act(() => write(text));
		};
	}

	it('opens once the token shows', async () => {
		const answer = renderLate('p99 ');

		await placeCaret(4);
		await userEvent.keyboard('$');
		expect(field('Title')).toHaveValue('p99 ');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');

		answer();
		expect(rowNames()).toEqual(['service', 'service.version', 'region', 'env']);
		await waitFor(() => {
			expect(highlightedRow()).toBe('service');
		});
	});

	it('opens for a token typed over the selected text', async () => {
		const answer = renderLate('p99 of all');

		await placeCaret(4, 10);
		await userEvent.keyboard('$');
		answer();

		expect(field('Title')).toHaveValue('p99 $');
		expect(rowNames()).toHaveLength(4);
	});

	it('stays closed when the parent shows another text', async () => {
		const answer = renderLate('p99 ');

		await placeCaret(4);
		await userEvent.keyboard('$');
		answer('$env');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');

		await userEvent.keyboard('{ArrowLeft}');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');
	});

	it.each(['{Escape}', '{Enter}', '{Tab}'])('stays closed after %s', async (key) => {
		const answer = renderLate('p99 ');

		await placeCaret(4);
		await userEvent.keyboard(`$${key}`);
		// A blur is judged one task later.
		await new Promise((resolve) => {
			setTimeout(resolve, 10);
		});
		answer();

		expect(field('Title')).toHaveValue('p99 $');
		expect(field('Title')).toHaveAttribute('aria-expanded', 'false');
	});

	it('keeps the caret after the typed letter, on the rows of its token', async () => {
		const answer = renderLate('$ today');

		await placeCaret(1);
		await userEvent.keyboard('s');
		expectCaret(1);

		answer();
		expect(field('Title')).toHaveValue('$s today');
		expectCaret(2);
		expect(rowNames()).toEqual(['service', 'service.version']);
	});
});
