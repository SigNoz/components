import { type ReactNode, useEffect, useState } from 'react';
import {
	COMBOBOX_LOADING_ANNOUNCEMENT,
	COMBOBOX_LOADING_ANNOUNCEMENT_DELAY,
} from '../constants.js';
import styles from '../combobox.module.scss';

/**
 * Tells a screen reader that a search is still running. Mounted while it runs, so the text is set
 * once per load, however many times the query changes meanwhile.
 *
 * The region is empty at first: a fast search says nothing, and a live region only announces text
 * that changes after it is on the page.
 *
 * @access private
 */
export function ComboboxLoadingStatus(): ReactNode {
	const [isSlow, setIsSlow] = useState(false);

	useEffect(() => {
		const timer = window.setTimeout(() => setIsSlow(true), COMBOBOX_LOADING_ANNOUNCEMENT_DELAY);

		return () => window.clearTimeout(timer);
	}, []);

	return (
		<output data-slot="combobox-loading-status" className={styles['combobox__visually-hidden']}>
			{isSlow ? COMBOBOX_LOADING_ANNOUNCEMENT : null}
		</output>
	);
}
