import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, type ReactNode, startTransition, StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ForceOpenProvider } from '../../lib/force-open.js';
import { Combobox } from '../combobox.js';
import { ComboboxField } from '../presets/combobox-field.js';
import type { ComboboxItemType } from '../types.js';
import { FRAMEWORKS, openCombobox, searchInput } from './combobox.test-utils.js';

type Calls = string[];

const FRAMEWORK_ROWS = FRAMEWORKS.filter((row) => row.type === 'item');

type MultipleProps = {
	calls: Calls;
	/**
	 * What the parent passes as `value`. It takes no pick by itself.
	 */
	value?: string[];
	defaultValue?: string[];
	/**
	 * Runs in `onChange`, for a parent that keeps `value` there.
	 */
	onPick?: (values: string[]) => void;
	/**
	 * Runs in `onAfterChange`, for a parent that keeps `value` there.
	 */
	onDone?: (values: string[]) => void;
	items?: ComboboxItemType[];
	loading?: boolean;
	virtualized?: boolean;
	disabled?: boolean;
	readOnly?: boolean;
	typed?: boolean;
	footer?: boolean;
};

function Multiple({
	calls,
	value,
	defaultValue,
	onPick,
	onDone,
	items = FRAMEWORKS,
	loading,
	virtualized,
	disabled = false,
	readOnly = false,
	typed = false,
	footer = false,
}: MultipleProps): ReactElement {
	return (
		<form data-testid="form">
			{/* Above the field, where the popup does not cover it from a real pointer. */}
			<p>Outside text</p>
			<Combobox
				multiple
				allowClear
				aria-label="Framework"
				placeholder="Pick some"
				testId="tags"
				items={items}
				searchInputProps={{ placeholder: 'Search', filter: items.length > 0 }}
				value={value}
				defaultValue={defaultValue}
				onChange={(next) => {
					calls.push(`change ${next.join()}`);
					onPick?.(next);
				}}
				onAfterChange={(next) => {
					calls.push(`after ${next.join()}`);
					onDone?.(next);
				}}
				onBlur={() => calls.push('blur')}
				loading={loading}
				virtualized={virtualized}
				disabled={disabled}
				disabledTooltip={undefined}
				readOnly={readOnly}
				readOnlyTooltip={undefined}
				{...(typed && {
					allowCreate: true,
					createOnBlur: true,
					createSeparators: [','],
				})}
				footerAction={footer ? { label: 'Manage', onClick: () => calls.push('footer') } : undefined}
			/>
			<button type="button">After</button>
		</form>
	);
}

/**
 * A parent that updates `value` in `onAfterChange` only.
 */
function Applied({
	initial = [],
	...props
}: Omit<MultipleProps, 'value' | 'onDone'> & { initial?: string[] }): ReactElement {
	const [value, setValue] = useState(initial);

	return <Multiple {...props} value={value} onDone={setValue} />;
}

/**
 * A parent that updates `value` in `onChange`, through `transform`.
 */
function Live({
	initial = [],
	transform = (next) => next,
	...props
}: Omit<MultipleProps, 'value' | 'onPick'> & {
	initial?: string[];
	transform?: (next: string[]) => string[];
}): ReactElement {
	const [value, setValue] = useState(initial);

	return <Multiple {...props} value={value} onPick={(next) => setValue(transform(next))} />;
}

async function pick(...names: string[]): Promise<void> {
	for (const name of names) {
		await userEvent.click(screen.getByRole('option', { name }));
	}
}

async function waitForClosed(): Promise<void> {
	await waitFor(() => {
		expect(screen.queryByRole('listbox')).toBeNull();
	});
	// Long enough for a second report, from the blur that follows a close, to have happened.
	await new Promise((resolve) => setTimeout(resolve, 50));
}

async function pressOutside(): Promise<void> {
	await userEvent.click(screen.getByText('Outside text'));
	await waitForClosed();
}

function chips(): string[] {
	return FRAMEWORKS.map(({ value }) => value).filter(
		(value) => screen.queryByTestId(`tags-chip-${value}`) !== null,
	);
}

function withoutBlur(calls: Calls): Calls {
	return calls.filter((call) => call !== 'blur');
}

const PARENTS: Array<[string, (props: { calls: Calls; initial?: string[] }) => ReactNode]> = [
	['updates `value` in onAfterChange', (props) => <Applied {...props} />],
	['updates `value` in onChange', (props) => <Live {...props} />],
	[
		'leaves it uncontrolled',
		({ initial, ...props }) => <Multiple {...props} defaultValue={initial} />,
	],
];

describe('Combobox onAfterChange', () => {
	describe.each(PARENTS)('with a parent that %s', (_name, renderParent) => {
		it.each([
			['a press outside', () => userEvent.click(screen.getByText('Outside text'))],
			['Tab', () => userEvent.tab()],
			['a press on the trigger', () => userEvent.click(screen.getByTestId('tags'))],
			['Escape', () => userEvent.keyboard('{Escape}')],
		])('reports two picks once, on %s', async (_leave, leave) => {
			const calls: Calls = [];
			render(<>{renderParent({ calls })}</>);

			await openCombobox();
			await pick('React', 'Vue');

			expect(calls).toEqual(['change react', 'change react,vue']);
			expect(chips()).toEqual(['react', 'vue']);

			await leave();
			await waitForClosed();

			expect(withoutBlur(calls)).toEqual(['change react', 'change react,vue', 'after react,vue']);
			expect(chips()).toEqual(['react', 'vue']);
		});

		it('reports nothing when the picks end where they started, in another order', async () => {
			const calls: Calls = [];
			render(<>{renderParent({ calls, initial: ['react', 'vue'] })}</>);

			await openCombobox();
			await pick('React', 'React');
			await pressOutside();

			expect(withoutBlur(calls)).toEqual(['change vue', 'change vue,react']);
		});

		it('reports nothing for a popup that opens and closes', async () => {
			const calls: Calls = [];
			render(<>{renderParent({ calls, initial: ['react'] })}</>);

			await openCombobox();
			await pressOutside();

			expect(withoutBlur(calls)).toEqual([]);
		});

		it('starts over on the next open', async () => {
			const calls: Calls = [];
			render(<>{renderParent({ calls })}</>);

			await openCombobox();
			await pick('React');
			await pressOutside();
			calls.length = 0;
			await openCombobox();
			await pressOutside();

			expect(withoutBlur(calls)).toEqual([]);

			await openCombobox();
			await pick('React');
			await pressOutside();

			expect(withoutBlur(calls)).toEqual(['change ', 'after ']);
		});

		it.each([
			['a chip remove', () => userEvent.click(screen.getByTestId('tags-chip-vue-remove')), 'react'],
			['the clear button', () => userEvent.click(screen.getByTestId('tags-clear')), ''],
			[
				'Delete',
				async () => {
					act(() => screen.getByTestId('tags').focus());
					await userEvent.keyboard('{Delete}');
				},
				'',
			],
		])('reports %s right after onChange while closed', async (_change, change, left) => {
			const calls: Calls = [];
			render(<>{renderParent({ calls, initial: ['react', 'vue'] })}</>);

			await change();

			expect(withoutBlur(calls)).toEqual([`change ${left}`, `after ${left}`]);
		});

		it.each([
			['a chip remove', 'tags-chip-vue-remove', 'react'],
			['the clear button', 'tags-clear', ''],
		])('reports %s on close while open', async (_change, testId, left) => {
			const calls: Calls = [];
			render(<>{renderParent({ calls, initial: ['react', 'vue'] })}</>);

			await openCombobox();
			await userEvent.click(screen.getByTestId(testId));

			expect(withoutBlur(calls)).toEqual([`change ${left}`]);

			await pressOutside();

			expect(withoutBlur(calls)).toEqual([`change ${left}`, `after ${left}`]);
		});

		it('reports nothing for a form reset while open', async () => {
			const calls: Calls = [];
			render(<>{renderParent({ calls })}</>);

			await openCombobox();
			await pick('React');
			await act(async () => {
				screen.getByTestId<HTMLFormElement>('form').reset();
				await new Promise((resolve) => setTimeout(resolve, 20));
			});
			await pressOutside();

			expect(withoutBlur(calls)).toEqual(['change react']);
		});
	});

	it.each([
		['a press outside', () => userEvent.click(screen.getByText('Outside text'))],
		['Tab', () => userEvent.tab()],
	])('runs onBlur last on %s', async (_name, leave) => {
		const calls: Calls = [];
		render(<Applied typed calls={calls} />);

		await openCombobox();
		await userEvent.keyboard('foo');
		await leave();
		await waitForClosed();

		expect(calls).toEqual(['change foo', 'after foo', 'blur']);
	});

	it('reports values split from typed text on close', async () => {
		const calls: Calls = [];
		render(<Applied typed calls={calls} />);

		await openCombobox();
		await userEvent.paste('foo,bar');

		expect(calls).toEqual(['change foo,bar']);

		await userEvent.keyboard('baz');
		await pressOutside();

		expect(calls).toEqual(['change foo,bar', 'change foo,bar,baz', 'after foo,bar,baz', 'blur']);
	});

	it('reports before the footer action runs, once', async () => {
		const calls: Calls = [];
		render(<Applied typed footer calls={calls} />);

		await openCombobox();
		await pick('React');
		await userEvent.keyboard('foo');
		await userEvent.click(screen.getByRole('button', { name: 'Manage' }));
		await waitForClosed();

		expect(withoutBlur(calls)).toEqual([
			'change react',
			'change react,foo',
			'after react,foo',
			'footer',
		]);
	});

	it('replaces the picks with a new value, and reports it on close', async () => {
		const calls: Calls = [];
		const { rerender } = render(<Multiple calls={calls} value={[]} />);

		await openCombobox();
		await pick('React');
		rerender(<Multiple calls={calls} value={['vue', 'svelte']} />);

		expect(chips()).toEqual(['vue', 'svelte']);

		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'after vue,svelte']);
	});

	it('compares with a new value that arrives before any pick', async () => {
		const calls: Calls = [];
		const { rerender } = render(<Multiple calls={calls} value={[]} />);

		await openCombobox();
		rerender(<Multiple calls={calls} value={['vue']} />);
		await pressOutside();

		expect(withoutBlur(calls)).toEqual([]);

		await openCombobox();
		rerender(<Multiple calls={calls} value={['svelte']} />);
		await pick('React');
		await pick('React');
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change svelte,react', 'change svelte']);
	});

	it('reports a pick made after a new value', async () => {
		const calls: Calls = [];
		const { rerender } = render(<Multiple calls={calls} value={[]} />);

		await openCombobox();
		await pick('React');
		rerender(<Multiple calls={calls} value={['vue']} />);
		await pick('Svelte');
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'change vue,svelte', 'after vue,svelte']);
	});

	it('reports the value a parent made of the pick in onChange', async () => {
		const calls: Calls = [];
		render(
			<Live
				calls={calls}
				initial={['react', 'vue']}
				transform={(next) => (next.includes('svelte') ? ['svelte'] : next)}
			/>,
		);

		await openCombobox();
		await pick('Svelte');

		expect(chips()).toEqual(['svelte']);

		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react,vue,svelte', 'after svelte']);
	});

	it('reports a multiple pick as the parent has it, and a pick that closes the popup as picked', async () => {
		const calls: Calls = [];
		const { unmount } = render(
			<Live calls={calls} transform={(next) => next.map((entry) => entry.toUpperCase())} />,
		);

		await openCombobox();
		await pick('React');
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'after REACT']);

		unmount();
		calls.length = 0;
		function Single(): ReactElement {
			const [value, setValue] = useState('');

			return (
				<Combobox
					aria-label="Framework"
					placeholder="Pick one"
					items={FRAMEWORKS}
					searchInputProps={{ placeholder: 'Search' }}
					value={value}
					onChange={(next) => {
						calls.push(`change ${next}`);
						setValue(String(next).toUpperCase());
					}}
					onAfterChange={(next) => calls.push(`after ${next}`)}
				/>
			);
		}
		render(<Single />);

		await openCombobox();
		await pick('React');
		await waitForClosed();

		expect(calls).toEqual(['change react', 'after react']);
		expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveTextContent('REACT');
	});

	it('takes a value that catches up with the picks later for the picks', async () => {
		const calls: Calls = [];
		const { rerender } = render(<Multiple calls={calls} value={[]} />);

		await openCombobox();
		await pick('React');
		rerender(<Multiple calls={calls} value={['react']} />);
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'after react']);
	});

	describe('with a parent that updates `value` late', () => {
		it('keeps the picks over the earlier ones it passes back', async () => {
			const calls: Calls = [];
			const { rerender } = render(<Multiple calls={calls} value={[]} />);

			await openCombobox();
			await pick('React', 'Vue');
			rerender(<Multiple calls={calls} value={['react']} />);

			expect(chips()).toEqual(['react', 'vue']);

			rerender(<Multiple calls={calls} value={['react', 'vue']} />);
			await pressOutside();

			expect(withoutBlur(calls)).toEqual(['change react', 'change react,vue', 'after react,vue']);
		});

		it('adds a pick made between two late values to the picks', async () => {
			const calls: Calls = [];
			const { rerender } = render(<Multiple calls={calls} value={[]} />);

			await openCombobox();
			await pick('React', 'Vue');
			rerender(<Multiple calls={calls} value={['react']} />);
			await pick('Svelte');

			expect(calls.at(-1)).toBe('change react,vue,svelte');
		});

		it('keeps a pick that renders together with the answer to an earlier one', async () => {
			const calls: Calls = [];
			const answers: (() => void)[] = [];
			function Parent(): ReactElement {
				const [value, setValue] = useState<string[]>([]);

				return (
					<Multiple
						calls={calls}
						value={value}
						onPick={(next) => answers.push(() => setValue(next))}
					/>
				);
			}
			render(<Parent />);

			await openCombobox();
			await pick('React');
			// One `act` is one render, as when an answer is waiting to render while the user clicks.
			act(() => {
				answers[0]();
				screen.getByRole('option', { name: 'Vue' }).click();
			});

			expect(chips()).toEqual(['react', 'vue']);

			await pick('Svelte');
			await pressOutside();

			expect(calls.filter((call) => call.startsWith('after'))).toEqual(['after react,vue,svelte']);
		});

		it('keeps the newest pick over a new value that equals an earlier one', async () => {
			const calls: Calls = [];
			const { rerender } = render(<Multiple calls={calls} value={['react']} />);

			await openCombobox();
			await pick('React', 'Vue');
			// A clear from outside looks the same as a late answer to the first pick.
			rerender(<Multiple calls={calls} value={[]} />);

			expect(chips()).toEqual(['vue']);

			await pressOutside();

			expect(withoutBlur(calls)).toEqual(['change ', 'change vue', 'after vue']);
		});

		it('is not taken back to a row the user unticked', async () => {
			const calls: Calls = [];
			const { rerender } = render(<Multiple calls={calls} value={[]} />);

			await openCombobox();
			await pick('React', 'Vue', 'Vue');
			rerender(<Multiple calls={calls} value={['react']} />);
			rerender(<Multiple calls={calls} value={['react', 'vue']} />);

			expect(chips()).toEqual(['react']);

			rerender(<Multiple calls={calls} value={['react']} />);
			await pressOutside();

			expect(calls.filter((call) => call.startsWith('after'))).toEqual(['after react']);
		});

		it('reports nothing for a pick undone before its value arrives', async () => {
			const calls: Calls = [];
			const { rerender } = render(<Multiple calls={calls} value={['vue']} />);

			await openCombobox();
			await pick('React', 'React');
			rerender(<Multiple calls={calls} value={['vue', 'react']} />);
			rerender(<Multiple calls={calls} value={['vue']} />);
			await pressOutside();

			expect(withoutBlur(calls)).toEqual(['change vue,react', 'change vue']);
		});

		it('takes the value it made of a pick', async () => {
			const calls: Calls = [];
			const { rerender } = render(<Multiple calls={calls} value={[]} />);

			await openCombobox();
			await pick('React');
			rerender(<Multiple calls={calls} value={['react', 'vue']} />);
			await pressOutside();

			expect(withoutBlur(calls)).toEqual(['change react', 'after react,vue']);
		});

		it('takes a rollback that comes after the pick', async () => {
			const calls: Calls = [];
			const { rerender } = render(<Multiple calls={calls} value={['vue']} />);

			await openCombobox();
			await pick('React');
			rerender(<Multiple calls={calls} value={['vue', 'react']} />);
			rerender(<Multiple calls={calls} value={['vue']} />);

			expect(chips()).toEqual(['vue']);

			await pressOutside();

			expect(withoutBlur(calls)).toEqual(['change vue,react']);
		});

		it.each([
			['a transition', (update: () => void) => startTransition(update)],
			['a timer', (update: () => void) => void setTimeout(update, 60)],
		])('reports once from %s', async (_name, schedule) => {
			const calls: Calls = [];
			function Parent(): ReactElement {
				const [value, setValue] = useState<string[]>([]);

				return (
					<Multiple calls={calls} value={value} onPick={(next) => schedule(() => setValue(next))} />
				);
			}
			render(
				<StrictMode>
					<Parent />
				</StrictMode>,
			);

			await openCombobox();
			await pick('React', 'Vue', 'Svelte');
			await act(() => new Promise<void>((resolve) => setTimeout(resolve, 120)));
			await pressOutside();

			expect(calls.filter((call) => call.startsWith('after'))).toEqual(['after react,vue,svelte']);
		});
	});

	it('reports what the parent made of the value after it took the pick', async () => {
		const calls: Calls = [];
		function Parent(): ReactElement {
			const [value, setValue] = useState<string[]>([]);

			return (
				<Multiple
					calls={calls}
					value={value}
					onPick={(next) => {
						setValue(next);
						setTimeout(() => setValue([...next, 'vue']), 20);
					}}
				/>
			);
		}
		render(<Parent />);

		await openCombobox();
		await pick('React');
		await screen.findByTestId('tags-chip-vue');
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'after react,vue']);
	});

	it('shows the picks of a parent that never takes them until the popup closes', async () => {
		const calls: Calls = [];
		render(<Multiple calls={calls} value={['vue']} />);

		await openCombobox();
		await pick('React');

		expect(chips()).toEqual(['react', 'vue']);
		expect(screen.getByRole('option', { name: 'React' })).toHaveAttribute('aria-selected', 'true');

		await pressOutside();

		expect(chips()).toEqual(['vue']);
		expect(withoutBlur(calls)).toEqual(['change vue,react', 'after vue,react']);
	});

	it('keeps the picks when a render passes a new array with the same values', async () => {
		const calls: Calls = [];
		const { rerender } = render(<Multiple calls={calls} value={['vue', 'svelte']} />);

		await openCombobox();
		await pick('React');
		rerender(<Multiple calls={calls} value={['svelte', 'vue']} />);

		expect(chips()).toEqual(['react', 'vue', 'svelte']);
	});

	it.each([
		{
			rule: 'a limit',
			initial: ['vue', 'svelte'],
			name: 'React',
			apply: (next: string[]) => next.slice(0, 2),
			shown: ['react', 'vue', 'svelte'],
			reported: 'after vue,svelte,react',
		},
		{
			rule: 'an at-least-one rule',
			initial: ['vue'],
			name: 'Vue',
			apply: (next: string[]) => (next.length > 0 ? next : ['vue']),
			shown: [],
			reported: 'after ',
		},
	])(
		'shows and reports a pick that $rule in onChange turned back into the old value',
		async ({ initial, name, apply, shown, reported }) => {
			const calls: Calls = [];
			render(<Live calls={calls} initial={initial} transform={apply} />);

			await openCombobox();
			await pick(name);

			// The array of a parent that refused the pick equals the one of a parent yet to answer it.
			expect(chips()).toEqual(shown);

			await pressOutside();

			expect(calls.filter((call) => call.startsWith('after'))).toEqual([reported]);
			expect(chips()).toEqual(initial);
		},
	);

	it('ends at the old value when onAfterChange applies the limit too', async () => {
		const calls: Calls = [];
		function Limited(): ReactElement {
			const [value, setValue] = useState(['vue', 'svelte']);
			const applyLimit = (next: string[]): void => setValue(next.slice(0, 2));

			return <Multiple calls={calls} value={value} onPick={applyLimit} onDone={applyLimit} />;
		}
		render(<Limited />);

		await openCombobox();
		await pick('React');
		await pressOutside();

		expect(chips()).toEqual(['vue', 'svelte']);

		await openCombobox();
		await pick('Vue', 'React');
		await pressOutside();

		expect(chips()).toEqual(['react', 'svelte']);
	});

	it('keeps a limit whose rows are disabled once `value` reaches it', async () => {
		const calls: Calls = [];
		function Limited(): ReactElement {
			const [value, setValue] = useState(['vue']);

			return (
				<Multiple
					calls={calls}
					items={FRAMEWORK_ROWS.map((row) => ({
						...row,
						disabled: value.length >= 2 && !value.includes(row.value),
						disabledTooltip: 'Up to two',
					}))}
					value={value}
					onPick={setValue}
				/>
			);
		}
		render(<Limited />);

		await openCombobox();
		await pick('Svelte', 'React');

		expect(chips()).toEqual(['vue', 'svelte']);

		await pick('Vue', 'React');
		await pressOutside();

		expect(withoutBlur(calls)).toEqual([
			'change vue,svelte',
			'change svelte',
			'change svelte,react',
			'after svelte,react',
		]);
	});

	it('keeps the last value when its row is `removeDisabled`, except from a clear of several', async () => {
		const calls: Calls = [];
		function AtLeastOne(): ReactElement {
			const [value, setValue] = useState(['vue', 'svelte']);

			return (
				<Multiple
					calls={calls}
					items={FRAMEWORK_ROWS.map((row) => ({
						...row,
						removeDisabled: value.length === 1 && value.includes(row.value),
						removeDisabledTooltip: 'Keep at least one',
					}))}
					value={value}
					onPick={setValue}
				/>
			);
		}
		render(<AtLeastOne />);

		await openCombobox();
		await pick('Vue', 'Svelte');

		expect(chips()).toEqual(['svelte']);

		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change svelte', 'after svelte']);

		// Two values are both free to go, so clearing them together is not held back.
		await openCombobox();
		await pick('Vue');
		await pressOutside();
		await userEvent.click(screen.getByTestId('tags-clear'));

		expect(calls.at(-1)).toBe('after ');
	});

	it.each(['disabled', 'readOnly'] as const)('drops the picks when %s closes it', async (prop) => {
		const calls: Calls = [];
		const { rerender } = render(<Multiple calls={calls} value={['vue']} />);

		await openCombobox();
		await pick('React');
		rerender(<Multiple calls={calls} value={['vue']} {...{ [prop]: true }} />);
		await waitForClosed();

		expect(chips()).toEqual(['vue']);

		rerender(<Multiple calls={calls} value={['vue']} />);

		expect(chips()).toEqual(['vue']);
		expect(withoutBlur(calls)).toEqual(['change vue,react']);
	});

	it.each(['disabled', 'readOnly'] as const)(
		'reports a change `value` holds once when %s closes it',
		async (prop) => {
			const calls: Calls = [];
			function Parent(): ReactElement {
				const [value, setValue] = useState<string[]>([]);
				const [isBusy, setIsBusy] = useState(false);

				return (
					<>
						<Multiple
							calls={calls}
							value={value}
							onPick={(next) => {
								setValue(next);
								setIsBusy(true);
							}}
							{...{ [prop]: isBusy }}
						/>
						<button type="button" onClick={() => setIsBusy(false)}>
							Settle
						</button>
					</>
				);
			}
			render(
				<StrictMode>
					<Parent />
				</StrictMode>,
			);

			await openCombobox();
			await pick('React');
			await waitForClosed();

			expect(chips()).toEqual(['react']);
			expect(withoutBlur(calls)).toEqual(['change react', 'after react']);

			await userEvent.click(screen.getByRole('button', { name: 'Settle' }));

			expect(withoutBlur(calls)).toEqual(['change react', 'after react']);
		},
	);

	it('reports nothing more when onAfterChange disables it before `value` is updated', async () => {
		const calls: Calls = [];
		function Parent(): ReactElement {
			const [isBusy, setIsBusy] = useState(false);

			return <Multiple calls={calls} value={[]} disabled={isBusy} onDone={() => setIsBusy(true)} />;
		}
		render(<Parent />);

		await openCombobox();
		await pick('React');
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'after react']);
	});

	it('reports nothing when `disabled` closes it over a new value and no pick', async () => {
		const calls: Calls = [];
		const { rerender } = render(<Multiple calls={calls} value={[]} />);

		await openCombobox();
		rerender(<Multiple calls={calls} value={['vue']} disabled />);
		await waitForClosed();

		expect(withoutBlur(calls)).toEqual([]);
	});

	it('reports nothing when it unmounts while open', async () => {
		const calls: Calls = [];
		const { unmount } = render(<Multiple calls={calls} value={[]} />);

		await openCombobox();
		await pick('React');
		unmount();

		expect(calls).toEqual(['change react']);
	});

	it.each([
		['an empty list', { items: [] }],
		['a loading list', { loading: true }],
	])('reports a chip removed over %s on close', async (_name, props) => {
		const calls: Calls = [];
		render(<Applied calls={calls} initial={['react', 'vue']} {...props} />);

		await openCombobox();
		await userEvent.click(screen.getByTestId('tags-chip-vue-remove'));
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'after react']);
	});

	it('reports once from a virtualized list', async () => {
		const calls: Calls = [];
		render(<Applied virtualized calls={calls} />);

		await openCombobox();
		await screen.findByRole('option', { name: 'React' });
		await pick('React', 'Vue');
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'change react,vue', 'after react,vue']);
	});

	it('reports once in StrictMode', async () => {
		const calls: Calls = [];
		render(
			<StrictMode>
				<Applied calls={calls} />
			</StrictMode>,
		);

		await openCombobox();
		await pick('React');
		await pressOutside();

		expect(withoutBlur(calls)).toEqual(['change react', 'after react']);
	});

	it('reports nothing while a ForceOpenProvider holds the popup open', async () => {
		const calls: Calls = [];
		render(
			<ForceOpenProvider>
				<Multiple calls={calls} value={['vue']} />
			</ForceOpenProvider>,
		);

		await screen.findByRole('listbox');

		expect(calls).toEqual([]);

		await pick('React');
		await userEvent.keyboard('{Escape}');

		expect(screen.getByRole('listbox')).toBeInTheDocument();
		expect(chips()).toEqual(['react', 'vue']);
		expect(calls).toEqual(['change vue,react']);
	});

	it('leaves the picks to `value` without the prop', async () => {
		render(
			<Combobox
				multiple
				aria-label="Framework"
				placeholder="Pick some"
				testId="tags"
				items={FRAMEWORKS}
				searchInputProps={{ placeholder: 'Search' }}
				value={['vue']}
			/>,
		);

		await openCombobox();
		await pick('React');

		expect(chips()).toEqual(['vue']);
	});

	describe('single', () => {
		it('reports a pick once, as the popup closes', async () => {
			const calls: Calls = [];
			function Single(): ReactElement {
				const [value, setValue] = useState<string | undefined>('');

				return (
					<Combobox
						aria-label="Framework"
						placeholder="Pick one"
						items={FRAMEWORKS}
						searchInputProps={{ placeholder: 'Search' }}
						value={value}
						onChange={(next) => calls.push(`change ${next}`)}
						onAfterChange={(next) => {
							calls.push(`after ${next}`);
							setValue(next);
						}}
					/>
				);
			}
			render(<Single />);

			await openCombobox();
			await pick('Vue');
			await waitForClosed();

			expect(calls).toEqual(['change vue', 'after vue']);
			expect(screen.getByRole('combobox', { name: 'Framework' })).toHaveTextContent('Vue');

			await openCombobox();
			await pick('Vue');
			await waitForClosed();

			expect(calls.filter((call) => call.startsWith('after'))).toHaveLength(1);
		});

		it.each([
			[undefined, undefined],
			[true as const, null],
		])('reports a cleared value with nullable %s as %s', async (nullable, empty) => {
			const onAfterChange = vi.fn();
			render(
				<Combobox
					allowClear
					nullable={nullable as never}
					aria-label="Framework"
					placeholder="Pick one"
					testId="tags"
					items={FRAMEWORKS}
					searchInputProps={{ placeholder: 'Search' }}
					value="vue"
					onAfterChange={onAfterChange}
				/>,
			);

			await userEvent.click(screen.getByTestId('tags-clear'));

			expect(onAfterChange.mock.calls).toEqual([[empty]]);
		});

		it('reports a row picked by a letter typed on the closed trigger', async () => {
			const calls: Calls = [];
			render(
				<Combobox
					aria-label="Framework"
					placeholder="Pick one"
					items={FRAMEWORKS}
					searchInputProps={{ placeholder: 'Search' }}
					value=""
					onChange={(next) => calls.push(`change ${next}`)}
					onAfterChange={(next) => calls.push(`after ${next}`)}
				/>,
			);

			act(() => screen.getByRole('combobox', { name: 'Framework' }).focus());
			await userEvent.keyboard('v');

			await waitFor(() => {
				expect(calls).toEqual(['change vue', 'after vue']);
			});
			expect(screen.queryByRole('listbox')).toBeNull();
		});
	});

	describe('with rows a server filters', () => {
		const PEOPLE: ComboboxItemType[] = [
			{ type: 'item', value: 'u_7', label: 'Jane' },
			{ type: 'item', value: 'u_42', label: 'John', removeDisabled: true },
		];

		function people(props: {
			value: string[];
			items: ComboboxItemType[];
			onAfterChange?: (next: string[]) => void;
		}): ReactElement {
			return (
				<Combobox
					multiple
					aria-label="Framework"
					placeholder="Anyone"
					testId="tags"
					searchInputProps={{ placeholder: 'Search', filter: false }}
					onAfterChange={() => undefined}
					{...props}
				/>
			);
		}

		it('keeps the label and the lock of a pick whose row is gone when `value` takes it', async () => {
			const onAfterChange = vi.fn();
			const { rerender } = render(people({ value: [], items: PEOPLE, onAfterChange }));

			await openCombobox();
			await pick('John');
			await userEvent.keyboard('{Escape}');
			await waitForClosed();
			expect(onAfterChange.mock.calls).toEqual([[['u_42']]]);

			const items = PEOPLE.slice(0, 1);
			rerender(people({ value: [], items }));
			expect(screen.queryByTestId('tags-chip-u_42')).toBeNull();

			rerender(people({ value: ['u_7'], items }));
			rerender(people({ value: ['u_42'], items }));

			expect(screen.getByTestId('tags-chip-u_42')).toHaveTextContent('John');
			expect(screen.queryByTestId('tags-chip-u_42-remove')).toBeNull();
		});

		it('forgets the row once `value` took the pick and dropped it', async () => {
			const { rerender } = render(people({ value: [], items: PEOPLE }));

			await openCombobox();
			await pick('John');
			await userEvent.keyboard('{Escape}');
			await waitForClosed();

			const items = PEOPLE.slice(0, 1);
			rerender(people({ value: ['u_42'], items }));
			rerender(people({ value: [], items }));
			rerender(people({ value: ['u_42'], items }));

			expect(screen.getByTestId('tags-chip-u_42')).toHaveTextContent('u_42');
		});

		it('keeps the label of a value unticked in the popup while `value` still holds it', async () => {
			const onAfterChange = vi.fn();
			const { rerender } = render(people({ value: ['u_7'], items: PEOPLE, onAfterChange }));

			await openCombobox();
			await pick('Jane');
			rerender(people({ value: ['u_7'], items: PEOPLE.slice(1), onAfterChange }));
			await userEvent.keyboard('{Escape}');
			await waitForClosed();

			expect(onAfterChange.mock.calls).toEqual([[[]]]);
			expect(screen.getByTestId('tags-chip-u_7')).toHaveTextContent('Jane');
		});
	});

	it('works through ComboboxField', async () => {
		const onAfterChange = vi.fn();
		render(
			<ComboboxField
				label="Framework"
				multiple
				placeholder="Pick some"
				items={FRAMEWORKS}
				searchInputProps={{ placeholder: 'Search' }}
				value={[]}
				onAfterChange={onAfterChange}
			/>,
		);

		await openCombobox();
		await pick('React', 'Vue');

		expect(onAfterChange).not.toHaveBeenCalled();
		expect(searchInput()).toHaveFocus();

		await userEvent.keyboard('{Escape}');
		await waitForClosed();

		expect(onAfterChange.mock.calls).toEqual([[['react', 'vue']]]);
	});
});
