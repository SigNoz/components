import { render, screen } from '@testing-library/react';
import { createRef, type CSSProperties, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ButtonGroup } from '../button-group.js';
import { BASE, ITEMS, noop, silenceConsoleError, TOKENS } from './button-group.test-utils.js';

afterEach(() => vi.restoreAllMocks());

describe('ButtonGroup rendering', () => {
	it('renders a div with role=group and one button per item', () => {
		render(<ButtonGroup {...BASE} items={ITEMS} testId="range" />);

		const group = screen.getByRole('group');
		expect(group.tagName).toBe('DIV');
		expect(group).toBe(screen.getByTestId('range'));
		expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
			'Day',
			'Week',
			'Month',
		]);
	});

	it.each([
		['a text label', 'Week'],
		['a JSX label', <span key="label">Week</span>],
	])('holds %s once, so text queries find the member', (_, label) => {
		render(<ButtonGroup {...BASE} items={[{ value: 'week', label, onClick: noop }]} />);

		expect(screen.getAllByText('Week')).toHaveLength(1);
		expect(screen.getByText('Week').closest('button')).toBe(
			screen.getByRole('button', { name: 'Week' }),
		);
	});

	it('mirrors its props on the group element', () => {
		render(<ButtonGroup {...BASE} size="sm" textOverflow="hidden" items={ITEMS} testId="range" />);

		const group = screen.getByTestId('range');
		expect(group).toHaveAttribute('data-slot', 'button-group');
		expect(group).toHaveAttribute('data-variant', 'outlined');
		expect(group).toHaveAttribute('data-color', 'secondary');
		expect(group).toHaveAttribute('data-size', 'sm');
		expect(group).toHaveAttribute('data-text-overflow', 'hidden');
	});

	it('names every member after the group and its value', () => {
		render(
			<ButtonGroup
				{...BASE}
				items={[
					...ITEMS.slice(0, 2),
					{ value: 'month', label: 'Month', onClick: noop, testId: 'custom' },
				]}
				testId="range"
			/>,
		);

		expect(screen.getByTestId('range-item-day')).toHaveTextContent('Day');
		expect(screen.getByTestId('range-item-week')).toHaveTextContent('Week');
		expect(screen.getByTestId('custom')).toHaveTextContent('Month');
	});

	it('marks where each member sits, so only the outer corners round', () => {
		render(<ButtonGroup {...BASE} items={ITEMS} />);

		expect(
			screen.getAllByRole('button').map((button) => button.getAttribute('data-position')),
		).toEqual(['start', 'middle', 'end']);
	});

	it('marks a lone member as the only one', () => {
		render(<ButtonGroup {...BASE} items={ITEMS.slice(0, 1)} />);

		expect(screen.getByRole('button')).toHaveAttribute('data-position', 'only');
	});

	it('renders an icon member with its accessible name', () => {
		render(
			<ButtonGroup
				{...BASE}
				items={[
					{
						value: 'next',
						icon: <svg data-testid="icon" />,
						'aria-label': 'Next page',
						onClick: noop,
					},
				]}
			/>,
		);

		const button = screen.getByRole('button', { name: 'Next page' });
		expect(button).toHaveAttribute('data-icon', 'true');
		expect(button).toContainElement(screen.getByTestId('icon'));
	});

	it('renders a link member as the element it is given', () => {
		render(
			<ButtonGroup
				{...BASE}
				items={[{ value: 'docs', label: 'Docs', render: <a href="/docs" /> }]}
			/>,
		);

		const link = screen.getByRole('link', { name: 'Docs' });
		expect(link).toHaveAttribute('href', '/docs');
		expect(link).not.toHaveAttribute('role');
		expect(link).toHaveAttribute('data-slot', 'button-group-item');
	});

	it('draws no underline on a link member next to a button, unless the token asks for one', () => {
		const ui = (style?: CSSProperties): ReactElement => (
			<div style={style}>
				<ButtonGroup
					{...BASE}
					items={[
						{ value: 'edit', label: 'Edit', onClick: noop },
						{ value: 'docs', label: 'Docs', render: <a href="/docs" /> },
					]}
				/>
			</div>
		);
		const { rerender } = render(ui());

		expect(getComputedStyle(screen.getByRole('button')).textDecorationLine).toBe('none');
		expect(getComputedStyle(screen.getByRole('link')).textDecorationLine).toBe('none');

		rerender(ui({ '--button-group-text-decoration': 'underline' } as CSSProperties));

		expect(getComputedStyle(screen.getByRole('link')).textDecorationLine).toBe('underline');
	});

	it('draws the label, the prefix and the suffix in the slots of Button', () => {
		render(
			<ButtonGroup
				{...BASE}
				items={[
					{
						value: 'docs',
						label: 'Docs',
						prefix: <svg data-testid="prefix" />,
						suffix: <svg data-testid="suffix" />,
						onClick: noop,
					},
				]}
			/>,
		);

		const button = screen.getByRole('button', { name: 'Docs' });
		expect(button.querySelector('[data-slot="button-label"]')).toHaveTextContent('Docs');
		expect(button.querySelector('[data-slot="button-prefix-slot"]')).toContainElement(
			screen.getByTestId('prefix'),
		);
		expect(button.querySelector('[data-slot="button-suffix-slot"]')).toContainElement(
			screen.getByTestId('suffix'),
		);
		expect(button.querySelector('[data-slot="button-group-item-label"]')).toBeNull();
	});

	it('drops the rendered element own children, so the label and slots stay', () => {
		render(
			<ButtonGroup
				{...BASE}
				items={[
					{
						value: 'docs',
						label: 'Docs',
						prefix: <svg data-testid="prefix" />,
						render: (
							<a href="/docs" data-owner="nav">
								Ignored
							</a>
						),
					},
				]}
			/>,
		);

		const link = screen.getByRole('link', { name: 'Docs' });
		expect(link).toHaveAttribute('data-owner', 'nav');
		expect(link).toContainElement(screen.getByTestId('prefix'));
		expect(link.querySelector('[data-slot="button-label"]')).toHaveTextContent('Docs');
		expect(screen.queryByText('Ignored')).not.toBeInTheDocument();
	});

	it.each([
		['an empty string', ''],
		['true', true],
	])('falls back to <No label> and reports it when the label is %s', (_, label) => {
		const error = silenceConsoleError();

		render(<ButtonGroup {...BASE} items={[{ value: 'empty', label, onClick: noop }]} />);

		const button = screen.getByRole('button', { name: '<No label>' });
		expect(button.querySelector('[data-slot="button-group-item-label"]')).toHaveAttribute(
			'data-empty-label',
			'true',
		);
		expect(error).toHaveBeenCalledWith(expect.stringContaining('"empty" renders no label'));
	});

	it('forwards data-* and aria-* to the group element', () => {
		render(<ButtonGroup {...BASE} items={ITEMS} data-owner="alerts" aria-label="Time range" />);

		const group = screen.getByRole('group', { name: 'Time range' });
		expect(group).toHaveAttribute('data-owner', 'alerts');
	});

	it('writes width and maxWidth as custom properties', () => {
		render(<ButtonGroup {...BASE} items={ITEMS} width={400} maxWidth="50%" testId="range" />);

		const group = screen.getByTestId('range');
		expect(group.style.getPropertyValue('--button-group-internal-width')).toBe('400px');
		expect(group.style.getPropertyValue('--button-group-internal-max-width')).toBe('50%');
	});

	it('forwards its ref to the group element', () => {
		const ref = createRef<HTMLDivElement>();
		render(<ButtonGroup {...BASE} items={ITEMS} ref={ref} />);

		expect(ref.current).toBe(screen.getByRole('group'));
	});
});

describe('ButtonGroup member size', () => {
	it.each([
		['sm', 24],
		['md', 32],
	] as const)('keeps the height of %s', (size, height) => {
		render(
			<div style={TOKENS}>
				<ButtonGroup {...BASE} size={size} items={ITEMS} />
			</div>,
		);

		expect(screen.getByRole('button', { name: 'Week' }).getBoundingClientRect().height).toBe(
			height,
		);
	});

	it('clips the label on the inline axis only, so descenders still paint', () => {
		render(<ButtonGroup {...BASE} items={ITEMS} />);

		const label = screen
			.getByRole('button', { name: 'Week' })
			.querySelector('[data-slot="button-label"]');
		if (!label) {
			throw new Error('No label rendered');
		}
		const style = getComputedStyle(label);

		expect(style.overflowX).toBe('clip');
		expect(style.overflowY).toBe('visible');
	});
});
