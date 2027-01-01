import { Code, Database, GitBranch, Plus, Terminal } from '@signozhq/icons';
import {
	Button,
	Combobox,
	type ComboboxAllItemType,
	type ComboboxItemType,
	type ComboboxOptionItemType,
	type ComboboxProps,
	Typography,
} from '@signozhq/ui';
import { ForceOpenProvider } from '@signozhq/ui/testing';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ReactElement, type ReactNode, useEffect, useState } from 'react';
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { allModes } from '../.storybook/modes.js';
import styles from './combobox.stories.module.css';
import { comboboxArgTypes } from './shared/combobox-arg-types.js';
import { findPressableRow, waitForEffects } from './shared/play.js';

const meta: Meta<typeof Combobox> = {
	title: 'Composed Components/Combobox',
	component: Combobox,
	argTypes: comboboxArgTypes,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;
type Story = StoryObj<typeof Combobox>;

function option(
	value: string,
	label: string,
	extra?: Partial<ComboboxOptionItemType>,
): ComboboxOptionItemType {
	return { type: 'item', value, label, ...extra } as ComboboxOptionItemType;
}

const FRAMEWORKS: ComboboxOptionItemType[] = [
	option('react', 'React'),
	option('vue', 'Vue'),
	option('angular', 'Angular'),
	option('svelte', 'Svelte'),
];

const DEPLOYMENTS: ComboboxOptionItemType[] = [
	option('checkout-worker', 'checkout-worker-production'),
	option('checkout', 'checkout'),
	option('cart', 'cart'),
	option('billing', 'billing'),
	option('shipping', 'shipping'),
	option('search', 'search'),
	option('inventory', 'inventory'),
	option('payments', 'payments'),
];

/**
 * The playground the Controls table drives.
 */
export const Default: Story = {
	args: {
		items: FRAMEWORKS,
		placeholder: 'Select a framework...',
		'aria-label': 'Framework',
		searchInputProps: { placeholder: 'Search frameworks' },
		onChange: fn(),
		onAfterChange: fn(),
		onRenderedItemsChange: fn(),
	},
	parameters: {
		// Playground: every state the trigger and the popup can be driven into is held at once by
		// `ComboboxShowcase`.
		chromatic: { disableSnapshot: true },
	},
	render: (args) => (
		<div className={styles.playground}>
			<Combobox {...args} />
		</div>
	),
};

const TECHNOLOGIES: ComboboxItemType[] = [
	{ type: 'group', value: 'frameworks', label: 'Frameworks', items: FRAMEWORKS },
	{ type: 'separator', value: 'after-frameworks' },
	{
		type: 'group',
		value: 'languages',
		label: 'Languages',
		items: [
			option('javascript', 'JavaScript'),
			option('typescript', 'TypeScript'),
			option('python', 'Python'),
			option('go', 'Go'),
			option('rust', 'Rust'),
		],
	},
];

const TOOLS: ComboboxOptionItemType[] = [
	option('react', 'React', {
		prefix: <Code />,
		suffix: (
			<Typography
				as="span"
				variant="label"
				size="small"
				weight="regular"
				color="secondary"
				textOverflow="visible"
			>
				UI
			</Typography>
		),
	}),
	option('nodejs', 'Node.js', { prefix: <Terminal /> }),
	option('postgres', 'PostgreSQL', { prefix: <Database /> }),
	option('git', 'Git', { prefix: <GitBranch /> }),
];

const TOOLS_WITH_DISPLAY_VALUE: ComboboxOptionItemType[] = [
	option('postgres', 'PostgreSQL (primary)', { prefix: <Database />, displayValue: 'PostgreSQL' }),
];

const FILTERS: ComboboxItemType[] = [
	{
		type: 'group',
		value: 'suggestions',
		label: 'Suggestions',
		items: [
			{ type: 'hint', value: 'hint-status', label: 'status:', insertValue: 'status:' },
			{ type: 'hint', value: 'hint-priority', label: 'priority:', insertValue: 'priority:' },
		],
	},
	{
		type: 'group',
		value: 'status',
		label: 'Status',
		items: [
			option('status:active', 'Status: Active'),
			option('status:pending', 'Status: Pending'),
			option('status:closed', 'Status: Closed'),
		],
	},
	{
		type: 'group',
		value: 'priority',
		label: 'Priority',
		items: [
			option('priority:high', 'Priority: High'),
			option('priority:medium', 'Priority: Medium'),
			option('priority:low', 'Priority: Low'),
		],
	},
];

const DURATIONS: ComboboxOptionItemType[] = [
	option('15', '15 minutes', { searchMetadata: 'quarter hour 15m 900 seconds' }),
	option('30', '30 minutes', { searchMetadata: 'half hour 30m 1800 seconds' }),
	option('60', '1 hour', { searchMetadata: '60 minutes 1h 3600 seconds' }),
	option('1440', '1 day', { searchMetadata: '24 hours 1d daily' }),
];

const SERVICES_WITH_REASONS: ComboboxOptionItemType[] = [
	option('checkout', 'checkout-service'),
	option('payments', 'payments-service', {
		disabled: true,
		disabledTooltip: 'No data in the last 24 hours',
	}),
	option('long', 'frontend-proxy-edge-gateway-europe-west-1-production-canary'),
];

function names(prefix: string, count: number): ComboboxOptionItemType[] {
	return Array.from({ length: count }, (_, index) => {
		const name = `${prefix}-${String(index + 1).padStart(3, '0')}`;

		return option(name, name);
	});
}

const SERVICE_ROWS: ComboboxItemType[] = [
	{ type: 'hint', value: 'hint-team', label: 'team:', insertValue: 'team:' },
	{
		type: 'group',
		value: 'services',
		label: 'Services',
		items: [
			option('checkout', 'checkout'),
			option('cart', 'cart', { prefix: <Database /> }),
			option('search', 'search', { suffix: <GitBranch /> }),
			option('billing', 'billing', {
				disabled: true,
				disabledTooltip: 'No data in the last 24 hours',
			}),
			option('long', 'checkout-edge-gateway-europe-west-1-production-canary'),
		],
	},
];

const LOADED_SERVICES: ComboboxOptionItemType[] = [
	option('checkout', 'checkout'),
	option('cart', 'cart'),
	option('billing', 'billing'),
	option('shipping', 'shipping'),
	option('search', 'search'),
	option('inventory', 'inventory'),
];

const SERVICES = names('checkout-service', 200);

const HOSTS: ComboboxItemType[] = [
	{
		type: 'group',
		value: 'us-east-1',
		label: 'us-east-1 (100 hosts)',
		items: names('host-us-east-1', 100),
	},
	{
		type: 'group',
		value: 'eu-west-1',
		label: 'eu-west-1 (100 hosts)',
		items: names('host-eu-west-1', 100),
	},
];

const FRAMED_SERVICES: ComboboxOptionItemType[] = [
	option('checkout', 'checkout'),
	option('cart', 'cart'),
	option('billing', 'billing'),
];

const ALL_SERVICES: ComboboxAllItemType = {
	value: '__all__',
	label: 'All services',
	displayValue: 'All',
};

const FILTER_SERVICES = ['checkout', 'cart', 'billing', 'shipping', 'search', 'inventory'].map(
	(name) => option(name, name),
);

const ALL_ITEM_PROPS = {
	items: FILTER_SERVICES,
	multiple: true,
	allItem: ALL_SERVICES,
	maxDisplayedPills: 2,
	placeholder: 'Select services...',
	searchInputProps: { placeholder: 'Search services' },
} satisfies ComboboxProps;

const SERVICES_WITH_ALL: ComboboxOptionItemType[] = [
	option('', 'All services', { testId: 'service-all' }),
	option('checkout', 'checkout'),
	option('billing-worker', 'billing-worker'),
];

type TriggerRow = {
	id: string;
	label: string;
	note: ReactNode;
	props: ComboboxProps;
	/**
	 * Forced by `storybook-addon-pseudo-states`, for the states a snapshot cannot reach.
	 */
	pseudo?: 'hover' | 'focus';
	/**
	 * The name shown in the bordered frame the combobox sits in. No frame without it.
	 */
	frame?: string;
	/**
	 * Pressed on the trigger by `play`, for the chip states only the keyboard reaches.
	 */
	keys?: { key: string; shiftKey?: boolean; ctrlKey?: boolean }[];
};

/**
 * Closed triggers, one per thing the trigger can show.
 */
const TRIGGER_ROWS: TriggerRow[] = [
	{
		id: 'trigger-placeholder',
		label: 'placeholder',
		note: (
			<>
				Nothing selected, so the trigger shows <code>placeholder</code>.
			</>
		),
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
		},
	},
	{
		id: 'trigger-selected',
		label: 'selected',
		note: 'A string label goes into the trigger as it is.',
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
			defaultValue: 'react',
		},
	},
	{
		id: 'trigger-empty-value',
		label: 'empty string row',
		note: (
			<>
				A row holds <code>&apos;&apos;</code>, so the trigger shows it and not the placeholder.
			</>
		),
		props: {
			items: SERVICES_WITH_ALL,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			defaultValue: '',
		},
	},
	{
		id: 'trigger-prefix',
		label: 'prefix',
		note: (
			<>
				The selected row&apos;s <code>prefix</code> shows before the value, as it does in the list.
			</>
		),
		props: {
			items: TOOLS,
			placeholder: 'Select a tool...',
			searchInputProps: { placeholder: 'Search tools' },
			defaultValue: 'postgres',
		},
	},
	{
		id: 'trigger-display-value',
		label: 'item displayValue',
		note: (
			<>
				The row&apos;s <code>displayValue</code> takes the label&apos;s place in the trigger and in
				a chip.
			</>
		),
		props: {
			items: TOOLS_WITH_DISPLAY_VALUE,
			placeholder: 'Select a tool...',
			searchInputProps: { placeholder: 'Search tools' },
			defaultValue: 'postgres',
		},
	},
	{
		id: 'trigger-display-value-callback',
		label: 'displayValue callback',
		note: (
			<>
				The <code>displayValue</code> prop decides the trigger on its own, and runs while nothing is
				selected as well.
			</>
		),
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
			defaultValue: 'vue',
			displayValue: (item) => (item ? `Framework: ${item.value}` : 'Any framework'),
		},
	},
	{
		id: 'trigger-truncated',
		label: 'long value',
		note: 'The value ends in an ellipsis, and the full text shows in a tooltip on hover.',
		props: {
			items: SERVICES_WITH_REASONS,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			defaultValue: 'long',
		},
	},
	{
		id: 'trigger-multiple',
		label: 'multiple',
		note: 'One chip per selected value, each with a remove button of its own.',
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select frameworks...',
			searchInputProps: { placeholder: 'Search frameworks' },
			multiple: true,
			defaultValue: ['react', 'vue'],
		},
	},
	{
		id: 'trigger-max-pills',
		label: 'maxDisplayedPills',
		note: (
			<>
				<code>maxDisplayedPills=&#123;2&#125;</code> shows two chips and folds the rest into{' '}
				<code>+N</code>, whose tooltip lists them.
			</>
		),
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select frameworks...',
			searchInputProps: { placeholder: 'Search frameworks' },
			multiple: true,
			defaultValue: ['react', 'vue', 'angular', 'svelte'],
			maxDisplayedPills: 2,
		},
	},
	{
		id: 'trigger-all-item',
		label: 'allItem, on',
		note: (
			<>
				While <code>allItem</code> is on, its <code>displayValue</code> takes the place of the
				chips.
			</>
		),
		props: { ...ALL_ITEM_PROPS, allowClear: true, defaultValue: ['__all__'] },
	},
	{
		id: 'trigger-wrapped',
		label: 'chips that wrap',
		note: 'Chips that do not fit wrap, and the trigger grows to hold them.',
		props: {
			items: TECHNOLOGIES,
			placeholder: 'Select technologies...',
			searchInputProps: { placeholder: 'Search technologies' },
			multiple: true,
			defaultValue: ['react', 'vue', 'angular', 'svelte', 'typescript', 'python', 'rust'],
		},
	},
	{
		id: 'trigger-narrow-chip',
		label: 'chip wider than the trigger',
		note: 'A chip wider than a narrow trigger shrinks, and its label truncates before the remove button.',
		props: {
			items: SERVICES_WITH_REASONS,
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search services' },
			multiple: true,
			defaultValue: ['long', 'checkout'],
			width: '10rem',
		},
	},
	{
		id: 'trigger-single-line',
		label: 'maxDisplayedPills={1}, narrow',
		note: (
			<>
				With <code>maxDisplayedPills=&#123;1&#125;</code> the trigger stays one line high: the chip
				shrinks next to <code>+N</code>. Hover the chip for its full label, and <code>+N</code> for
				the names it hides.
			</>
		),
		props: {
			items: DEPLOYMENTS,
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search services' },
			multiple: true,
			defaultValue: DEPLOYMENTS.map(({ value }) => value),
			maxDisplayedPills: 1,
			width: '140px',
		},
	},
	{
		id: 'trigger-chip-active',
		label: 'active chip',
		note: (
			<>
				<code>ArrowLeft</code> on the closed trigger makes a chip active. <code>Backspace</code>{' '}
				removes it.
			</>
		),
		props: {
			items: DEPLOYMENTS,
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search services' },
			multiple: true,
			defaultValue: ['checkout', 'cart', 'billing'],
		},
		keys: [{ key: 'ArrowLeft' }, { key: 'ArrowLeft' }],
	},
	{
		id: 'trigger-chip-selected',
		label: 'selected chips',
		note: (
			<>
				<code>Shift</code> with an arrow selects several, to copy, cut or remove together. The ring
				is on the active one.
			</>
		),
		props: {
			items: DEPLOYMENTS,
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search services' },
			multiple: true,
			defaultValue: ['checkout', 'cart', 'billing'],
		},
		keys: [
			{ key: 'ArrowLeft', shiftKey: true },
			{ key: 'ArrowLeft', shiftKey: true },
		],
	},
	{
		id: 'trigger-chip-all',
		label: 'every value selected',
		note: (
			<>
				<code>Ctrl+A</code> selects every value, the ones behind <code>+N</code> included.
			</>
		),
		props: {
			items: DEPLOYMENTS,
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search services' },
			multiple: true,
			defaultValue: DEPLOYMENTS.map(({ value }) => value),
			maxDisplayedPills: 2,
		},
		keys: [{ key: 'a', ctrlKey: true }],
	},
	{
		id: 'trigger-clear',
		label: 'allowClear, hovered',
		note: (
			<>
				The chevron turns into a clear button while the pointer is over a combobox that has a value.{' '}
				<code>Delete</code> and <code>Backspace</code> on the focused trigger clear it too.
			</>
		),
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
			defaultValue: 'react',
			allowClear: true,
		},
		pseudo: 'hover',
	},
	{
		id: 'trigger-clear-multiple',
		label: 'allowClear, multiple, hovered',
		note: 'The same button, clearing every chip at once.',
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select frameworks...',
			searchInputProps: { placeholder: 'Search frameworks' },
			multiple: true,
			defaultValue: ['react', 'vue'],
			allowClear: true,
		},
		pseudo: 'hover',
	},
	{
		id: 'trigger-focus',
		label: 'focus-visible',
		note: 'The keyboard focus ring.',
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
			defaultValue: 'react',
		},
		pseudo: 'focus',
	},
	{
		id: 'trigger-invalid',
		label: 'aria-invalid',
		note: 'The border turns destructive, hovered or not.',
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
			defaultValue: 'react',
			'aria-invalid': true,
		},
	},
	{
		id: 'trigger-loading',
		label: 'loading',
		note: "A spinner takes the chevron's place, and the clear button never shows.",
		props: {
			items: [],
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
			loading: true,
		},
	},
	{
		id: 'trigger-disabled',
		label: 'disabled',
		note: (
			<>
				Never opens. The trigger keeps the focus and shows <code>disabledTooltip</code> on hover.
			</>
		),
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
			defaultValue: 'react',
			disabled: true,
			disabledTooltip: 'Pick a project first',
		},
	},
	{
		id: 'trigger-disabled-multiple',
		label: 'disabled, multiple',
		note: 'The chips lose their remove buttons.',
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select frameworks...',
			searchInputProps: { placeholder: 'Search frameworks' },
			multiple: true,
			defaultValue: ['react', 'vue'],
			disabled: true,
			disabledTooltip: undefined,
		},
	},
	{
		id: 'trigger-locked-values',
		label: 'removeDisabled row',
		note: (
			<>
				The chip of a selected <code>removeDisabled</code> row has no remove button and shows the
				row's <code>removeDisabledTooltip</code> on hover. The clear button and <code>Delete</code>{' '}
				leave it.
			</>
		),
		props: {
			items: [
				option('react', 'React', {
					removeDisabled: true,
					removeDisabledTooltip: 'You cannot detach React',
				}),
				...FRAMEWORKS.slice(1),
			],
			placeholder: 'Select frameworks...',
			searchInputProps: { placeholder: 'Search frameworks' },
			multiple: true,
			defaultValue: ['react', 'vue'],
			allowClear: true,
		},
	},
	{
		id: 'trigger-read-only',
		label: 'readOnly',
		note: (
			<>
				Keeps its colours, fades a little, hides its chevron, never opens, and shows{' '}
				<code>readOnlyTooltip</code> on hover.
			</>
		),
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select frameworks...',
			searchInputProps: { placeholder: 'Search frameworks' },
			multiple: true,
			defaultValue: ['react', 'vue'],
			readOnly: true,
			readOnlyTooltip: 'Managed by your admin',
		},
	},
	{
		id: 'trigger-unstyled',
		label: 'unstyled',
		note: 'Inside a frame that draws the border. The height and the padding stay.',
		props: {
			items: FRAMED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			variant: 'unstyled',
			defaultValue: 'checkout',
		},
		frame: 'service',
	},
	{
		id: 'trigger-unstyled-multiple',
		label: 'unstyled, multiple',
		note: 'The chips sit where they do in the default variant.',
		props: {
			items: FRAMED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			variant: 'unstyled',
			multiple: true,
			defaultValue: ['checkout', 'cart'],
		},
		frame: 'service',
	},
	{
		id: 'trigger-unstyled-truncated',
		label: 'unstyled, long value',
		note: 'The value ends in an ellipsis before the chevron, inside the frame.',
		props: {
			items: SERVICES_WITH_REASONS,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			variant: 'unstyled',
			defaultValue: 'long',
		},
		frame: 'service',
	},
	{
		id: 'trigger-unstyled-hover',
		label: 'unstyled, hovered',
		note: 'Hover draws no border.',
		props: {
			items: FRAMED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			variant: 'unstyled',
			defaultValue: 'checkout',
		},
		pseudo: 'hover',
		frame: 'service',
	},
	{
		id: 'trigger-unstyled-focus',
		label: 'unstyled, focus-visible',
		note: 'The keyboard focus ring stays.',
		props: {
			items: FRAMED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			variant: 'unstyled',
			defaultValue: 'checkout',
		},
		pseudo: 'focus',
		frame: 'service',
	},
	{
		id: 'trigger-unstyled-invalid',
		label: 'unstyled, aria-invalid',
		note: 'The destructive border still shows, since nothing else says it.',
		props: {
			items: FRAMED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			variant: 'unstyled',
			defaultValue: 'checkout',
			'aria-invalid': true,
		},
		frame: 'service',
	},
	{
		id: 'trigger-unstyled-disabled',
		label: 'unstyled, disabled',
		note: 'The text and the chevron fade. The frame keeps its own colours.',
		props: {
			items: FRAMED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			variant: 'unstyled',
			defaultValue: 'checkout',
			disabled: true,
			disabledTooltip: 'Pick a project first',
		},
		frame: 'service',
	},
];

type PopupCell = {
	id: string;
	title: string;
	note: ReactNode;
	props: ComboboxProps;
	/**
	 * Typed into the search row by `play`, for the states only a query reaches.
	 */
	query?: string;
};

/**
 * The popups the showcase holds open with `ForceOpenProvider`.
 */
const POPUP_CELLS: PopupCell[] = [
	{
		id: 'popup-single',
		title: 'Single select',
		note: 'The selected row carries the check. Picking a row selects it and closes the popup.',
		props: {
			items: FRAMEWORKS,
			defaultValue: 'vue',
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
		},
	},
	{
		id: 'popup-empty-value',
		title: 'Empty string row',
		note: (
			<>
				The row that holds <code>&apos;&apos;</code> carries the check like any other.
			</>
		),
		props: {
			items: SERVICES_WITH_ALL,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			defaultValue: '',
		},
	},
	{
		id: 'popup-groups',
		title: 'Groups',
		note: (
			<>
				A <code>group</code> row heads its rows, and a <code>separator</code> row draws a rule. A
				group the query empties goes away with its heading.
			</>
		),
		props: {
			items: TECHNOLOGIES,
			defaultValue: 'typescript',
			placeholder: 'Select a technology...',
			searchInputProps: { placeholder: 'Search technologies' },
		},
	},
	{
		id: 'popup-affixes',
		title: 'Prefix and suffix',
		note: (
			<>
				A row takes a <code>prefix</code> and a <code>suffix</code>, around the label. The check
				mark comes last.
			</>
		),
		props: {
			items: TOOLS,
			defaultValue: 'postgres',
			placeholder: 'Select a tool...',
			searchInputProps: { placeholder: 'Search tools' },
		},
	},
	{
		id: 'popup-multiple',
		title: 'Multiple',
		note: 'Every row carries a checkbox. Picking a row toggles it and leaves the popup open.',
		props: {
			items: FRAMEWORKS,
			multiple: true,
			defaultValue: ['react', 'svelte'],
			placeholder: 'Select frameworks...',
			searchInputProps: { placeholder: 'Search frameworks' },
		},
	},
	{
		id: 'popup-checkbox-start',
		title: 'Checkbox at the start',
		note: (
			<>
				<code>checkboxPosition=&quot;start&quot;</code> puts the checkbox before the label and the{' '}
				<code>prefix</code> after it. A hint keeps an empty space, so the labels line up.
			</>
		),
		props: {
			items: SERVICE_ROWS,
			multiple: true,
			checkboxPosition: 'start',
			defaultValue: ['checkout', 'search'],
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search services' },
		},
	},
	{
		id: 'popup-checkbox-start-create',
		title: 'Checkbox at the start, create row',
		note: 'The plus of the create row sits where the other rows have their checkbox.',
		props: {
			items: SERVICE_ROWS,
			multiple: true,
			checkboxPosition: 'start',
			allowCreate: true,
			defaultValue: ['checkout'],
			placeholder: 'Select services...',
			searchInputProps: { placeholder: 'Search services' },
		},
		query: 'c',
	},
	{
		id: 'popup-all-item-off',
		title: 'allItem, off',
		note: (
			<>
				<code>allItem</code> leads the list with a row that selects everything, as a value of its
				own.
			</>
		),
		props: { ...ALL_ITEM_PROPS, defaultValue: ['cart'] },
	},
	{
		id: 'popup-all-item-on',
		title: 'allItem, on',
		note: (
			<>
				Every row is drawn ticked, and <code>value</code> holds only <code>allItem.value</code>.
			</>
		),
		props: { ...ALL_ITEM_PROPS, defaultValue: ['__all__'] },
	},
	{
		id: 'popup-all-item-unticked',
		title: 'allItem, one row unticked',
		note: 'Pressing a row while everything is selected leaves every other row selected.',
		props: {
			...ALL_ITEM_PROPS,
			defaultValue: FILTER_SERVICES.map(({ value }) => value).filter((name) => name !== 'billing'),
		},
	},
	{
		id: 'popup-all-item-server',
		title: 'allItem, filtered on a server',
		note: (
			<>
				With <code>searchInputProps.filter: false</code> the list may be incomplete, so the rows are
				drawn unticked and pressing one picks it alone.
			</>
		),
		props: {
			...ALL_ITEM_PROPS,
			defaultValue: ['__all__'],
			searchInputProps: { placeholder: 'Search services', filter: false },
		},
	},
	{
		id: 'popup-all-item-groups',
		title: 'allItem, groups',
		note: 'The row sits above every group, with a separator under it.',
		props: {
			...ALL_ITEM_PROPS,
			items: [
				{ type: 'group', value: 'web', label: 'Web', items: FILTER_SERVICES.slice(0, 3) },
				{ type: 'group', value: 'jobs', label: 'Jobs', items: FILTER_SERVICES.slice(3) },
			],
			defaultValue: ['__all__'],
		},
	},
	{
		id: 'popup-all-item-disabled',
		title: 'allItem, disabled row',
		note: (
			<>
				A <code>disabled</code> row is ticked with the rest and cannot be pressed. It is left out
				once another row is unticked.
			</>
		),
		props: {
			...ALL_ITEM_PROPS,
			items: [
				...FILTER_SERVICES.slice(0, 3),
				option('legacy', 'legacy', { disabled: true, disabledTooltip: 'Retired' }),
			],
			defaultValue: ['__all__'],
		},
	},
	{
		id: 'popup-all-item-search',
		title: 'allItem, searched',
		note: (
			<>
				A query that matches its label or <code>displayValue</code> lists the row after the other
				matches, so <code>Enter</code> does not select everything by accident.
			</>
		),
		props: { ...ALL_ITEM_PROPS, defaultValue: ['cart'] },
		query: 'se',
	},
	{
		id: 'popup-allow-only',
		title: 'allowOnly',
		note: (
			<>
				<code>allowOnly</code> lets <code>Alt</code> and a press on a row, or <code>Alt+Enter</code>
				, select that row and nothing else. A line under the list says so.
			</>
		),
		props: {
			...ALL_ITEM_PROPS,
			allowOnly: true,
			defaultValue: FILTER_SERVICES.map(({ value }) => value),
		},
	},
	{
		id: 'popup-allow-only-footer',
		title: 'allowOnly, footer action',
		note: 'The line sits between the list and the footer action.',
		props: {
			...ALL_ITEM_PROPS,
			allowOnly: true,
			defaultValue: ['billing'],
			footerAction: { label: 'Add a service', prefix: <Plus />, onClick: fn() },
		},
	},
	{
		id: 'popup-lines-under-list',
		title: 'Load error, allowOnly and footer action',
		note: (
			<>
				The incomplete line scrolls with the rows. Under them come the load error, the{' '}
				<code>allowOnly</code> line and the footer action.
			</>
		),
		props: {
			...ALL_ITEM_PROPS,
			allowOnly: true,
			checkboxPosition: 'start',
			defaultValue: ['billing'],
			loadError: { message: 'Could not load the services.', onRetry: fn() },
			incompleteContent: 'More services exist. Search for them.',
			footerAction: { label: 'Add a service', prefix: <Plus />, onClick: fn() },
		},
	},
	{
		id: 'popup-selected-first',
		title: 'selectedFirst',
		note: (
			<>
				<code>selectedFirst</code> leads the list with what was selected when the popup opened. A
				row ticked later stays where it is until the next open.
			</>
		),
		props: {
			items: TECHNOLOGIES,
			multiple: true,
			selectedFirst: true,
			defaultValue: ['rust', 'python', 'svelte'],
			placeholder: 'Select technologies...',
			searchInputProps: { placeholder: 'Search technologies' },
		},
	},
	{
		id: 'popup-search-metadata',
		title: 'searchMetadata',
		note: (
			<>
				The query <code>half</code> finds <code>30 minutes</code> through its{' '}
				<code>searchMetadata</code>. The search also reads the label text, the <code>value</code>{' '}
				and the <code>displayValue</code>.
			</>
		),
		props: {
			items: DURATIONS,
			placeholder: 'Select a duration...',
			searchInputProps: { placeholder: 'Search durations' },
		},
		query: 'half',
	},
	{
		id: 'popup-empty',
		title: 'Nothing matched',
		note: (
			<>
				A query nothing matches shows <code>noContent</code>, <code>No results found :/</code> when
				it is left out.
			</>
		),
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks' },
			noContent: 'No framework matches that.',
		},
		query: 'ember',
	},
	{
		id: 'popup-create',
		title: 'Create',
		note: (
			<>
				<code>allowCreate</code> leads the list with a row for a query no row matches. Pressing it,
				or <code>Enter</code>, selects the query.
			</>
		),
		props: {
			items: FRAMEWORKS,
			multiple: true,
			allowCreate: true,
			defaultValue: ['react'],
			placeholder: 'Select or create tags...',
			searchInputProps: { placeholder: 'Search tags' },
		},
		query: 'solid',
	},
	{
		id: 'popup-create-custom',
		title: 'Create, worded by you',
		note: (
			<>
				A function passed to <code>allowCreate</code> words the row. It gets the query.
			</>
		),
		props: {
			items: FRAMEWORKS,
			allowCreate: (query) => (
				<span>
					Add <strong>&quot;{query}&quot;</strong> as a framework
				</span>
			),
			placeholder: 'Select or create...',
			searchInputProps: { placeholder: 'Search frameworks' },
		},
		query: 'qwik',
	},
	{
		id: 'popup-tags',
		title: 'Custom values',
		note: (
			<>
				No <code>items</code> at all, every value was typed. A selected value <code>items</code>{' '}
				does not have sits under <code>Custom</code>, checked, and is unpicked like any other row.
			</>
		),
		props: {
			items: [],
			noContent: 'Type to add a tag',
			multiple: true,
			allowCreate: true,
			defaultValue: ['production', 'eu-west-1'],
			placeholder: 'Type to add tags...',
			searchInputProps: { placeholder: 'Search tags' },
		},
	},
	{
		id: 'popup-hints',
		title: 'Hints',
		note: (
			<>
				A <code>hint</code> row writes its <code>insertValue</code> into the search row instead of
				selecting, and the user carries on typing from there.
			</>
		),
		props: {
			items: FILTERS,
			placeholder: 'Filter by...',
			searchInputProps: { placeholder: 'Search filters' },
		},
	},
	{
		id: 'popup-hints-typed',
		title: 'After a hint',
		note: (
			<>
				Once the query starts with a hint&apos;s <code>insertValue</code>, the hints step aside and
				the rows narrow down to what follows it.
			</>
		),
		props: {
			items: FILTERS,
			placeholder: 'Filter by...',
			searchInputProps: { placeholder: 'Search filters' },
		},
		query: 'status:',
	},
	{
		id: 'popup-reasons',
		title: 'Disabled row, long label',
		note: (
			<>
				A <code>disabled</code> row cannot be picked and shows its <code>disabledTooltip</code> on
				hover. A long label ends in an ellipsis, with the full text in a tooltip.
			</>
		),
		props: {
			items: SERVICES_WITH_REASONS,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
		},
	},
	{
		id: 'popup-loading',
		title: 'Loading',
		note: (
			<>
				<code>loading</code> replaces the rows with <code>loadingContent</code> and puts a spinner
				in the trigger.
			</>
		),
		props: {
			items: [],
			loading: true,
			loadingContent: 'Fetching services...',
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
		},
	},
	{
		id: 'popup-server',
		title: 'Filtered on a server',
		note: (
			<>
				<code>searchInputProps.filter: false</code> keeps every row the server sent, and{' '}
				<code>searchInputProps.loading</code> swaps the search glyph for a spinner while a request
				is out.
			</>
		),
		props: {
			items: FRAMEWORKS.slice(0, 2),
			placeholder: 'Select a framework...',
			searchInputProps: { placeholder: 'Search frameworks', filter: false, loading: true },
		},
		query: 're',
	},
	{
		id: 'popup-load-error',
		title: 'Load error',
		note: (
			<>
				<code>loadError</code> pins a line under the rows that did load. With an{' '}
				<code>onRetry</code> it has a button. <code>incompleteContent</code> follows the last row.
			</>
		),
		props: {
			items: LOADED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			loadError: { message: 'Could not load the services.', onRetry: fn() },
			incompleteContent: "Don't see the value? Search for it.",
			footerAction: { label: 'Add a service', prefix: <Plus />, onClick: fn() },
		},
	},
	{
		id: 'popup-load-error-empty',
		title: 'Load error, no rows',
		note: (
			<>
				With no rows, <code>loadError</code> takes the place of <code>noContent</code>.
			</>
		),
		props: {
			items: [],
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			loadError: { message: 'Could not load the services.', onRetry: fn() },
		},
	},
	{
		id: 'popup-load-error-long',
		title: 'Load error, long message, no retry',
		note: (
			<>
				The message wraps. Without <code>onRetry</code> there is no button.
			</>
		),
		props: {
			items: LOADED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			loadError: {
				message: 'You do not have access to the services of this environment. Ask an admin for it.',
			},
		},
	},
	{
		id: 'popup-incomplete',
		title: 'Incomplete list',
		note: (
			<>
				<code>incompleteContent</code> says how to find the rows the server left out.
			</>
		),
		props: {
			items: LOADED_SERVICES,
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
			incompleteContent: "Don't see the value? Search for it.",
		},
	},
	{
		id: 'popup-footer',
		title: 'Footer action',
		note: (
			<>
				<code>footerAction</code> pins a row under the list for an action that is not a value. It
				stays put while the rows scroll.
			</>
		),
		props: {
			items: FRAMEWORKS,
			placeholder: 'Select a billing model...',
			searchInputProps: { placeholder: 'Search billing models' },
			footerAction: { label: 'Create a billing model', prefix: <Plus />, onClick: fn() },
		},
	},
	{
		id: 'popup-virtualized',
		title: 'Virtualized',
		note: (
			<>
				With <code>virtualized</code> only the rows in view are mounted: 200 services here.
			</>
		),
		props: {
			items: SERVICES,
			virtualized: true,
			defaultValue: 'checkout-service-002',
			placeholder: 'Select a service...',
			searchInputProps: { placeholder: 'Search services' },
		},
	},
	{
		id: 'popup-virtualized-groups',
		title: 'Virtualized groups, multiple',
		note: (
			<>
				Groups, <code>multiple</code>, <code>allowCreate</code> and hints all work in a virtualized
				list. <code>contentMaxHeight</code> sets its height.
			</>
		),
		props: {
			items: HOSTS,
			multiple: true,
			virtualized: true,
			contentMaxHeight: 240,
			defaultValue: ['host-us-east-1-001', 'host-eu-west-1-002'],
			maxDisplayedPills: 1,
			placeholder: 'Select hosts...',
			searchInputProps: { placeholder: 'Search hosts' },
		},
	},
];

function findPopupInput(trigger: Element | null | undefined): HTMLInputElement | null {
	// The popup is portalled to `document.body`. Base UI points the trigger at it through
	// `aria-controls`, which is how a cell finds its own search row.
	const popupId = trigger?.getAttribute('aria-controls');

	return popupId ? (document.getElementById(popupId)?.querySelector('input') ?? null) : null;
}

/**
 * The window height, so the popup grid can remount when a snapshot tool grows the viewport.
 *
 * Base UI flips a popup whose trigger is below the fold to open upwards, and keeps it flipped
 * while it stays open. The tools shoot a tall page by growing the viewport after the story has
 * rendered, so the popups have to open again once it has grown.
 */
function useWindowHeight(): number {
	const [height, setHeight] = useState(() => window.innerHeight);

	useEffect(() => {
		const onResize = (): void => setHeight(window.innerHeight);

		window.addEventListener('resize', onResize);

		return () => window.removeEventListener('resize', onResize);
	}, []);

	return height;
}

/**
 * A combobox held open, with its query typed in once the popup is there. In the cell rather than
 * in `play`, so the query comes back when the grid remounts.
 */
function HeldOpenCombobox({ id, title, props, query }: PopupCell): ReactElement {
	useEffect(() => {
		if (query === undefined) {
			return;
		}

		let frame = 0;

		const typeQuery = (): void => {
			const input = findPopupInput(document.querySelector(`[data-testid="${id}"]`));

			if (input === null) {
				frame = requestAnimationFrame(typeQuery);
				return;
			}

			fireEvent.change(input, { target: { value: query } });
		};

		frame = requestAnimationFrame(typeQuery);

		return () => cancelAnimationFrame(frame);
	}, [id, query]);

	return <Combobox aria-label={title} {...props} testId={id} />;
}

function ShowcaseCell({
	title,
	note,
	children,
}: {
	title: string;
	note: ReactNode;
	children: ReactNode;
}): ReactElement {
	return (
		<div className={`story-section ${styles.cell}`}>
			<Typography
				as="p"
				variant="paragraph"
				size="base"
				weight="bold"
				color="inherit"
				textOverflow="wrap"
			>
				{title}
			</Typography>
			<Typography
				as="p"
				variant="paragraph"
				size="small"
				weight="regular"
				color="secondary"
				textOverflow="wrap"
			>
				{note}
			</Typography>
			{children}
		</div>
	);
}

function TriggerRowView({ id, label, note, props, pseudo, frame }: TriggerRow): ReactElement {
	return (
		<>
			<Typography
				as="span"
				variant="label"
				size="small"
				weight="medium"
				color="inherit"
				textOverflow="visible"
			>
				{label}
			</Typography>
			<div data-pseudo={pseudo} className={frame === undefined ? undefined : styles.frame}>
				{frame !== undefined && (
					<Typography
						as="span"
						variant="label"
						size="base"
						weight="regular"
						color="secondary"
						textOverflow="visible"
					>
						{frame}
					</Typography>
				)}
				<Combobox aria-label={label} {...props} testId={id} />
			</div>
			<Typography
				as="p"
				variant="paragraph"
				size="small"
				weight="regular"
				color="secondary"
				textOverflow="wrap"
			>
				{note}
			</Typography>
		</>
	);
}

// Built once: what each row needs to be added or removed does not depend on the selection.
const ROLE_ITEMS: ComboboxOptionItemType[] = [
	option('viewer', 'Viewer'),
	option('editor', 'Editor', {
		removeDisabled: true,
		removeDisabledTooltip: 'You cannot detach Editor',
	}),
	option('admin', 'Admin', { disabled: true, disabledTooltip: 'You cannot attach Admin' }),
	option('billing', 'Billing', {
		disabled: true,
		disabledTooltip: 'You cannot attach Billing',
		removeDisabled: true,
		removeDisabledTooltip: 'You cannot detach Billing',
	}),
];

function PermissionsView(): ReactElement {
	const [roles, setRoles] = useState(['editor', 'admin']);

	return (
		<div className="story-container">
			<Combobox
				multiple
				allowClear
				aria-label="Roles"
				placeholder="Select roles..."
				searchInputProps={{ placeholder: 'Search roles' }}
				testId="roles"
				value={roles}
				onChange={setRoles}
				items={ROLE_ITEMS}
			/>
		</div>
	);
}

/**
 * Adding and removing behind different permissions: `disabled` stops a row being added,
 * `removeDisabled` stops it being removed once selected. Editor cannot be detached, Admin cannot be
 * attached again once removed, Billing can do neither.
 */
export const Permissions: Story = {
	parameters: {
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await expect(canvas.getByTestId('roles-chip-editor')).toHaveAttribute('data-disabled');
		await expect(canvas.queryByTestId('roles-chip-editor-remove')).toBeNull();

		await userEvent.click(canvas.getByTestId('roles-chip-admin-remove'));

		await expect(canvas.queryByTestId('roles-chip-admin')).toBeNull();
		await expect(canvas.getByTestId('roles-chip-editor')).toBeInTheDocument();
	},
	render: () => <PermissionsView />,
};

function RecipientsView(): ReactElement {
	const [recipients, setRecipients] = useState(['alex@example.com']);

	return (
		<div className="story-container">
			<Combobox
				multiple
				allowCreate
				createOnBlur
				createSeparators={[',', ' ']}
				aria-label="Recipients"
				placeholder="Add email addresses..."
				searchInputProps={{ placeholder: 'Type or paste addresses' }}
				testId="recipients"
				value={recipients}
				onChange={setRecipients}
				noContent="Type an address"
				items={[option('team@example.com', 'team@example.com')]}
			/>
		</div>
	);
}

/**
 * Values typed as free text: `createSeparators` splits a pasted list, and `createOnBlur` keeps the
 * text left in the search row when the user leaves the field.
 */
export const Recipients: Story = {
	parameters: {
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(document.body);

		await userEvent.click(canvas.getByTestId('recipients'));
		const search = await page.findByTestId('recipients-search');
		await waitFor(() => expect(search).toHaveFocus());

		await userEvent.paste('sam@example.com, team@example.com');

		await expect(canvas.getByTestId('recipients-chip-sam@example.com')).toBeInTheDocument();
		await expect(canvas.getByTestId('recipients-chip-team@example.com')).toBeInTheDocument();
		await expect(search).toHaveValue('');

		await userEvent.keyboard('kim@example.com');
		await userEvent.tab();

		await expect(await canvas.findByTestId('recipients-chip-kim@example.com')).toBeInTheDocument();
	},
	render: () => <RecipientsView />,
};

function QueryOnCloseView(): ReactElement {
	const [applied, setApplied] = useState<string[]>([]);
	const [queriesRun, setQueriesRun] = useState(0);

	return (
		<div className="story-container">
			<Combobox
				multiple
				allowClear
				aria-label="Service"
				placeholder="Any service"
				searchInputProps={{ placeholder: 'Search services' }}
				testId="service-filter"
				items={FILTER_SERVICES}
				value={applied}
				onAfterChange={(next) => {
					setApplied(next);
					setQueriesRun((count) => count + 1);
				}}
			/>
			<Typography
				as="p"
				variant="paragraph"
				size="small"
				weight="regular"
				color="inherit"
				textOverflow="wrap"
				testId="queries-run"
			>
				Queries run: {queriesRun}
			</Typography>
		</div>
	);
}

/**
 * A filter that runs one query per change, not one per tick: `value` is updated in `onAfterChange`
 * only.
 */
export const QueryOnClose: Story = {
	parameters: {
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(document.body);

		await userEvent.click(canvas.getByTestId('service-filter'));
		await waitFor(() => expect(page.getByTestId('service-filter-search')).toHaveFocus());
		// The rows take no pointer until the popup is placed.
		await waitFor(() =>
			expect(page.getByTestId('service-filter-item-checkout')).not.toHaveStyle({
				pointerEvents: 'none',
			}),
		);
		await userEvent.click(page.getByTestId('service-filter-item-checkout'));
		await userEvent.click(page.getByTestId('service-filter-item-cart'));

		await expect(canvas.getByTestId('service-filter-chip-cart')).toBeInTheDocument();
		await expect(canvas.getByTestId('queries-run')).toHaveTextContent('Queries run: 0');

		await userEvent.keyboard('{Escape}');

		await expect(canvas.getByTestId('queries-run')).toHaveTextContent('Queries run: 1');
		await expect(canvas.getByTestId('service-filter-chip-cart')).toBeInTheDocument();

		await waitFor(() => expect(page.queryByRole('listbox')).toBeNull());
		await userEvent.click(canvas.getByTestId('service-filter-chip-cart-remove'));

		await expect(canvas.getByTestId('queries-run')).toHaveTextContent('Queries run: 2');
	},
	render: () => <QueryOnCloseView />,
};

function SelectEverythingView(): ReactElement {
	const [services, setServices] = useState<string[]>([]);
	const [items, setItems] = useState(FILTER_SERVICES);

	return (
		<div className="story-container">
			<Combobox
				{...ALL_ITEM_PROPS}
				allowClear
				aria-label="Service"
				testId="services"
				items={items}
				value={services}
				onChange={setServices}
			/>
			<Button
				variant="outlined"
				color="secondary"
				size="md"
				onClick={() => setItems([...FILTER_SERVICES, option('returns', 'returns')])}
				testId="add-service"
			>
				Add a service
			</Button>
		</div>
	);
}

/**
 * `allItem` is a value of its own, so the selection still means everything after a service is added.
 */
export const SelectEverything: Story = {
	parameters: {
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(document.body);
		const trigger = canvas.getByTestId('services');

		await userEvent.click(trigger);
		await waitFor(() => expect(page.getByTestId('services-search')).toHaveFocus());
		// The rows take no pointer until the popup is placed.
		await waitFor(() =>
			expect(page.getByTestId('services-all')).not.toHaveStyle({ pointerEvents: 'none' }),
		);
		await userEvent.click(page.getByTestId('services-all'));

		await expect(trigger).toHaveTextContent(/^All$/);

		await userEvent.click(page.getByTestId('services-item-billing'));

		await expect(trigger).toHaveTextContent('checkoutcart+3');

		await userEvent.click(page.getByTestId('services-all'));
		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(page.queryByRole('listbox')).toBeNull());
		await userEvent.click(canvas.getByTestId('add-service'));

		await expect(trigger).toHaveTextContent(/^All$/);
	},
	render: () => <SelectEverythingView />,
};

function CopyChipsView(): ReactElement {
	const [target, setTarget] = useState<string[]>([]);

	return (
		<div className="story-container">
			<Combobox
				multiple
				aria-label="From"
				placeholder="Select services..."
				searchInputProps={{ placeholder: 'Search services' }}
				testId="from"
				defaultValue={['checkout', 'GET /cart, v2', 'billing']}
				items={DEPLOYMENTS}
			/>
			<Combobox
				multiple
				allowCreate
				createSeparators={[',']}
				aria-label="To"
				placeholder="Paste services..."
				searchInputProps={{ placeholder: 'Type or paste services' }}
				testId="to"
				value={target}
				onChange={setTarget}
				items={DEPLOYMENTS}
			/>
		</div>
	);
}

/**
 * The chips copied from one combobox, pasted into another: a value with a comma stays one value.
 */
export const CopyChips: Story = {
	parameters: {
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const page = within(document.body);
		// A script cannot press the browser's own copy shortcut, so the event it fires is sent here.
		const copy = new ClipboardEvent('copy', {
			clipboardData: new DataTransfer(),
			bubbles: true,
			cancelable: true,
		});

		await waitForEffects();
		canvas.getByTestId('from').dispatchEvent(copy);

		await userEvent.click(canvas.getByTestId('to'));
		const search = await page.findByTestId('to-search');
		await waitFor(() => expect(search).toHaveFocus());
		await userEvent.paste(copy.clipboardData?.getData('text/plain'));

		const chips = canvas.getByTestId('to').querySelectorAll('[data-slot="combobox-chip"]');

		await expect([...chips].map((chip) => chip.textContent)).toEqual([
			'checkout',
			'GET /cart, v2',
			'billing',
		]);
	},
	render: () => <CopyChipsView />,
};

function EmptyValueView(): ReactElement {
	const [service, setService] = useState<string | undefined>('');

	return (
		<div className="story-container">
			<Combobox
				aria-label="Service"
				placeholder="Select a service..."
				searchInputProps={{ placeholder: 'Search services' }}
				testId="service"
				value={service}
				onChange={setService}
				items={SERVICES_WITH_ALL}
			/>
		</div>
	);
}

/**
 * A row may hold the empty string, for a choice such as `All services`. It is then a selection like
 * any other: the trigger shows it and the list marks it.
 */
export const EmptyValueRow: Story = {
	parameters: {
		// The showcase holds this state, closed and open.
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const trigger = within(canvasElement).getByTestId('service');

		await waitForEffects();
		await expect(trigger).toHaveTextContent('All services');

		await userEvent.click(trigger);
		await userEvent.click(
			await findPressableRow(() => screen.getByRole('option', { name: 'checkout' })),
		);
		await waitFor(() => expect(trigger).toHaveTextContent('checkout'));
		await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());

		await userEvent.click(trigger);
		await userEvent.click(await findPressableRow(() => screen.getByTestId('service-all')));
		await waitFor(() => expect(trigger).toHaveTextContent('All services'));
		await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());

		await userEvent.click(trigger);
		await expect(await screen.findByTestId('service-all')).toHaveAttribute('aria-selected', 'true');
	},
	render: () => <EmptyValueView />,
};

/**
 * Every state the trigger can show, and every popup held open at once in one snapshot, with the
 * queries some of them need typed in.
 */
export const ComboboxShowcase: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, modes: allModes },
		pseudo: {
			hover: '[data-pseudo="hover"] [data-slot="combobox"]',
			focusVisible: '[data-pseudo="focus"] [data-slot="combobox-trigger"]',
		},
	},
	play: async () => {
		await waitFor(() =>
			expect(document.querySelectorAll('[data-slot="combobox-popup"]')).toHaveLength(
				POPUP_CELLS.length,
			),
		);
		await waitForEffects();
		await waitFor(() =>
			expect(document.querySelectorAll('[data-kind="create"]')).toHaveLength(
				POPUP_CELLS.filter(({ props, query }) => query !== undefined && Boolean(props.allowCreate))
					.length,
			),
		);

		// The keys act without the focus, so every cell keeps its state at once.
		for (const { id, keys } of TRIGGER_ROWS) {
			for (const key of keys ?? []) {
				await fireEvent.keyDown(within(document.body).getByTestId(id), key);
			}
		}

		await waitFor(() =>
			expect(
				document.querySelectorAll('[data-testid^="trigger-chip-"][data-selected]'),
			).toHaveLength(5),
		);

		const chip = document.querySelector<HTMLElement>(
			'[data-testid="trigger-narrow-chip-chip-long"]',
		);
		const remove = chip?.querySelector<HTMLElement>('[data-slot="combobox-chip-remove"]');
		const chipRight = chip?.getBoundingClientRect().right ?? 0;

		await expect(remove?.getBoundingClientRect().right).toBeLessThanOrEqual(chipRight);

		const overflow = document.querySelector('[data-testid="trigger-single-line-chip-overflow"]');
		const firstChip = document.querySelector(
			'[data-testid="trigger-single-line-chip-checkout-worker"]',
		);

		await expect(overflow).toBeInTheDocument();
		await expect(firstChip).toBeInTheDocument();
		await expect(overflow?.getBoundingClientRect().top).toBe(
			firstChip?.getBoundingClientRect().top,
		);
	},
	render: () => <ComboboxShowcaseView />,
};

function ComboboxShowcaseView(): ReactElement {
	const windowHeight = useWindowHeight();

	return (
		<div className="story-container-full">
			<div className={styles.columnLayout}>
				<div className="story-section">
					<Typography
						as="p"
						variant="paragraph"
						size="base"
						weight="bold"
						color="inherit"
						textOverflow="wrap"
					>
						Trigger
					</Typography>
					<Typography
						as="p"
						variant="paragraph"
						size="small"
						weight="regular"
						color="inherit"
						textOverflow="wrap"
					>
						What the closed trigger shows, one row per case. The <code>hovered</code> and{' '}
						<code>focus-visible</code> rows are forced by <code>storybook-addon-pseudo-states</code>
						.
					</Typography>
					<div className={`${styles.triggerGrid} ${styles.marginTopMedium}`}>
						{TRIGGER_ROWS.map((row) => (
							<TriggerRowView key={row.id} {...row} />
						))}
					</div>
				</div>
				<div className="story-section">
					<Typography
						as="p"
						variant="paragraph"
						size="base"
						weight="bold"
						color="inherit"
						textOverflow="wrap"
					>
						Popup
					</Typography>
					<Typography
						as="p"
						variant="paragraph"
						size="small"
						weight="regular"
						color="inherit"
						textOverflow="wrap"
					>
						Every popup below is held open by <code>ForceOpenProvider</code>, so they all fit in one
						snapshot. Without it, the popup that opens last takes the focus and closes the rest.
						Each query is typed in once its popup is on screen.
					</Typography>
					<ForceOpenProvider>
						<div key={windowHeight} className={`${styles.showcaseGrid} ${styles.marginTopMedium}`}>
							{POPUP_CELLS.map((cell) => (
								<ShowcaseCell key={cell.id} title={cell.title} note={cell.note}>
									<HeldOpenCombobox {...cell} />
								</ShowcaseCell>
							))}
						</div>
					</ForceOpenProvider>
				</div>
			</div>
		</div>
	);
}
