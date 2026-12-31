import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps, ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createDatePicker, DatePicker, DatePickerField } from '../index.js';
import {
	at,
	dayButton,
	expectClosed,
	freezeToday,
	getTrigger,
	offsetAdapter,
	openDatePicker,
	openWithKeyboard,
	pickZone,
	readTimeRow,
	typeInTimeField,
	ZONE_OPTIONS,
	ZonedDatePicker,
} from './date-picker.test-utils.js';

const NOV_15 = new Date(2026, 10, 15);
const NOV_24 = new Date(2026, 10, 24);
const HALF_PAST_NINE = { hours: 9, minutes: 30, seconds: 15 };

type PickerProps = Partial<ComponentProps<typeof DatePicker>>;
type ZonedProps = Partial<ComponentProps<typeof ZonedDatePicker>>;

function renderPicker(props: PickerProps = {}) {
	return render(
		<DatePicker
			placeholder="Select date"
			aria-label="Expiry"
			showTime
			testId="dp"
			{...(props as object)}
		/>,
	);
}

function renderZoned(props: ZonedProps = {}) {
	return render(
		<ZonedDatePicker
			placeholder="Select date"
			aria-label="Expiry"
			showTime
			showTimezone={{ options: ZONE_OPTIONS, defaultValue: 'kolkata' }}
			defaultTime="now"
			testId="dp"
			{...(props as object)}
		/>,
	);
}

async function apply(): Promise<void> {
	await userEvent.click(screen.getByTestId('dp-apply'));
	await expectClosed();
}

describe('DatePicker defaultTime', () => {
	describe('a fixed time', () => {
		it('starts the row of an empty field, and Apply commits it with the picked day', async () => {
			const onChange = vi.fn();
			renderPicker({ defaultTime: HALF_PAST_NINE, onChange });
			await openDatePicker();

			expect(readTimeRow()).toBe('09:30:15');

			await userEvent.click(dayButton(NOV_15));

			expect(readTimeRow()).toBe('09:30:15');
			expect(onChange).not.toHaveBeenCalled();

			await apply();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(new Date(2026, 10, 15, 9, 30, 15), {
				timezone: undefined,
			});
		});

		it('keeps the parts the user did not edit', async () => {
			const onChange = vi.fn();
			renderPicker({ defaultTime: HALF_PAST_NINE, onChange });
			await openDatePicker();
			await typeInTimeField('Hours', '14');

			expect(readTimeRow()).toBe('14:30:15');

			await userEvent.click(dayButton(NOV_15));
			await apply();

			expect(onChange).toHaveBeenCalledWith(new Date(2026, 10, 15, 14, 30, 15), {
				timezone: undefined,
			});
		});

		it('commits nothing when the popup closes without Apply, and starts over', async () => {
			const onChange = vi.fn();
			renderPicker({ defaultTime: HALF_PAST_NINE, onChange });
			await openDatePicker();
			await typeInTimeField('Hours', '14');
			await userEvent.keyboard('{Escape}');
			await expectClosed();

			expect(onChange).not.toHaveBeenCalled();
			expect(getTrigger()).toHaveTextContent('Select date');

			await openDatePicker();

			expect(readTimeRow()).toBe('09:30:15');
		});

		it('stays as it was when the popup opened, and the next open reads the new one', async () => {
			const onChange = vi.fn();
			const picker = (minutes: number): ReactElement => (
				<DatePicker
					placeholder="Select date"
					aria-label="Expiry"
					showTime
					defaultTime={{ hours: 11, minutes, seconds: 0 }}
					onChange={onChange}
					testId="dp"
				/>
			);
			const { rerender } = render(picker(41));
			rerender(picker(42));
			await openDatePicker();
			await userEvent.click(dayButton(NOV_15));

			rerender(picker(45));

			expect(readTimeRow()).toBe('11:42:00');

			await userEvent.keyboard('{Escape}');
			await expectClosed();
			await openWithKeyboard();

			expect(readTimeRow()).toBe('11:45:00');

			await userEvent.click(dayButton(NOV_15));
			rerender(picker(50));
			await apply();

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(new Date(2026, 10, 15, 11, 45, 0), {
				timezone: undefined,
			});
		});

		it('is ignored by a field with a value', async () => {
			renderPicker({
				defaultTime: HALF_PAST_NINE,
				defaultValue: new Date(2026, 10, 6, 0, 0, 0),
			});
			await openDatePicker();

			expect(readTimeRow()).toBe('00:00:00');
		});

		it('is used again after a clear', async () => {
			renderPicker({
				defaultTime: HALF_PAST_NINE,
				defaultValue: new Date(2026, 10, 6, 17),
				allowClear: true,
			});
			await userEvent.click(screen.getByTestId('dp-clear'));
			await openDatePicker();

			expect(readTimeRow()).toBe('09:30:15');
		});

		it('is used again after a form reset to empty', async () => {
			render(
				<form data-testid="form">
					<DatePicker
						placeholder="Select date"
						aria-label="Expiry"
						showTime
						defaultTime={HALF_PAST_NINE}
						testId="dp"
					/>
				</form>,
			);
			await openDatePicker();
			await userEvent.click(dayButton(NOV_15));
			await typeInTimeField('Hours', '14');
			await apply();

			expect(getTrigger()).toHaveTextContent('2026-11-15 14:30:15');

			act(() => screen.getByTestId<HTMLFormElement>('form').reset());
			await waitFor(() => {
				expect(getTrigger()).toHaveTextContent('Select date');
			});
			await openDatePicker();

			expect(readTimeRow()).toBe('09:30:15');
		});

		it.each([
			['past the end of the day', { hours: 25, minutes: 60, seconds: 99 }, '23:59:59'],
			['below zero', { hours: -1, minutes: -30, seconds: -5 }, '00:00:00'],
			['with a fraction', { hours: 9.9, minutes: 30.5, seconds: 0.1 }, '09:30:00'],
			[
				'that is not finite',
				{ hours: Number.NaN, minutes: Number.POSITIVE_INFINITY, seconds: 7 },
				'00:00:07',
			],
		])('reads a number %s as a valid time', async (_name, defaultTime, expected) => {
			renderPicker({ defaultTime });
			await openDatePicker();

			expect(readTimeRow()).toBe(expected);

			await userEvent.click(dayButton(NOV_15));
			await apply();

			expect(getTrigger()).toHaveTextContent(`2026-11-15 ${expected}`);
		});

		it('is forwarded by DatePickerField', async () => {
			render(
				<DatePickerField
					label="Expiry"
					placeholder="Select date"
					showTime
					defaultTime={HALF_PAST_NINE}
				/>,
			);
			await openDatePicker();

			expect(readTimeRow()).toBe('09:30:15');
		});
	});

	describe('now', () => {
		it('is the clock at the moment the popup opens, by pointer or by key', async () => {
			freezeToday(new Date(2026, 10, 24, 9, 0, 5));
			renderPicker({ defaultTime: 'now' });

			vi.setSystemTime(new Date(2026, 10, 24, 10, 41, 37));
			await openDatePicker();

			expect(readTimeRow()).toBe('10:41:37');

			await userEvent.keyboard('{Escape}');
			await expectClosed();
			vi.setSystemTime(new Date(2026, 10, 24, 11, 52, 48));
			await openWithKeyboard();

			expect(readTimeRow()).toBe('11:52:48');
		});

		it('stays at that moment while the popup is open', async () => {
			freezeToday(new Date(2026, 10, 24, 10, 41, 37));
			const onChange = vi.fn();
			renderPicker({ defaultTime: 'now', onChange });
			await openDatePicker();

			vi.setSystemTime(new Date(2026, 10, 24, 10, 45));
			await userEvent.click(dayButton(NOV_15));
			await apply();

			expect(onChange).toHaveBeenCalledWith(new Date(2026, 10, 15, 10, 41, 37), {
				timezone: undefined,
			});
		});
	});

	describe('now with a time zone', () => {
		it('is the wall clock in the selected zone', async () => {
			freezeToday(at('kolkata', 2026, 11, 24, 15, 10, 20));
			const onChange = vi.fn();
			renderZoned({ onChange });
			await openDatePicker();

			expect(readTimeRow()).toBe('15:10:20');

			await userEvent.click(dayButton(NOV_15));
			await apply();

			expect(onChange).toHaveBeenCalledWith(at('kolkata', 2026, 11, 15, 15, 10, 20), {
				timezone: 'kolkata',
			});
		});

		it('is the clock of the browser until a zone is picked, then the one of the zone', async () => {
			const now = at('kolkata', 2026, 11, 24, 15, 10, 20);
			freezeToday(now);
			renderZoned({ showTimezone: { options: ZONE_OPTIONS } });
			await openDatePicker();
			const browserTime = [now.getHours(), now.getMinutes(), now.getSeconds()]
				.map((part) => String(part).padStart(2, '0'))
				.join(':');

			expect(readTimeRow()).toBe(browserTime);

			await pickZone('Asia/Kolkata');

			expect(readTimeRow()).toBe('15:10:20');
		});

		it('follows each zone change until the time is edited', async () => {
			freezeToday(at('kolkata', 2026, 11, 24, 15, 10, 20));
			renderZoned();
			await openDatePicker();
			await pickZone('UTC');

			expect(readTimeRow()).toBe('09:40:20');

			await pickZone('Pacific/Honolulu');

			expect(readTimeRow()).toBe('23:40:20');
		});

		it('commits the same instant whether the day or the zone is picked first', async () => {
			const now = at('kolkata', 2026, 11, 24, 15, 10, 20);
			freezeToday(now);
			const onChange = vi.fn();
			const { unmount } = renderZoned({ onChange });
			await openDatePicker();
			await userEvent.click(dayButton(NOV_24));
			await pickZone('UTC');

			expect(readTimeRow()).toBe('09:40:20');

			await apply();
			unmount();

			renderZoned({ onChange });
			await openDatePicker();
			await pickZone('UTC');
			await userEvent.click(dayButton(NOV_24));
			await apply();

			expect(onChange.mock.calls).toEqual([
				[now, { timezone: 'utc' }],
				[now, { timezone: 'utc' }],
			]);
		});

		it('leaves the picked day where it is when the time moves past midnight', async () => {
			freezeToday(at('kolkata', 2026, 11, 24, 15, 10, 20));
			const onChange = vi.fn();
			renderZoned({ onChange });
			await openDatePicker();
			await userEvent.click(dayButton(NOV_24));
			await pickZone('Pacific/Honolulu');
			await apply();

			expect(onChange).toHaveBeenCalledWith(at('honolulu', 2026, 11, 24, 23, 40, 20), {
				timezone: 'honolulu',
			});
		});

		it('keeps its wall clock through a zone change once the time is edited', async () => {
			freezeToday(at('kolkata', 2026, 11, 24, 15, 10, 20));
			renderZoned();
			await openDatePicker();
			await typeInTimeField('Minutes', '45');
			await userEvent.click(dayButton(NOV_15));
			await pickZone('UTC');

			expect(readTimeRow()).toBe('15:45:20');
		});

		it('leaves a fixed time as it is on a zone change', async () => {
			renderZoned({ defaultTime: HALF_PAST_NINE });
			await openDatePicker();
			await pickZone('UTC');

			expect(readTimeRow()).toBe('09:30:15');
		});

		it('leaves the time of a value as it is on a zone change', async () => {
			renderZoned({ defaultValue: at('kolkata', 2026, 11, 6, 9) });
			await openDatePicker();
			await userEvent.click(dayButton(NOV_15));
			await pickZone('UTC');

			expect(readTimeRow()).toBe('09:00:00');
		});

		it('falls back to the clock of the browser when the adapter returns an invalid date', async () => {
			freezeToday(new Date(2026, 10, 24, 10, 41, 37));
			const BrokenDatePicker = createDatePicker({
				...offsetAdapter,
				toDate: () => new Date(Number.NaN),
			});
			render(
				<BrokenDatePicker
					placeholder="Select date"
					aria-label="Expiry"
					showTime
					showTimezone={{ options: ZONE_OPTIONS, defaultValue: 'kolkata' }}
					defaultTime="now"
					testId="dp"
				/>,
			);
			await openDatePicker();

			expect(readTimeRow()).toBe('10:41:37');
		});
	});
});
