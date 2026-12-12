/// <reference types="node" />
import { describe, it, vi } from 'vitest';
import assert from 'node:assert/strict';
import {
  keepsAComponent,
  tooltipDateFormatOptions,
  validateTooltipDateFormat,
  type TooltipDateFormatContext,
} from './tooltip-date-format';

// The exact checks are on the options given to `Intl.DateTimeFormat`. The text it writes depends on the version of
// the locale data (CLDR) of the JavaScript engine: it is only checked loosely, to show what the options give.

const APRIL_16 = new Date(2026, 3, 16, 0, 0, 0).getTime();
const DEC_4 = new Date(2026, 11, 4, 14, 0, 0).getTime();
const MIDNIGHT = new Date(2026, 11, 4, 0, 30, 0).getTime();

// Node can be built without the locale data of other languages than English (small-icu)
const HAS_PT = new Intl.DateTimeFormat('pt').resolvedOptions().locale.startsWith('pt');

const DEFAULT_CONTEXT: TooltipDateFormatContext = { hours12: false, timeOnly: false };

const DEFAULT_FORMAT = {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
} as const;

function options(context: Partial<TooltipDateFormatContext>): Intl.DateTimeFormatOptions {
  return tooltipDateFormatOptions({ ...DEFAULT_CONTEXT, ...context });
}

function format(lang: string, value: number, context: Partial<TooltipDateFormatContext>): string {
  return new Intl.DateTimeFormat(lang, options(context)).format(value);
}

describe('tooltipDateFormatOptions', () => {
  describe('default (unchanged)', () => {
    it('shows the date and the time with seconds', () => {
      assert.deepEqual(options({}), { ...DEFAULT_FORMAT, hourCycle: 'h23' });
      assert.deepEqual(options({ hours12: true }), { ...DEFAULT_FORMAT, hour12: true });
      assert.match(format('en', DEC_4, {}), /Dec.*4.*2026.*14:00:00/);
    });

    it('shows the time only on spans of less than a day', () => {
      assert.deepEqual(options({ hours12: true, timeOnly: true }), {
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: true,
      });
      assert.match(format('en', DEC_4, { hours12: true, timeOnly: true }), /^2:00:00\sPM$/);
    });
  });

  describe('tooltip_date_format', () => {
    it('wins over the defaults and adds the 24h setting', () => {
      const tooltipFormat = { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } as const;
      assert.deepEqual(options({ format: tooltipFormat, timeOnly: true }), { ...tooltipFormat, hourCycle: 'h23' });
      if (HAS_PT) {
        const text = format('pt', DEC_4, { format: tooltipFormat, timeOnly: true });
        assert.match(text, /4.*dez.*14:00/);
        assert.doesNotMatch(text, /2026|14:00:00/);
      }
    });

    it('can show the month only', () => {
      const tooltipFormat = { year: 'numeric', month: 'long' } as const;
      assert.deepEqual(options({ format: tooltipFormat }), { ...tooltipFormat, hourCycle: 'h23' });
      if (HAS_PT) assert.match(format('pt', APRIL_16, { format: tooltipFormat }), /^abril.*2026$/);
      assert.match(format('en', APRIL_16, { format: tooltipFormat }), /^April.*2026$/);
    });

    it('follows the 12h setting of the card', () => {
      const tooltipFormat = { hour: 'numeric', minute: '2-digit' } as const;
      assert.deepEqual(options({ format: tooltipFormat, hours12: true }), { ...tooltipFormat, hour12: true });
      assert.match(format('en', DEC_4, { format: tooltipFormat, hours12: true }), /^2:00\sPM$/);
      assert.match(format('en', DEC_4, { format: tooltipFormat, hours12: false }), /^14:00$/);
    });

    it('keeps its own hour12 or hourCycle', () => {
      const time = { hour: 'numeric', minute: '2-digit' } as const;
      assert.deepEqual(options({ format: { ...time, hourCycle: 'h11' }, hours12: false }), {
        ...time,
        hourCycle: 'h11',
      });
      assert.deepEqual(options({ format: { ...time, hour12: true }, hours12: false }), { ...time, hour12: true });
      assert.match(format('en', DEC_4, { format: { ...time, hour12: false }, hours12: true }), /^14:00$/);
      assert.match(format('en', DEC_4, { format: { ...time, hour12: true }, hours12: false }), /^2:00\sPM$/);
    });

    it('uses a 24 hours hourCycle for hour12: false', () => {
      const hours = (tooltipFormat: TooltipDateFormatContext['format']) => {
        const { hour12, hourCycle } = options({ format: tooltipFormat, hours12: true });
        return { hour12, hourCycle };
      };
      assert.deepEqual(hours({ hour: 'numeric', hour12: false }), { hour12: undefined, hourCycle: 'h23' });
      assert.deepEqual(hours({ hour12: false }), { hour12: undefined, hourCycle: 'h23' });
      assert.deepEqual(hours({ hour: 'numeric', hour12: false, hourCycle: 'h23' }), {
        hour12: undefined,
        hourCycle: 'h23',
      });
      assert.deepEqual(hours({ hour: 'numeric', hour12: false, hourCycle: 'h24' }), {
        hour12: undefined,
        hourCycle: 'h24',
      });
      // contradictory: 24 hours, like `hour12: false` in Intl.DateTimeFormat
      assert.deepEqual(hours({ hour: 'numeric', hour12: false, hourCycle: 'h12' }), {
        hour12: undefined,
        hourCycle: 'h23',
      });
      assert.deepEqual(hours({ hour: 'numeric', hour12: true }), { hour12: true, hourCycle: undefined });
    });

    it('keeps a 12 hours hourCycle with hour12: true', () => {
      const hours = (tooltipFormat: TooltipDateFormatContext['format']) => {
        const { hour12, hourCycle } = options({ format: tooltipFormat, hours12: false });
        return { hour12, hourCycle };
      };
      const twelve = { hour: 'numeric', hour12: true } as const;
      assert.deepEqual(hours({ ...twelve, hourCycle: 'h11' }), { hour12: undefined, hourCycle: 'h11' });
      assert.deepEqual(hours({ ...twelve, hourCycle: 'h12' }), { hour12: undefined, hourCycle: 'h12' });
      // contradictory: 12 hours, like `hour12: true` in Intl.DateTimeFormat
      assert.deepEqual(hours({ ...twelve, hourCycle: 'h23' }), { hour12: true, hourCycle: undefined });
      assert.match(format('en', MIDNIGHT, { format: { hour: 'numeric', hour12: true, hourCycle: 'h11' } }), /^0\sAM$/);
      assert.match(format('en', MIDNIGHT, { format: { hour12: false } }), /00:30:00/);
    });

    it('with only hour12 or hourCycle, changes the 12h/24h setting of the default format', () => {
      assert.deepEqual(options({ format: { hour12: true } }), { ...DEFAULT_FORMAT, hour12: true });
      assert.deepEqual(options({ format: { hourCycle: 'h23' }, hours12: true }), {
        ...DEFAULT_FORMAT,
        hourCycle: 'h23',
      });
      assert.deepEqual(options({ format: { hour12: true }, timeOnly: true }), {
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        hour12: true,
      });
      assert.match(format('en', DEC_4, { format: { hour12: true } }), /Dec.*4.*2026.*2:00:00\sPM/);
    });

    it('uses dayPeriod like the other options', () => {
      const tooltipFormat = { hour: 'numeric', dayPeriod: 'long', hour12: true } as const;
      assert.deepEqual(options({ format: tooltipFormat, hours12: false }), tooltipFormat);
      assert.match(format('en', DEC_4, { format: tooltipFormat }), /2.*afternoon/);
      // without the hour, displayed with any hour cycle
      assert.deepEqual(options({ format: { weekday: 'long', dayPeriod: 'long' } }), {
        weekday: 'long',
        dayPeriod: 'long',
        hourCycle: 'h23',
      });
    });

    it('keeps hour12 and hourCycle without the other options (fallback of unsupported options)', () => {
      const hours = { hour12: undefined, hourCycle: 'h23' } as const;
      assert.deepEqual(options({ format: hours, hours12: true }), { ...DEFAULT_FORMAT, hourCycle: 'h23' });
      assert.deepEqual(options({ format: { hour12: undefined, hourCycle: undefined } }), options({}));
    });

    it('is ignored when empty', () => {
      assert.deepEqual(options({ format: {} }), options({}));
      assert.deepEqual(options({ format: { month: undefined } }), options({}));
    });

    it('drops the options which are not supported', () => {
      // only accepted with `experimental.disable_config_validation`
      const unknown = (format: object) => format as TooltipDateFormatContext['format'];
      assert.deepEqual(options({ format: unknown({ timeZone: 'UTC' }) }), options({}));
      assert.deepEqual(options({ format: unknown({ timeZone: 'UTC', hour: 'numeric', minute: '2-digit' }) }), {
        hour: 'numeric',
        minute: '2-digit',
        hourCycle: 'h23',
      });
    });

    it('accepts dateStyle and timeStyle', () => {
      const tooltipFormat = { dateStyle: 'long', timeStyle: 'short' } as const;
      const result = options({ format: tooltipFormat, hours12: true });
      assert.deepEqual(result, { ...tooltipFormat, hour12: true });
      assert.doesNotThrow(() => new Intl.DateTimeFormat('pt', result).format(DEC_4));
    });

    it('does not modify the configuration', () => {
      const tooltipFormat = { hour: 'numeric', hour12: false } as const;
      options({ format: tooltipFormat });
      assert.deepEqual(tooltipFormat, { hour: 'numeric', hour12: false });
    });
  });
});

describe('validateTooltipDateFormat', () => {
  const HINT = /can't be used with .* \(only with 'hour12' and 'hourCycle'\)/;

  it('accepts valid formats', () => {
    for (const format of [
      undefined,
      {},
      { year: 'numeric', month: 'long' },
      { dateStyle: 'long', timeStyle: 'short', hour12: true },
      { hour: 'numeric', dayPeriod: 'short', hour12: true },
      { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' },
      { weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 },
      { era: 'short', year: 'numeric', month: 'long', day: 'numeric' },
    ]) {
      assert.doesNotThrow(() => validateTooltipDateFormat(format), JSON.stringify(format));
    }
  });

  it('rejects the combinations which the browsers display with a placeholder', () => {
    assert.throws(
      () => validateTooltipDateFormat({ minute: 'numeric', dayPeriod: 'long' }),
      /^Error: tooltip_date_format: dayPeriod can't be used with minute without hour$/,
    );
    assert.throws(
      () => validateTooltipDateFormat({ hour: 'numeric', fractionalSecondDigits: 3, hour12: true }),
      /^Error: tooltip_date_format: with hour or minute, fractionalSecondDigits needs second$/,
    );
    assert.throws(
      () => validateTooltipDateFormat({ minute: 'numeric', fractionalSecondDigits: 3 }),
      /fractionalSecondDigits needs second$/,
    );
    for (const format of [
      { year: 'numeric', day: 'numeric' },
      { era: 'short', month: 'long' },
      { hour: 'numeric', second: 'numeric', hour12: false },
    ]) {
      assert.throws(
        () => validateTooltipDateFormat(format),
        /^Error: tooltip_date_format: .* can't be displayed together, eg\. ".*"$/,
        JSON.stringify(format),
      );
    }
    // every combination of the parts: accepted ones are written without the placeholder of ICU (`├…┤`), and without
    // the seconds when they are not listed
    const parts = {
      weekday: 'long',
      era: 'short',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      dayPeriod: 'long',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      fractionalSecondDigits: 3,
    } as const;
    const keys = Object.keys(parts) as (keyof typeof parts)[];
    let accepted = 0;
    for (let mask = 1; mask < 1 << keys.length; mask++) {
      const format = Object.fromEntries(keys.filter((_, i) => mask & (1 << i)).map((key) => [key, parts[key]]));
      for (const hours of [{ hour12: true }, { hourCycle: 'h23' }]) {
        const withHours = { ...format, ...hours };
        try {
          validateTooltipDateFormat(withHours);
        } catch {
          continue;
        }
        accepted++;
        for (const lang of ['en', 'pt', 'de']) {
          const formatter = new Intl.DateTimeFormat(lang, withHours as Intl.DateTimeFormatOptions);
          const label = `${lang} ${JSON.stringify(withHours)}`;
          // the placeholders of ICU, eg. `2026 (day: 4)` or `30 ├AM/PM: in the afternoon┤`
          assert.doesNotMatch(formatter.format(DEC_4), /[├┤]|\([^)]*:\s/, label);
          const types = formatter.formatToParts(DEC_4).map((part): string => part.type);
          // `era` alone is displayed with a numeric date (see the README)
          const listed = Object.keys(format).join() === 'era' ? [] : types;
          for (const type of listed.filter((type) => type !== 'literal' && type !== 'dayPeriod')) {
            assert.ok(type === 'fractionalSecond' ? 'fractionalSecondDigits' in format : type in format, label);
          }
        }
      }
    }
    // not an exact count: it depends on the locale data of the engine. The usual formats are checked above
    assert.ok(accepted > 500, `${accepted} accepted`);
  });

  it('accepts the options which the browser ignores, the default format is then used', () => {
    // a browser without `dayPeriod` and `fractionalSecondDigits` (eg. Safari before 14.1)
    const DateTimeFormat = Intl.DateTimeFormat;
    // a function, not an arrow function: it is called with `new`
    const mock = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (
      lang?: string | string[],
      options: Intl.DateTimeFormatOptions = {},
    ) {
      const supported: Record<string, unknown> = { ...options };
      delete supported.dayPeriod;
      delete supported.fractionalSecondDigits;
      return new DateTimeFormat(lang, supported);
    } as unknown as typeof Intl.DateTimeFormat);
    try {
      for (const format of [{ dayPeriod: 'long' }, { fractionalSecondDigits: 3 }]) {
        assert.doesNotThrow(() => validateTooltipDateFormat(format), JSON.stringify(format));
      }
      assert.throws(
        () => validateTooltipDateFormat({ year: 'numeric', day: 'numeric' }),
        /can't be displayed together/,
      );
    } finally {
      mock.mockRestore();
    }
  });

  it('rejects what is not an object', () => {
    for (const format of ['dd MMM HH:mm', null, [], 42]) {
      assert.throws(() => validateTooltipDateFormat(format), /^Error: tooltip_date_format: must be an object/);
    }
  });

  it('explains why dateStyle and timeStyle can not be used with other options', () => {
    assert.throws(
      () => validateTooltipDateFormat({ dateStyle: 'long', year: 'numeric', month: 'long' }),
      /^Error: tooltip_date_format: dateStyle can't be used with year, month \(only with 'hour12' and 'hourCycle'\)$/,
    );
    assert.throws(() => validateTooltipDateFormat({ timeStyle: 'short', hour: 'numeric' }), HINT);
    assert.throws(() => validateTooltipDateFormat({ timeStyle: 'short', dayPeriod: 'long', hour12: true }), HINT);
    // not first asked for 12 hours, which wouldn't be enough
    assert.throws(() => validateTooltipDateFormat({ timeStyle: 'short', hour: 'numeric', dayPeriod: 'long' }), HINT);
  });

  it('rejects the options which are not supported', () => {
    // only possible with `experimental.disable_config_validation`
    for (const format of [{ hour: 'numeric', timeZone: 'UTC' }, { minutes: '2-digit' }]) {
      assert.throws(() => validateTooltipDateFormat(format), /^Error: tooltip_date_format: unsupported option/);
    }
  });

  it('rejects dayPeriod with the hour without 12 hours', () => {
    const dayPeriod = { hour: 'numeric', dayPeriod: 'short' };
    const error = /with the hour, dayPeriod is only displayed with 12 hours: add 'hour12: true'/;
    for (const format of [{ ...dayPeriod }, { ...dayPeriod, hourCycle: 'h23' }]) {
      assert.throws(() => validateTooltipDateFormat(format), error, JSON.stringify(format));
    }
    for (const format of [
      { ...dayPeriod, hour12: false },
      { ...dayPeriod, hour12: false, hourCycle: 'h11' },
    ]) {
      assert.throws(
        () => validateTooltipDateFormat(format),
        /only displayed with 12 hours: remove 'hour12: false' or set it to true$/,
        JSON.stringify(format),
      );
    }
    for (const format of [
      { ...dayPeriod, hour12: true },
      { ...dayPeriod, hourCycle: 'h11' },
      { ...dayPeriod, hourCycle: 'h12' },
      // `hour12` chooses between 12 and 24 hours
      { ...dayPeriod, hour12: true, hourCycle: 'h24' },
      // without the hour, displayed with any hour cycle
      { weekday: 'long', dayPeriod: 'long' },
      { dayPeriod: 'long', hourCycle: 'h23' },
    ]) {
      assert.doesNotThrow(() => validateTooltipDateFormat(format), JSON.stringify(format));
    }
  });

  it('rejects an hour12 which is not a boolean', () => {
    const format = { hour: 'numeric', hour12: 'false' };
    assert.throws(() => validateTooltipDateFormat(format), /hour12 must be true or false/);
  });

  it('rejects a bad hourCycle, even with hour12: false', () => {
    for (const format of [{ hourCycle: 'H23' }, { hour: 'numeric', hour12: false, hourCycle: 'H23' }]) {
      assert.throws(() => validateTooltipDateFormat(format), /hourCycle must be one of h11, h12, h23, h24/);
    }
  });

  it('does not blame dateStyle and timeStyle for a bad value', () => {
    for (const format of [{ dateStyle: 'Long' }, { timeStyle: 'short', hour12: 'yes' }, { month: 'longg' }]) {
      assert.throws(
        () => validateTooltipDateFormat(format),
        (e: Error) => e.message.startsWith('tooltip_date_format: ') && !HINT.test(e.message),
        JSON.stringify(format),
      );
    }
  });
});

describe('keepsAComponent', () => {
  // a formatter of an engine which ignored the options it doesn't support
  const engine = (resolved: object, parts: string[]) => ({
    resolvedOptions: () => resolved,
    formatToParts: () => parts.map((type) => ({ type, value: '' })),
  });

  it('is true when the formatter kept one of the requested parts', () => {
    for (const requested of [
      { year: 'numeric', month: 'long', hourCycle: 'h23' },
      { dateStyle: 'long', timeStyle: 'short' },
      { dayPeriod: 'long' },
      { second: 'numeric', fractionalSecondDigits: 3 },
    ] as const) {
      const formatter = new Intl.DateTimeFormat('en', requested);
      assert.equal(keepsAComponent(requested, formatter), true, JSON.stringify(requested));
    }
    // `dayPeriod` ignored, `hour` kept
    const hour = engine({ hour: 'numeric' }, ['hour']);
    assert.equal(keepsAComponent({ hour: 'numeric', dayPeriod: 'short' }, hour), true);
    // written but not in `resolvedOptions()`
    const dayPeriod = engine({ locale: 'en' }, ['dayPeriod']);
    assert.equal(keepsAComponent({ dayPeriod: 'long' }, dayPeriod), true);
    const time = engine({ locale: 'en' }, ['hour', 'literal', 'minute']);
    assert.equal(keepsAComponent({ timeStyle: 'short' }, time), true);
  });

  it('is false when the formatter ignored all the requested parts', () => {
    // an engine without `dateStyle` and `timeStyle` writes a numeric date
    const numericDate = engine({ locale: 'en', year: 'numeric', month: 'numeric', day: 'numeric' }, [
      'month',
      'literal',
      'day',
      'literal',
      'year',
    ]);
    assert.equal(keepsAComponent({ dateStyle: 'long', timeStyle: 'short', hour12: true }, numericDate), false);
    assert.equal(keepsAComponent({ dayPeriod: 'long' }, numericDate), false);
    assert.equal(keepsAComponent({ hour12: true }, numericDate), false);
  });
});
