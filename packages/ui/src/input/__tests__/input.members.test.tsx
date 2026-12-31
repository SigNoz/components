import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CSSProperties } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Input } from '../input.js';
import { InputField } from '../presets/input-field.js';

describe('Input.Password', () => {
	it('starts hidden and toggles to text and back', async () => {
		const user = userEvent.setup();
		render(<Input.Password aria-label="Password" testId="password" />);

		const field = screen.getByLabelText('Password');
		const toggle = screen.getByRole('button', { name: 'Show password' });

		expect(field).toHaveAttribute('type', 'password');

		await user.click(toggle);

		expect(field).toHaveAttribute('type', 'text');
		expect(screen.getByRole('button', { name: 'Hide password' })).toBe(toggle);

		await user.click(toggle);

		expect(field).toHaveAttribute('type', 'password');
	});

	it('keeps the toggle out of the tab order and disables it with the field', () => {
		render(
			<Input.Password
				aria-label="Password"
				disabled
				disabledTooltip={undefined}
				testId="password"
			/>,
		);

		const toggle = screen.getByTestId('password-toggle');

		expect(toggle).toHaveAttribute('tabindex', '-1');
		expect(toggle).toBeDisabled();
	});

	it('marks the frame as the password member', () => {
		render(<Input.Password aria-label="Password" testId="password" />);

		expect(screen.getByTestId('password')).toHaveAttribute('data-member', 'password');
	});
});

describe('Input.TextArea', () => {
	it('renders a textarea with rows', async () => {
		const user = userEvent.setup();
		render(<Input.TextArea aria-label="Description" rows={4} testId="description" />);

		const field = screen.getByRole('textbox');

		expect(field).toBeInstanceOf(HTMLTextAreaElement);
		expect(field).toHaveAttribute('rows', '4');
		expect(screen.getByTestId('description')).toHaveAttribute('data-member', 'textarea');

		await user.type(field, 'line one{Enter}line two');

		expect(field).toHaveValue('line one\nline two');
	});

	it('shows the status icon with a status', () => {
		render(<Input.TextArea aria-label="Description" status="danger" testId="description" />);

		expect(screen.getByTestId('description-status')).toBeInTheDocument();
		expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
	});

	// The real heights are asserted in the `Showcase` and `TextAreaMaxRows` stories, with the design
	// tokens loaded.
	describe('maxRows', () => {
		const renderLimits = (props: { rows?: number; maxRows?: number }) => {
			const { unmount } = render(
				<Input.TextArea aria-label="Description" testId="description" {...props} />,
			);
			const { style } = screen.getByRole('textbox');
			const limits = {
				autoGrow: screen.getByTestId('description').hasAttribute('data-auto-grow'),
				rows: style.getPropertyValue('--input-internal-rows'),
				maxRows: style.getPropertyValue('--input-internal-max-rows'),
			};
			unmount();

			return limits;
		};

		it('gives the stylesheet both limits and never reaches the DOM', () => {
			render(<Input.TextArea aria-label="Description" rows={3} maxRows={8} testId="description" />);

			const field = screen.getByRole('textbox');

			expect(screen.getByTestId('description')).toHaveAttribute('data-auto-grow', 'true');
			expect(field.style.getPropertyValue('--input-internal-rows')).toBe('3');
			expect(field.style.getPropertyValue('--input-internal-max-rows')).toBe('8');
			expect([...field.style]).toEqual(['--input-internal-rows', '--input-internal-max-rows']);
			expect(field).toHaveAttribute('rows', '3');
			expect(field).not.toHaveAttribute('maxrows');
		});

		it('adds nothing to the DOM without it', () => {
			render(<Input.TextArea aria-label="Description" testId="description" />);

			expect(screen.getByTestId('description')).not.toHaveAttribute('data-auto-grow');
			expect(screen.getByRole('textbox')).not.toHaveAttribute('style');
			expect(screen.getByRole('textbox')).not.toHaveAttribute('rows');
		});

		it('starts at the 2 lines of the browser without rows', () => {
			expect(renderLimits({ maxRows: 6 })).toEqual({ autoGrow: true, rows: '2', maxRows: '6' });
			expect(renderLimits({ rows: 0, maxRows: 6 }).rows).toBe('2');
			expect(renderLimits({ rows: 2.5, maxRows: 6 }).rows).toBe('2');
			expect(renderLimits({ rows: Infinity, maxRows: 6 }).rows).toBe('2');
		});

		it.each([Number.NaN, 0, -3, undefined])('keeps the fixed field for %s', (maxRows) => {
			expect(renderLimits({ rows: 3, maxRows })).toEqual({
				autoGrow: false,
				rows: '',
				maxRows: '',
			});
		});

		it('takes Infinity as no limit', () => {
			expect(renderLimits({ rows: 3, maxRows: Infinity })).toEqual({
				autoGrow: true,
				rows: '3',
				maxRows: 'Infinity',
			});
		});

		it('ignores a data-auto-grow of the caller', () => {
			const { rerender } = render(
				<Input.TextArea aria-label="Description" testId="description" data-auto-grow="mine" />,
			);

			expect(screen.getByTestId('description')).not.toHaveAttribute('data-auto-grow');

			rerender(
				<Input.TextArea
					aria-label="Description"
					testId="description"
					data-auto-grow="mine"
					maxRows={6}
				/>,
			);

			expect(screen.getByTestId('description')).toHaveAttribute('data-auto-grow', 'true');
		});

		it('drops a dragged height when it turns on, and keeps the element, focus and text', async () => {
			const { rerender } = render(<Input.TextArea aria-label="Description" />);
			const field = screen.getByRole('textbox');
			await userEvent.type(field, 'Disk is full');
			// What the browser writes while the user drags the resize handle.
			field.style.height = '300px';
			expect(field.offsetHeight).toBe(300);

			rerender(<Input.TextArea aria-label="Description" maxRows={6} />);

			expect(screen.getByRole('textbox')).toBe(field);
			expect(field.style.height).toBe('');
			expect(field.offsetHeight).toBeLessThan(300);
			expect(field).toHaveFocus();
			expect(field).toHaveValue('Disk is full');
		});

		it('drops a dragged height when it turns off', () => {
			const { rerender } = render(<Input.TextArea aria-label="Description" maxRows={6} />);
			const field = screen.getByRole('textbox');
			field.style.height = '300px';

			rerender(<Input.TextArea aria-label="Description" />);

			expect(field.style.height).toBe('');
		});

		it.each([undefined, 6])(
			'keeps the height a callback ref sets on mount, maxRows %s',
			(maxRows) => {
				const fit = (node: HTMLTextAreaElement | null): void => {
					if (node) {
						node.style.height = '180px';
					}
				};

				render(<Input.TextArea aria-label="Description" ref={fit} maxRows={maxRows} />);

				expect(screen.getByRole('textbox').style.height).toBe('180px');
			},
		);

		it('is as tall empty as with one line, at a minimum below rows', async () => {
			const user = userEvent.setup();
			render(
				<div
					style={{ width: 200, '--input-textarea-field-min-block-size': '1lh' } as CSSProperties}
				>
					<Input.TextArea
						aria-label="Description"
						maxRows={6}
						placeholder={'A placeholder that wraps onto a few lines. '.repeat(4)}
					/>
				</div>,
			);
			const field = screen.getByRole('textbox');
			const emptyHeight = field.offsetHeight;

			await user.type(field, 'a');

			expect(field.offsetHeight).toBe(emptyHeight);

			await user.clear(field);

			expect(field.offsetHeight).toBe(emptyHeight);
		});

		it('keeps a height dragged while it is on', () => {
			const { rerender } = render(<Input.TextArea aria-label="Description" maxRows={6} />);
			const field = screen.getByRole('textbox');
			field.style.height = '60px';

			rerender(<Input.TextArea aria-label="Description" rows={3} maxRows={8} />);

			expect(field.style.height).toBe('60px');
		});

		it('keeps the locked states and the status icon', () => {
			const { rerender } = render(
				<Input.TextArea
					aria-label="Description"
					maxRows={6}
					status="danger"
					disabled
					disabledTooltip="Ask an admin"
					testId="description"
				/>,
			);

			expect(screen.getByRole('textbox')).toBeDisabled();
			expect(screen.getByTestId('description')).toHaveAttribute('data-disabled');
			expect(screen.getByTestId('description')).toHaveAttribute('data-auto-grow');
			expect(screen.getByTestId('description-status')).toBeInTheDocument();

			rerender(
				<Input.TextArea
					aria-label="Description"
					maxRows={6}
					readOnly
					readOnlyTooltip="Managed by Terraform"
					testId="description"
				/>,
			);

			expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
			expect(screen.getByTestId('description')).toHaveAttribute('data-auto-grow');
		});

		it('is forwarded by InputField.TextArea', () => {
			render(<InputField.TextArea label="Notes" rows={3} maxRows={8} testId="notes" />);

			const field = screen.getByRole('textbox', { name: 'Notes' });

			expect(screen.getByTestId('notes')).toHaveAttribute('data-auto-grow');
			expect(field.style.getPropertyValue('--input-internal-max-rows')).toBe('8');
			expect(field).not.toHaveAttribute('maxrows');
		});
	});
});

describe('data-auto-grow on the members without maxRows', () => {
	it('reaches the frame like any other data attribute', () => {
		render(
			<>
				<Input aria-label="Name" testId="name" data-auto-grow="mine" />
				<Input.Password aria-label="Password" testId="password" data-auto-grow="mine" />
				<Input.Number aria-label="Count" testId="count" data-auto-grow="mine" />
			</>,
		);

		expect(screen.getByTestId('name')).toHaveAttribute('data-auto-grow', 'mine');
		expect(screen.getByTestId('password')).toHaveAttribute('data-auto-grow', 'mine');
		expect(screen.getByTestId('count')).toHaveAttribute('data-auto-grow', 'mine');
	});
});

describe('Input.Number', () => {
	it('reports the parsed value, and null when cleared', async () => {
		const onChange = vi.fn();
		const user = userEvent.setup();
		render(<Input.Number aria-label="Count" defaultValue={5} onChange={onChange} testId="count" />);

		const field = screen.getByRole('textbox');
		await user.clear(field);

		expect(onChange).toHaveBeenLastCalledWith(null);

		await user.type(field, '42');

		expect(onChange).toHaveBeenLastCalledWith(42);
	});

	it('steps with the buttons and stays inside min and max', async () => {
		const onChange = vi.fn();
		const user = userEvent.setup();
		render(
			<Input.Number
				aria-label="Count"
				defaultValue={9}
				min={0}
				max={10}
				onChange={onChange}
				testId="count"
			/>,
		);

		const stepUp = screen.getByTestId('count-step-up');
		await user.click(stepUp);

		expect(onChange).toHaveBeenLastCalledWith(10);

		await user.click(stepUp);

		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it('steps with the arrow keys', async () => {
		const onChange = vi.fn();
		const user = userEvent.setup();
		render(<Input.Number aria-label="Count" defaultValue={5} onChange={onChange} testId="count" />);

		const field = screen.getByRole('textbox');
		field.focus();
		await user.keyboard('{ArrowUp}');

		expect(onChange).toHaveBeenLastCalledWith(6);

		await user.keyboard('{ArrowDown}{ArrowDown}');

		expect(onChange).toHaveBeenLastCalledWith(4);
	});

	it('hides the steppers with controls={false}', () => {
		render(<Input.Number aria-label="Count" controls={false} testId="count" />);

		expect(screen.queryByTestId('count-step-up')).toBeNull();
		expect(screen.queryByTestId('count-step-down')).toBeNull();
	});

	it('marks the frame as the number member with the shared attributes', () => {
		render(<Input.Number aria-label="Count" size="lg" status="warning" testId="count" />);

		const frame = screen.getByTestId('count');

		expect(frame).toHaveAttribute('data-slot', 'input');
		expect(frame).toHaveAttribute('data-member', 'number');
		expect(frame).toHaveAttribute('data-size', 'lg');
		expect(frame).toHaveAttribute('data-status', 'warning');
		expect(screen.getByTestId('count-status')).toBeInTheDocument();
	});

	it('blocks stepping while read-only', async () => {
		const onChange = vi.fn();
		const user = userEvent.setup();
		render(
			<Input.Number
				aria-label="Count"
				value={5}
				onChange={onChange}
				readOnly
				readOnlyTooltip={undefined}
				testId="count"
			/>,
		);

		await user.click(screen.getByTestId('count-step-up'));

		expect(onChange).not.toHaveBeenCalled();
	});
});
