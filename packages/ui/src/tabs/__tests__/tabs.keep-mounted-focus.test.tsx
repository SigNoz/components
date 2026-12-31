import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement, type ReactNode, useState } from 'react';
import { createPortal } from 'react-dom';
import { describe, expect, it } from 'vitest';
import { Tabs } from '../tabs.js';

/**
 * A bar whose first panel is `first(goNext)`, with a second and a third tab after it.
 */
function Wizard({
	first,
	second = 'Second content',
	keepMounted = true,
	redirectTo,
}: {
	first: (goNext: () => void, active: string) => ReactNode;
	second?: ReactNode;
	keepMounted?: boolean;
	redirectTo?: string;
}): ReactElement {
	const [active, setActive] = useState('first');

	return (
		<Tabs
			variant="primary"
			orientation="horizontal"
			alignment="start"
			value={active}
			onChange={(key) => setActive(redirectTo ?? key)}
			items={[
				{
					key: 'first',
					label: 'First',
					keepMounted,
					children: first(() => setActive('second'), active),
				},
				{ key: 'second', label: 'Second', children: second },
				{ key: 'third', label: 'Third', children: 'Third content' },
			]}
		/>
	);
}

function NextButton({ onClick }: { onClick: () => void }): ReactElement {
	return (
		<button type="button" onClick={onClick}>
			Next
		</button>
	);
}

/** Past the frame in which the browser drops focus from an element that got hidden. */
async function settleFocus(): Promise<void> {
	await waitFor(() =>
		expect(screen.getByRole('tab', { name: 'First' })).toHaveAttribute('aria-selected', 'false'),
	);
	await new Promise((resolve) => {
		requestAnimationFrame(() => requestAnimationFrame(resolve));
	});
}

describe('Tabs keepMounted focus', () => {
	it('moves focus to the newly active tab when the panel hides around the focused button', async () => {
		const user = userEvent.setup();
		render(<Wizard first={(goNext) => <NextButton onClick={goNext} />} />);

		await user.tab();
		await user.tab();
		await user.tab();
		expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();

		await user.keyboard('{Enter}');
		await settleFocus();
		expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus();

		await user.tab();
		expect(screen.getByRole('tabpanel', { name: 'Second' })).toHaveFocus();
	});

	it('moves focus when the same update removes the focused button', async () => {
		const user = userEvent.setup();
		render(
			<Wizard first={(goNext, active) => active === 'first' && <NextButton onClick={goNext} />} />,
		);

		screen.getByRole('button', { name: 'Next' }).focus();
		await user.keyboard('{Enter}');
		await settleFocus();

		expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus();
	});

	it('leaves the focus alone when the focused button was removed before the tab changed', async () => {
		function Notice(): ReactElement {
			const [open, setOpen] = useState(true);

			return (
				<>
					{open && (
						<button type="button" onClick={() => setOpen(false)}>
							Dismiss
						</button>
					)}
					<input aria-label="Name" />
				</>
			);
		}

		const user = userEvent.setup();
		render(<Wizard first={() => <Notice />} />);

		screen.getByRole('button', { name: 'Dismiss' }).focus();
		await user.keyboard('{Enter}');
		await waitFor(() => expect(document.body).toHaveFocus());

		// A DOM click, because `userEvent.click` focuses the tab.
		act(() => screen.getByRole('tab', { name: 'Second' }).click());
		await settleFocus();

		expect(document.body).toHaveFocus();
	});

	it('still moves focus after another part of the panel was removed', async () => {
		const user = userEvent.setup();

		function Hint(): ReactElement | null {
			const [open, setOpen] = useState(true);

			return open ? (
				<button type="button" onClick={() => setOpen(false)}>
					Hide hint
				</button>
			) : null;
		}

		render(
			<Wizard
				first={(goNext) => (
					<>
						<Hint />
						<NextButton onClick={goNext} />
					</>
				)}
			/>,
		);

		screen.getByRole('button', { name: 'Next' }).focus();
		act(() => screen.getByRole('button', { name: 'Hide hint' }).click());
		await waitFor(() =>
			expect(screen.queryByRole('button', { name: 'Hide hint' })).not.toBeInTheDocument(),
		);
		await user.keyboard('{Enter}');
		await settleFocus();

		expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus();
	});

	it('leaves the focus of a panel without keepMounted as it was', async () => {
		const user = userEvent.setup();
		render(<Wizard keepMounted={false} first={(goNext) => <NextButton onClick={goNext} />} />);

		screen.getByRole('button', { name: 'Next' }).focus();
		await user.keyboard('{Enter}');
		await settleFocus();

		expect(document.body).toHaveFocus();
	});

	it('leaves focus on the tab the user clicked, even when another one becomes active', async () => {
		const user = userEvent.setup();
		render(<Wizard redirectTo="third" first={(goNext) => <NextButton onClick={goNext} />} />);

		screen.getByRole('button', { name: 'Next' }).focus();
		await user.click(screen.getByRole('tab', { name: 'Second' }));
		await settleFocus();

		expect(screen.getByRole('tab', { name: 'Third' })).toHaveAttribute('aria-selected', 'true');
		expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus();
	});

	it('leaves focus on a field the next panel focuses as it mounts', async () => {
		const user = userEvent.setup();
		render(
			<Wizard
				first={(goNext) => <NextButton onClick={goNext} />}
				second={<input aria-label="Second field" autoFocus />}
			/>,
		);

		screen.getByRole('button', { name: 'Next' }).focus();
		await user.keyboard('{Enter}');
		await settleFocus();

		expect(screen.getByRole('textbox', { name: 'Second field' })).toHaveFocus();
	});

	it('leaves focus in a layer the panel portals out', async () => {
		const user = userEvent.setup();
		render(
			<Wizard first={(goNext) => createPortal(<NextButton onClick={goNext} />, document.body)} />,
		);

		screen.getByRole('button', { name: 'Next' }).focus();
		await user.keyboard('{Enter}');
		await settleFocus();

		expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
	});
});
