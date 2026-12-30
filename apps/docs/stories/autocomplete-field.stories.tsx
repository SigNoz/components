import { AutocompleteField, type AutocompleteItemType } from '@signozhq/ui';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { allModes } from '../.storybook/modes.js';
import styles from './autocomplete-field.stories.module.css';
import { autocompleteArgTypes } from './shared/autocomplete-arg-types.js';
import { fieldLabelArgTypes, fieldParameters } from './shared/field-arg-types.js';
import { waitForEffects } from './shared/play.js';

const TEAMS: AutocompleteItemType[] = [
	{ type: 'item', value: 'payments', label: 'payments' },
	{ type: 'item', value: 'checkout', label: 'checkout' },
	{ type: 'item', value: 'platform', label: 'platform' },
];

/**
 * `AutocompleteField` is `Autocomplete` inside a `Field`, in one element. It is documented on the
 * `Autocomplete` page, `autocomplete.mdx`, so this file has no docs page of its own.
 */
const meta: Meta<typeof AutocompleteField> = {
	title: 'Primitive Components/Field/AutocompleteField',
	component: AutocompleteField,
	tags: ['!autodocs'],
	parameters: fieldParameters,
	argTypes: {
		...autocompleteArgTypes,
		...fieldLabelArgTypes,
		'aria-label': {
			control: 'text',
			description:
				'Not needed: the label names the field and the list. A name of your own still wins over the label.',
			table: { category: 'Accessibility', type: { summary: 'string' } },
		},
		'aria-labelledby': {
			control: 'text',
			description:
				'Not needed: the label names the field and the list. A name of your own still wins over the label.',
			table: { category: 'Accessibility', type: { summary: 'string' } },
		},
		id: {
			control: 'text',
			description:
				'Forwarded to the `<input>`. Without it the field generates one, and its label points at it.',
			table: { category: 'Accessibility', type: { summary: 'string' } },
		},
		testId: {
			control: 'text',
			description:
				'Forwarded to the frame as `data-testid`, and the stem every part is named from. The `<input>` is `${testId}-field`. The parts of the field take it as their prefix too.',
			table: { category: 'Testing', type: { summary: 'string' } },
		},
	},
	args: {
		label: 'Team',
		description: 'Who gets paged. Any name is accepted.',
		placeholder: 'Type a team...',
		items: TEAMS,
		onChange: fn(),
		onAfterChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AutocompleteField>;

export const Default: Story = {
	decorators: [
		(Story) => (
			<div className="story-container">
				<Story />
			</div>
		),
	],
	parameters: {
		// `States` holds the states of the field.
		chromatic: { disableSnapshot: true },
	},
	render: (args) => <AutocompleteField {...args} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const team = canvas.getByRole('combobox', { name: 'Team' });

		await waitForEffects();
		await userEvent.click(canvas.getByText('Team'));
		await expect(team).toHaveFocus();
		await expect(team).toHaveAttribute('aria-expanded', 'false');

		await userEvent.click(team);
		await expect(await screen.findByRole('listbox', { name: 'Team' })).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
	},
};

/**
 * The marker, the description and the status of the field, each wired to the `<input>`. The message
 * takes the place of the description in the same row. Every status tints the frame, and only
 * `danger` sets `aria-invalid`.
 */
export const States: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, modes: allModes },
		controls: { disable: true },
	},
	render: () => (
		<div className={`story-container-lg ${styles.stack}`}>
			<AutocompleteField label="Name" placeholder="Type a name..." items={[]} />
			<AutocompleteField
				label="Team"
				required
				description="Who gets paged."
				placeholder="Type a team..."
				items={TEAMS}
			/>
			<AutocompleteField
				label="Region"
				labelTooltip="Applies to new services only."
				description="Where the service runs."
				items={[]}
				defaultValue="eu"
			/>
			<AutocompleteField
				label="Owner"
				required
				error="Pick a team to continue."
				placeholder="Type a team..."
				items={TEAMS}
			/>
			<AutocompleteField
				label="Backup"
				status="warning"
				message="This team is not listed yet."
				items={TEAMS}
				defaultValue="search"
			/>
			<AutocompleteField
				label="Reviewer"
				status="success"
				message="This team is on call."
				items={TEAMS}
				defaultValue="platform"
			/>
			<AutocompleteField
				label="Billing"
				description="Who pays for it."
				items={TEAMS}
				defaultValue="payments"
				disabled
				disabledTooltip="Ask an admin to change the team"
			/>
		</div>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await waitForEffects();

		const team = canvas.getByRole('combobox', { name: 'Team' });

		await expect(team).toHaveAttribute('aria-required', 'true');
		await expect(team).not.toHaveAttribute('aria-invalid');
		await expect(team).toHaveAccessibleDescription('Who gets paged.');

		const owner = canvas.getByRole('combobox', { name: 'Owner' });

		await expect(owner).toHaveAttribute('aria-invalid', 'true');
		await expect(owner).toHaveAccessibleDescription('Pick a team to continue.');
		await expect(canvas.getByRole('combobox', { name: 'Backup' })).not.toHaveAttribute(
			'aria-invalid',
		);
	},
};
