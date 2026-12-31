import { type RefObject, useMemo } from 'react';
import { useControlledValue } from './use-controlled-value.js';

function toValues(value: string | readonly string[]): string[] {
	return typeof value === 'string' ? [value] : [...value];
}

const NO_VALUES: string[] = [];

/**
 * A selection in the shape its mode reports: the list with `multiple`, its first value otherwise,
 * or the empty value of the mode when there is none.
 *
 * @access private
 */
export function toReportedValue(
	values: string[],
	{ multiple, nullable }: { multiple: boolean; nullable: boolean },
): string[] | string | null | undefined {
	return multiple ? values : (values[0] ?? (nullable ? null : undefined));
}

/**
 * @access private
 */
export type UseSelectionValueOptions = {
	/**
	 * The component name the warning of a `value` that arrives late starts with.
	 */
	component: string;
	multiple: boolean;
	/**
	 * Decides what a single selection reports once it is emptied: `null`, or `undefined` without it.
	 */
	nullable: boolean;
	value: string | readonly string[] | null | undefined;
	defaultValue: string | readonly string[] | undefined;
	onChange:
		| ((value: string[]) => void)
		| ((value: string) => void)
		| ((value: string | null) => void)
		| ((value: string | undefined) => void)
		| undefined;
	/**
	 * An element inside the field's form, whose reset restores an uncontrolled selection.
	 */
	formResetRef?: RefObject<Element | null>;
};

/**
 * The selection of a field that picks one value or several, as a list in both modes, controlled or
 * not, and `commit`, which reports a change in the shape of the mode, see `toReportedValue`.
 *
 * `heldValues` may hold an `''` that no row has. `useRowValues` turns it into the selection.
 *
 * @access private
 */
export function useSelectionValue({
	component,
	multiple,
	nullable,
	value,
	defaultValue,
	onChange,
	formResetRef,
}: UseSelectionValueOptions): {
	heldValues: string[];
	commit: (next: string[]) => void;
} {
	const written = useMemo(
		() => (value === undefined || value === null ? value : toValues(value)),
		[value],
	);
	const [heldValues, setHeldValues] = useControlledValue<string[]>({
		component,
		value: written,
		defaultValue: defaultValue === undefined ? undefined : toValues(defaultValue),
		empty: NO_VALUES,
		formResetRef,
	});

	function commit(next: string[]): void {
		setHeldValues(next);
		(onChange as ((value: unknown) => void) | undefined)?.(
			toReportedValue(next, { multiple, nullable }),
		);
	}

	return { heldValues, commit };
}

/**
 * The selection out of `heldValues`: without a row that holds `''`, `''` is no selection.
 *
 * Dropped here and not from the held value, so an `''` whose row arrives late is still there to
 * show.
 *
 * @access private
 */
export function toRowValues(heldValues: string[], hasEmptyRow: boolean): string[] {
	return hasEmptyRow || !heldValues.includes('')
		? heldValues
		: heldValues.filter((entry) => entry !== '');
}

/**
 * `toRowValues` for a render. A hook, since the compiler takes only its result as one nobody
 * changes, which a hand-written memo that depends on it needs.
 *
 * @access private
 */
export function useRowValues(heldValues: string[], hasEmptyRow: boolean): string[] {
	return toRowValues(heldValues, hasEmptyRow);
}
