import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent as browserUser } from 'vitest/browser';
import { Dialog } from '../../dialog/index.js';
import { Autocomplete, type AutocompleteProps } from '../index.js';
import { expectClosed, field, METRICS } from './autocomplete.test-utils.js';

function footer(): HTMLElement {
	return screen.getByRole('button', { name: 'Show all metrics' });
}

function afterBlur(): Promise<void> {
	// The blur is judged one task after the focus moved.
	return act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}

function Metric({
	onClick = () => undefined,
	...props
}: Partial<AutocompleteProps> & { onClick?: () => void }): ReactElement {
	return (
		<Autocomplete
			aria-label="Metric"
			items={METRICS}
			testId="metric"
			{...(props as object)}
			footerAction={{ label: 'Show all metrics', prefix: <i data-testid="icon" />, onClick }}
		/>
	);
}

describe('Autocomplete footerAction', () => {
	it('is a button outside the listbox, with its prefix and test id', async () => {
		render(<Metric />);
		await userEvent.click(field());

		expect(footer()).toHaveAttribute('data-testid', 'metric-footer-action');
		expect(footer()).toContainElement(screen.getByTestId('icon'));
		expect(screen.getByRole('listbox')).not.toContainElement(footer());
		expect(screen.getAllByRole('option')).toHaveLength(3);
	});

	it.each(['pointer', 'keyboard'])(
		'runs and closes the list, with no blur and no commit, by %s',
		async (how) => {
			const onClick = vi.fn();
			const onBlur = vi.fn();
			const onAfterChange = vi.fn();
			render(<Metric onClick={onClick} onBlur={onBlur} onAfterChange={onAfterChange} />);
			await userEvent.click(field());
			await userEvent.keyboard('http');

			if (how === 'pointer') {
				await userEvent.click(footer());
			} else {
				await userEvent.tab();
				expect(footer()).toHaveFocus();
				await userEvent.keyboard('{Enter}');
			}

			await afterBlur();
			expect(onClick).toHaveBeenCalledOnce();
			expect(field()).toHaveFocus();
			await expectClosed();
			expect(onBlur).not.toHaveBeenCalled();
			expect(onAfterChange).not.toHaveBeenCalled();
		},
	);

	it('comes right after the field in the tab order, both ways', async () => {
		const onAfterChange = vi.fn();
		const onBlur = vi.fn();
		render(
			<>
				<button type="button">Before</button>
				<Metric
					onAfterChange={onAfterChange}
					onBlur={onBlur}
					loadError={{ message: 'Could not load the metrics.', onRetry: vi.fn() }}
				/>
				<button type="button">After</button>
			</>,
		);
		await browserUser.click(field());
		await browserUser.keyboard('http');

		await browserUser.keyboard('{Tab}');
		expect(screen.getByRole('button', { name: 'Retry' })).toHaveFocus();
		await browserUser.keyboard('{Tab}');
		expect(footer()).toHaveFocus();
		await browserUser.keyboard('{Shift>}{Tab}{Tab}{/Shift}');
		expect(field()).toHaveFocus();
		await afterBlur();
		expect(onBlur).not.toHaveBeenCalled();
		expect(onAfterChange).not.toHaveBeenCalled();

		await browserUser.keyboard('{Tab}{Tab}{Tab}');
		expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
		await afterBlur();
		await expectClosed();
		expect(onBlur).toHaveBeenCalledOnce();
		expect(onAfterChange).toHaveBeenCalledExactlyOnceWith('http');
	});

	it('leaves the field backwards on Shift+Tab, past the popup', async () => {
		render(
			<>
				<button type="button">Before</button>
				<Metric />
			</>,
		);
		await browserUser.click(field());
		await browserUser.keyboard('{Shift>}{Tab}{/Shift}');

		expect(screen.getByRole('button', { name: 'Before' })).toHaveFocus();
		await afterBlur();
		await expectClosed();
	});

	it('lets the action move the focus on', async () => {
		render(
			<>
				<Metric onClick={() => screen.getByTestId('next').focus()} />
				<input data-testid="next" />
			</>,
		);
		await userEvent.click(field());
		await userEvent.click(footer());
		await afterBlur();

		expect(screen.getByTestId('next')).toHaveFocus();
	});

	it('closes only the list on Escape in a dialog, and gives the focus back', async () => {
		const onClose = vi.fn();
		render(
			<Dialog open onClose={onClose} title="Edit">
				<Metric />
			</Dialog>,
		);
		await userEvent.click(field());
		await userEvent.tab();
		expect(footer()).toHaveFocus();

		await userEvent.keyboard('{Escape}');
		await expectClosed();
		expect(onClose).not.toHaveBeenCalled();
		expect(field()).toHaveFocus();
	});

	it.each([
		['loading', { loading: true }],
		['noContent', { items: [], noContent: 'No metrics yet' }],
	])('shows under %s', async (_name, props) => {
		render(<Metric {...props} />);
		await userEvent.click(field());

		expect(footer()).toBeInTheDocument();
	});

	it('does not open the popup on its own', async () => {
		render(<Metric items={[]} />);
		await userEvent.click(field());

		expect(field()).toHaveAttribute('aria-expanded', 'false');
	});
});
