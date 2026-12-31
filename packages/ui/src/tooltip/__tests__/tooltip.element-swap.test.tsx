import { render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
import { queryOpenTooltip } from '../../__tests__/test-utils.js';
import { Button } from '../../button/button.js';
import { Tooltip } from '../presets/tooltip.js';
import { TooltipProvider } from '../subcomponents/tooltip-provider.js';

const TITLE = 'Revoke key';

function SwappingChild({ isLink }: { isLink: boolean }): ReactElement {
	return (
		<Tooltip title={TITLE}>
			{isLink ? <a href="#key">Key</a> : <button type="button">Key</button>}
		</Tooltip>
	);
}

beforeEach(async () => {
	await cdp().send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 });
});

describe('Tooltip whose trigger element is replaced', () => {
	it('opens on hover after the swap', async () => {
		const { rerender } = render(<SwappingChild isLink={false} />);
		rerender(<SwappingChild isLink />);

		await userEvent.hover(screen.getByRole('link', { name: 'Key' }));

		expect(await screen.findByRole('tooltip')).toHaveTextContent(TITLE);
	});

	it('opens on hover after a second swap', async () => {
		const { rerender } = render(<SwappingChild isLink={false} />);
		rerender(<SwappingChild isLink />);
		rerender(<SwappingChild isLink={false} />);

		await userEvent.hover(screen.getByRole('button', { name: 'Key' }));

		expect(await screen.findByRole('tooltip')).toHaveTextContent(TITLE);
	});

	it('opens under a pointer that already rests on the new element', async () => {
		const { rerender } = render(
			<TooltipProvider delay={60_000}>
				<SwappingChild isLink={false} />
			</TooltipProvider>,
		);
		await userEvent.hover(screen.getByRole('button', { name: 'Key' }));
		expect(queryOpenTooltip()).toBeNull();

		rerender(
			<TooltipProvider delay={0}>
				<SwappingChild isLink />
			</TooltipProvider>,
		);

		await waitFor(() => expect(queryOpenTooltip()).toHaveTextContent(TITLE));
		await userEvent.unhover(screen.getByRole('link', { name: 'Key' }));
		await waitFor(() => expect(queryOpenTooltip()).toBeNull());
	});

	it('stays open through the swap, on the new element, and closes when the pointer leaves', async () => {
		const { rerender } = render(<SwappingChild isLink={false} />);
		await userEvent.hover(screen.getByRole('button', { name: 'Key' }));
		await waitFor(() => expect(queryOpenTooltip()).not.toBeNull());
		const popup = queryOpenTooltip();

		rerender(<SwappingChild isLink />);

		const link = screen.getByRole('link', { name: 'Key' });
		expect(queryOpenTooltip()).toBe(popup);
		expect(link).toHaveAttribute('aria-describedby', popup?.id);
		expect(link).toHaveAttribute('data-popup-open');

		await userEvent.unhover(link);
		await waitFor(() => expect(queryOpenTooltip()).toBeNull());

		await userEvent.hover(link);
		await waitFor(() => expect(queryOpenTooltip()).toHaveTextContent(TITLE));
	});

	it('opens again when the element is replaced under the pointer after a press closed it', async () => {
		const { rerender } = render(<SwappingChild isLink={false} />);
		const button = screen.getByRole('button', { name: 'Key' });
		await userEvent.hover(button);
		await waitFor(() => expect(queryOpenTooltip()).not.toBeNull());
		await userEvent.click(button);
		await waitFor(() => expect(queryOpenTooltip()).toBeNull());

		rerender(<SwappingChild isLink />);

		await waitFor(() => expect(queryOpenTooltip()).toHaveTextContent(TITLE));
	});

	it.each(['loadingTooltip', 'disabledTooltip'] as const)(
		'opens around an icon Button whose %s was removed',
		async (prop) => {
			const ui = (blocked: boolean): ReactElement => (
				<Tooltip title={TITLE}>
					{prop === 'loadingTooltip' ? (
						<Button
							size="md"
							variant="ghost"
							color="secondary"
							icon
							aria-label={TITLE}
							{...(blocked ? { loading: true, loadingTooltip: 'Checking access' } : {})}
						>
							<svg />
						</Button>
					) : (
						<Button
							size="md"
							variant="ghost"
							color="secondary"
							icon
							aria-label={TITLE}
							{...(blocked ? { disabled: true, disabledTooltip: 'Read only' } : {})}
						>
							<svg />
						</Button>
					)}
				</Tooltip>
			);
			const { rerender } = render(ui(true));
			rerender(ui(false));

			await userEvent.hover(screen.getByRole('button', { name: TITLE }));

			const tooltip = await screen.findByRole('tooltip');
			expect(tooltip).toHaveTextContent(TITLE);
			expect(screen.getByRole('button')).toHaveAttribute('aria-describedby', tooltip.id);
		},
	);
});
