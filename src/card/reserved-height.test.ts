import { describe, expect, it } from 'vitest';
import { fixedHeight, reservedHeight } from './reserved-height';

const config = (extra: object = {}) =>
  ({ series_in_graph: [{}], series_in_brush: [], ...extra }) as unknown as Parameters<typeof reservedHeight>[0];
const brush = { series_in_brush: [{}] };

describe('reservedHeight, the room kept for the chart until it is drawn', () => {
  it("is the chart's share of the width, and its brush", () => {
    expect(reservedHeight(config())).toBe('61.805%');
    expect(reservedHeight(config({ chart_type: 'pie' }))).toBe('61.805%');
    expect(reservedHeight(config(brush))).toBe('calc(61.805% + 120px)');
  });

  it('is the rows and the axis of a timeline', () => {
    const height = (rows: number) => parseFloat(reservedHeight(config({ chart_type: 'timeline', series_in_graph: Array(rows).fill({}) })));
    expect(height(1)).toBeGreaterThan(0);
    expect(height(3) - height(2)).toBe(height(2) - height(1));
  });

  it('is the `height` option', () => {
    expect(reservedHeight(config({ height: 250 }))).toBe('250px');
    expect(reservedHeight(config({ height: '250' }))).toBe('250px');
    expect(reservedHeight(config({ height: '30vh', ...brush }))).toBe('calc(30vh + 120px)');
    expect(reservedHeight(config({ height: 250, ...brush, brush: { height: 200 } }))).toBe('calc(250px + 200px)');
    // Without a series in the brush, there is none
    expect(reservedHeight(config({ height: 250, brush: { height: 200 } }))).toBe('250px');
    expect(reservedHeight(config({ height: 250, chart_type: 'timeline' }))).toBe('250px');
  });

  it('is nothing when it is not known, nor in a section, where the chart fills its cell', () => {
    expect(reservedHeight(config({ height: '50%' }))).toBe('0px');
    expect(reservedHeight(config({ section_mode: true, height: 250 }))).toBe('0px');
  });
});

describe('fixedHeight', () => {
  it('is nothing when the chart follows its width', () => {
    expect(fixedHeight(config())).toBeUndefined();
    expect(fixedHeight(config({ height: '50%' }))).toBe('50%');
  });
});
