/**
 * Type-level tests for the props of {@link AutocompleteField}. Run by `vitest --typecheck` and by
 * `pnpm type-check`. See `field.types.test-d.tsx` for how the cases are written.
 */
import { createRef } from 'react';
import { assertType, describe, test } from 'vitest';
import { AutocompleteField } from '../index.js';
import type { AutocompleteFieldProps, AutocompleteItemType } from '../types.js';

const ONE: AutocompleteItemType[] = [{ type: 'item', value: 'a', label: 'A' }];
const ref = createRef<HTMLInputElement>();
declare const isNullable: boolean;
declare const reason: string | undefined;

describe('field props and autocomplete props together', () => {
	test('takes the label with the props of the autocomplete', () => {
		assertType(
			<AutocompleteField
				label="Metric"
				description="What the panel draws"
				labelTooltip="Picked once"
				required
				items={ONE}
				autoHighlight
				placeholder="Metric"
				testId="metric"
				data-section="query"
				ref={ref}
			/>,
		);
		assertType(
			<AutocompleteField label="Metric" status="warning" message="Seen last week" items={ONE} />,
		);
		assertType(
			<AutocompleteField
				label="Metric"
				items={ONE}
				disabled={isNullable}
				disabledTooltip={reason}
			/>,
		);
	});

	test('requires the label and the items', () => {
		// @ts-expect-error - a field exists to own its label
		assertType(<AutocompleteField items={ONE} />);
		// @ts-expect-error - `items` is what the field suggests, it cannot be left out
		assertType(<AutocompleteField label="Metric" />);
	});

	test('keeps the rules of the field and of the autocomplete', () => {
		// @ts-expect-error - `disabled` needs `disabledTooltip`
		assertType(<AutocompleteField label="Metric" items={ONE} disabled />);
		// @ts-expect-error - `className` is not a prop
		assertType(<AutocompleteField label="Metric" items={ONE} className="x" />);
		// @ts-expect-error - the field points its label at the control itself
		assertType(<AutocompleteField label="Metric" items={ONE} htmlFor="metric" />);
	});

	test('exposes the props type', () => {
		assertType<AutocompleteFieldProps>({ label: 'Metric', items: ONE });
	});
});

describe('nullable', () => {
	test('takes null and reports a string or null', () => {
		assertType(
			<AutocompleteField
				label="Metric"
				items={ONE}
				nullable
				value={null}
				onChange={(next) => assertType<string | null>(next)}
				onAfterChange={(next) => assertType<string | null>(next)}
			/>,
		);
	});

	test('rejects null without it', () => {
		// @ts-expect-error - `null` needs `nullable`
		assertType(<AutocompleteField label="Metric" items={ONE} value={null} />);
	});

	test('rejects a callback that cannot take the null it asks for', () => {
		assertType(
			// @ts-expect-error - with `nullable` an empty field reports `null`
			<AutocompleteField label="Metric" items={ONE} nullable onChange={(next: string) => next} />,
		);
	});

	test('rejects a nullable decided at run time', () => {
		// @ts-expect-error - `nullable` only takes `true`, a `boolean` is not accepted
		assertType(<AutocompleteField label="Metric" items={ONE} nullable={isNullable} />);
	});
});
