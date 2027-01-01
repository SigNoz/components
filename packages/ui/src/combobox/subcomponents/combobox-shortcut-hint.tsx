import type { ReactNode } from 'react';
import { Kbd } from '../../kbd/kbd.js';
import { partTestId } from '../../lib/utils.js';
import { COMBOBOX_ONLY_HINT } from '../constants.js';
import styles from '../combobox.module.scss';

/**
 * The line pinned under the list that says what `Alt` does with `allowOnly`. Outside the listbox:
 * it is not a row, and it describes the search input.
 *
 * @access private
 */
export function ComboboxShortcutHint({
	id,
	comboboxTestId,
}: {
	id: string;
	comboboxTestId: string | undefined;
}): ReactNode {
	return (
		// eslint-disable-next-line jsx-a11y/no-static-element-interactions -- the handler only keeps the focus where it is
		<div
			id={id}
			data-slot="combobox-shortcut-hint"
			data-testid={partTestId(comboboxTestId, 'shortcut-hint')}
			className={styles['combobox__shortcut-hint']}
			// A press on the text would move the focus out of the search input, and the arrow keys with it.
			onMouseDown={(event) => event.preventDefault()}
		>
			<Kbd value="Alt" /> {COMBOBOX_ONLY_HINT}
		</div>
	);
}
