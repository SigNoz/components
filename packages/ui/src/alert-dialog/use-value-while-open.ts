import { useState } from 'react';

/**
 * The value while the alert is open, and the last one it had open while it plays its exit, so the
 * panel does not change as it fades.
 *
 * @access private
 */
export function useValueWhileOpen<Value>(value: Value, isOpen: boolean): Value {
	const [last, setLast] = useState({ value });

	if (isOpen && !Object.is(last.value, value)) {
		setLast({ value });
	}

	return isOpen ? value : last.value;
}
