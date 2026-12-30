import { ChartLine, Search } from '@signozhq/icons';
import {
	Autocomplete,
	type AutocompleteHintItemType,
	type AutocompleteItemType,
	type AutocompleteOptionItemType,
	type AutocompleteProps,
	type AutocompleteTokenType,
	Badge,
	Dialog,
	Typography,
} from '@signozhq/ui';
import { ForceOpenProvider } from '@signozhq/ui/testing';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { type ReactElement, type ReactNode, useEffect, useState } from 'react';
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { allModes } from '../.storybook/modes.js';
import styles from './autocomplete.stories.module.css';
import { autocompleteArgTypes } from './shared/autocomplete-arg-types.js';
import { waitForEffects } from './shared/play.js';

const meta: Meta<typeof Autocomplete> = {
	title: 'Composed Components/Autocomplete',
	component: Autocomplete,
	argTypes: autocompleteArgTypes,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;
type Story = StoryObj<typeof Autocomplete>;

function metric(
	name: string,
	extra?: Partial<AutocompleteOptionItemType>,
): AutocompleteOptionItemType {
	return { type: 'item', value: name, label: name, ...extra };
}

const HTTP_METRICS = [metric('http.server.duration'), metric('http.server.requests')];
const CHECKOUT_METRICS = [metric('checkout.orders'), metric('checkout.latency')];
const METRICS = [...HTTP_METRICS, ...CHECKOUT_METRICS, metric('payments.retries')];

const GROUPED_METRICS: AutocompleteItemType[] = [
	{ type: 'group', value: 'http', label: 'HTTP', items: HTTP_METRICS },
	{ type: 'group', value: 'checkout', label: 'Checkout', items: CHECKOUT_METRICS },
];

function MetricType({ children }: { children: string }): ReactElement {
	return (
		<Typography
			as="span"
			variant="label"
			size="small"
			weight="regular"
			color="secondary"
			textOverflow="visible"
		>
			{children}
		</Typography>
	);
}

const VARIABLES: AutocompleteItemType[] = ['service', 'service.version', 'region', 'env'].map(
	(name) => metric(`$${name}`, { label: name }),
);

const URL_VARIABLES: AutocompleteItemType[] = ['service', 'region', 'env'].map((name) =>
	metric(`{{${name}}}`, { label: name }),
);

function variableToken(text: string, caret: number): AutocompleteTokenType | null {
	const before = /\$[\w.]*$/.exec(text.slice(0, caret));

	if (before === null) {
		return null;
	}

	const after = /^[\w.]+/.exec(text.slice(caret))?.[0].length ?? 0;

	return { start: before.index, end: caret + after };
}

function atCaret(_text: string, caret: number): AutocompleteTokenType {
	return { start: caret, end: caret };
}

const TYPED_METRICS = [
	metric('http.server.duration', {
		prefix: <ChartLine />,
		suffix: <MetricType>Histogram</MetricType>,
	}),
	metric('checkout.orders', { prefix: <ChartLine />, suffix: <MetricType>Sum</MetricType> }),
	metric('payments.retries', { prefix: <ChartLine />, suffix: <MetricType>Gauge</MetricType> }),
];

const FIELD_HINTS: AutocompleteHintItemType[] = [
	{ type: 'hint', value: 'service', label: 'service.name', insertValue: 'service.name = ' },
	{
		type: 'hint',
		value: 'status',
		label: 'http.status',
		insertValue: 'http.status = ',
		prefix: <Search />,
	},
];

const FILTER_ROWS: AutocompleteItemType[] = [
	...FIELD_HINTS,
	metric('http.status = 200', { label: '200' }),
	metric('http.status = 500', { label: '500' }),
];

const BROWSE_ACTION = { label: 'Browse all metrics', prefix: <Search />, onClick: fn() };
const LOAD_ERROR = { message: 'Could not load the metrics.', onRetry: fn() };

/**
 * The playground the Controls table drives.
 */
export const Default: Story = {
	args: {
		items: METRICS,
		placeholder: 'Type a metric name...',
		'aria-label': 'Metric name',
		onChange: fn(),
		onAfterChange: fn(),
	},
	parameters: {
		// Every state the field and the popup can be driven into is held by `AutocompleteShowcase`.
		chromatic: { disableSnapshot: true },
	},
	render: (args) => (
		<div className={styles.playground}>
			<Autocomplete {...args} />
		</div>
	),
};

type Cell = {
	id: string;
	title: string;
	note: string;
	props: Omit<AutocompleteProps, 'testId' | 'value' | 'nullable' | 'onChange' | 'onAfterChange'>;
	/**
	 * Typed into the field once the popup is there.
	 */
	typed?: string;
};

const FIELD_CELLS: Cell[] = [
	{
		id: 'field-empty',
		title: 'Empty',
		note: 'Closed until a click, a keystroke or an arrow key.',
		props: { items: METRICS, placeholder: 'Type a metric name...' },
	},
	{
		id: 'field-filled',
		title: 'Any text',
		note: 'A name the list does not have.',
		props: { items: METRICS, defaultValue: 'payments.new_metric' },
	},
	{
		id: 'field-slots',
		title: 'prefix and suffix',
		note: 'The slots of the field.',
		props: {
			items: METRICS,
			defaultValue: 'checkout.orders',
			prefix: <Search />,
			suffix: <MetricType>Sum</MetricType>,
		},
	},
	{
		id: 'field-hover',
		title: 'Hovered',
		note: 'Forced by storybook-addon-pseudo-states.',
		props: { items: METRICS, defaultValue: 'checkout.orders', 'data-pseudo': 'hover' },
	},
	{
		id: 'field-focus',
		title: 'Focus-visible',
		note: 'The ring sits on the frame.',
		props: { items: METRICS, defaultValue: 'checkout.orders', 'data-focus-visible': true },
	},
	{
		id: 'field-unstyled',
		title: 'unstyled',
		note: 'No border and no background.',
		props: { items: METRICS, defaultValue: 'checkout.orders', variant: 'unstyled' },
	},
	{
		id: 'field-sm',
		title: 'sm',
		note: '24px tall.',
		props: { items: METRICS, defaultValue: 'checkout.orders', size: 'sm' },
	},
	{
		id: 'field-md',
		title: 'md',
		note: '32px tall, the default.',
		props: { items: METRICS, defaultValue: 'checkout.orders', size: 'md' },
	},
	{
		id: 'field-lg',
		title: 'lg',
		note: '40px tall.',
		props: { items: METRICS, defaultValue: 'checkout.orders', size: 'lg' },
	},
	{
		id: 'field-danger',
		title: 'danger',
		note: 'The text itself is wrong.',
		props: { items: METRICS, defaultValue: 'checkout orders', status: 'danger' },
	},
	{
		id: 'field-warning',
		title: 'warning',
		note: 'The text is accepted, with a caveat.',
		props: { items: METRICS, defaultValue: 'checkout.old', status: 'warning' },
	},
	{
		id: 'field-success',
		title: 'success',
		note: 'A check of the text passed.',
		props: { items: METRICS, defaultValue: 'checkout.orders', status: 'success' },
	},
	{
		id: 'field-disabled',
		title: 'Disabled',
		note: 'Never opens, with the reason on hover.',
		props: {
			items: METRICS,
			defaultValue: 'checkout.orders',
			disabled: true,
			disabledTooltip: 'Ask an admin to change the metric',
		},
	},
	{
		id: 'field-readonly',
		title: 'Read-only',
		note: 'Never opens. The text can be copied.',
		props: {
			items: METRICS,
			defaultValue: 'checkout.orders',
			readOnly: true,
			readOnlyTooltip: 'Saving your changes',
		},
	},
];

const POPUP_CELLS: Cell[] = [
	{
		id: 'popup-open',
		title: 'Open',
		note: 'Every row, since the field is empty.',
		props: { items: METRICS, placeholder: 'Type a metric name...' },
	},
	{
		id: 'popup-filtered',
		title: 'Filtered',
		note: 'No row is highlighted, so Enter keeps the text.',
		props: { items: METRICS },
		typed: 'http',
	},
	{
		id: 'popup-auto-highlight',
		title: 'autoHighlight',
		note: 'The first match is highlighted, so Enter picks it.',
		props: { items: METRICS, autoHighlight: true },
		typed: 'http',
	},
	{
		id: 'popup-groups',
		title: 'Groups',
		note: 'Each group has a heading the arrow keys skip.',
		props: { items: GROUPED_METRICS },
	},
	{
		id: 'popup-slots',
		title: 'Row prefix and suffix',
		note: 'An icon and the type of the metric.',
		props: { items: TYPED_METRICS },
	},
	{
		id: 'popup-long',
		title: 'Long label',
		note: 'Ends in an ellipsis. The tooltip has the full text. A label that renders nothing says so.',
		props: {
			items: [
				metric('checkout.orders.completed.by_region_and_payment_method.total'),
				metric('no-label', { label: '' }),
			],
		},
	},
	{
		id: 'popup-loading',
		title: 'Loading',
		note: 'A spinner row. The field still takes text.',
		props: { items: METRICS, loading: true },
	},
	{
		id: 'popup-no-content',
		title: 'noContent',
		note: 'What to say with no row to list.',
		props: { items: METRICS, noContent: 'Press Enter to use a new name' },
		typed: 'payments.new_metric',
	},
	{
		id: 'popup-no-match',
		title: 'No match',
		note: 'No popup: text that matches nothing is still valid.',
		props: { items: METRICS },
		typed: 'payments.new_metric',
	},
];

const TOKEN_CELLS: Cell[] = [
	{
		id: 'token-open',
		title: 'Token open',
		note: 'Every variable, right after the $.',
		props: { items: VARIABLES, getToken: variableToken },
		typed: 'p99 latency for $',
	},
	{
		id: 'token-filtered',
		title: 'Token filtered',
		note: 'The rows match the token, not the whole title.',
		props: { items: VARIABLES, getToken: variableToken, autoHighlight: true },
		typed: 'p99 latency for $ser',
	},
	{
		id: 'token-none',
		title: 'No token',
		note: 'No popup: the caret is not in a $variable.',
		props: { items: VARIABLES, getToken: variableToken },
		typed: 'p99 latency for ',
	},
];

const STEP_CELLS: Cell[] = [
	{
		id: 'step-hints',
		title: 'Hints',
		note: 'Each writes the start of a value and keeps the list open.',
		props: { items: [{ type: 'group', value: 'fields', label: 'Fields', items: FIELD_HINTS }] },
	},
	{
		id: 'step-values',
		title: 'After a hint',
		note: 'The rows that follow, with the first one highlighted.',
		props: { items: FILTER_ROWS, autoHighlight: true },
		typed: 'http.status = ',
	},
	{
		id: 'footer-rows',
		title: 'footerAction',
		note: 'Pinned under the rows.',
		props: { items: METRICS, footerAction: BROWSE_ACTION },
	},
	{
		id: 'footer-focus',
		title: 'footerAction, focus-visible',
		note: 'Tab from the field reaches it.',
		props: { items: METRICS, footerAction: { ...BROWSE_ACTION, testId: 'footer-focused' } },
	},
	{
		id: 'footer-loading',
		title: 'footerAction while loading',
		note: 'It stays under the spinner row.',
		props: { items: METRICS, loading: true, footerAction: BROWSE_ACTION },
	},
	{
		id: 'footer-empty',
		title: 'footerAction with noContent',
		note: 'It stays under the message.',
		props: { items: [], noContent: 'No metrics yet', footerAction: BROWSE_ACTION },
	},
];

const ERROR_CELLS: Cell[] = [
	{
		id: 'load-error',
		title: 'loadError with rows',
		note: 'The rows that loaded stay.',
		props: { items: HTTP_METRICS, loadError: LOAD_ERROR },
	},
	{
		id: 'load-error-empty',
		title: 'loadError with no rows',
		note: 'In the place of noContent.',
		props: { items: [], noContent: 'No metrics yet', loadError: LOAD_ERROR },
	},
	{
		id: 'load-error-footer',
		title: 'loadError with footerAction',
		note: 'No onRetry, so no button. The action stays last.',
		props: {
			items: HTTP_METRICS,
			loadError: { message: 'You cannot list the metrics of this workspace.' },
			footerAction: BROWSE_ACTION,
		},
	},
];

/**
 * Every state of the field, and every popup held open at once in one snapshot, with the text some
 * of them need typed in. `InADialog` holds the one state that needs a modal.
 */
export const AutocompleteShowcase: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, modes: allModes },
		pseudo: {
			hover: '[data-pseudo="hover"]',
			focusVisible: '[data-testid="footer-focused"]',
			// The popups are portalled out of the story root.
			rootSelector: 'body',
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		await waitFor(() =>
			expect(document.querySelectorAll('[data-slot="autocomplete-popup"]')).toHaveLength(
				// The no match and the no token cells show none.
				POPUP_CELLS.length + TOKEN_CELLS.length + STEP_CELLS.length + ERROR_CELLS.length - 2,
			),
		);
		await waitForEffects();

		await waitFor(() =>
			expect(screen.getByTestId('popup-auto-highlight-item-http.server.duration')).toHaveAttribute(
				'aria-selected',
				'true',
			),
		);
		await expect(screen.getByTestId('popup-filtered-item-http.server.duration')).toHaveAttribute(
			'aria-selected',
			'false',
		);
		await expect(screen.getByTestId('popup-no-content-empty')).toHaveTextContent(
			'Press Enter to use a new name',
		);
		await expect(canvas.getByTestId('popup-no-match-field')).toHaveAttribute(
			'aria-expanded',
			'false',
		);
		await expect(screen.getByTestId('token-filtered-item-$service')).toBeInTheDocument();
		await expect(screen.queryByTestId('token-filtered-item-$region')).toBeNull();
		await expect(canvas.getByTestId('token-none-field')).toHaveAttribute('aria-expanded', 'false');
		await expect(screen.getByTestId('step-hints-hint-status')).toBeInTheDocument();
		await expect(screen.queryByTestId('step-values-hint-status')).toBeNull();
		await expect(screen.queryByTestId('load-error-empty-empty')).toBeNull();
	},
	render: () => <AutocompleteShowcaseView />,
};

/**
 * The window height, so the popup grid can remount when a snapshot tool grows the viewport: Base UI
 * keeps a popup flipped upwards for as long as it is open.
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
 * Types from the cell rather than from `play`, so the text comes back when the grid remounts.
 */
function CellField({ id, title, props, typed }: Cell): ReactElement {
	useEffect(() => {
		if (typed === undefined) {
			return;
		}

		const frame = requestAnimationFrame(() => {
			const input = document.querySelector(`[data-testid="${id}-field"]`);

			if (input !== null) {
				// With no `inputType` it is an autofill, which highlights nothing.
				fireEvent.input(input, { target: { value: typed }, inputType: 'insertText' });
			}
		});

		return () => cancelAnimationFrame(frame);
	}, [id, typed]);

	return <Autocomplete aria-label={title} {...props} testId={id} />;
}

function CellView(cell: Cell): ReactElement {
	return (
		<div className={styles.cell}>
			<Typography
				as="p"
				variant="paragraph"
				size="base"
				weight="bold"
				color="inherit"
				textOverflow="wrap"
			>
				{cell.title}
			</Typography>
			<Typography
				as="p"
				variant="paragraph"
				size="small"
				weight="regular"
				color="secondary"
				textOverflow="wrap"
			>
				{cell.note}
			</Typography>
			<CellField {...cell} />
		</div>
	);
}

function ShowcaseSection({
	title,
	children,
}: {
	title: string;
	children: ReactNode;
}): ReactElement {
	return (
		<section className="story-section" aria-label={title}>
			<Typography
				as="h2"
				variant="paragraph"
				size="base"
				weight="bold"
				color="inherit"
				textOverflow="wrap"
			>
				{title}
			</Typography>
			{children}
		</section>
	);
}

function AutocompleteShowcaseView(): ReactElement {
	const windowHeight = useWindowHeight();

	return (
		<div className="story-container-full">
			<div className={styles.columnLayout}>
				<ShowcaseSection title="Field">
					<div className={styles.fieldGrid}>
						{FIELD_CELLS.map((cell) => (
							<CellView key={cell.id} {...cell} />
						))}
					</div>
				</ShowcaseSection>
				<ShowcaseSection title="Popup">
					<ForceOpenProvider>
						<div key={windowHeight} className={styles.popupGrid}>
							{POPUP_CELLS.map((cell) => (
								<CellView key={cell.id} {...cell} />
							))}
						</div>
					</ForceOpenProvider>
				</ShowcaseSection>
				<ShowcaseSection title="Token at the caret">
					<ForceOpenProvider>
						<div key={windowHeight} className={styles.popupGrid}>
							{TOKEN_CELLS.map((cell) => (
								<CellView key={cell.id} {...cell} />
							))}
						</div>
					</ForceOpenProvider>
				</ShowcaseSection>
				<ShowcaseSection title="Steps and footer action">
					<ForceOpenProvider>
						<div key={windowHeight} className={styles.popupGrid}>
							{STEP_CELLS.map((cell) => (
								<CellView key={cell.id} {...cell} />
							))}
						</div>
					</ForceOpenProvider>
				</ShowcaseSection>
				<ShowcaseSection title="Rows that failed to load">
					<ForceOpenProvider>
						<div key={windowHeight} className={styles.popupGrid}>
							{ERROR_CELLS.map((cell) => (
								<CellView key={cell.id} {...cell} />
							))}
						</div>
					</ForceOpenProvider>
				</ShowcaseSection>
			</div>
		</div>
	);
}

/**
 * `filter={false}` with rows that come from a request for the typed text, and the text the user
 * settled on under the field. `loading` covers the request.
 */
export const FilteredOnAServer: Story = {
	parameters: {
		// Behaviour only: the loading row and the list are in `AutocompleteShowcase`.
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole('combobox', { name: 'Metric name' });

		await waitForEffects();
		await userEvent.type(field, 'req');
		await expect(await screen.findByTestId('metric-loading')).toBeInTheDocument();
		await userEvent.click(await screen.findByTestId('metric-item-http.server.requests'));
		await expect(canvas.getByTestId('committed')).toHaveTextContent('http.server.requests');

		await userEvent.clear(field);
		await userEvent.type(field, 'payments.new_metric');
		await userEvent.tab();
		await waitFor(() =>
			expect(canvas.getByTestId('committed')).toHaveTextContent('payments.new_metric'),
		);
	},
	render: () => <ServerFilteredField />,
};

function ServerFilteredField(): ReactElement {
	const [name, setName] = useState('');
	const [committed, setCommitted] = useState('');
	const [response, setResponse] = useState({ query: '', items: METRICS });
	const isLoading = response.query !== name;

	useEffect(() => {
		const request = setTimeout(() => {
			setResponse({ query: name, items: METRICS.filter(({ value }) => value.includes(name)) });
		}, 300);

		return () => clearTimeout(request);
	}, [name]);

	return (
		<div className={styles.playground}>
			<div className="story-section">
				<Autocomplete
					aria-label="Metric name"
					placeholder="Type a metric name..."
					items={response.items}
					filter={false}
					loading={isLoading}
					value={name}
					onChange={setName}
					onAfterChange={setCommitted}
					testId="metric"
				/>
				<Typography
					as="p"
					variant="paragraph"
					size="small"
					weight="regular"
					color="secondary"
					textOverflow="wrap"
					testId="committed"
				>
					Committed: {committed}
				</Typography>
			</div>
		</div>
	);
}

/**
 * A filter built in three steps with the keyboard. The rows come from the text, and the chips and the
 * frame belong to the story.
 */
export const StepByStep: Story = {
	parameters: {
		// Behaviour only: the rows and the footer are in `AutocompleteShowcase`.
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole('combobox', { name: 'Filter' });

		await waitForEffects();
		await userEvent.click(field);
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await expect(field).toHaveValue('service.name ');
		await userEvent.keyboard('{Enter}');
		await expect(field).toHaveValue('service.name = ');
		await userEvent.keyboard('pay{Enter}');
		await expect(canvas.getByText('service.name = payments')).toBeInTheDocument();
		await expect(field).toHaveValue('');
		await expect(field).toHaveFocus();

		await userEvent.keyboard('http.status = 500{Enter}');
		await expect(canvas.getByText('http.status = 500')).toBeInTheDocument();
		await userEvent.keyboard('{Backspace}');
		await expect(canvas.queryByText('http.status = 500')).toBeNull();
		await expect(canvas.getByText('service.name = payments')).toBeInTheDocument();
	},
	render: () => <FilterBuilder />,
};

const FILTER_VALUES: Record<string, string[]> = {
	'service.name': ['checkout', 'payments', 'search'],
	'http.status': ['200', '500'],
};

/**
 * What may follow the text: a key, then an operator, then a value.
 */
function filterStep(text: string): AutocompleteItemType[] {
	const key = Object.keys(FILTER_VALUES).find((name) => text.startsWith(`${name} `));

	if (key === undefined) {
		const items = Object.keys(FILTER_VALUES)
			.filter((name) => name.startsWith(text))
			.map((name) => ({
				type: 'hint' as const,
				value: name,
				label: name,
				insertValue: `${name} `,
			}));

		return [{ type: 'group', value: 'key', label: 'Fields', items }];
	}

	const operator = ['=', '!='].find((name) => text.startsWith(`${key} ${name} `));

	if (operator === undefined) {
		const items = ['=', '!='].map((name) => ({
			type: 'hint' as const,
			value: name,
			label: name,
			insertValue: `${key} ${name} `,
		}));

		return [{ type: 'group', value: 'operator', label: `Operators for ${key}`, items }];
	}

	const start = `${key} ${operator} `;
	const items = (FILTER_VALUES[key] ?? [])
		.filter((name) => name.startsWith(text.slice(start.length)))
		.map((name) => metric(start + name, { label: name }));

	return [{ type: 'group', value: 'value', label: `Values of ${key}`, items }];
}

function FilterBuilder(): ReactElement {
	const [text, setText] = useState('');
	const [filters, setFilters] = useState<string[]>([]);

	return (
		<div className={styles.playground}>
			<div className={styles.filterFrame}>
				{filters.map((filter) => (
					<Badge
						key={filter}
						variant="outlined"
						color="secondary"
						textTransform="none"
						maxWidth="none"
					>
						{filter}
					</Badge>
				))}
				<Autocomplete
					aria-label="Filter"
					placeholder="Filter by..."
					variant="unstyled"
					noFocusRing
					autoHighlight
					filter={false}
					items={filterStep(text)}
					footerAction={{ label: 'Show all fields', onClick: () => setText('') }}
					value={text}
					onChange={setText}
					onAfterChange={(next) => {
						if (/^\S+ !?= \S+$/.test(next)) {
							setFilters([...filters, next]);
							setText('');
						}
					}}
					onKeyDown={(event) => {
						if (event.key === 'Backspace' && text === '') {
							setFilters(filters.slice(0, -1));
						}
					}}
					width="11rem"
					testId="filter"
				/>
			</div>
		</div>
	);
}

/**
 * `getToken` returning the caret itself, so a pick inserts there and the rest of the URL stays.
 */
export const InsertAtTheCaret: Story = {
	parameters: {
		// Behaviour only: the token states are in `AutocompleteShowcase`.
		chromatic: { disableSnapshot: true },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const field = canvas.getByRole<HTMLInputElement>('combobox', { name: 'Link URL' });
		const caret = '/orders?service='.length;

		await waitForEffects();
		field.focus();
		field.setSelectionRange(caret, caret);
		await userEvent.keyboard('{ArrowDown}');
		await expect(await screen.findByRole('listbox', { name: 'Link URL' })).toBeInTheDocument();

		await userEvent.keyboard('{ArrowDown}{Enter}');
		await expect(field).toHaveValue('/orders?service={{service}}&page=1');
		await expect(field.selectionStart).toBe(caret + '{{service}}'.length);
		await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
	},
	render: () => <LinkUrlField />,
};

function LinkUrlField(): ReactElement {
	const [url, setUrl] = useState('/orders?service=&page=1');

	return (
		<div className={styles.playground}>
			<Autocomplete
				aria-label="Link URL"
				items={URL_VARIABLES}
				getToken={atCaret}
				value={url}
				onChange={setUrl}
				testId="url"
			/>
		</div>
	);
}

/**
 * The list opens inside the panel, and `Escape` closes only the list. Apart from the showcase
 * because the dialog is modal.
 */
export const InADialog: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, modes: allModes },
	},
	play: async () => {
		const field = await screen.findByRole('combobox', { name: 'Metric name' });

		await waitForEffects();
		await userEvent.click(field);
		await expect(await screen.findByRole('listbox')).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
		await expect(screen.getByRole('dialog')).toBeInTheDocument();

		await userEvent.keyboard('{ArrowDown}');
		await expect(await screen.findByRole('listbox')).toBeInTheDocument();
	},
	render: () => <DialogWithField />,
};

function DialogWithField(): ReactElement {
	const [open, setOpen] = useState(true);

	return (
		<Dialog open={open} onClose={() => setOpen(false)} title="Edit the panel">
			<Autocomplete
				aria-label="Metric name"
				placeholder="Type a metric name..."
				items={METRICS}
				testId="metric"
			/>
		</Dialog>
	);
}
