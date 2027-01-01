import type { ReactElement, RefAttributes } from 'react';
import { createFieldShorthand } from '../../field/field-shorthand.js';
import type { ValidateFieldProps } from '../../field/types.js';
import { Autocomplete } from '../autocomplete.js';
import type { AutocompleteFieldProps, ValidateAutocompleteProps } from '../types.js';

type Checked<P, E, T extends P> = T &
	ValidateFieldProps<T> &
	ValidateAutocompleteProps<T> &
	// `T` is inferred from the call site, so `T extends P` alone never runs excess property checks.
	// Every key outside the props is pinned to `never` instead.
	Record<Exclude<keyof T, keyof P | keyof RefAttributes<E>>, never> &
	RefAttributes<E>;

const AutocompleteFieldImpl = createFieldShorthand<AutocompleteFieldProps, HTMLInputElement>(
	Autocomplete as never,
	{ displayName: 'AutocompleteField' },
);

/**
 * Renders an `Autocomplete` inside a `Field`, from one set of props. The DOM is the same as the
 * hand-written pair.
 *
 * The field takes `label`, `labelIcon`, `labelTooltip`, `description`, `error`, `status`,
 * `message` and `required`. It names and describes the `<input>`, tints the frame for a `status`,
 * and sets `aria-required` for `required` and `aria-invalid` for `danger`. Every other prop goes to
 * the autocomplete, and the ref is the `<input>`.
 *
 * Visual values are the `--field-*`, `--input-*` and `--autocomplete-*` custom properties, defaults
 * in the `css-tokens` regions of [../../field/index.ts](../../field/index.ts),
 * [../../input/index.ts](../../input/index.ts) and [../index.ts](../index.ts).
 *
 * ### Accessible name
 *
 * The field's label names the `<input>` and the list. A click on the label focuses the `<input>` and
 * does not open the list. An `aria-label` or `aria-labelledby` on the autocomplete replaces the
 * label as the name.
 *
 * ### Asserting on it
 *
 * `testId` is the autocomplete's own: `Autocomplete` puts it on the frame, and the `<input>` is
 * `${testId}-field`. The field parts take it as their prefix, and the field root gets none.
 *
 * | `data-slot` | `data-testid` |
 * |---|---|
 * | `field-label` | `${testId}-label` |
 * | `field-label-tooltip` | `${testId}-label-tooltip` |
 * | `field-description` | `${testId}-description` |
 * | `field-message` | `${testId}-message` |
 *
 * The data attributes are those of `Field` and `Autocomplete`. Use them, never the hashed class
 * names.
 *
 * @example
 * ```tsx
 * <AutocompleteField
 *   label="Team"
 *   required
 *   description="Who gets paged."
 *   items={teams}
 *   error={errors.team?.message}
 *   value={team}
 *   onChange={setTeam}
 * />
 * ```
 *
 * @example
 * ```tsx
 * // react-hook-form: spread the Controller's field; a zod `.nullable()` field adds `nullable`
 * <Controller
 *   control={control}
 *   name="team"
 *   render={({ field, fieldState }) => (
 *     <AutocompleteField
 *       label="Team"
 *       items={teams}
 *       {...field}
 *       error={fieldState.error?.message}
 *     />
 *   )}
 * />
 * ```
 */
export const AutocompleteField = AutocompleteFieldImpl as <T extends AutocompleteFieldProps>(
	props: Checked<AutocompleteFieldProps, HTMLInputElement, T>,
) => ReactElement;
