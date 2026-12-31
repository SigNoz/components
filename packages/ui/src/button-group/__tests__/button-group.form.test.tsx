import { screen, waitFor } from '@testing-library/react';
import type { FormEvent, ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { ButtonGroup } from '../button-group.js';
import type { ButtonGroupItemType } from '../types.js';
import { BASE, ITEMS, noop, renderInFrame, TOKENS } from './button-group.test-utils.js';

/**
 * Real presses through the browser, since what a press does to a form, and where it leaves the
 * focus, is the browser's own behavior.
 */

/** Wide enough for every member, or only for the ellipsis. */
const LAYOUTS = [
	{ layout: 'visible', size: 600 },
	{ layout: 'collapsed', size: 80 },
] as const;

const PRESSES = ['pointer', 'keyboard'] as const;

const CASES = LAYOUTS.flatMap((entry) => PRESSES.map((press) => ({ ...entry, press })));

function group(item: ButtonGroupItemType): ReactElement {
	return <ButtonGroup {...BASE} testId="group" items={[...ITEMS, item]} />;
}

function formAction(extra: Partial<ButtonGroupItemType>): ButtonGroupItemType {
	return { value: 'save', label: 'Save', onClick: noop, ...extra } as ButtonGroupItemType;
}

/** Records each submit with its button, and keeps the page where it is. */
function spyOnSubmit(): {
	onSubmit: (event: FormEvent<HTMLFormElement>) => void;
	submitters: Array<HTMLElement | null>;
} {
	const submitters: Array<HTMLElement | null> = [];

	return {
		submitters,
		onSubmit: (event) => {
			event.preventDefault();
			submitters.push((event.nativeEvent as SubmitEvent).submitter);
		},
	};
}

async function press(element: HTMLElement, how: (typeof PRESSES)[number]): Promise<void> {
	if (how === 'pointer') {
		// `force`, or the browser driver waits for an `aria-disabled` member to become enabled.
		await userEvent.click(element, { force: true });
		return;
	}

	element.focus();
	await userEvent.keyboard('{Enter}');
}

/** Presses the member, from the overflow menu once it collapsed. */
async function pressItem(
	layout: (typeof LAYOUTS)[number]['layout'],
	how: (typeof PRESSES)[number],
): Promise<void> {
	if (layout === 'visible') {
		expect(screen.queryByTestId('group-overflow')).not.toBeInTheDocument();
		await press(screen.getByRole('button', { name: 'Save' }), how);
		return;
	}

	await press(await screen.findByTestId('group-overflow'), how);
	await press(await screen.findByRole('menuitem', { name: 'Save' }), how);
}

async function expectMenuClosed(): Promise<void> {
	await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
}

describe.each(CASES)(
	'ButtonGroup form action, $layout, by $press',
	({ layout, size, press: how }) => {
		const frame = { size, style: TOKENS };

		it('submits the form around it, and runs onClick once', async () => {
			const onClick = vi.fn();
			const { onSubmit, submitters } = spyOnSubmit();

			renderInFrame(
				<form onSubmit={onSubmit}>
					{group(formAction({ type: 'submit', name: 'intent', onClick }))}
				</form>,
				frame,
			);
			await pressItem(layout, how);
			await expectMenuClosed();

			expect(onClick).toHaveBeenCalledOnce();
			expect(submitters).toHaveLength(1);
			expect(submitters[0]).toHaveAttribute('name', 'intent');
			// The focus stays on what the user pressed, or goes back to the trigger of the closed menu.
			expect(
				layout === 'visible'
					? screen.getByRole('button', { name: 'Save' })
					: screen.getByTestId('group-overflow'),
			).toHaveFocus();
		});

		it('resets the form around it, and runs onClick once', async () => {
			const onClick = vi.fn();
			const onReset = vi.fn();
			const { onSubmit, submitters } = spyOnSubmit();

			renderInFrame(
				<form onSubmit={onSubmit} onReset={onReset}>
					<input aria-label="Name" defaultValue="initial" />
					{group(formAction({ type: 'reset', onClick }))}
				</form>,
				frame,
			);
			const input = screen.getByRole('textbox', { name: 'Name' });
			await userEvent.fill(input, 'edited');
			await pressItem(layout, how);
			await expectMenuClosed();

			expect(onClick).toHaveBeenCalledOnce();
			expect(onReset).toHaveBeenCalledOnce();
			expect(input).toHaveValue('initial');
			expect(submitters).toHaveLength(0);
		});

		it('submits the form it names with `form`, and not the one around it', async () => {
			const named = spyOnSubmit();
			const around = spyOnSubmit();

			renderInFrame(
				<>
					<form id="filters" onSubmit={named.onSubmit} />
					<form onSubmit={around.onSubmit}>
						{group(formAction({ type: 'submit', form: 'filters' }))}
					</form>
				</>,
				frame,
			);
			await pressItem(layout, how);

			expect(named.submitters).toHaveLength(1);
			expect(around.submitters).toHaveLength(0);
		});

		it.each(['submit', 'reset'] as const)(
			'leaves the form alone when onClick prevents the %s',
			async (type) => {
				const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
				const onReset = vi.fn();
				const { onSubmit, submitters } = spyOnSubmit();

				renderInFrame(
					<form onSubmit={onSubmit} onReset={onReset}>
						{group(formAction({ type, onClick }))}
					</form>,
					frame,
				);
				await pressItem(layout, how);
				await expectMenuClosed();

				expect(onClick).toHaveBeenCalledOnce();
				expect(submitters).toHaveLength(0);
				expect(onReset).not.toHaveBeenCalled();
			},
		);

		it.each([
			['disabled', { disabled: true, disabledTooltip: 'Nothing to save' }],
			['loading', { loading: true, loadingTooltip: 'Saving' }],
		] as const)('does nothing while it is %s', async (_state, blocked) => {
			const onClick = vi.fn();
			const { onSubmit, submitters } = spyOnSubmit();

			renderInFrame(
				<form onSubmit={onSubmit}>
					{group(formAction({ type: 'submit', onClick, ...blocked }))}
				</form>,
				frame,
			);
			await pressItem(layout, how);

			expect(onClick).not.toHaveBeenCalled();
			expect(submitters).toHaveLength(0);
		});

		it('leaves the focus on the field that fails native validation', async () => {
			const onInvalid = vi.fn();
			const onBlur = vi.fn();
			const { onSubmit, submitters } = spyOnSubmit();

			renderInFrame(
				<form onSubmit={onSubmit}>
					<input aria-label="Name" required onInvalid={onInvalid} onBlur={onBlur} />
					{group(formAction({ type: 'submit' }))}
				</form>,
				frame,
			);
			await pressItem(layout, how);
			await expectMenuClosed();

			expect(onInvalid).toHaveBeenCalledOnce();
			expect(submitters).toHaveLength(0);
			// The browser takes its message down as soon as the field loses the focus.
			expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
			expect(onBlur).not.toHaveBeenCalled();
		});
	},
);
