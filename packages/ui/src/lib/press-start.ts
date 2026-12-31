let pressed: EventTarget | null = null;
let pressedWith = '';
let isPressing = false;
let pressEnd: ReturnType<typeof setTimeout> | undefined;

function startPress(): void {
	clearTimeout(pressEnd);
	isPressing = true;
}

function onPointerDown(event: PointerEvent): void {
	pressed = event.target;
	pressedWith = event.pointerType;
	startPress();
}

// A task later, so the click of the press and what its handlers do are still part of it.
function onPressEnd(): void {
	clearTimeout(pressEnd);
	pressEnd = setTimeout(() => {
		isPressing = false;
	});
}

// Installed when the module loads: the press that opens a popup starts before the popup is there to
// listen. Capture phase, so a handler that stops propagation cannot hide an event.
if (typeof document !== 'undefined') {
	const options = { capture: true, passive: true };

	document.addEventListener('pointerdown', onPointerDown, options);
	// A tap sends its mouse events after `pointerup`, and moves the focus on this one.
	document.addEventListener('mousedown', startPress, options);

	for (const type of ['pointerup', 'pointercancel', 'mouseup']) {
		// On the window, which hears a release outside the page.
		window.addEventListener(type, onPressEnd, options);
	}
}

/**
 * What the press under way began on, or `null` when there is none.
 *
 * @access private
 */
export function currentPressTarget(): EventTarget | null {
	return isPressing ? pressed : null;
}

/**
 * The `pointerType` of the last press, for the mouse events that follow it and do not carry one.
 *
 * @access private
 */
export function lastPointerType(): string {
	return pressedWith;
}

/**
 * Where the press behind `event` began. A drag, such as one that selects the text of a field, ends
 * in a click on whatever holds both of its ends, which says nothing about where it started.
 *
 * A click with no press behind it, from the keyboard or `element.click()`, has a `detail` of `0`
 * and began at its own target.
 *
 * @access private
 */
export function pressStart(event: Event | undefined): EventTarget | null | undefined {
	if (event?.type === 'click' && (event as MouseEvent).detail > 0 && pressed !== null) {
		return pressed;
	}

	return event?.target;
}
