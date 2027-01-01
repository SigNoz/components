/**
 * Type-level tests for the props of {@link Combobox}. Run by `vitest --typecheck` and by
 * `pnpm type-check`. See `dropdown.types.test-d.tsx` for how the cases are written.
 */
import { createRef, type FocusEvent } from 'react';
import { assertType, describe, test } from 'vitest';
import { Combobox } from '../combobox.js';
import type {
	ComboboxGroupItemType,
	ComboboxHintItemType,
	ComboboxItemType,
	ComboboxOptionItemType,
} from '../types.js';

const SEPARATORS = [',', ' '] as const;
declare const isOn: boolean;
const ONE: ComboboxItemType[] = [{ type: 'item', value: 'a', label: 'A' }];
const ref = createRef<HTMLElement>();
declare const isNullable: boolean;

describe('root props', () => {
	test('accepts items and the two placeholders, plus a ref', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				ref={ref}
			/>,
		);
	});

	test('accepts a load error, with or without a retry, and an incomplete line', () => {
		const props = {
			placeholder: 'Pick',
			searchInputProps: { placeholder: 'Search' },
			items: ONE,
		};

		assertType(<Combobox {...props} loadError={{ message: 'Failed', onRetry: () => undefined }} />);
		assertType(<Combobox {...props} multiple loadError={{ message: <b>Failed</b> }} />);
		assertType(<Combobox {...props} loadError={undefined} incompleteContent="Search for more" />);
	});

	test('rejects a load error that is only text', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - the text goes in `message`, next to `onRetry`
				loadError="Failed"
			/>,
		);
	});

	test('rejects a retry with no message', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - a retry button alone does not say what went wrong
				loadError={{ onRetry: () => undefined }}
			/>,
		);
	});

	test('rejects a combobox with nothing in it', () => {
		assertType(
			// @ts-expect-error - `items` is what the combobox lists, it cannot be left out
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				aria-label="Framework"
			/>,
		);
	});

	test('rejects a combobox with no placeholder', () => {
		assertType(
			// @ts-expect-error - the trigger has to show something while nothing is selected
			<Combobox searchInputProps={{ placeholder: 'Search' }} items={ONE} />,
		);
	});

	test('rejects a combobox with no search row props', () => {
		assertType(
			// @ts-expect-error - the search row is always there, so `searchInputProps` cannot be left out
			<Combobox placeholder="Pick" items={ONE} />,
		);
	});

	test('rejects a search row with no placeholder', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				items={ONE}
				// @ts-expect-error - the search row has to tell the user what it searches
				searchInputProps={{ filter: false }}
			/>,
		);
	});

	test('rejects className and style, the size comes from width and maxWidth', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - `className` is not a prop
				className="x"
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - `style` is not a prop
				style={{}}
			/>,
		);
	});

	test('rejects a raw data-testid', () => {
		assertType(
			// @ts-expect-error - the prop is called `testId`
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				data-testid="c"
			/>,
		);
	});

	test('rejects the props ComboboxSimple had', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - `groups` is now a `group` row in `items`
				groups={[]}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - `withPortal` is now `container`
				withPortal={false}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - `inputPlaceholder` is now `searchInputProps.placeholder`
				inputPlaceholder="Search"
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - a story or a test holds it open with `ForceOpenProvider`
				open
			/>,
		);
	});

	test('accepts width, maxWidth and the popup sizes as a number or a string', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				width={240}
				maxWidth="100%"
				contentMaxWidth={280}
				contentMaxHeight="10rem"
			/>,
		);
	});
});

describe('variant', () => {
	test('accepts both variants, single and multiple', () => {
		assertType(
			<Combobox
				variant="unstyled"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		assertType(
			<Combobox
				multiple
				variant="default"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('rejects a variant that does not exist', () => {
		assertType(
			<Combobox
				// @ts-expect-error - the variants are `default` and `unstyled`
				variant="borderless"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});
});

describe('value', () => {
	test('takes a string, and reports a string or undefined', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				value="a"
				onChange={(value: string | undefined) => value}
				displayValue={(item) => item?.label}
			/>,
		);
	});

	test('takes a string array with multiple, and reports one', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				value={['a']}
				defaultValue={['a']}
				onChange={(value: string[]) => value}
				maxDisplayedPills={2}
				checkboxPosition="start"
			/>,
		);
	});

	test('rejects an array without multiple', () => {
		assertType(
			// @ts-expect-error - a single combobox holds one value
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				value={['a']}
			/>,
		);
	});

	test('rejects a string with multiple', () => {
		assertType(
			// @ts-expect-error - a multiple combobox holds an array
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				value="a"
			/>,
		);
	});

	test('rejects checkboxPosition without multiple', () => {
		assertType(
			// @ts-expect-error - only the rows of a multiple combobox carry a checkbox
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				checkboxPosition="start"
			/>,
		);
	});

	test('rejects maxDisplayedPills without multiple', () => {
		assertType(
			// @ts-expect-error - only a multiple combobox shows chips
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				maxDisplayedPills={2}
			/>,
		);
	});

	test('rejects displayValue with multiple', () => {
		assertType(
			// @ts-expect-error - a multiple combobox shows chips, not one value
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				displayValue={() => 'x'}
			/>,
		);
	});
});

describe('nullable', () => {
	test('takes null or undefined as the value, and reports a string or null', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				value={null}
				onChange={(value: string | null) => value}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				value={undefined}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable={true}
				value="a"
			/>,
		);
	});

	test('takes null with multiple, and still reports an array', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				nullable
				value={null}
				onChange={(value: string[]) => value}
			/>,
		);
	});

	test('rejects a nullable decided at run time', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - `nullable` only takes `true`, a `boolean` is not accepted
				nullable={isNullable}
				value={null}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				// @ts-expect-error - `nullable` only takes `true`, with multiple too
				nullable={isNullable}
				value={null}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - `nullable` only takes `true`, also without a `null` value
				nullable={isNullable}
				value="a"
			/>,
		);
	});

	test('rejects null without nullable', () => {
		assertType(
			// @ts-expect-error - `null` needs `nullable`
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				value={null}
			/>,
		);
		assertType(
			// @ts-expect-error - `null` needs `nullable`, with multiple too
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				value={null}
			/>,
		);
	});

	test('rejects null when nullable is false or undefined', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - `nullable` only takes `true`, leave it out instead of passing `false`
				nullable={false}
				value={null}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				// @ts-expect-error - `nullable` only takes `true`, leave it out instead of passing `false`, with multiple too
				nullable={false}
				value={null}
			/>,
		);
		assertType(
			// @ts-expect-error - `nullable={undefined}` is the same as leaving it out
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable={undefined}
				value={null}
			/>,
		);
	});

	test('keeps the shape that multiple decides', () => {
		assertType(
			// @ts-expect-error - a nullable single combobox holds one value
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				value={['a']}
			/>,
		);
		assertType(
			// @ts-expect-error - a nullable multiple combobox holds an array
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				nullable
				value="a"
			/>,
		);
	});

	test('a nullable combobox reports null, so its onChange has to take it', () => {
		assertType(
			// @ts-expect-error - a `(value: string | undefined) => void` does not take `null`
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				onChange={(value: string | undefined) => value}
			/>,
		);
	});
});

describe('onBlur', () => {
	test('takes a handler of the blur event, or one with no parameters', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onBlur={(event: FocusEvent<HTMLElement>) => event.relatedTarget}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onBlur={() => undefined}
			/>,
		);
		assertType(
			<Combobox
				multiple
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onBlur={() => undefined}
			/>,
		);
	});
});

describe('name', () => {
	test('takes a name, with one value or several', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				name="framework"
			/>,
		);
		assertType(
			<Combobox
				multiple
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				name="frameworks"
			/>,
		);
	});
});

describe('disabled and readOnly', () => {
	test('rejects a disabled combobox with no reason', () => {
		assertType(
			// @ts-expect-error - a disabled combobox has to tell the user why
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				disabled
			/>,
		);
	});

	test('rejects a disabled reason with no disabled', () => {
		assertType(
			// @ts-expect-error - `disabledTooltip` only renders while `disabled` is set
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				disabledTooltip="Why"
			/>,
		);
	});

	test('rejects a readOnly combobox with no reason', () => {
		assertType(
			// @ts-expect-error - a read-only combobox has to tell the user why
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				readOnly
			/>,
		);
	});

	test('rejects a readOnly reason with no readOnly', () => {
		assertType(
			// @ts-expect-error - `readOnlyTooltip` only renders while `readOnly` is set
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				readOnlyTooltip="Why"
			/>,
		);
	});

	test('accepts each with its reason, or with an explicit undefined', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				disabled
				disabledTooltip="No access"
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				readOnly
				readOnlyTooltip={undefined}
			/>,
		);
	});
});

describe('rows', () => {
	test('accepts every kind', () => {
		const items: ComboboxItemType[] = [
			{ type: 'item', value: 'a', label: 'A', displayValue: 'a', searchMetadata: 'x' },
			{ type: 'hint', value: 'status', label: 'status:', insertValue: 'status:' },
			{ type: 'separator', value: 'sep' },
			{
				type: 'group',
				value: 'g',
				label: 'Group',
				items: [{ type: 'item', value: 'b', label: 'B', prefix: <span />, suffix: <span /> }],
			},
		];

		assertType(
			<Combobox placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={items} />,
		);
	});

	test('rejects a row with no type', () => {
		// @ts-expect-error - every row carries `type`
		const row: ComboboxItemType = { value: 'a', label: 'A' };

		assertType(row);
	});

	test('rejects a disabled row with no reason', () => {
		// @ts-expect-error - a disabled row has to tell the user why
		const row: ComboboxOptionItemType = { type: 'item', value: 'a', label: 'A', disabled: true };

		assertType(row);
	});

	test('rejects a removeDisabled row with no reason', () => {
		// @ts-expect-error - a row that cannot be removed has to tell the user why
		const row: ComboboxOptionItemType = {
			type: 'item',
			value: 'a',
			label: 'A',
			removeDisabled: true,
		};

		assertType(row);
	});

	test('rejects a removal reason with no removeDisabled', () => {
		// @ts-expect-error - `removeDisabledTooltip` only renders while `removeDisabled` is set
		const row: ComboboxOptionItemType = {
			type: 'item',
			value: 'a',
			label: 'A',
			removeDisabledTooltip: 'Why',
		};

		assertType(row);
	});

	test('accepts adding and removing locked apart on one row', () => {
		const row: ComboboxOptionItemType = {
			type: 'item',
			value: 'a',
			label: 'A',
			disabled: true,
			disabledTooltip: 'Cannot attach',
			removeDisabled: false,
			removeDisabledTooltip: undefined,
		};

		assertType(row);
	});

	test('rejects a hint with no insertValue', () => {
		// @ts-expect-error - a hint writes `insertValue` into the search row
		const row: ComboboxHintItemType = { type: 'hint', value: 's', label: 'status:' };

		assertType(row);
	});

	test('rejects a group in a group', () => {
		const group: ComboboxGroupItemType = {
			type: 'group',
			value: 'outer',
			label: 'Outer',
			items: [
				// @ts-expect-error - a group is a heading, not a nesting level
				{ type: 'group', value: 'inner', label: 'Inner', items: [] },
			],
		};

		assertType(group);
	});
});

describe('createOnBlur and createSeparators', () => {
	test('are accepted with multiple and allowCreate', () => {
		assertType(
			<Combobox
				multiple
				allowCreate
				createOnBlur
				createSeparators={[',', ' ']}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		assertType(
			<Combobox
				multiple
				allowCreate={(query) => `Add ${query}`}
				createOnBlur={isOn}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('accept an allowCreate decided at run time and a readonly list', () => {
		assertType(
			<Combobox
				multiple
				allowCreate={isOn}
				createOnBlur
				createSeparators={SEPARATORS}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('createOnBlur is accepted without multiple', () => {
		assertType(
			<Combobox
				allowCreate
				createOnBlur
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		assertType(
			<Combobox
				allowCreate={isOn}
				createOnBlur
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('createSeparators is rejected without multiple', () => {
		assertType(
			// @ts-expect-error - a single combobox has no list to add `createSeparators` parts to
			<Combobox
				allowCreate
				createSeparators={[',']}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('are rejected without allowCreate', () => {
		assertType(
			// @ts-expect-error - a single `createOnBlur` creates a value, so `allowCreate` has to be on
			<Combobox
				createOnBlur
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		assertType(
			// @ts-expect-error - `createOnBlur` creates values, so `allowCreate` has to be on
			<Combobox
				multiple
				createOnBlur
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		assertType(
			// @ts-expect-error - `createSeparators` creates values, so `allowCreate` cannot be `false`
			<Combobox
				multiple
				allowCreate={false}
				createSeparators={[',']}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});
});

describe('onAfterChange', () => {
	test('takes the value onChange takes, in each shape', () => {
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onAfterChange={(value: string | undefined) => value}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				onAfterChange={(value: string | null) => value}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				multiple
				value={['a']}
				onAfterChange={(value: string[]) => value}
			/>,
		);
		assertType(
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				multiple
				nullable
				value={null}
				onAfterChange={(value: string[]) => value}
			/>,
		);
	});

	test('rejects the shape of another mode', () => {
		assertType(
			// @ts-expect-error - a single combobox reports one value
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onAfterChange={(value: string[]) => value}
			/>,
		);
		assertType(
			// @ts-expect-error - a multiple combobox reports an array
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				multiple
				onAfterChange={(value: string | undefined) => value}
			/>,
		);
		assertType(
			// @ts-expect-error - a nullable combobox reports `null` once cleared
			<Combobox
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				onAfterChange={(value: string | undefined) => value}
			/>,
		);
	});
});

describe('allItem', () => {
	test('is accepted with multiple, nullable or not', () => {
		assertType(
			<Combobox
				multiple
				allItem={{ value: '__all__', label: <b>All</b>, displayValue: 'All', testId: 'all' }}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				value={['__all__']}
			/>,
		);
		assertType(
			<Combobox
				multiple
				nullable
				allItem={{ value: '__all__', label: 'All' }}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				value={null}
			/>,
		);
	});

	test('is rejected without multiple', () => {
		assertType(
			// @ts-expect-error - a single combobox holds one value, so it has no row for all of them
			<Combobox
				allItem={{ value: '__all__', label: 'All' }}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('rejects a row with no value', () => {
		assertType(
			<Combobox
				multiple
				// @ts-expect-error - `value` is what `onChange` reports while the row is on
				allItem={{ label: 'All' }}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});
});

describe('allowOnly', () => {
	test('is accepted with multiple', () => {
		assertType(
			<Combobox
				multiple
				allowOnly
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('is rejected without multiple', () => {
		assertType(
			// @ts-expect-error - a single combobox always holds one row alone
			<Combobox
				allowOnly
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});
});

describe('selectedFirst', () => {
	test('is accepted with multiple', () => {
		assertType(
			<Combobox
				multiple
				selectedFirst
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('is rejected without multiple', () => {
		assertType(
			// @ts-expect-error - a single combobox opens on its one selected row
			<Combobox
				selectedFirst
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});
});
