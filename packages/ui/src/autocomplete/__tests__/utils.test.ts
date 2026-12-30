import { describe, expect, it } from 'vitest';
import type { AutocompleteItemType } from '../types.js';
import {
	caretAfterRewrite,
	filterAutocompleteItems,
	hintInsertValue,
	replaceToken,
	selectedToken,
	tokenQuery,
} from '../utils.js';

describe('filterAutocompleteItems with hints', () => {
	const rows: AutocompleteItemType[] = [
		{ type: 'hint', value: 'status', label: 'Status', insertValue: 'status = ' },
		{
			type: 'group',
			value: 'more',
			label: 'More',
			items: [{ type: 'hint', value: 'env', label: 'Env', insertValue: 'env = ' }],
		},
		{ type: 'item', value: 'status = 200', label: '200' },
	];

	function shown(query: string | undefined): string[] {
		return filterAutocompleteItems(rows, query).map(({ value }) => value);
	}

	it.each([
		['an empty query', '', ['status', 'more', 'status = 200']],
		['the insertValue without its last space', 'status =', ['status', 'status = 200']],
		['the whole insertValue', 'status = ', ['status = 200']],
		['the insertValue in another case, after a space', ' Status = 2', ['status = 200']],
		['the insertValue of a hint in a group', 'env = ', []],
		['no query, for rows filtered elsewhere', undefined, ['status', 'more', 'status = 200']],
	])('shows the rows for %s', (_name, query, expected) => {
		expect(shown(query)).toEqual(expected);
	});

	it('finds the text of a hint, in a group too, and none for an item', () => {
		expect(hintInsertValue(rows, 'env')).toBe('env = ');
		expect(hintInsertValue(rows, 'status = 200')).toBeUndefined();
	});
});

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

describe('selectedToken', () => {
	const word = (text: string, caret: number) => {
		const start = text.lastIndexOf(' ', caret - 1) + 1;
		const end = text.indexOf(' ', caret);

		return { start, end: end === -1 ? text.length : end };
	};

	it.each([
		['the caret alone', 'one two', { start: 5, end: 5 }, { start: 4, end: 7 }],
		['a selection inside the token', 'one two', { start: 4, end: 6 }, { start: 4, end: 7 }],
		['a selection past the token', 'one two', { start: 1, end: 6 }, { start: 0, end: 6 }],
		['a caret past a shortened text', 'one', { start: 9, end: 12 }, { start: 0, end: 3 }],
	])('covers %s', (_name, text, selection, expected) => {
		expect(selectedToken(word, text, selection)).toEqual(expected);
	});

	it('leaves alone a token that does not hold the caret, and null', () => {
		const selection = { start: 5, end: 7 };

		expect(selectedToken(() => ({ start: 0, end: 3 }), 'one two', selection)).toEqual({
			start: 0,
			end: 3,
		});
		expect(selectedToken(() => null, 'one two', selection)).toBeNull();
	});
});

describe('selectedToken with a range outside the text', () => {
	it.each([
		['a start of -1, as from lastIndexOf', { start: -1, end: 3 }],
		['an end before the start', { start: 4, end: 2 }],
		['an end past the text', { start: 0, end: 7 }],
		['a start that is not a number', { start: Number.NaN, end: 3 }],
	])('is no token for %s', (_name, range) => {
		expect(selectedToken(() => range, 'abcdef', { start: 3, end: 3 })).toBeNull();
	});
});

describe('tokenQuery', () => {
	it('is the token up to the caret', () => {
		expect(tokenQuery('for $service', { start: 4, end: 12 }, 7)).toBe('$se');
		expect(tokenQuery('for', { start: 2, end: 2 }, 2)).toBe('');
	});
});

describe('replaceToken', () => {
	it.each([
		['replaces', 'for $ser now', { start: 4, end: 8 }, '$service', 'for $service now', 12],
		['inserts', '?a=&b', { start: 3, end: 3 }, '{{a}}', '?a={{a}}&b', 8],
		['appends', 'for ', { start: 4, end: 4 }, '$env', 'for $env', 8],
	])('%s, with the caret after the replacement', (_name, text, token, value, next, caret) => {
		expect(replaceToken(text, token, value)).toEqual({ text: next, caret });
	});
});
