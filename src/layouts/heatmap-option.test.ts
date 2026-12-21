import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { TinyColor } from '@ctrl/tinycolor';
import echarts from '../card/echarts';
import { buildChartOption, ChartRenderData, getLegendItems } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints } from '../types/types';
import { ChartCardHeatmapExtConfig } from '../types/types-config';
import { seriesShowWithDefaults } from '../utils/utils';
import { heatmapHeight } from '../series/heatmap';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();

function makeConfig(series: Partial<ChartCardSeriesConfig>[], heatmap?: ChartCardHeatmapExtConfig): ChartCardConfig {
  const all = series.map(
    (serie, index) =>
      ({
        entity: `sensor.s${index}`,
        name: `Row ${index}`,
        ...serie,
        group_by: { func: 'avg', duration: '1h', fill: 'last', ...serie.group_by },
        index,
        show: seriesShowWithDefaults(serie.show),
      }) as ChartCardSeriesConfig,
  );
  return {
    type: 'custom:echarts-ha-card',
    chart_type: 'heatmap',
    heatmap,
    graph_span: heatmap?.rows === 'hours' ? '3d' : '6h',
    layout: 'classic',
    series: all,
    series_in_graph: all.filter((serie) => serie.show.in_chart),
    series_in_brush: [],
  } as unknown as ChartCardConfig;
}

const hourly = (values: (number | null)[], from = START): EntityCachePoints =>
  values.map((value, i) => [from + i * H, value]);

function renderData(points: EntityCachePoints[], span = 6 * H, extra: Partial<ChartRenderData> = {}): ChartRenderData {
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: ['#ff0000', '#0000ff'],
    brushColors: [],
    series: points,
    brushSeries: [],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + span,
    ...extra,
  };
}

function makeHass(config: ChartCardConfig): HomeAssistant {
  const states = Object.fromEntries(
    config.series.map((serie) => [
      serie.entity,
      { entity_id: serie.entity, state: '1', attributes: { unit_of_measurement: '°C' } },
    ]),
  );
  return {
    states,
    locale: { language: 'en', number_format: 'language', time_format: '24' },
  } as unknown as HomeAssistant;
}

function render(
  config: ChartCardConfig,
  data: ChartRenderData,
  height = heatmapHeight(config.series_in_graph.length),
): string {
  const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 600, height });
  try {
    chart.setOption({ ...buildChartOption(config, makeHass(config), undefined, data), animation: false });
    return chart.renderToSVGString();
  } finally {
    chart.dispose();
  }
}

// The opacity of each cell of a series, in the order of its data
const opacities = (series: {
  data: unknown[];
  renderItem: (p: unknown, api: unknown) => { style: { fill: string } };
}) =>
  series.data.map((_, dataIndex) => {
    const cell = series.renderItem(
      { dataIndex, coordSys: { x: 0, y: 0, width: 600, height: 100 } },
      { coord: ([x, y]: number[]) => [((x - START) / H) * 100, y * 40 + 20], size: () => [100, 40] },
    );
    return new TinyColor(cell.style.fill).getAlpha();
  });

describe('heatmap with a row per series', () => {
  it('draws a custom series per series of the chart, named like the series', () => {
    const config = makeConfig([{}, { name: 'Bedroom' }]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([1, 2]), hourly([3])]));
    expect(option.series.map((s: { id: string; name: string; type: string }) => [s.id, s.name, s.type])).toEqual([
      ['main-0', 'Row 0', 'custom'],
      ['main-1', 'Bedroom', 'custom'],
    ]);
    expect(option.xAxis[0]).toMatchObject({ type: 'time', min: START, max: START + 6 * H });
    expect(option.yAxis[0]).toMatchObject({ type: 'category', inverse: true, data: ['Row 0', 'Bedroom'] });
    // the legend that hides and shows them
    expect(option.legend.data).toEqual(['Row 0', 'Bedroom']);
  });

  it('gives a cell to each bucket with a value, from its start to the next', () => {
    const config = makeConfig([{}]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([1, null, 3])]));
    expect(option.series[0].data).toEqual([
      [START, START + H, 0, 1],
      [START + 2 * H, START + 3 * H, 0, 3],
    ]);
  });

  it('colors a cell from faint at the lowest value of the chart to its full color at the highest', () => {
    const config = makeConfig([{}, {}]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([0, 5]), hourly([10])]));
    const [low, middle] = opacities(option.series[0]);
    const [high] = opacities(option.series[1]);
    expect(low).toBeCloseTo(0.12, 2);
    expect(middle).toBeCloseTo(0.56, 2);
    expect(high).toBe(1);
    const fill = option.series[1].renderItem(
      { dataIndex: 0, coordSys: { x: 0, y: 0, width: 600, height: 100 } },
      { coord: ([x]: number[]) => [((x - START) / H) * 100, 20], size: () => [100, 40] },
    ).style.fill;
    expect(new TinyColor(fill).toHexString()).toBe('#0000ff');
  });

  it("follows a series' min and max", () => {
    const config = makeConfig([{ min: 0, max: 100 }]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([0, 100, 200])]));
    const [low, high, over] = opacities(option.series[0]);
    expect(low).toBeCloseTo(0.12, 2);
    expect(high).toBe(1);
    expect(over).toBe(1);
  });

  it('colors along the color_threshold', () => {
    const config = makeConfig([
      {
        thresholds: [
          { value: 0, color: '#0000ff' },
          { value: 10, color: '#ff0000' },
        ],
      },
    ]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([0, 10])]));
    const fill = (dataIndex: number) =>
      option.series[0].renderItem(
        { dataIndex, coordSys: { x: 0, y: 0, width: 600, height: 100 } },
        { coord: ([x]: number[]) => [((x - START) / H) * 100, 20], size: () => [100, 40] },
      ).style.fill;
    expect(new TinyColor(fill(0)).toHexString()).toBe('#0000ff');
    expect(new TinyColor(fill(1)).toHexString()).toBe('#ff0000');
  });

  it('cuts the cells at the edges of the chart, and leaves a gap between them', () => {
    const config = makeConfig([{}]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([1, 2])]));
    const cell = option.series[0].renderItem(
      { dataIndex: 0, coordSys: { x: 50, y: 0, width: 600, height: 100 } },
      { coord: ([x, y]: number[]) => [((x - START) / H) * 100, y * 40 + 20], size: () => [100, 40] },
    );
    expect(cell.shape).toMatchObject({ x: 50.5, y: 0.5, width: 49, height: 39 });
  });

  it('lets cells too thin for a gap touch, square', () => {
    const config = { ...makeConfig([{}]), layout: 'modern' };
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([1, 2])]));
    const cell = (hourWidth: number) =>
      option.series[0].renderItem(
        { dataIndex: 0, coordSys: { x: 0, y: 0, width: 600, height: 100 } },
        { coord: ([x, y]: number[]) => [((x - START) / H) * hourWidth, y * 40 + 20], size: () => [100, 40] },
      ).shape;
    expect(cell(100)).toMatchObject({ x: 0.5, width: 99, r: 2 });
    expect(cell(4)).toMatchObject({ x: 0, width: 4, r: 0 });
    // on whole pixels, so that touching cells leave no seam
    expect(cell(3.4)).toMatchObject({ x: 0, width: 3 });
  });

  it('writes the values in the cells with show.datalabels, in a color that reads on them', () => {
    const data = renderData([hourly([1, 20])]);
    expect(render(makeConfig([{}]), data)).not.toMatch(/>20</);
    const svg = render(makeConfig([{ show: { datalabels: true } as ChartCardSeriesConfig['show'] }]), data);
    expect(svg).toMatch(/>1</);
    expect(svg).toMatch(/>20</);
  });

  it('shows the bucket, the series and its value in the tooltip', () => {
    const config = makeConfig([{ float_precision: 1 }]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([21.25])]));
    const html = option.tooltip.formatter({ seriesId: 'main-0', dataIndex: 0 });
    expect(html).toMatch(/00:00/);
    expect(html).toMatch(/01:00/);
    expect(html).toMatch(/Row 0/);
    expect(html).toMatch(/21\.3 °C/);
    expect(option.tooltip.formatter({ seriesId: 'annotations', dataIndex: 0 })).toBe('');
  });

  it('writes the day of a bucket once when it ends on that day', () => {
    const config = { ...makeConfig([{ group_by: { duration: '12h' } as ChartCardSeriesConfig['group_by'] }]), graph_span: '3d' };
    const data = renderData([[[START, 1], [START + 12 * H, 2]]], 3 * 24 * H);
    const option = buildChartOption(config, makeHass(config), undefined, data);
    expect(option.tooltip.formatter({ seriesId: 'main-0', dataIndex: 0 })).toMatch(/Dec 7, 2026,? 00:00 – 12:00</);
    expect(option.tooltip.formatter({ seriesId: 'main-0', dataIndex: 1 })).toMatch(/Dec 7, 2026,? 12:00 – 00:00</);
  });

  it('merges the echarts_config of a series into its cells', () => {
    const config = makeConfig([{ echarts_config: { z: 5 } }, {}]);
    const option = buildChartOption(config, makeHass(config), undefined, renderData([hourly([1]), hourly([2])]));
    expect(option.series[0].z).toBe(5);
    expect(option.series[1].z).toBeUndefined();
  });

  it('draws the now marker', () => {
    const config = { ...makeConfig([{}]), now: { show: true } };
    const data = renderData([hourly([1])], 6 * H, { now: { x: START + 2 * H, color: '#ff9800' } });
    expect(render(config, data)).toMatch(/#ff9800/);
  });

  it('draws the cells in the SVG', () => {
    const svg = render(makeConfig([{}, {}]), renderData([hourly([1, 2, 3]), hourly([4, 5])]));
    expect(svg).toMatch(/Row 0/);
    expect(svg).toMatch(/Row 1/);
    expect(svg.match(/ecmeta_ssr_type="chart"/g)).toHaveLength(5);
  });

  it('has no HTML legend', () => {
    const config = makeConfig([{}]);
    expect(getLegendItems(config, undefined, renderData([hourly([1])]))).toEqual([]);
  });
});

describe('heatmap with rows: hours', () => {
  const config = () => makeConfig([{}], { rows: 'hours' });
  const points = () => [[...hourly([1, 2]), ...hourly([3], START + 37 * H)]];

  it('has a column per day and a row per hour of the day', () => {
    const option = buildChartOption(config(), makeHass(config()), undefined, renderData(points(), 3 * 24 * H));
    expect(option.xAxis[0]).toMatchObject({ type: 'category', data: ['Mon', 'Tue', 'Wed'] });
    expect(option.yAxis[0]).toMatchObject({ type: 'category', inverse: true });
    expect(option.yAxis[0].data).toHaveLength(24);
    expect(option.yAxis[0].data[0]).toBe('00:00');
    expect(option.yAxis[0].data[13]).toBe('13:00');
    expect(option.series[0].data).toEqual([
      [0, 0, 1],
      [0, 1, 2],
      [1, 13, 3],
    ]);
  });

  it('names the days by their dates past a week', () => {
    const option = buildChartOption(config(), makeHass(config()), undefined, renderData(points(), 10 * 24 * H));
    expect(option.xAxis[0].data.slice(0, 2)).toEqual(['Dec 7', 'Dec 8']);
  });

  it('cuts the day into the buckets of its group_by', () => {
    const halfHours = makeConfig([{ group_by: { duration: '30min' } as ChartCardSeriesConfig['group_by'] }], {
      rows: 'hours',
    });
    const option = buildChartOption(halfHours, makeHass(halfHours), undefined, renderData(points(), 24 * H));
    expect(option.yAxis[0].data).toHaveLength(48);
    expect(option.yAxis[0].data[1]).toBe('00:30');
  });

  it('draws a cell in its day and its hour', () => {
    const option = buildChartOption(config(), makeHass(config()), undefined, renderData(points(), 3 * 24 * H));
    const cell = option.series[0].renderItem(
      { dataIndex: 2, coordSys: { x: 0, y: 0, width: 300, height: 240 } },
      { coord: ([day, slot]: number[]) => [day * 100 + 50, slot * 10 + 5], size: () => [100, 10] },
    );
    expect(cell.shape).toMatchObject({ x: 100.5, y: 130.5, width: 99, height: 9 });
  });

  it('shows the day and the hour in the tooltip', () => {
    const option = buildChartOption(config(), makeHass(config()), undefined, renderData(points(), 3 * 24 * H));
    const html = option.tooltip.formatter({ seriesId: 'main-0', dataIndex: 2 });
    expect(html).toMatch(/Tue, Dec 8, 2026, 13:00 – 14:00/);
  });

  it('has no now marker', () => {
    const option = buildChartOption(
      { ...config(), now: { show: true } },
      makeHass(config()),
      undefined,
      renderData(points(), 3 * 24 * H, { now: { x: START + H, color: '#ff9800' } }),
    );
    expect(option.series.map((s: { id: string }) => s.id)).toEqual(['main-0']);
  });

  it('renders', () => {
    const svg = render(config(), renderData(points(), 3 * 24 * H), 300);
    expect(svg).toMatch(/>Mon</);
    // every other hour, with no room for all of them
    expect(svg).toMatch(/>12:00</);
  });
});
