import { isVisible } from './utils.js';

const CANDIDATES =
	'a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [tabindex], [contenteditable]';

function isRadio(element: Element): element is HTMLInputElement {
	return element instanceof HTMLInputElement && element.type === 'radio' && element.name !== '';
}

// `Tab` stops at one radio of a group: the checked one, or the first.
function isRadioStop(radio: HTMLInputElement, elements: HTMLElement[]): boolean {
	const group = elements.filter(
		(other): other is HTMLInputElement =>
			isRadio(other) && other.name === radio.name && other.form === radio.form,
	);

	return radio === (group.find((other) => other.checked) ?? group[0]);
}

// Browsers may report `-1` for an editor or a player without a `tabindex`, and `Tab` stops at it.
function isImplicitStop(element: HTMLElement): boolean {
	return (
		!element.hasAttribute('tabindex') &&
		(element instanceof HTMLMediaElement ||
			(element.hasAttribute('contenteditable') && element.isContentEditable))
	);
}

/**
 * The elements `Tab` stops at in `root`, in the order of the document. The focus guards of a modal
 * are among them, since focusing one is how its focus trap goes around.
 *
 * @access private
 */
export function tabbableIn(root: ParentNode): HTMLElement[] {
	const elements = Array.from(root.querySelectorAll<HTMLElement>(CANDIDATES)).filter(
		(element) =>
			(element.tabIndex >= 0 || isImplicitStop(element)) &&
			!element.matches(':disabled, input[type="hidden"]') &&
			element.closest('[inert]') === null &&
			isVisible(element),
	);

	return elements.filter((element) => !isRadio(element) || isRadioStop(element, elements));
}
