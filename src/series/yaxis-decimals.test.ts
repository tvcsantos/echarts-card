import { describe, expect, it } from 'vitest';
import { FrontendLocaleData } from 'custom-card-helpers';
import { axisLabel, tickDecimals, wholeNumbers } from './yaxis-decimals';

describe('tickDecimals', () => {
  it('keeps one decimal when it shows every tick exactly', () => {
    expect(tickDecimals([0, 0.1, 0.2, 0.3, 0.4], 1)).toBe(1);
    expect(tickDecimals([17, 17.5, 18, 18.5], 1)).toBe(1);
    expect(tickDecimals([0, 5, 10, 15], 1)).toBe(1);
    expect(tickDecimals([0, 0.3, 0.6, 0.9], 1)).toBe(1);
  });

  it('adds the decimals a finer step needs', () => {
    expect(tickDecimals([0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35], 1)).toBe(2);
    expect(tickDecimals([0, 0.25, 0.5, 0.75, 1], 1)).toBe(2);
    expect(tickDecimals([0.1, 0.102, 0.104], 1)).toBe(3);
    expect(tickDecimals([0, 0.03, 0.06], 1)).toBe(2);
  });

  it('keeps the labels of ticks that are not round numbers as they were while they differ', () => {
    // min and max from the data: the step is whatever divides them
    expect(tickDecimals([17.3, 17.85, 18.4, 18.95, 19.5, 20.05, 20.6], 1)).toBe(1);
    expect(tickDecimals([0, 33.333, 66.667, 100], 1)).toBe(1);
  });

  it('takes the step between the round ticks, not to the min and max of the axis, which ECharts adds', () => {
    expect(tickDecimals([18.27, 19, 20, 21, 22, 22.81], 1)).toBe(1);
    expect(tickDecimals([18.27, 18.5, 19, 19.5, 19.62], 1)).toBe(1);
  });

  it('adds decimals when the min or max of the axis would repeat the label of the tick next to it', () => {
    expect(tickDecimals([18.26, 18.3, 18.4, 18.5], 1)).toBe(2);
    expect(tickDecimals([0.04, 0.0838, 0.1277, 0.1715, 0.2153, 0.2592, 0.303], 1)).toBe(2);
    expect(tickDecimals([0.04, 0.12767, 0.21533, 0.303], 1)).toBe(1);
  });

  it('keeps whole numbers whole when the data are whole numbers', () => {
    expect(tickDecimals([0, 5, 10], 0)).toBe(0);
    expect(tickDecimals([0, 0.5, 1], 0)).toBe(1);
  });

  it('never gives fewer decimals than asked, nor more than six', () => {
    expect(tickDecimals([0], 1)).toBe(1);
    expect(tickDecimals([], 1)).toBe(1);
    expect(tickDecimals([0, 1e-9, 2e-9], 1)).toBe(6);
    expect(tickDecimals([0, 1.3e-9, 2.6e-9], 1)).toBe(6);
  });
});

describe('wholeNumbers', () => {
  it('is true when every value is a whole number, the gaps (null) left out', () => {
    expect(wholeNumbers([1, 5, null, 20])).toBe(true);
    expect(wholeNumbers([1, 5.5])).toBe(false);
    expect(wholeNumbers([])).toBe(true);
  });
});

// RomRider/apexcharts-card#1398
describe('axisLabel', () => {
  const locale = (number_format: string) => ({ language: 'fr', number_format }) as unknown as FrontendLocaleData;

  it.each([
    ['decimal_comma', '0,50', '1.234,5'],
    ['space_comma', '0,50', '1 234,5'],
    ['comma_decimal', '0.50', '1,234.5'],
    ['quote_decimal', '0.50', "1'234.5"],
    ['none', '0.50', '1234.5'],
  ])('follows the number format %s, with the same decimals on every label', (format, small, big) => {
    expect(axisLabel(0.5, locale(format), 2)).toBe(small);
    expect(axisLabel(1234.5, locale(format), 1).replace(/\s/g, ' ').replace('’', "'")).toBe(big);
  });

  it.each(['decimal_comma', 'comma_decimal', 'none'])('never shows a negative zero with %s', (format) => {
    const zero = format === 'decimal_comma' ? '0,0' : '0.0';
    expect(axisLabel(-0, locale(format), 1)).toBe(zero);
    expect(axisLabel(-1e-17, locale(format), 1)).toBe(zero);
    expect(axisLabel(-0.04, locale(format), 1)).toBe(zero);
    expect(axisLabel(-0.06, locale(format), 1)).toMatch(/^-0[.,]1$/);
  });

  it('leaves the text of a category axis alone', () => {
    expect(axisLabel('Mon' as unknown as number, locale('none'), 1)).toBe('Mon');
  });
});
