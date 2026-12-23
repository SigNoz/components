import { Search } from '@signozhq/icons';
import { Input, type InputProps, InputSize, Typography } from '@signozhq/ui';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
	type ComponentProps,
	type CSSProperties,
	Fragment,
	type ReactElement,
	type ReactNode,
	useState,
} from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { allModes } from '../.storybook/modes.js';
import { inputArgTypes, inputParameters } from './shared/input-arg-types.js';
import styles from './input.stories.module.css';

const meta: Meta<typeof Input> = {
	title: 'Primitive Components/Input',
	component: Input,
	parameters: inputParameters,
	argTypes: inputArgTypes,
	args: {
		placeholder: 'For eg. Simpsonville...',
		'aria-label': 'Organisation name',
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof Input>;

export const Default: Story = {
	decorators: [
		(Story) => (
			<div className="story-container">
				<Story />
			</div>
		),
	],
	parameters: {
		// Every state it can be driven into is covered by `Showcase`.
		chromatic: { disableSnapshot: true },
	},
};

/**
 * `hover` cannot be reached by a snapshot on its own, so `storybook-addon-pseudo-states` forces it
 * through the `[data-pseudo]` selectors in the story parameters. The ring follows the frame's
 * `data-focus-visible`, which the frame keeps when it is passed in, so `focus` passes it.
 * `disabled` and `readOnly` are real props, so they need no pseudo.
 *
 * Each cell holds an empty field, then a filled one. The empty one is where the placeholder
 * color shows, including its hover color.
 */
const STATES = ['default', 'hover', 'focus', 'disabled', 'readonly'] as const;

type State = (typeof STATES)[number];

type LockedProps = Pick<
	InputProps,
	'disabled' | 'disabledTooltip' | 'readOnly' | 'readOnlyTooltip'
> & {
	'data-pseudo'?: 'hover';
	'data-focus-visible'?: true;
};

function stateProps(state: State): LockedProps {
	switch (state) {
		case 'disabled':
			return { disabled: true, disabledTooltip: 'Ask an admin to unlock this field' };
		case 'readonly':
			return { readOnly: true, readOnlyTooltip: 'Saving your changes' };
		case 'hover':
			return { 'data-pseudo': 'hover' };
		case 'focus':
			return { 'data-focus-visible': true };
		default:
			return {};
	}
}

type Appearance = {
	id: string;
	label: string;
	props: Pick<InputProps, 'size' | 'status' | 'variant'>;
};

const APPEARANCES: Appearance[] = [
	{ id: 'sm', label: 'sm', props: { size: 'sm' } },
	{ id: 'md', label: 'md', props: {} },
	{ id: 'lg', label: 'lg', props: { size: 'lg' } },
	{ id: 'success', label: 'success', props: { status: 'success' } },
	{ id: 'warning', label: 'warning', props: { status: 'warning' } },
	{ id: 'danger', label: 'danger', props: { status: 'danger' } },
	{ id: 'unstyled', label: 'unstyled', props: { variant: 'unstyled' } },
];

const LONG_VALUE = 'Springfield Heights Observatory, 1842 West Canary Lane';

const SIZES = Object.values(InputSize);
const LONG_PLACEHOLDER = 'Describe what happened, who saw it and what you tried. '.repeat(8);
const TWELVE_LINES = Array.from({ length: 12 }, (_, index) => `Line ${index + 1}`).join('\n');

type TextAreaCase = {
	id: string;
	label: string;
	props: Pick<
		ComponentProps<typeof Input.TextArea>,
		'defaultValue' | 'maxRows' | 'placeholder' | 'rows' | 'status'
	>;
};

const TEXTAREA_CASES: TextAreaCase[] = [
	{ id: 'fixed', label: 'without maxRows', props: {} },
	{
		id: 'empty',
		label: 'empty, long placeholder',
		props: { maxRows: 5, placeholder: LONG_PLACEHOLDER },
	},
	{
		id: 'grown',
		label: 'grown',
		props: { maxRows: 5, status: 'danger', defaultValue: 'Line 1\nLine 2\nLine 3' },
	},
	{ id: 'full', label: 'at the maximum', props: { maxRows: 5, defaultValue: TWELVE_LINES } },
	{
		id: 'below',
		label: 'maxRows below rows',
		props: { rows: 3, maxRows: 1, defaultValue: TWELVE_LINES },
	},
];

function matrixStyle(columns: number): CSSProperties {
	return { '--matrix-columns': columns } as CSSProperties;
}

function MatrixHeader({ columns }: { columns: readonly string[] }): ReactElement {
	return (
		<>
			<span />
			{columns.map((column) => (
				<Typography
					key={column}
					variant="label"
					size="small"
					weight="medium"
					color="inherit"
					as="span"
					textOverflow="visible"
				>
					{column}
				</Typography>
			))}
		</>
	);
}

function Field({ children }: { children: ReactNode }): ReactElement {
	return <div className={styles.field}>{children}</div>;
}

function StateCell({ appearance, state }: { appearance: Appearance; state: State }): ReactElement {
	const shared = { ...appearance.props, ...stateProps(state) };

	return (
		<div className={styles.stateCell}>
			<Field>
				<Input
					{...shared}
					placeholder="For eg. Simpsonville..."
					aria-label={`${appearance.label} ${state} empty`}
				/>
			</Field>
			<Field>
				<Input {...shared} defaultValue="Springfield" aria-label={`${appearance.label} ${state}`} />
			</Field>
		</div>
	);
}

function Row({ label, children }: { label: string; children: ReactNode }): ReactElement {
	return (
		<>
			<Typography
				variant="label"
				size="small"
				weight="medium"
				color="inherit"
				as="span"
				textOverflow="visible"
			>
				{label}
			</Typography>
			{children}
		</>
	);
}

function Section({
	title,
	description,
	children,
}: {
	title: string;
	description: ReactNode;
	children: ReactNode;
}): ReactElement {
	return (
		<div className="story-section">
			<Typography
				variant="paragraph"
				size="base"
				weight="bold"
				color="inherit"
				as="p"
				textOverflow="wrap"
			>
				{title}
			</Typography>
			<Typography
				variant="paragraph"
				size="small"
				weight="regular"
				color="inherit"
				as="p"
				textOverflow="wrap"
			>
				{description}
			</Typography>
			{children}
		</div>
	);
}

export const Showcase: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, modes: allModes },
		controls: { disable: true },
		pseudo: {
			// The hover border is on the frame. The toggle and the steppers paint their own hover.
			hover:
				'[data-pseudo="hover"], [data-pseudo="hover"] [data-slot="input-password-toggle"], [data-pseudo="hover"] [data-slot="input-step-up"], [data-pseudo="hover"] [data-slot="input-step-down"]',
		},
	},
	render: () => (
		<div className={`story-container-full ${styles.columnLayout}`}>
			<Section
				title="States"
				description="One row per appearance, one column per state, each cell empty then filled. sm is 24px, md is 32px, lg is 40px, and the text size does not change. Hover darkens the border and the placeholder, and never while a status, disabled, or read-only is set: the status border wins. danger also announces itself as aria-invalid. Success is confirmation of a completed check, not a resting state for a valid field. Disabled fades to 0.6, read-only to 0.8. Unstyled drops the border and the background and keeps the focus ring."
			>
				<div
					className={`${styles.matrix} ${styles.marginTopMedium}`}
					style={matrixStyle(STATES.length)}
				>
					<MatrixHeader columns={['default', 'hover', 'focus', 'disabled', 'read-only']} />
					{APPEARANCES.map((appearance) => (
						<Fragment key={appearance.id}>
							<Typography
								variant="label"
								size="small"
								weight="medium"
								color="inherit"
								as="span"
								textOverflow="visible"
							>
								{appearance.label}
							</Typography>
							{STATES.map((state) => (
								<StateCell
									key={`${appearance.id}-${state}`}
									appearance={appearance}
									state={state}
								/>
							))}
						</Fragment>
					))}
				</div>
			</Section>

			<Section
				title="Focus ring"
				description="The ring is the one focus signal, drawn on keyboard focus only. noFocusRing removes it. On an unstyled field the ring is all that marks focus, so the two do not go together."
			>
				<div className={`${styles.matrix} ${styles.marginTopMedium}`} style={matrixStyle(2)}>
					<MatrixHeader columns={['focus', 'noFocusRing']} />
					<Typography
						variant="label"
						size="small"
						weight="medium"
						color="inherit"
						as="span"
						textOverflow="visible"
					>
						default
					</Typography>
					<Field>
						<Input data-focus-visible defaultValue="Springfield" aria-label="Focused" />
					</Field>
					<Field>
						<Input
							data-focus-visible
							noFocusRing
							defaultValue="Springfield"
							aria-label="No focus ring"
						/>
					</Field>
					<Typography
						variant="label"
						size="small"
						weight="medium"
						color="inherit"
						as="span"
						textOverflow="visible"
					>
						unstyled
					</Typography>
					<Field>
						<Input
							data-focus-visible
							variant="unstyled"
							defaultValue="Springfield"
							aria-label="Unstyled focused"
						/>
					</Field>
					<Field>
						<Input
							data-focus-visible
							variant="unstyled"
							noFocusRing
							defaultValue="Springfield"
							aria-label="Unstyled no focus ring"
						/>
					</Field>
				</div>
			</Section>

			<Section
				title="Prefix and suffix"
				description="Slots inside the field, before and after the text. The status icon renders after the suffix."
			>
				<div className={`${styles.rows} ${styles.marginTopMedium}`}>
					<Row label="prefix icon">
						<Field>
							<Input
								prefix={<Search />}
								placeholder="For eg. Simpsonville..."
								aria-label="Prefix"
							/>
						</Field>
					</Row>
					<Row label="suffix text">
						<Field>
							<Input
								suffix={
									<Typography
										variant="label"
										size="small"
										weight="regular"
										color="inherit"
										as="span"
										textOverflow="visible"
									>
										ms
									</Typography>
								}
								placeholder="500"
								aria-label="Suffix"
							/>
						</Field>
					</Row>
					<Row label="both, with a status">
						<Field>
							<Input
								prefix={<Search />}
								suffix={
									<Typography
										variant="label"
										size="small"
										weight="regular"
										color="inherit"
										as="span"
										textOverflow="visible"
									>
										ms
									</Typography>
								}
								status="danger"
								placeholder="500"
								aria-label="Both"
							/>
						</Field>
					</Row>
					<Row label="sm, with a prefix">
						<Field>
							<Input
								size="sm"
								prefix={<Search />}
								placeholder="For eg. Simpsonville..."
								aria-label="Small prefix"
							/>
						</Field>
					</Row>
					<Row label="lg, with a prefix">
						<Field>
							<Input
								size="lg"
								prefix={<Search />}
								placeholder="For eg. Simpsonville..."
								aria-label="Large prefix"
							/>
						</Field>
					</Row>
				</div>
			</Section>

			<Section
				title="Long value"
				description="The dashed outline is the parent. The field fills it and the text scrolls inside, so a long value never pushes the prefix, the suffix, or the status icon out."
			>
				<div className={`${styles.rows} ${styles.marginTopMedium}`}>
					<Row label="long value">
						<div className={styles.bounded}>
							<Input defaultValue={LONG_VALUE} aria-label="Long value" />
						</div>
					</Row>
					<Row label="with prefix and suffix">
						<div className={styles.bounded}>
							<Input
								prefix={<Search />}
								suffix={
									<Typography
										variant="label"
										size="small"
										weight="regular"
										color="inherit"
										as="span"
										textOverflow="visible"
									>
										ms
									</Typography>
								}
								defaultValue={LONG_VALUE}
								aria-label="Long value with slots"
							/>
						</div>
					</Row>
					<Row label="with a status">
						<div className={styles.bounded}>
							<Input
								prefix={<Search />}
								suffix={
									<Typography
										variant="label"
										size="small"
										weight="regular"
										color="inherit"
										as="span"
										textOverflow="visible"
									>
										ms
									</Typography>
								}
								status="danger"
								defaultValue={LONG_VALUE}
								aria-label="Long value with status"
							/>
						</div>
					</Row>
					<Row label="textarea">
						<div className={styles.bounded}>
							<Input.TextArea rows={4} defaultValue={LONG_VALUE} aria-label="Long description" />
						</div>
					</Row>
				</div>
			</Section>

			<Section
				title="Disabled and read-only"
				description="Read-only outranks disabled. With both, the field is only read-only: it keeps its tab stop and its value stays selectable."
			>
				<div className={`${styles.rows} ${styles.marginTopMedium}`}>
					<Row label="both">
						<Field>
							<Input
								disabled
								disabledTooltip="Ask an admin to unlock this field"
								readOnly
								readOnlyTooltip="Saving your changes"
								defaultValue="Springfield"
								aria-label="Read-only outranks disabled"
							/>
						</Field>
					</Row>
				</div>
			</Section>

			<Section
				title="Width"
				description="The field fills its parent. width and maxWidth bound it without a wrapper."
			>
				<div className={`${styles.rows} ${styles.marginTopMedium}`}>
					<Row label="width 240">
						<Input width={240} placeholder="For eg. Simpsonville..." aria-label="Width 240" />
					</Row>
					<Row label="maxWidth 240">
						<Input
							maxWidth={240}
							placeholder="For eg. Simpsonville..."
							aria-label="Max width 240"
						/>
					</Row>
				</div>
			</Section>

			<Section
				title="Members"
				description="Input.Password, Input.TextArea and Input.Number keep the same frame. The password toggle and the number steppers show their hover color in the hover column. A textarea grows with its rows and aligns the status icon with the first line."
			>
				<div
					className={`${styles.matrix} ${styles.marginTopMedium}`}
					style={matrixStyle(STATES.length)}
				>
					<MatrixHeader columns={['default', 'hover', 'focus', 'disabled', 'read-only']} />
					<Typography
						variant="label"
						size="small"
						weight="medium"
						color="inherit"
						as="span"
						textOverflow="visible"
					>
						password
					</Typography>
					{STATES.map((state) => (
						<Field key={`password-${state}`}>
							<Input.Password
								{...stateProps(state)}
								placeholder="Enter password"
								autoComplete="new-password"
								aria-label={`Password ${state}`}
							/>
						</Field>
					))}
					<Typography
						variant="label"
						size="small"
						weight="medium"
						color="inherit"
						as="span"
						textOverflow="visible"
					>
						textarea
					</Typography>
					{STATES.map((state) => (
						<Field key={`textarea-${state}`}>
							<Input.TextArea
								{...stateProps(state)}
								rows={3}
								defaultValue={'Line one\nLine two'}
								aria-label={`Description ${state}`}
							/>
						</Field>
					))}
					<Typography
						variant="label"
						size="small"
						weight="medium"
						color="inherit"
						as="span"
						textOverflow="visible"
					>
						number
					</Typography>
					{STATES.map((state) => (
						<Field key={`number-${state}`}>
							<Input.Number
								{...stateProps(state)}
								defaultValue={3}
								min={0}
								max={10}
								aria-label={`Count ${state}`}
							/>
						</Field>
					))}
				</div>
			</Section>

			<Section
				title="Member details"
				description="The status icon on a textarea sits on the first line. The step buttons disable at min and max. controls={false} removes them. A number takes the same prefix slot as a text field."
			>
				<div className={`${styles.rows} ${styles.marginTopMedium}`}>
					<Row label="textarea, danger">
						<Field>
							<Input.TextArea
								rows={3}
								status="danger"
								defaultValue={'Line one\nLine two'}
								aria-label="Description danger"
							/>
						</Field>
					</Row>
					<Row label="number at min">
						<Field>
							<Input.Number defaultValue={0} min={0} max={10} aria-label="Count at min" />
						</Field>
					</Row>
					<Row label="number at max">
						<Field>
							<Input.Number defaultValue={10} min={0} max={10} aria-label="Count at max" />
						</Field>
					</Row>
					<Row label="number, no controls">
						<Field>
							<Input.Number
								defaultValue={3}
								min={0}
								max={10}
								controls={false}
								aria-label="Count without controls"
							/>
						</Field>
					</Row>
					<Row label="number, lg, prefix">
						<Field>
							<Input.Number
								size="lg"
								defaultValue={3}
								prefix={<Search />}
								aria-label="Large count"
							/>
						</Field>
					</Row>
					<Row label="number, sm">
						<Field>
							<Input.Number size="sm" defaultValue={3} min={0} max={10} aria-label="Small count" />
						</Field>
					</Row>
					<Row label="password, sm">
						<Field>
							<Input.Password
								size="sm"
								placeholder="Enter password"
								autoComplete="new-password"
								aria-label="Small password"
							/>
						</Field>
					</Row>
					<Row label="textarea, sm, danger">
						<Field>
							<Input.TextArea
								size="sm"
								rows={3}
								status="danger"
								defaultValue={'Line one\nLine two'}
								aria-label="Small description danger"
							/>
						</Field>
					</Row>
				</div>
			</Section>

			<Section
				title="Text area that grows"
				description="With maxRows the field starts at rows, grows with its content up to maxRows lines, then scrolls. An empty field stays at rows whatever the length of its placeholder, and a maxRows below rows keeps it at rows. In a parent sized by its content, the dashed outline, it is as wide as a field without maxRows."
			>
				<div
					className={`${styles.matrix} ${styles.marginTopMedium}`}
					style={matrixStyle(SIZES.length)}
				>
					<MatrixHeader columns={SIZES} />
					{TEXTAREA_CASES.map(({ id, label, props }) => (
						<Row key={id} label={label}>
							{SIZES.map((size) => (
								<Field key={size}>
									<Input.TextArea
										{...props}
										size={size}
										aria-label={`${label} ${size}`}
										testId={`${size}-${id}`}
									/>
								</Field>
							))}
						</Row>
					))}
				</div>
				<div className={`${styles.rows} ${styles.marginTopMedium}`}>
					<Row label="content-sized, without maxRows">
						<div className={`${styles.bounded} ${styles.fitContent}`}>
							<Input.TextArea aria-label="Content-sized fixed" testId="fit-fixed" />
						</div>
					</Row>
					<Row label="content-sized, maxRows">
						<div className={`${styles.bounded} ${styles.fitContent}`}>
							<Input.TextArea
								maxRows={3}
								defaultValue={LONG_PLACEHOLDER}
								aria-label="Content-sized maxRows"
								testId="fit-grow"
							/>
						</div>
					</Row>
				</div>
			</Section>
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const height = (testId: string) => canvas.getByTestId(testId).getBoundingClientRect().height;
		const width = (testId: string) => canvas.getByTestId(`${testId}-field`).offsetWidth;
		const lines = (testId: string) => {
			const field = canvas.getByTestId(`${testId}-field`);
			return field.clientHeight / parseFloat(getComputedStyle(field).lineHeight);
		};

		for (const size of SIZES) {
			await expect(height(`${size}-empty`)).toBe(height(`${size}-fixed`));
			await expect(lines(`${size}-grown`)).toBe(3);
			await expect(lines(`${size}-full`)).toBe(5);
			await expect(lines(`${size}-below`)).toBe(3);
			await expect(width(`${size}-full`)).toBe(width(`${size}-fixed`));
		}
		await expect(getComputedStyle(canvas.getByTestId('md-fixed-field')).resize).toBe('vertical');
		await expect(getComputedStyle(canvas.getByTestId('md-full-field')).resize).toBe('none');
		// The native width depends on the font and on the scrollbars of the system. A field as wide as
		// its text would be many times wider.
		await expect(width('fit-grow')).toBeLessThan(width('fit-fixed') * 1.5);
	},
};

function ControlledInput(): ReactElement {
	const [value, setValue] = useState('');

	return (
		<Input
			aria-label="Organisation name"
			placeholder="For eg. Simpsonville..."
			value={value}
			onChange={(event) => setValue(event.target.value)}
			testId="controlled-input"
		/>
	);
}

export const Typing: Story = {
	parameters: {
		chromatic: { disableSnapshot: true },
		controls: { disable: true },
	},
	decorators: [
		(Story) => (
			<div className="story-container">
				<Story />
			</div>
		),
	],
	render: () => <ControlledInput />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole('textbox');

		await userEvent.type(field, 'Simpsonville');

		await expect(field).toHaveValue('Simpsonville');
	},
};

export const DisabledTooltip: Story = {
	parameters: {
		chromatic: { disableSnapshot: true },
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
		<Input
			aria-label="Organisation name"
			disabled
			disabledTooltip="Ask an admin to unlock this field"
			testId="disabled-input"
		/>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await userEvent.hover(canvas.getByTestId('disabled-input'));

		await waitFor(() => {
			expect(document.body).toHaveTextContent('Ask an admin to unlock this field');
		});
	},
};
