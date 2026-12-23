import { Button, Input, InputField } from '@signozhq/ui';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ReactElement, useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';
import { inputArgTypes, inputParameters } from './shared/input-arg-types.js';
import styles from './input.stories.module.css';

/**
 * The static members of `Input`, grouped under `Input/Components` in the sidebar. They are
 * documented on the `Input` page, `input.mdx`, so this file has no docs page of its own.
 */
const meta: Meta<typeof Input> = {
	title: 'Primitive Components/Input/Components',
	component: Input,
	tags: ['!autodocs'],
	parameters: inputParameters,
	argTypes: inputArgTypes,
};

export default meta;

/**
 * `Input.Password` is `Input` with a visibility toggle in the suffix slot: no `type`, no `suffix`.
 */
export const Password: StoryObj<typeof Input.Password> = {
	decorators: [
		(Story) => (
			<div className="story-container">
				<Story />
			</div>
		),
	],
	args: {
		placeholder: 'Enter password',
		'aria-label': 'Password',
		autoComplete: 'new-password',
	},
	parameters: {
		controls: { exclude: ['type', 'suffix'] },
	},
	render: (args) => <Input.Password {...args} />,
};

/**
 * `Input.TextArea` is as tall as its `rows`, or grows with its content up to `maxRows`. It has no
 * `prefix`/`suffix`: adornments belong to a one-line field.
 */
export const TextArea: StoryObj<typeof Input.TextArea> = {
	decorators: [
		(Story) => (
			<div className="story-container">
				<Story />
			</div>
		),
	],
	args: {
		placeholder: 'Describe the incident...',
		'aria-label': 'Description',
		rows: 2,
		size: 'lg',
		noFocusRing: false,
	},
	parameters: {
		controls: { exclude: ['type', 'prefix', 'suffix'] },
	},
	argTypes: {
		rows: {
			control: 'number',
			description: 'The native attribute: how many lines tall the field starts.',
			table: { category: 'Appearance', type: { summary: 'number' } },
		},
		maxRows: {
			control: 'number',
			description:
				'Makes the field grow with its content, from `rows` up to this many lines, then scroll. The resize handle is off while it does. A value below `rows` keeps the field at `rows`. An older browser without CSS `field-sizing` keeps the field at `rows`, with the resize handle.',
			table: { category: 'Appearance', type: { summary: 'number' } },
		},
	},
	render: (args) => <Input.TextArea {...args} />,
};

const TWELVE_LINES = Array.from({ length: 12 }, (_, index) => `Line ${index + 1}`).join('\n');

function ControlledTextArea(): ReactElement {
	const [value, setValue] = useState('');

	return (
		<div className={styles.stateCell}>
			<InputField.TextArea
				label="Controlled"
				maxRows={5}
				value={value}
				onChange={(event) => setValue(event.target.value)}
				testId="controlled"
			/>
			<Button variant="outlined" color="secondary" size="md" onClick={() => setValue(TWELVE_LINES)}>
				Fill
			</Button>
			<Button variant="outlined" color="secondary" size="md" onClick={() => setValue('')}>
				Clear
			</Button>
		</div>
	);
}

/**
 * With `maxRows` the field follows its content as the user types, when a controlled value changes
 * and when a form resets. The heights it takes are in the `Showcase` story.
 */
export const TextAreaMaxRows: StoryObj<typeof Input.TextArea> = {
	parameters: {
		controls: { disable: true },
	},
	decorators: [
		(Story) => (
			<div className="story-container">
				<Story />
			</div>
		),
	],
	render: () => (
		<div className={styles.columnLayout}>
			<ControlledTextArea />
			<form className={styles.stateCell}>
				<InputField.TextArea label="Uncontrolled" maxRows={5} testId="uncontrolled" />
				<Button type="reset" variant="outlined" color="secondary" size="md">
					Reset
				</Button>
			</form>
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const lines = (testId: string) => {
			const field = canvas.getByTestId(`${testId}-field`);
			return field.clientHeight / parseFloat(getComputedStyle(field).lineHeight);
		};

		const controlled = canvas.getByRole('textbox', { name: 'Controlled' });
		await userEvent.type(controlled, 'one{Enter}two{Enter}three{Enter}four');
		await expect(lines('controlled')).toBe(4);
		await userEvent.type(controlled, '{Backspace>6/}');
		await expect(lines('controlled')).toBe(3);
		await userEvent.click(canvas.getByRole('button', { name: 'Fill' }));
		await expect(lines('controlled')).toBe(5);
		await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
		await expect(lines('controlled')).toBe(2);

		const uncontrolled = canvas.getByRole('textbox', { name: 'Uncontrolled' });
		await userEvent.type(uncontrolled, 'one{Enter}two{Enter}three{Enter}four');
		await expect(lines('uncontrolled')).toBe(4);
		await userEvent.click(canvas.getByRole('button', { name: 'Reset' }));
		await expect(lines('uncontrolled')).toBe(2);
	},
};

/**
 * `Input.Number` holds a number, `null` while empty. `onChange` reports the parsed value, not the
 * event, so it is not a target for react-hook-form's `register()` spread; use a `Controller`.
 */
export const Number: StoryObj<typeof Input.Number> = {
	decorators: [
		(Story) => (
			<div className="story-container">
				<Story />
			</div>
		),
	],
	args: {
		'aria-label': 'Replica count',
		defaultValue: 3,
		min: 0,
		max: 100,
		step: 1,
		onChange: fn(),
	},
	parameters: {
		controls: { exclude: ['type'] },
	},
	argTypes: {
		value: {
			control: false,
			description:
				'The controlled value. `null` is the empty field. `undefined` on the first render leaves the field uncontrolled, and a value that arrives later is followed, with a warning. Once controlled, `undefined` shows it empty.',
			table: { category: 'Content', type: { summary: 'number | null' } },
		},
		defaultValue: {
			control: 'number',
			description: 'The value on first render, for a field that keeps its own state.',
			table: { category: 'Content', type: { summary: 'number' } },
		},
		onChange: {
			control: false,
			description:
				'Called with the parsed value on every change: typing, the step buttons, the arrow keys. `null` is the field going empty.',
			table: { category: 'Events', type: { summary: '(value: number | null) => void' } },
		},
		min: {
			control: 'number',
			description: 'The smallest value the steppers and the arrow keys reach.',
			table: { category: 'Content', type: { summary: 'number' } },
		},
		max: {
			control: 'number',
			description: 'The largest value the steppers and the arrow keys reach.',
			table: { category: 'Content', type: { summary: 'number' } },
		},
		step: {
			control: 'number',
			description:
				'How far one step moves the value. `Shift` steps by `largeStep` (10 by default).',
			table: { category: 'Content', type: { summary: 'number' }, defaultValue: { summary: '1' } },
		},
		controls: {
			control: 'boolean',
			description: 'Renders the step buttons at the trailing edge of the field.',
			table: {
				category: 'Appearance',
				type: { summary: 'boolean' },
				defaultValue: { summary: 'true' },
			},
		},
	},
	// Remounts on a new `defaultValue`, since the value is uncontrolled.
	render: (args) => <Input.Number key={String(args.defaultValue)} {...args} />,
};
