import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData } from './chart-options';
import { scaleColors } from '../series/heatmap';
import { CategoryRenderData, radarSlot, roundScale, tileColor } from './category-options';
import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';

const hass = {
  states: { 'sensor.kitchen': { attributes: { unit_of_measurement: '°C' } }, 'sensor.panel': { attributes: { unit_of_measurement: '%' } } },
  locale: { language: 'en', number_format: 'language', time_format: '24' },
} as unknown as HomeAssistant;
const COLORS = ['#ff0000', '#00ff00', '#0000ff'];

/** The option of a chart of a row of values per series, or of one row for a polar area and a funnel */
function option(
  chart_type: string,
  series: Partial<ChartCardSeriesConfig>[],
  category: Partial<CategoryRenderData>,
  { hidden = [], data = {}, ...extra }: any = {},
) {
  const all = series.map(
    (serie, index) => ({ entity: 'sensor.kitchen', name: `S${index}`, type: 'column', ...serie, index, show: seriesShowWithDefaults(serie.show) }) as any,
  );
  const config = {
    type: 'custom:echarts-ha-card',
    chart_type,
    layout: 'modern',
    ...extra,
    series: all,
    series_in_graph: all,
    series_in_brush: [],
  } as unknown as ChartCardConfig;
  const names = all.map((serie) => serie.name);
  const values = category.data ?? [];
  return buildChartOption(config, hass, undefined, {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: COLORS.slice(0, all.length),
    entryColors: COLORS,
    brushColors: [],
    series: values.map((row) => row.map((value, slot) => [slot, value])),
    brushSeries: [],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: 0,
    xMax: 1,
    size: () => [400, 300],
    pointer: () => [200, 10],
    isVisible: (name: string) => !hidden.includes(name),
    category: { labels: [], data: [], sources: values.map((row, i) => row.map(() => i)), names, ...category },
    ...data,
  } as unknown as ChartRenderData) as any;
}
const text = (html: string) => html.replace(/<[^>]*>/g, '|').replace(/\|+/g, '|');
const two = { labels: ['Kitchen', 'Bedroom'], data: [[20, 10], [null, 5]] };

describe('bar charts', () => {
  it('have their slots on the x axis, and a bar per series', () => {
    const { xAxis, series } = option('bar', [{}, {}], two);
    expect(xAxis[0]).toMatchObject({ type: 'category', data: ['Kitchen', 'Bedroom'] });
    expect(series.map((serie: any) => serie.type)).toEqual(['bar', 'bar']);
  });

  it('are laid across with horizontal, the first slot at the top', () => {
    const { xAxis, yAxis } = option('bar', [{}], two, { horizontal: true });
    expect(yAxis[0]).toMatchObject({ type: 'category', inverse: true });
    expect(xAxis[0].type).toBe('value');
  });

  it('stack the columns, not the lines', () => {
    const { series } = option('bar', [{}, {}, { type: 'line', entities: [] }], { labels: ['A'], data: [[1], [2], [3]] }, { stacked: true });
    expect(series[0].stack).toBeDefined();
    expect(series[0].stack).toBe(series[1].stack);
    expect(series[2].stack).toBeUndefined();
  });

  it('draw a line of one slot and a scatter series as points, none with show.points false', () => {
    const { series } = option('bar', [{ type: 'line' }, { type: 'scatter' }, { type: 'scatter', show: { points: false } as any }], { labels: ['A'], data: [[1], [2], [3]] });
    expect(series.map((serie: any) => serie.type)).toEqual(['scatter', 'scatter', 'scatter']);
    expect(series[0].symbolSize).toBeGreaterThan(0);
    expect(series[2].symbolSize).toBe(0);
  });

  it('list the series with a value in the slot in the tooltip, under its name', () => {
    const { tooltip } = option('bar', [{}, { entity: 'sensor.panel' }], two);
    expect(text(tooltip.formatter([{ dataIndex: 0 }]))).toMatch(/^\|Kitchen\|S0\|20 °C\|$/);
    expect(text(tooltip.formatter([{ dataIndex: 1 }]))).toMatch(/^\|Bedroom\|S0\|10 °C\|S1\|5 %\|$/);
  });

  it('leave out of the tooltip a hidden series, and show the value an inverted one has', () => {
    const { tooltip } = option('bar', [{}, { invert: true }], { labels: ['A'], data: [[20], [-5]] }, { hidden: ['S0'] });
    expect(text(tooltip.formatter([{ dataIndex: 0 }]))).toMatch(/^\|A\|S1\|5 °C\|$/);
  });

  it('write the value of a column in a box of the colour its threshold gives it', () => {
    const thresholds = [{ value: 0, color: '#00ff00' }, { value: 15, color: '#ff0000' }];
    const [{ data }] = option('bar', [{ thresholds, show: { datalabels: true } } as any], two).series;
    expect(data.map((point: any) => point.label.backgroundColor)).toEqual(['#ff0000', '#00ff00']);
  });

  it('keep the columns of the slots a data_generator names apart, and draw its line without points', () => {
    const generated = [2, undefined];
    const columns = option('bar', [{}, {}], { ...two, generated }).series;
    expect(columns[0].stack).not.toBe(columns[1].stack);
    const [line, point] = option('bar', [{ type: 'line' }, { type: 'line' }], { ...two, generated }).series;
    expect([line.type, point.type]).toEqual(['line', 'scatter']);
  });

  it('draw a line over the slots of a cycle without points, unless it has a single value', () => {
    const type = (generated: number | undefined) =>
      option('bar', [{ type: 'line', cycle: 'day' }], { labels: ['A', 'B'], data: [[1, 2]], generated: [generated] }).series[0].type;
    // Also before its data came
    expect([type(undefined), type(2), type(1)]).toEqual(['line', 'line', 'scatter']);
  });

  it('name the slots of a cycle that fit under the axis', () => {
    const slots = ['00:00', '01:00', '02:00', '03:00'];
    const cycle = { slots, ticks: [slots, ['00:00', '', '02:00', '']] };
    const labels = [...slots, 'Garage'];
    const names = (width: number, extra: any = {}) => {
      const { xAxis, yAxis } = option('bar', [{ cycle: 'day' }], { labels, data: [[1, 2, 3, 4, 5]], cycle }, { data: { size: () => [width, 300] }, ...extra });
      const { formatter } = (extra.horizontal ? yAxis : xAxis)[0].axisLabel;
      return labels.map((label, slot) => formatter(label, slot));
    };
    expect(names(400)).toEqual(labels);
    // Another slot, not of the cycle, keeps its name
    expect(names(140)).toEqual(['00:00', '', '02:00', '', 'Garage']);
    // echarts_config says which are shown, horizontal bars have the room
    expect(names(140, { echarts_config: { xAxis: { axisLabel: { interval: 2 } } } })).toEqual(labels);
    expect(names(140, { horizontal: true })).toEqual(labels);
  });

  it("leave the tooltip to ECharts with modern_tooltip.enabled: false", () => {
    expect(option('bar', [{}], two, { modern_tooltip: { enabled: false } }).tooltip.formatter).toBeUndefined();
  });

  it('give modern_tooltip.custom the name of the slot', () => {
    const custom = '[[[ return `${category}: ${rows.map((row) => row.text).join()}, ${time}`; ]]]';
    const { tooltip } = option('bar', [{}], two, { modern_tooltip: { custom } });
    expect(text(tooltip.formatter([{ dataIndex: 1 }]))).toContain('Bedroom: 10 °C, undefined');
  });
});

describe('radar charts', () => {
  it('have the slots on their axes and a shape per series, a slot without a value at the center', () => {
    const { radar, series } = option('radar', [{}, {}], two);
    expect(radar.indicator.map((axis: any) => axis.name)).toEqual(['Kitchen', 'Bedroom']);
    expect(series.map((serie: any) => serie.data[0].value)).toEqual([[20, 10], ['-', 5]]);
  });

  it('draw no points on a series with show.points false, nor on a previous period', () => {
    const { series } = option('radar', [{}, { show: { points: false } as any }, { compare_of: 0 } as any], { labels: ['A'], data: [[1], [2], [3]] });
    expect(series.map((serie: any) => serie.symbol)).toEqual(['circle', 'none', 'none']);
  });

  it('draw the series of a lower z_index behind', () => {
    const { series } = option('radar', [{}, { z_index: -1 }], two);
    expect(series[1].z).toBeLessThan(series[0].z);
  });

  it('hide the numbers of their scale in the modern layout, unless yaxis shows them', () => {
    const shown = (extra: any) => option('radar', [{}], two, extra).radar.indicator.map((axis: any) => axis.axisLabel.show);
    expect(shown({})).toEqual([false, false]);
    expect(shown({ layout: 'classic' })).toEqual([true, false]);
    expect(shown({ yaxis: [{ show: true }] })).toEqual([true, false]);
  });

  it('scale to the series shown', () => {
    expect(option('radar', [{}, {}], two).radar.indicator[0].max).toBe(20);
    expect(option('radar', [{}, {}], two, { hidden: ['S0'] }).radar.indicator[0].max).toBe(6);
  });

  it('find the axis under the mouse: the first up, the next to its right', () => {
    expect([radarSlot(4, 0, -5), radarSlot(4, 5, 0), radarSlot(4, 0, 5), radarSlot(4, -5, 0)]).toEqual([0, 1, 2, 3]);
    expect(radarSlot(3, -1, -9)).toBe(0);
    expect(radarSlot(0, 1, 1)).toBe(0);
  });
});

describe('polar areas and funnels', () => {
  const row = { labels: ['Kitchen', 'Panel', 'Empty'], data: [[20, 5, null]], sources: [[0, 1, undefined]] };
  const series = [{}, { entity: 'sensor.panel' }];

  it('draw a slice per slot of its colour, all in their place', () => {
    const slices = option('polarArea', series, row).series;
    expect(slices.map((slice: any) => slice.name)).toEqual(['Kitchen', 'Panel', 'Empty']);
    expect(slices.map((slice: any) => slice.data)).toEqual([[20, '-', '-'], ['-', 5, '-'], ['-', '-', '-']]);
    expect(slices.map((slice: any) => slice.color)).toEqual(['#ff0000', '#00ff00', 'rgba(128, 128, 128, 0.5)']);
  });

  it('write the values, their share with percent, nothing with datalabels false', () => {
    const labels = (show: any) => {
      const [slice] = option('polarArea', series.map((serie) => ({ ...serie, show })), row).series;
      return [slice.label.show, slice.label.formatter()];
    };
    expect(labels(undefined)).toEqual([true, '20']);
    expect(labels({ datalabels: 'percent' })).toEqual([true, '80%']);
    expect(labels({ datalabels: false })[0]).toBe(false);
  });

  it('draw the stages of a funnel in the order of the slots, with their names and values', () => {
    const [funnel] = option('funnel', series, row).series;
    expect(funnel.sort).toBe('none');
    expect(funnel.max).toBe(20);
    expect(funnel.data.map((item: any) => [item.name, item.value, item.label.show])).toEqual([['Kitchen', 20, true], ['Panel', 5, true], ['Empty', 0, false]]);
    expect(funnel.data[1].label.formatter()).toBe('Panel: 5');
  });

  it('show the slice or the stage under the mouse in the tooltip, in its own unit', () => {
    for (const type of ['polarArea', 'funnel']) {
      const { formatter } = option(type, series, row).tooltip;
      expect(text(formatter({ dataIndex: 1 }))).toMatch(/^\|Panel\|.*5 %\|$/);
      expect(formatter({ dataIndex: 2 })).toBe('');
    }
  });
});

describe('treemaps', () => {
  const groups = [
    { name: '', labels: ['Panel'], values: [7], sources: [0] },
    { name: 'T', labels: ['Kitchen', 'Bedroom'], values: [20, 10], sources: [2, 3] },
  ];
  const series: any[] = [{ entity: 'sensor.panel' }, { name: 'T', entities: [] }, { entry_of: 1 }, { entry_of: 1 }];
  const draw = (extra: any = {}) => option('treemap', series, { groups }, { ...extra, data: { entryColors: [...COLORS, '#0000ff'] } });

  it('draw a group of tiles per series with entities, shaded by value, and one for the others', () => {
    const [{ data }] = draw().series;
    expect(data.map((group: any) => [group.name, group.children.map((tile: any) => [tile.name, tile.value])])).toEqual([
      ['', [['Panel', 7]]],
      ['T', [['Kitchen', 20], ['Bedroom', 10]]],
    ]);
    expect(data[1].children[0].itemStyle.color).toBe('rgb(0, 0, 255)');
    expect(data[1].children[1].itemStyle.color).toBe(tileColor('#0000ff', 10, [20, 10]));
    expect(data[1].children[0].label.formatter()).toBe('Kitchen\n20');
  });

  it('leave out a hidden group, whose name an empty series keeps', () => {
    const { series: drawn } = draw({ hidden: ['T'] });
    expect(drawn[0].data.map((group: any) => group.name)).toEqual(['']);
    expect(drawn.slice(1)).toMatchObject([{ name: 'T', data: [], showEmptyCircle: false }]);
  });

  it('show the tile under the mouse in the tooltip, with its group', () => {
    const { formatter } = draw().tooltip;
    expect(text(formatter({ data: { tile: [1, 1] } }))).toMatch(/^\|Bedroom\|T\|10 °C\|$/);
    expect(formatter({ data: {} })).toBe('');
  });
});

describe('roundScale', () => {
  it('goes from 0, or the lowest value under it, to a round number', () => {
    expect(roundScale([58, 21, null])).toEqual({ min: 0, max: 60, splitNumber: 3, step: 20 });
    expect(roundScale([-3, 5])).toMatchObject({ min: -4, max: 6 });
    expect(roundScale([])).toMatchObject({ min: 0, max: 1 });
    expect(roundScale([5], { min: 1, max: 9 })).toMatchObject({ min: 1, max: 9, splitNumber: 4 });
  });
});

describe('heatmaps', () => {
  const values = { labels: ['00:00', '01:00'], data: [[1, 9], [4, null]], sources: [[0, 0], [0, 0]] };
  const heatmap = (extra: any = {}, serie: any = {}, split = true) =>
    option(
      'heatmap',
      [{ name: 'Power', cycle: 'day', float_precision: 1, ...serie }],
      { ...values, heatmap: { rows: ['Mon', 'Tue'].map((name) => ({ name, split })), names: ['Power'], scale: scaleColors(1, 9, '#ff0000', '#ffffff') } },
      extra,
    );
  // The cell `dataIndex`, 40 by 30 pixels, as the chart draws it
  const cell = (built: any, dataIndex: number) =>
    built.series[0].renderItem({ dataIndex }, { coord: ([slot, row]: number[]) => [20 + slot * 40, 15 + row * 30], size: () => [40, 30], visual: () => '#123456' });

  it('draw their rows from the top, a cell for each value, with a gap between them', () => {
    const built = heatmap();
    expect(built.yAxis[0]).toMatchObject({ inverse: true, data: ['Mon', 'Tue'] });
    expect(built.xAxis[0].data).toEqual(['00:00', '01:00']);
    // A cell without a value isn't there
    expect(built.series[0].data).toEqual([[0, 0, 1], [1, 0, 9], [0, 1, 4]]);
    expect(cell(built, 1)).toMatchObject({ shape: { x: 41, y: 1, width: 38, height: 28, r: 2 }, style: { fill: '#ff0000' } });
    expect(built.series[0].animation).toBe(false);
  });

  it('show their scale under the chart, with the unit, not in the minimal layout', () => {
    const [scale] = heatmap().visualMap;
    expect(scale).toMatchObject({ show: true, min: 1, max: 9, text: ['9.0 °C', '1.0 °C'] });
    expect(heatmap({ layout: 'minimal' }).visualMap[0].show).toBe(false);
    expect(heatmap({ echarts_config: { visualMap: { show: false } } }).visualMap[0].show).toBe(false);
    expect(heatmap({}, { show: { as_duration: 'minute' } }).visualMap[0].text[0]).toBe('9m');
  });

  it('take the colors of an own visualMap', () => {
    const built = heatmap({ echarts_config: { visualMap: { inRange: { color: ['white', 'blue'] } } } });
    expect(built.visualMap[0].inRange.color).toEqual(['white', 'blue']);
    expect(cell(built, 1).style.fill).toBe('#123456');
  });

  it('write the values in their cells with show.datalabels', () => {
    expect(cell(heatmap(), 1).textContent).toBeUndefined();
    expect(cell(heatmap({}, { show: { datalabels: true } }), 1).textContent.style.text).toBe('9.0');
  });

  it('show the hovered cell in its color, under the names of its row and its column', () => {
    const html = heatmap().tooltip.formatter({ dataIndex: 1 });
    expect(text(html)).toMatch(/^\|Mon · 01:00\|Power\|9\.0 °C\|$/);
    expect(html).toContain('#ff0000');
    // Each series a row, named beside its value
    expect(text(heatmap({}, {}, false).tooltip.formatter({ dataIndex: 2 }))).toMatch(/^\|00:00\|Tue\|4\.0 °C\|$/);
  });

  it('draw nothing before their data', () => {
    const built = option('heatmap', [{ cycle: 'day' }], { heatmap: { rows: [], names: [] } });
    expect([built.series[0].data, built.visualMap]).toEqual([[], []]);
  });
});
