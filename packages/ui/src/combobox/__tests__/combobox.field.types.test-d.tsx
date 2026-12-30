/**
 * Type-level tests for the props of {@link ComboboxField}. Run by `vitest --typecheck` and by
 * `pnpm type-check`. See `field.types.test-d.tsx` for how the cases are written.
 */
import { createRef, type FocusEvent } from 'react';
import { assertType, describe, test } from 'vitest';
import { ComboboxField } from '../index.js';
import type { ComboboxFieldProps, ComboboxItemType } from '../types.js';

const SEPARATORS = [',', ' '] as const;
declare const isOn: boolean;
const ONE: ComboboxItemType[] = [{ type: 'item', value: 'a', label: 'A' }];
const triggerRef = createRef<HTMLElement>();
declare const maybeError: string | undefined;
declare const maybeDisabled: boolean | undefined;
declare const field: {
	value: string | undefined;
	onChange: (...event: unknown[]) => void;
	ref: (instance: HTMLElement | null) => void;
};
/**
 * What react-hook-form's `Controller` and `useController` hand over as `field`, written out by
 * hand because the library does not depend on react-hook-form.
 */
type ReactHookFormField<Value> = {
	onChange: (...event: any[]) => void;
	onBlur: () => void;
	value: Value;
	name: string;
	ref: (instance: any) => void;
	disabled?: boolean;
};
declare const rhfField: ReactHookFormField<string>;
declare const rhfMultipleField: ReactHookFormField<string[]>;
declare const rhfNullableField: ReactHookFormField<string | null>;
declare const rhfNullableMultipleField: ReactHookFormField<string[] | null>;
declare const isNullable: boolean;

describe('field props and combobox props together', () => {
	test('takes the label with the props of the combobox', () => {
		assertType(
			<ComboboxField
				label="Framework"
				description="The stack of the service"
				labelTooltip="Picked once"
				required
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				testId="framework"
				ref={triggerRef}
			/>,
		);
	});

	test('requires the label, the items, the placeholder and the search row', () => {
		// oxfmt-ignore
		// @ts-expect-error - a field exists to own its label
		assertType(<ComboboxField placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
		// oxfmt-ignore
		// @ts-expect-error - `items` is what the combobox lists
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} />);
		// oxfmt-ignore
		// @ts-expect-error - the trigger has to show something while nothing is selected
		assertType(<ComboboxField label="Framework" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
		// oxfmt-ignore
		// @ts-expect-error - the search row is always there, so `searchInputProps` cannot be left out
		assertType(<ComboboxField label="Framework" placeholder="Pick" items={ONE} />);
	});

	test('accepts the spread of a Controller field that the combobox accepts', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				{...field}
				error={maybeError}
			/>,
		);
	});

	test('accepts a react-hook-form field as the props it spreads', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				{...rhfField}
				error={maybeError}
			/>,
		);
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				{...rhfMultipleField}
				error={maybeError}
			/>,
		);
		// oxfmt-ignore
		// @ts-expect-error - a field that holds an array is a multiple combobox
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} {...rhfMultipleField} />);
	});

	test('exposes the props type', () => {
		assertType<ComboboxFieldProps>({
			label: 'Framework',
			placeholder: 'Pick',
			searchInputProps: { placeholder: 'Search' },
			items: ONE,
		});
	});
});

describe('variant', () => {
	test('accepts the variants of the combobox', () => {
		assertType(
			<ComboboxField
				label="Framework"
				variant="unstyled"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('rejects a variant that does not exist', () => {
		assertType(
			<ComboboxField
				label="Framework"
				// @ts-expect-error - the variants are `default` and `unstyled`
				variant="borderless"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});
});

describe('onBlur', () => {
	test('takes the blur event, or no parameter at all', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onBlur={(event: FocusEvent<HTMLElement>) => event.relatedTarget}
			/>,
		);
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onBlur={() => undefined}
			/>,
		);
		// oxfmt-ignore
		// @ts-expect-error - the event comes from the trigger or the popup, never from an input
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} onBlur={(event: FocusEvent<HTMLInputElement>) => event.currentTarget.value} />);
	});
});

describe('nullable', () => {
	test('a react-hook-form field whose value can be null is accepted, with nullable', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				{...rhfNullableField}
				error={maybeError}
			/>,
		);
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				multiple
				items={ONE}
				nullable
				{...rhfNullableMultipleField}
				error={maybeError}
			/>,
		);
	});

	test('a react-hook-form field whose value cannot be null is accepted too', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				{...rhfField}
			/>,
		);
	});

	test('takes null as the value and reports a string or null', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				value={null}
				onChange={(value: string | null) => value}
			/>,
		);
	});

	test('rejects a null value without nullable', () => {
		// oxfmt-ignore
		// @ts-expect-error - `null` needs `nullable`
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} {...rhfNullableField} />);
		// oxfmt-ignore
		// @ts-expect-error - `null` needs `nullable`, with multiple too
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} multiple items={ONE} {...rhfNullableMultipleField} />);
		// oxfmt-ignore
		// @ts-expect-error - `nullable` only takes `true`, leave it out instead of passing `false`
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} nullable={false} {...rhfNullableField} />);
		// oxfmt-ignore
		// @ts-expect-error - `nullable` only takes `true`, leave it out instead of passing `false`, with multiple too
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} multiple items={ONE} nullable={false} {...rhfNullableMultipleField} />);
	});

	test('rejects a nullable decided at run time', () => {
		// oxfmt-ignore
		// @ts-expect-error - `nullable` only takes `true`, a `boolean` is not accepted
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} nullable={isNullable} {...rhfNullableField} />);
		// oxfmt-ignore
		// @ts-expect-error - `nullable` only takes `true`, also without a `null` value
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} nullable={isNullable} {...rhfField} />);
	});

	test('keeps the shape that multiple decides', () => {
		// oxfmt-ignore
		// @ts-expect-error - a nullable array field is a multiple combobox
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} nullable {...rhfNullableMultipleField} />);
		// oxfmt-ignore
		// @ts-expect-error - a nullable single field is not a multiple combobox
		assertType(<ComboboxField label="Framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} multiple items={ONE} nullable {...rhfNullableField} />);
	});
});

describe('multiple still narrows value, onChange and maxDisplayedPills', () => {
	test('takes a string with a single combobox and an array with multiple', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				value="a"
				defaultValue="a"
				onChange={(value: string | undefined) => value}
			/>,
		);
		assertType(
			<ComboboxField
				label="Frameworks"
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
			<ComboboxField
				label="Framework"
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
			<ComboboxField
				label="Frameworks"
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
			<ComboboxField
				label="Framework"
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
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				maxDisplayedPills={2}
			/>,
		);
	});
});

describe('field rules', () => {
	test('status and message travel together', () => {
		assertType(
			<ComboboxField
				label="Framework"
				status="warning"
				message="Deprecated"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		// oxfmt-ignore
		// @ts-expect-error - a status with nothing to say belongs on the control itself
		assertType(<ComboboxField label="Framework" status="danger" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
		// oxfmt-ignore
		// @ts-expect-error - the message row is a validation state, it takes its color from one
		assertType(<ComboboxField label="Framework" message="Taken" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
	});

	test('error stands alone', () => {
		assertType(
			<ComboboxField
				label="Framework"
				error={maybeError}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		// oxfmt-ignore
		// @ts-expect-error - `error` already says `status="danger"` and the message
		assertType(<ComboboxField label="Framework" error="Taken" status="danger" message="Taken" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
	});

	test('htmlFor is not a prop, the shorthand wires the id', () => {
		// oxfmt-ignore
		// @ts-expect-error - the shorthand points the label at the trigger itself
		assertType(<ComboboxField label="Framework" htmlFor="framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
	});

	test('data-testid is spelled testId', () => {
		// oxfmt-ignore
		// @ts-expect-error - `data-testid` is written as the `testId` prop
		assertType(<ComboboxField label="Framework" data-testid="framework" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
	});

	test('a prop that does not exist is rejected', () => {
		// oxfmt-ignore
		// @ts-expect-error - the message always sits below the control
		assertType(<ComboboxField label="Framework" messagePlacement="top" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
	});

	test('className and style are not props of the combobox', () => {
		// oxfmt-ignore
		// @ts-expect-error - the size comes from `width` and `maxWidth`
		assertType(<ComboboxField label="Framework" className="styled" placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
	});
});

describe('combobox rules', () => {
	test('disabled travels with its tooltip', () => {
		assertType(
			<ComboboxField
				label="Framework"
				disabled
				disabledTooltip="Locked by the plan"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		// oxfmt-ignore
		// @ts-expect-error - a disabled control has to tell the user why it cannot be used
		assertType(<ComboboxField label="Framework" disabled placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
		assertType(
			<ComboboxField
				label="Framework"
				disabled={maybeDisabled}
				disabledTooltip={undefined}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});

	test('readOnly travels with its tooltip', () => {
		// oxfmt-ignore
		// @ts-expect-error - a read-only control has to tell the user why it cannot be changed
		assertType(<ComboboxField label="Framework" readOnly placeholder="Pick" searchInputProps={{ placeholder: 'Search' }} items={ONE} />);
	});

	test('takes the list messages of the combobox', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				loadError={{ message: 'Failed', onRetry: () => undefined }}
				incompleteContent="Search for more"
			/>,
		);
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				// @ts-expect-error - the text goes in `message`, next to `onRetry`
				loadError="Failed"
			/>,
		);
	});

	test('status and required belong to the field, not to the combobox', () => {
		assertType(
			<ComboboxField
				label="Framework"
				required={false}
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});
});

describe('createOnBlur and createSeparators', () => {
	test('are accepted with multiple and allowCreate', () => {
		assertType(
			<ComboboxField
				label="Tags"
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
			<ComboboxField
				label="Tags"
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
			<ComboboxField
				label="Tags"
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
			<ComboboxField
				label="Tags"
				allowCreate
				createOnBlur
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		assertType(
			<ComboboxField
				label="Tags"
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
			<ComboboxField
				label="Tags"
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
			<ComboboxField
				label="Tags"
				createOnBlur
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		assertType(
			// @ts-expect-error - `createOnBlur` creates values, so `allowCreate` has to be on
			<ComboboxField
				label="Tags"
				multiple
				createOnBlur
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
		assertType(
			// @ts-expect-error - `createSeparators` creates values, so `allowCreate` cannot be `false`
			<ComboboxField
				label="Tags"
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
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onAfterChange={(value: string | undefined) => value}
			/>,
		);
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				nullable
				onAfterChange={(value: string | null) => value}
			/>,
		);
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				multiple
				value={['a']}
				onAfterChange={(value: string[]) => value}
			/>,
		);
		assertType(
			<ComboboxField
				label="Framework"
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
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				onAfterChange={(value: string[]) => value}
			/>,
		);
		assertType(
			// @ts-expect-error - a multiple combobox reports an array
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				multiple
				onAfterChange={(value: string | undefined) => value}
			/>,
		);
		assertType(
			// @ts-expect-error - a nullable combobox reports `null` once cleared
			<ComboboxField
				label="Framework"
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
	test('is accepted with multiple', () => {
		assertType(
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				multiple
				allItem={{ value: '__all__', label: 'All' }}
			/>,
		);
	});

	test('is rejected without multiple', () => {
		assertType(
			// @ts-expect-error - a single combobox holds one value, so it has no row for all of them
			<ComboboxField
				label="Framework"
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
				allItem={{ value: '__all__', label: 'All' }}
			/>,
		);
	});
});

describe('allowOnly', () => {
	test('is accepted with multiple', () => {
		assertType(
			<ComboboxField
				label="Framework"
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
			<ComboboxField
				label="Framework"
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
			<ComboboxField
				label="Framework"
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
			<ComboboxField
				label="Framework"
				selectedFirst
				placeholder="Pick"
				searchInputProps={{ placeholder: 'Search' }}
				items={ONE}
			/>,
		);
	});
});
