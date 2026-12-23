import { render, screen, within } from '@testing-library/react';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Button } from '../button.js';
import { ButtonAlign } from '../constants.js';

const PADDING = 12;
const GAP = 8;
const WIDTH = 400;

// The design tokens are not loaded here, so the lengths the assertions measure are set by hand.
const LENGTHS = {
	'--button-padding': `0 ${PADDING}px`,
	'--button-gap': `${GAP}px`,
	'--button-loading-duration': '0ms',
} as CSSProperties;

function Row({ children, ...props }: { children: ReactNode; dir?: 'rtl' }): ReactElement {
	return (
		<div style={LENGTHS} {...props}>
			{children}
		</div>
	);
}

function slot(button: HTMLElement, name: string): DOMRect {
	const element = button.querySelector(`[data-slot="${name}"]`);
	if (element === null) {
		throw new Error(`no ${name} in the button`);
	}
	return element.getBoundingClientRect();
}

/** The space left between the content and each edge of the button. */
function room(button: HTMLElement, content: DOMRect): { left: number; right: number } {
	const box = button.getBoundingClientRect();
	return { left: content.left - box.left, right: box.right - content.right };
}

const affix = (testId: string): ReactElement => (
	<span data-testid={testId} style={{ width: 14, height: 14 }} />
);

afterEach(() => {
	vi.restoreAllMocks();
});

describe('Button align attribute', () => {
	it('defaults to center', () => {
		render(
			<Button size="md" variant="solid" color="primary">
				Label
			</Button>,
		);

		expect(screen.getByRole('button')).toHaveAttribute('data-align', 'center');
	});

	it.each(Object.values(ButtonAlign))('exposes align=%s as data-align', (align) => {
		render(
			<Button size="md" variant="solid" color="primary" align={align}>
				Label
			</Button>,
		);

		expect(screen.getByRole('button')).toHaveAttribute('data-align', align);
	});

	it('wins over a data-align the caller passes', () => {
		render(
			<Row>
				<Button size="md" variant="solid" color="primary" width={WIDTH} data-align="start">
					Label
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		expect(button).toHaveAttribute('data-align', 'center');
		expect(room(button, slot(button, 'button-label')).left).toBeGreaterThan(PADDING * 2);
	});

	it.each([
		['align', { align: 'start' }],
		['data-align', { 'data-align': 'start' }],
	])('leaves an icon button without it when a spread brings %s', (_name, props: object) => {
		render(
			<Button size="md" variant="solid" color="primary" icon aria-label="Star" {...props}>
				{affix('icon')}
			</Button>,
		);

		expect(screen.getByRole('button')).not.toHaveAttribute('data-align');
	});
});

describe('Button align layout', () => {
	it('centres the content by default', () => {
		render(
			<Row>
				<Button size="md" variant="solid" color="primary" width={WIDTH}>
					Label
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		const { left, right } = room(button, slot(button, 'button-label'));
		expect(left).toBeGreaterThan(PADDING * 2);
		expect(left).toBeCloseTo(right, 0);
	});

	it.each(['solid', 'link'] as const)('puts a %s label at the start edge', (variant) => {
		render(
			<Row>
				<Button size="md" variant={variant} color="primary" width={WIDTH} align="start">
					Label
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		const { left } = room(button, slot(button, 'button-label'));
		expect(left).toBeCloseTo(variant === 'link' ? 0 : PADDING, 0);
	});

	it('keeps the suffix next to the label', () => {
		render(
			<Row>
				<Button
					size="md"
					variant="solid"
					color="primary"
					width={WIDTH}
					align="start"
					prefix={affix('prefix')}
					suffix={affix('suffix')}
				>
					Label
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		const label = slot(button, 'button-label');
		expect(room(button, slot(button, 'button-prefix-wrapper')).left).toBeCloseTo(PADDING, 0);
		expect(screen.getByTestId('suffix').getBoundingClientRect().left - label.right).toBeCloseTo(
			GAP,
			0,
		);
	});

	it('takes the right edge in a right-to-left page', () => {
		render(
			<Row dir="rtl">
				<Button size="md" variant="solid" color="primary" width={WIDTH} align="start">
					Label
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		expect(room(button, slot(button, 'button-label')).right).toBeCloseTo(PADDING, 0);
	});

	it('changes nothing on a button that fits its content', () => {
		render(
			<Row>
				<Button size="md" variant="solid" color="primary" testId="center" suffix={affix('a')}>
					Label
				</Button>
				<Button
					size="md"
					variant="solid"
					color="primary"
					testId="start"
					align="start"
					suffix={affix('b')}
				>
					Label
				</Button>
			</Row>,
		);

		const center = screen.getByTestId('center');
		const start = screen.getByTestId('start');
		expect(start.getBoundingClientRect().width).toBe(center.getBoundingClientRect().width);
		expect(room(start, slot(start, 'button-label')).left).toBeCloseTo(
			room(center, slot(center, 'button-label')).left,
			1,
		);
	});

	it('opens the spinner at the start edge, before the label', () => {
		render(
			<Row>
				<Button size="md" variant="solid" color="primary" width={WIDTH} align="start" loading>
					Label
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		const spinner = slot(button, 'button-prefix-loading');
		expect(spinner.width).toBeGreaterThan(0);
		expect(room(button, spinner).left).toBeCloseTo(PADDING, 0);
		expect(slot(button, 'button-label').left - spinner.right).toBeCloseTo(GAP, 0);
	});

	it('keeps the label in place while the spinner covers a prefix', () => {
		const row = (loading: boolean): ReactElement => (
			<Row>
				<Button
					size="md"
					variant="solid"
					color="primary"
					width={WIDTH}
					align="start"
					loading={loading}
					prefix={affix('prefix')}
				>
					Label
				</Button>
			</Row>
		);
		const { rerender } = render(row(false));
		const button = screen.getByRole('button');
		const idle = room(button, slot(button, 'button-label')).left;

		rerender(row(true));

		expect(button).toHaveAttribute('aria-busy', 'true');
		expect(room(button, slot(button, 'button-label')).left).toBeCloseTo(idle, 0);
		expect(room(button, slot(button, 'button-prefix-loading')).left).toBeCloseTo(PADDING, 0);
	});

	it('truncates a label that does not fit, from the start edge', async () => {
		render(
			<Row>
				<Button size="md" variant="solid" color="primary" width={100} align="start">
					Delete every alert rule in this workspace
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		await vi.waitFor(() => expect(button).toHaveAttribute('data-truncated'));
		const { left, right } = room(button, slot(button, 'button-label'));
		expect(left).toBeCloseTo(PADDING, 0);
		expect(right).toBeCloseTo(PADDING, 0);
	});

	it('stays at the start edge while disabled with a reason', () => {
		render(
			<Row>
				<Button
					size="md"
					variant="outlined"
					color="secondary"
					width={WIDTH}
					align="start"
					disabled
					disabledTooltip="You need write access"
				>
					Label
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		const border = Number.parseFloat(getComputedStyle(button).borderInlineStartWidth);
		expect(room(button, slot(button, 'button-label')).left).toBeCloseTo(PADDING + border, 0);
	});

	it('starts every line of a label on the same edge', () => {
		render(
			<Row>
				<Button size="md" variant="solid" color="primary" width={WIDTH} align="start">
					<span style={{ display: 'block' }}>A long first line of the label</span>
					<span style={{ display: 'block' }}>
						<span data-testid="second-line">Short</span>
					</span>
				</Button>
			</Row>,
		);

		const button = screen.getByRole('button');
		const line = screen.getByTestId('second-line').getBoundingClientRect();
		expect(room(button, line).left).toBeCloseTo(PADDING, 0);
	});

	it.each([
		['ltr', undefined, 'left'],
		['rtl', 'rtl', 'right'],
	] as const)('stays at the start edge in a reversed %s row', (_name, dir, edge) => {
		render(
			<div style={{ '--button-flex-direction': 'row-reverse' } as CSSProperties}>
				<Row dir={dir}>
					<Button
						size="md"
						variant="solid"
						color="primary"
						width={WIDTH}
						align="start"
						suffix={affix('suffix')}
					>
						Label
					</Button>
				</Row>
			</div>,
		);

		const suffix = screen.getByTestId('suffix').getBoundingClientRect();
		expect(room(screen.getByRole('button'), suffix)[edge]).toBeCloseTo(PADDING, 0);
	});

	it.each(['center', 'start'] as const)(
		'lets a --button-text-align override win on %s',
		(align) => {
			render(
				<div style={{ '--button-text-align': 'end' } as CSSProperties}>
					<Button size="md" variant="solid" color="primary" align={align}>
						Label
					</Button>
				</div>,
			);

			expect(getComputedStyle(screen.getByRole('button')).textAlign).toBe('end');
		},
	);

	it('lets a --button-justify-content override win', () => {
		render(
			<div style={{ '--button-justify-content': 'flex-end' } as CSSProperties}>
				<Row>
					<Button size="md" variant="solid" color="primary" width={WIDTH} align="start">
						Label
					</Button>
				</Row>
			</div>,
		);

		const button = screen.getByRole('button');
		expect(room(button, slot(button, 'button-label')).right).toBeCloseTo(PADDING, 0);
	});

	it('leaves a button nested in the suffix centred', () => {
		// React warns about a button inside a button.
		vi.spyOn(console, 'error').mockImplementation(() => {});
		render(
			<Row>
				<Button
					size="md"
					variant="solid"
					color="primary"
					width={WIDTH}
					align="start"
					testId="outer"
					suffix={
						<Button size="sm" variant="solid" color="primary" width={200} testId="inner">
							In
						</Button>
					}
				>
					Label
				</Button>
			</Row>,
		);

		const inner = within(screen.getByTestId('outer')).getByTestId('inner');
		const { left, right } = room(inner, slot(inner, 'button-label'));
		expect(left).toBeGreaterThan(PADDING * 2);
		expect(left).toBeCloseTo(right, 0);
	});
});
