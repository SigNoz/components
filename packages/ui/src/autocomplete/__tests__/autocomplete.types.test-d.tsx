/**
 * Type-level tests for the props of {@link Autocomplete}. Run by `vitest --typecheck` and by
 * `pnpm type-check`. See `dropdown.types.test-d.tsx` for how the cases are written.
 */
import { createRef } from 'react';
import { assertType, describe, test } from 'vitest';
import { Autocomplete } from '../autocomplete.js';
import type { AutocompleteItemType } from '../types.js';

const ONE: AutocompleteItemType[] = [{ type: 'item', value: 'a', label: 'A' }];
const ref = createRef<HTMLInputElement>();
declare const isLocked: boolean;
declare const reason: string | undefined;

describe('accepted props', () => {
	test('accepts items alone, and a ref to the input', () => {
		assertType(<Autocomplete items={ONE} ref={ref} />);
	});

	test('accepts the frame, the native and the ARIA props of an input', () => {
		assertType(
			<Autocomplete
				items={ONE}
				size="sm"
				variant="unstyled"
				status="danger"
				prefix="Metric"
				suffix={<b />}
				noFocusRing
				width="100%"
				maxWidth={320}
				id="metric"
				name="metric"
				form="query"
				placeholder="Metric"
				required
				autoFocus
				maxLength={10}
				minLength={1}
				spellCheck={false}
				inputMode="text"
				enterKeyHint="done"
				tabIndex={0}
				title="Metric"
				onFocus={(event) => assertType<HTMLInputElement>(event.currentTarget)}
				onPaste={() => undefined}
				onKeyUp={() => undefined}
				onClick={() => undefined}
				aria-label="Metric"
				aria-describedby="hint"
				data-section="query"
				testId="metric"
			/>,
		);
	});

	test('reports the text, not an event', () => {
		assertType(
			<Autocomplete
				items={ONE}
				value="a"
				onChange={(next) => assertType<string>(next)}
				onAfterChange={(next) => assertType<string>(next)}
				onKeyDown={(event) => assertType<string>(event.key)}
				onBlur={(event) => assertType<HTMLElement>(event.currentTarget)}
			/>,
		);
	});

	test('accepts getToken, which returns offsets or null', () => {
		assertType(
			<Autocomplete
				items={ONE}
				getToken={(text, caret) => (text === '' ? null : { start: 0, end: caret })}
			/>,
		);
	});

	test('takes and reports null with nullable', () => {
		assertType(
			<Autocomplete
				items={ONE}
				nullable
				value={null}
				onChange={(next) => assertType<string | null>(next)}
				onAfterChange={(next) => assertType<string | null>(next)}
			/>,
		);
	});

	test('accepts a locked state with its reason', () => {
		assertType(<Autocomplete items={ONE} disabled={isLocked} disabledTooltip={reason} />);
		assertType(<Autocomplete items={ONE} readOnly={isLocked} readOnlyTooltip={reason} />);
	});
});

describe('accepted rows and messages', () => {
	test('accepts a hint, alone and in a group', () => {
		assertType(
			<Autocomplete
				items={[
					{ type: 'hint', value: 'a', label: 'A', insertValue: 'a = ' },
					{
						type: 'group',
						value: 'g',
						label: 'G',
						items: [
							{
								type: 'hint',
								value: 'b',
								label: 'B',
								insertValue: 'b = ',
								searchMetadata: 'beta',
								prefix: <b />,
								testId: 'b',
							},
						],
					},
				]}
			/>,
		);
	});

	test('accepts a footer action and a load error', () => {
		assertType(
			<Autocomplete
				items={ONE}
				footerAction={{ label: 'All', prefix: <b />, onClick: () => undefined, testId: 'all' }}
				loadError={{ message: 'Failed', onRetry: () => undefined }}
			/>,
		);
		assertType(<Autocomplete items={ONE} footerAction={undefined} loadError={undefined} />);
	});
});

describe('rejected props', () => {
	test('rejects a load error with no message', () => {
		// @ts-expect-error - the line says what failed, so `message` is required
		assertType(<Autocomplete items={ONE} loadError={{ onRetry: () => undefined }} />);
	});

	test('rejects a footer action that does nothing', () => {
		// @ts-expect-error - `onClick` is what the action does
		assertType(<Autocomplete items={ONE} footerAction={{ label: 'All' }} />);
	});

	test('rejects a field with nothing to suggest', () => {
		assertType(
			// @ts-expect-error - `items` is what the field suggests, it cannot be left out
			<Autocomplete aria-label="Metric" />,
		);
	});

	test('rejects a null value', () => {
		// @ts-expect-error - `null` needs `nullable`, an empty field holds the empty string
		assertType(<Autocomplete items={ONE} value={null} />);
	});

	test('rejects nullable={false}', () => {
		// @ts-expect-error - `nullable` only takes `true`, leave it out instead of passing `false`
		assertType(<Autocomplete items={ONE} nullable={false} />);
	});

	test('rejects a getToken that returns the text of the token', () => {
		// @ts-expect-error - a token is `{ start, end }`, offsets in the text
		assertType(<Autocomplete items={ONE} getToken={(text) => text} />);
	});

	test('rejects className', () => {
		// @ts-expect-error - `className` is not a prop
		assertType(<Autocomplete items={ONE} className="x" />);
	});

	test('rejects style', () => {
		// @ts-expect-error - `style` is not a prop
		assertType(<Autocomplete items={ONE} style={{ color: 'red' }} />);
	});

	test('rejects render', () => {
		// @ts-expect-error - the component owns its markup
		assertType(<Autocomplete items={ONE} render={<input />} />);
	});

	test('rejects open', () => {
		// @ts-expect-error - the field owns its open state
		assertType(<Autocomplete items={ONE} open />);
	});

	test('rejects list', () => {
		// @ts-expect-error - the suggestions come from `items`, not from a `<datalist>`
		assertType(<Autocomplete items={ONE} list="metrics" />);
	});

	test('rejects type', () => {
		// @ts-expect-error - the field is always a text field
		assertType(<Autocomplete items={ONE} type="search" />);
	});

	test('rejects onSelect', () => {
		// @ts-expect-error - a pick is reported by `onChange` and `onAfterChange`
		assertType(<Autocomplete items={ONE} onSelect={() => undefined} />);
	});

	test('rejects the ARIA the component computes', () => {
		// @ts-expect-error - `aria-expanded` follows the list
		assertType(<Autocomplete items={ONE} aria-expanded />);
	});

	test('rejects data-testid', () => {
		// @ts-expect-error - `testId` is the prop
		assertType(<Autocomplete items={ONE} data-testid="metric" />);
	});

	test('rejects disabled without a reason', () => {
		// @ts-expect-error - `disabled` needs `disabledTooltip`
		assertType(<Autocomplete items={ONE} disabled />);
	});

	test('rejects readOnly without a reason', () => {
		// @ts-expect-error - `readOnly` needs `readOnlyTooltip`
		assertType(<Autocomplete items={ONE} readOnly />);
	});

	test('rejects a reason with nothing locked', () => {
		// @ts-expect-error - `disabledTooltip` only shows while `disabled`
		assertType(<Autocomplete items={ONE} disabledTooltip="No access" />);
	});
});

describe('rejected rows', () => {
	test('rejects a row without a type', () => {
		// @ts-expect-error - `type` tells the kinds apart
		assertType(<Autocomplete items={[{ value: 'a', label: 'A' }]} />);
	});

	test('rejects a hint without insertValue', () => {
		// @ts-expect-error - `insertValue` is the text a hint writes
		assertType(<Autocomplete items={[{ type: 'hint', value: 'a', label: 'A' }]} />);
	});

	test('rejects a group in a group', () => {
		assertType(
			<Autocomplete
				items={[
					{
						type: 'group',
						value: 'g',
						label: 'G',
						// @ts-expect-error - a group holds rows only
						items: [{ type: 'group', value: 'h', label: 'H', items: [] }],
					},
				]}
			/>,
		);
	});
});
