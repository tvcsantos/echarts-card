import { describe, expect, it } from 'vitest';
import { moment } from '../card/const';
import { momentLocale } from './moment-names';

const format = (lang: string, text: string, date = '2026-12-10') => moment(date).locale(momentLocale(lang)).format(text);

describe('momentLocale', () => {
  it('names the days and the months in the language', () => {
    expect(format('fr', 'dddd D MMMM YYYY')).toBe('jeudi 10 décembre 2026');
    expect(format('pt', 'ddd D MMM')).toBe('qui. 10 dez.');
    expect(format('de', 'MMMM')).toBe('Dezember');
  });

  it('starts the week and the year at the right day and month', () => {
    const days = ['2026-12-06', '2026-12-07', '2026-12-12'].map((date) => format('fr', 'dddd', date));
    expect(days).toEqual(['dimanche', 'lundi', 'samedi']);
    expect(['2026-01-31', '2026-03-01'].map((date) => format('fr', 'MMMM', date))).toEqual(['janvier', 'mars']);
  });

  it("uses the form a month has after its day, when it's different", () => {
    expect(format('ru', 'MMMM YYYY')).toBe('декабрь 2026');
    expect(format('ru', 'D MMMM')).toBe('10 декабря');
    expect(format('pl', 'D MMMM')).toBe('10 grudnia');
  });

  it('never names a month by its number alone', () => {
    ['ja', 'zh-Hans', 'cs', 'fi', 'lt'].forEach((lang) => {
      ['MMM', 'MMMM', 'D MMM', 'D MMMM'].forEach((text) => {
        expect(format(lang, text).replace(/^10 /, ''), `${lang} ${text}`).not.toMatch(/^\d+$/);
      });
    });
  });

  it("counts in moment's calendar, whatever the language's own", () => {
    expect(format('fa', 'MMMM')).toBe('دسامبر');
    expect(format('fa-u-ca-persian', 'MMMM')).toBe('دسامبر');
  });

  it('leaves English, the numbers, the text in brackets and the week numbers as they were', () => {
    const text = 'ddd Do MMM YYYY [Week] w W HH:mm A';
    expect(format('en', text)).toBe(moment('2026-12-10').format(text));
    expect(format('en-GB', text)).toBe(moment('2026-12-10').format(text));
    expect(format('fr', '[Week] w W, DD/MM/YYYY')).toBe(moment('2026-12-10').format('[Week] w W, DD/MM/YYYY'));
  });

  it('falls back to English for a language the browser refuses', () => {
    expect(format('not a language', 'MMMM')).toBe('December');
  });

  it("doesn't change the language of the other moments, like those of a data_generator", () => {
    format('es', 'MMMM');
    expect(moment.locale()).toBe('en');
    expect(moment('2026-12-10').format('MMMM')).toBe('December');
  });
});
