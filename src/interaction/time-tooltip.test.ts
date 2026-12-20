import { describe, expect, it } from 'vitest';
import { ChartCardConfig } from '../types/types';
import { placeTooltip, spansDays, timeTooltipOn, tooltipGap, tooltipTimeFormatter } from './time-tooltip';

describe('spansDays', () => {
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();

  it('is false when the chart starts and ends on the same local day', () => {
    expect(spansDays(at(10, 8), at(10, 20))).toBe(false);
  });

  it('is true when the chart crosses midnight', () => {
    expect(spansDays(at(9, 22), at(10, 2))).toBe(true);
  });

  it('is false for a whole day ending at the next midnight', () => {
    expect(spansDays(at(10, 0), at(11, 0))).toBe(false);
  });
});

describe('timeTooltipOn', () => {
  it('is on unless modern_tooltip.enabled is false', () => {
    expect(timeTooltipOn({} as ChartCardConfig)).toBe(true);
    expect(timeTooltipOn({ modern_tooltip: { enabled: true } } as ChartCardConfig)).toBe(true);
    expect(timeTooltipOn({ modern_tooltip: { enabled: false } } as ChartCardConfig)).toBe(false);
  });
});

describe('tooltipTimeFormatter', () => {
  const time = new Date(2026, 11, 10, 14, 5).getTime();

  it('is undefined without a time_format', () => {
    expect(tooltipTimeFormatter({} as ChartCardConfig, undefined)).toBeUndefined();
  });

  it('formats the time with a moment format', () => {
    const format = tooltipTimeFormatter({ modern_tooltip: { time_format: 'D/M HH:mm' } } as ChartCardConfig, undefined);
    expect(format?.(time)).toBe('10/12 14:05');
  });

  it("names the day and the month in the card's language: `locale`, else Home Assistant's", () => {
    const config = { modern_tooltip: { time_format: 'dddd D MMMM, HH:mm' } } as ChartCardConfig;
    const hass = { language: 'fr' } as unknown as Parameters<typeof tooltipTimeFormatter>[1];
    expect(tooltipTimeFormatter(config, undefined)?.(time)).toBe('Thursday 10 December, 14:05');
    expect(tooltipTimeFormatter(config, hass)?.(time)).toBe('jeudi 10 décembre, 14:05');
    expect(tooltipTimeFormatter({ ...config, locale: 'de' }, hass)?.(time)).toBe('Donnerstag 10 Dezember, 14:05');
  });

  it('calls the function an EVAL: gives with the time and hass', () => {
    const config = { modern_tooltip: { time_format: 'EVAL:(t, hass) => t.getHours() + hass.x' } } as ChartCardConfig;
    const hass = { x: 'h' } as unknown as Parameters<typeof tooltipTimeFormatter>[1];
    expect(tooltipTimeFormatter(config, hass)?.(time)).toBe('14h');
  });

  it('runs a [[[ ]]] body with the time and hass', () => {
    const config = { modern_tooltip: { time_format: '[[[ return time.getHours() + hass.x; ]]]' } } as ChartCardConfig;
    const hass = { x: 'h' } as unknown as Parameters<typeof tooltipTimeFormatter>[1];
    expect(tooltipTimeFormatter(config, hass)?.(time)).toBe('14h');
  });

  it('gives the code the variables and the card as `this`', () => {
    const config = {
      modern_tooltip: { time_format: '[[[ return this.name + time.getHours() + variables.unit; ]]]' },
      variables: { unit: 'h' },
    } as unknown as ChartCardConfig;
    expect(tooltipTimeFormatter(config, undefined, { name: 'card ' })?.(time)).toBe('card 14h');
  });
});

describe('placeTooltip', () => {
  // A chart from (0, 0) to (400, 300), the tooltip 12px from the pointer
  const box = { left: 0, right: 400, top: 0, bottom: 300 };
  const size = (width: number, height = 80) => ({ width, height });

  it('puts it on the right of the pointer in the left half, on its left in the right half, centered on it', () => {
    expect(placeTooltip(size(100), box, { x: 100, y: 150 }, 12)).toEqual({ left: 112, top: 110 });
    expect(placeTooltip(size(100), box, { x: 300, y: 150 }, 12)).toEqual({ left: 188, top: 110 });
  });

  it('puts it above the pointer, or below it, centered on it, when it fits on neither side', () => {
    expect(placeTooltip(size(300), box, { x: 200, y: 200 }, 12)).toEqual({ left: 50, top: 108 });
    expect(placeTooltip(size(300), box, { x: 200, y: 60 }, 12)).toEqual({ left: 50, top: 72 });
    // centered, but inside the chart
    expect(placeTooltip(size(300), box, { x: 290, y: 200 }, 12)).toEqual({ left: 100, top: 108 });
  });

  it('keeps it inside the chart at the top and the bottom', () => {
    expect(placeTooltip(size(100), box, { x: 100, y: 10 }, 12)).toEqual({ left: 112, top: 0 });
    expect(placeTooltip(size(100), box, { x: 100, y: 290 }, 12)).toEqual({ left: 112, top: 220 });
  });

  it('stays further from a finger', () => {
    expect(placeTooltip(size(100), box, { x: 100, y: 150 }, 40)).toEqual({ left: 140, top: 110 });
    expect(placeTooltip(size(100), box, { x: 300, y: 150 }, 40)).toEqual({ left: 160, top: 110 });
  });
});

describe('tooltipGap', () => {
  it('is wider for a finger than for a mouse, so the finger does not hide the tooltip', () => {
    expect(tooltipGap({ type: 'pointermove', pointerType: 'mouse' } as unknown as Event)).toBe(12);
    expect(tooltipGap({ type: 'pointerdown', pointerType: 'touch' } as unknown as Event)).toBe(40);
    expect(tooltipGap({ type: 'touchmove', touches: [] } as unknown as Event)).toBe(40);
    expect(tooltipGap({ type: 'pointermove', pointerType: 'pen' } as unknown as Event)).toBe(12);
  });
});
