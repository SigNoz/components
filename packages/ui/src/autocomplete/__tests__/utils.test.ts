import { describe, expect, it } from 'vitest';
import { caretAfterRewrite } from '../utils.js';

describe('caretAfterRewrite', () => {
	it.each([
		['a refused letter', 'htXtp', 'http', 3, 'insertText', 2],
		['a refused Backspace', 'htp', 'http', 1, 'deleteContentBackward', 2],
		['a refused Delete', 'htp', 'http', 2, 'deleteContentForward', 2],
		['a rewrite of the same length', 'http', 'HTTP', 2, 'insertText', 2],
		['a text replaced by a shorter one', 'http', '', 0, 'insertFromPaste', 0],
	])('places the caret after %s', (_name, typed, shown, caret, inputType, expected) => {
		expect(caretAfterRewrite({ typed, shown, caret, inputType })).toBe(expected);
	});
});
