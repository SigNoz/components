let pressed: EventTarget | null = null;

function onPointerDown(event: PointerEvent): void {
	pressed = event.target;
}

// Installed when the module loads: the press that opens a popup starts before the popup is there to
// listen. Capture phase, so a handler that stops propagation cannot hide an event.
if (typeof document !== 'undefined') {
	document.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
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
