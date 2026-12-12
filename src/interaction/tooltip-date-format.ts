/*
 * Date format of the header of the tooltip of timeseries charts.
 *
 * This module only has type imports so that it can be unit tested without a browser (see `test/unit`).
 */
import type { ChartCardDateTimeFormat } from '../types/types-config';

export interface TooltipDateFormatContext {
  /** `tooltip_date_format` of the card */
  format?: ChartCardDateTimeFormat;
  /** Whether the time has to be displayed with 12 hours (see `is12Hour()`) */
  hours12: boolean;
  /** The span of the graph is less than a day: the date isn't useful */
  timeOnly: boolean;
}

type HourOptions = Pick<ChartCardDateTimeFormat, 'hour12' | 'hourCycle'>;

const HOUR_CYCLES: NonNullable<ChartCardDateTimeFormat['hourCycle']>[] = ['h11', 'h12', 'h23', 'h24'];

/** Options which choose what is displayed */
export const COMPONENTS: (keyof ChartCardDateTimeFormat)[] = [
  'dateStyle',
  'timeStyle',
  'weekday',
  'era',
  'year',
  'month',
  'day',
  'dayPeriod',
  'hour',
  'minute',
  'second',
  'fractionalSecondDigits',
];

/** All the supported options */
const OPTIONS: (keyof ChartCardDateTimeFormat)[] = [...COMPONENTS, 'hour12', 'hourCycle'];

/**
 * The `Intl.DateTimeFormat` options used for the date of the tooltip.
 *
 * - `tooltip_date_format` wins, the 12h/24h setting of the card is added unless it defines `hour12` or `hourCycle`
 *   (which it must do for 12 hours with `hour` and `dayPeriod`, see `validateTooltipDateFormat()`).
 *   With only `hour12` and/or `hourCycle`, it changes the 12h/24h setting of the defaults below
 * - the span of the graph is less than 24h: the time only
 * - else: the date and the time
 */
export function tooltipDateFormatOptions(context: TooltipDateFormatContext): Intl.DateTimeFormatOptions {
  const format = context.format;
  const formatHours = hourOptions(format);
  const hours: HourOptions = Object.keys(formatHours).length
    ? formatHours
    : context.hours12
    ? { hour12: true }
    : { hourCycle: 'h23' };
  if (format && hasComponents(format)) return { ...components(format), ...hours } as Intl.DateTimeFormatOptions;
  return {
    ...(context.timeOnly ? {} : { year: 'numeric', month: 'short', day: 'numeric' }),
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    ...hours,
  } as Intl.DateTimeFormatOptions;
}

/**
 * The types of the parts written by `Intl.DateTimeFormat.formatToParts()` for an option. Not for `dateStyle`: an engine
 * which ignores it writes a numeric date, with the same parts as some date styles (it is in the `resolvedOptions()` of
 * the engines which support it, like `timeStyle`)
 */
const PART_TYPES: Partial<Record<keyof ChartCardDateTimeFormat, string[]>> = {
  timeStyle: ['hour', 'minute', 'second'],
  weekday: ['weekday'],
  era: ['era'],
  year: ['year', 'relatedYear', 'yearName'],
  month: ['month'],
  day: ['day'],
  dayPeriod: ['dayPeriod'],
  hour: ['hour'],
  minute: ['minute'],
  second: ['second'],
  fractionalSecondDigits: ['fractionalSecond'],
};

/**
 * Whether the formatter kept at least one of the options which choose what is displayed: a JavaScript engine ignores
 * the options it doesn't support (eg. `dateStyle` before Safari 14.1), and without any it writes a numeric date only.
 * An option is kept when it is in the `resolvedOptions()` of the formatter, or when it writes its part (engines don't
 * all list every option in `resolvedOptions()`).
 */
export function keepsAComponent(
  requested: Intl.DateTimeFormatOptions,
  formatter: { resolvedOptions(): object; formatToParts(date?: Date | number): { type: string }[] },
): boolean {
  const resolved = formatter.resolvedOptions() as ChartCardDateTimeFormat;
  // a date in the afternoon, with milliseconds, for all the parts to be written
  const parts = formatter.formatToParts(new Date(2000, 0, 3, 14, 5, 6, 789)).map((part) => part.type);
  return COMPONENTS.some(
    (key) =>
      (requested as ChartCardDateTimeFormat)[key] !== undefined &&
      (resolved[key] !== undefined || (PART_TYPES[key] || []).some((type) => parts.includes(type))),
  );
}

/**
 * Throws an error when `tooltip_date_format` can't be used, whatever the locale and the 12h/24h setting. Its type is
 * also checked by the validation of the configuration, unless `experimental.disable_config_validation` is set.
 */
export function validateTooltipDateFormat(format: unknown): void {
  if (format === undefined) return;
  if (typeof format !== 'object' || format === null || Array.isArray(format)) {
    throw new Error(`tooltip_date_format: must be an object of Intl.DateTimeFormat options`);
  }
  const unknown = Object.entries(format)
    .filter(([key, value]) => value !== undefined && !OPTIONS.includes(key as keyof ChartCardDateTimeFormat))
    .map(([key]) => key);
  if (unknown.length) {
    throw new Error(`tooltip_date_format: unsupported option(s) ${unknown.join(', ')}`);
  }
  const { hour12, hourCycle } = format as ChartCardDateTimeFormat;
  // Intl takes any value as a boolean (eg. 'false' is true)
  if (hour12 !== undefined && typeof hour12 !== 'boolean') {
    throw new Error(`tooltip_date_format: hour12 must be true or false`);
  }
  // not checked by Intl with `hour12: false`, which replaces it
  if (hourCycle !== undefined && !HOUR_CYCLES.includes(hourCycle)) {
    throw new Error(`tooltip_date_format: hourCycle must be one of ${HOUR_CYCLES.join(', ')}`);
  }
  // checked here and not only by Intl: engines without `dateStyle` and `timeStyle` (eg. before Safari 14.1) accept them
  // with anything
  const defined = COMPONENTS.filter((key) => (format as ChartCardDateTimeFormat)[key] !== undefined);
  const styles = ['dateStyle', 'timeStyle'];
  const definedStyles = defined.filter((key) => styles.includes(key));
  const others = defined.filter((key) => !styles.includes(key));
  if (definedStyles.length && others.length) {
    throw new Error(
      `tooltip_date_format: ${definedStyles.join(' and ')} can't be used with ${others.join(', ')} ` +
        `(only with 'hour12' and 'hourCycle')`,
    );
  }
  // the browsers can't write these combinations: they display a placeholder (eg. `30 ├AM/PM: in the afternoon┤`), or
  // the seconds which aren't listed (eg. `05:06.789` with the minute). Checked by `checkWritten()` too, with a clearer
  // message here
  const { dayPeriod, hour, minute, second, fractionalSecondDigits } = format as ChartCardDateTimeFormat;
  const time = others.filter((key) => key === 'minute' || key === 'second' || key === 'fractionalSecondDigits');
  if (dayPeriod !== undefined && hour === undefined && time.length) {
    throw new Error(`tooltip_date_format: dayPeriod can't be used with ${time.join(', ')} without hour`);
  }
  if (fractionalSecondDigits !== undefined && (hour !== undefined || minute !== undefined) && second === undefined) {
    throw new Error(`tooltip_date_format: with hour or minute, fractionalSecondDigits needs second`);
  }
  if (hourWithDayPeriod(format as ChartCardDateTimeFormat)) {
    // else it would depend on the 12h/24h setting of the card or of Home-Assistant
    const hours = hourOptions(format as ChartCardDateTimeFormat);
    if (hours.hour12 !== true && hours.hourCycle !== 'h11' && hours.hourCycle !== 'h12') {
      throw new Error(
        `tooltip_date_format: with the hour, dayPeriod is only displayed with 12 hours: ` +
          (hour12 === false
            ? `remove 'hour12: false' or set it to true`
            : `add 'hour12: true' (or an 'h11' or 'h12' 'hourCycle')`),
      );
    }
  }
  for (const hours12 of [false, true]) {
    const options = tooltipDateFormatOptions({ format, hours12, timeOnly: false });
    let formatter: Intl.DateTimeFormat;
    try {
      // eg. a bad value
      formatter = new Intl.DateTimeFormat('en', options);
    } catch (e) {
      throw new Error(`tooltip_date_format: ${(e as Error).message}`);
    }
    // not for the default format (no parts listed) and the styles (which choose the parts), nor when the browser
    // supports none of the options: the default format is then used (see `keepsAComponent()`)
    if (others.length && keepsAComponent(options, formatter)) checkWritten(formatter, others);
  }
}

/**
 * Throws an error when the browser doesn't write the parts of the date like they were listed: browsers can't write
 * some combinations (eg. the year and the day without the month), and write them with a placeholder (eg. `2026 (day:
 * 4)` in English, `├…┤` in other languages) or with parts which weren't listed (eg. the seconds with the minute and
 * `fractionalSecondDigits`). Checked in English: the other languages have the same issues.
 */
function checkWritten(formatter: Intl.DateTimeFormat, listed: (keyof ChartCardDateTimeFormat)[]): void {
  const parts = formatter.formatToParts(new Date(2026, 11, 4, 14, 5, 6, 789));
  const placeholder = parts.some((part) => part.type === 'literal' && /[├┤]|\([^)]*:\s/.test(part.value));
  const unlisted = parts.some(
    (part) =>
      part.type !== 'literal' &&
      !listed.some((key) => PART_TYPES[key]?.includes(part.type)) &&
      // the period of the day with 12 hours, the date with the era alone (see the README)
      !(part.type === 'dayPeriod' && listed.includes('hour')) &&
      !(listed.length === 1 && listed[0] === 'era'),
  );
  if (placeholder || unlisted) {
    const text = parts.map((part) => part.value).join('');
    throw new Error(`tooltip_date_format: ${listed.join(', ')} can't be displayed together, eg. "${text}"`);
  }
}

/** The format displays the `hour` and the `dayPeriod`, which is then only displayed with 12 hours (Intl) */
function hourWithDayPeriod(format: ChartCardDateTimeFormat | undefined): boolean {
  return format?.hour !== undefined && format?.dayPeriod !== undefined;
}

/**
 * `hour12` and `hourCycle` of the format, when they are defined. With both, `hour12` chooses between 12 and 24 hours
 * and `hourCycle` is kept when it is one of them (eg. `h11` with `hour12: true`). This is a rule of the card: Intl
 * ignores `hourCycle` when `hour12` is set, and uses the cycle of the locale.
 */
function hourOptions(format: ChartCardDateTimeFormat | undefined): HourOptions {
  if (format?.hour12 === false) {
    // an explicit `h24` is kept (midnight is then 24:00, on purpose). Otherwise `h23`, not `hour12: false`: with it,
    // some browsers choose `h24` themselves in locales using 12 hours, and display midnight as 24:00 unexpectedly
    return { hourCycle: format.hourCycle === 'h24' ? 'h24' : 'h23' };
  }
  if (format?.hour12 === true) {
    const twelveHours = format.hourCycle === 'h11' || format.hourCycle === 'h12';
    return twelveHours ? { hourCycle: format.hourCycle } : { hour12: true };
  }
  return format?.hourCycle !== undefined ? { hourCycle: format.hourCycle } : {};
}

/**
 * The options of the format which choose what is displayed. Any other option is rejected by
 * `validateTooltipDateFormat()`: they are not copied anyway, the date is written like the time axis (eg. no
 * `timeZone`).
 */
function components(format: ChartCardDateTimeFormat): ChartCardDateTimeFormat {
  const result: Record<string, unknown> = {};
  COMPONENTS.forEach((key) => {
    if (format[key] !== undefined) result[key] = format[key];
  });
  return result as ChartCardDateTimeFormat;
}

/** The format chooses what is displayed */
function hasComponents(format: ChartCardDateTimeFormat): boolean {
  return COMPONENTS.some((key) => format[key] !== undefined);
}
