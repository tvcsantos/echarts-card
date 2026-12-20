import { moment } from '../card/const';

// The moment locale made for each language
const locales = new Map<string, string>();

const isName = (text: string | undefined): text is string => !!text && !/^\d+$/.test(text);

/**
 * The moment locale that writes the day and month names in `lang` (see getLang), read from the browser: moment's own
 * files would add every language to the card. English keeps moment's own, as does a language the browser refuses.
 */
export function momentLocale(lang: string): string {
  if (/^en\b/i.test(lang)) return 'en';
  let name = locales.get(lang);
  if (name === undefined) {
    name = defineNames(lang);
    locales.set(lang, name);
  }
  return name;
}

function defineNames(lang: string): string {
  // Months of the calendar moment counts in, not the Persian ones of `fa`
  const tag = `${lang.replace(/-u-.*$/i, '')}-u-ca-gregory-nu-latn`;
  const formatter = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(tag, { ...options, timeZone: 'UTC' });
  // 2023 starts on a Sunday, moment's first day of the week
  const days = (weekday: 'long' | 'short') => {
    const format = formatter({ weekday });
    return Array.from({ length: 7 }, (_, i) => format.format(Date.UTC(2023, 0, 1 + i)));
  };
  // Some languages write a month differently after its day (Russian: `декабрь`, but `10 декабря`). Others give it as a
  // number there, or even alone: then the name they have
  const months = (month: 'long' | 'short') => {
    const alone = formatter({ month });
    const long = formatter({ month: 'long' });
    const withDay = formatter({ day: 'numeric', month });
    const standalone: string[] = [];
    const format: string[] = [];
    for (let i = 0; i < 12; i++) {
      const date = Date.UTC(2023, i, 1);
      const name = [alone.format(date), long.format(date)].find(isName) ?? String(i + 1);
      const inDate = withDay.formatToParts(date).find(({ type }) => type === 'month')?.value;
      standalone.push(name);
      format.push(isName(inDate) ? inDate : name);
    }
    return { standalone, format };
  };
  const name = `card-${lang}`;
  // Defining a locale also makes it the one of every moment, those given to a `data_generator` too
  const current = moment.locale();
  try {
    const short = days('short');
    moment.defineLocale(name, {
      months: months('long'),
      monthsShort: months('short'),
      weekdays: days('long'),
      weekdaysShort: short,
      // Two letters in moment: not enough to tell the days apart in every language
      weekdaysMin: short,
    });
    return name;
  } catch {
    return 'en';
  } finally {
    moment.locale(current);
  }
}
