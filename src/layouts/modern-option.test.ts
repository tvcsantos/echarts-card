import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData, FADED_YAXIS_OPACITY, fadedYAxes, zoomable } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';
import { headerShowsDots, MODERN_BAR_RADIUS, MODERN_STROKE_WIDTH } from './modern';
import { withCardDefaults } from '../card/card-defaults';

const H = 3600e3;
const START = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();
const POINTS: EntityCachePoints = [
  [START, 10],
  [START + H, 12],
  [START + 2 * H, 8],
];

function makeConfig(series: Partial<ChartCardSeriesConfig>[], extra: Partial<ChartCardConfig> = {}): ChartCardConfig {
  const all = series.map(
    (serie, index) =>
      ({
        entity: `sensor.s${index}`,
        ...serie,
        index,
        show: seriesShowWithDefaults(serie.show),
      }) as ChartCardSeriesConfig,
  );
  return {
    type: 'custom:echarts-ha-card',
    graph_span: '4h',
    series: all,
    series_in_graph: all.filter((serie) => serie.show.in_chart),
    series_in_brush: all.filter((serie) => serie.show.in_brush),
    ...extra,
  } as unknown as ChartCardConfig;
}

const hass = {
  states: {},
  locale: { language: 'en', number_format: 'language', time_format: '24' },
} as unknown as HomeAssistant;

function renderData(count: number): ChartRenderData {
  return {
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: ['#ff0000', '#00ff00', '#0000ff'].slice(0, count),
    brushColors: [],
    series: Array.from({ length: count }, () => POINTS),
    brushSeries: [],
    values: [],
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + 3 * H,
  };
}

const option = (series: Partial<ChartCardSeriesConfig>[], extra: Partial<ChartCardConfig> = {}) =>
  buildChartOption(makeConfig(series, extra), hass, undefined, renderData(series.length));

describe('layout: modern', () => {
  it('draws thin lines, unless the series sets its stroke_width', () => {
    const modern = option([{ type: 'line' }, { type: 'line', stroke_width: 4 }], { layout: 'modern' });
    expect(modern.series.map((serie: any) => serie.lineStyle.width)).toEqual([MODERN_STROKE_WIDTH, 4]);
    const classic = option([{ type: 'line' }], { layout: 'classic' });
    expect(classic.series[0].lineStyle.width).toBe(5);
  });

  it('fades areas out towards the bottom, in their own color', () => {
    const [area] = option([{ type: 'area' }], { layout: 'modern' }).series;
    expect(area.areaStyle.color.type).toBe('linear');
    expect(area.areaStyle.color.colorStops).toEqual([
      { offset: 0, color: 'rgba(255, 0, 0, 0.5)' },
      { offset: 1, color: 'rgba(255, 0, 0, 0)' },
    ]);
    const [own] = option([{ type: 'area', opacity: 0.8 }], { layout: 'modern' }).series;
    expect(own.areaStyle.color.colorStops[0].color).toBe('rgba(255, 0, 0, 0.8)');
    const [classic] = option([{ type: 'area' }]).series;
    expect(classic.areaStyle.color).toBeUndefined();
  });

  it('fades an area out towards zero, upwards below it', () => {
    const below = (points: [number, number][], extra: Partial<ChartCardConfig> = {}) =>
      buildChartOption(makeConfig([{ type: 'area' }], { layout: 'modern', ...extra }), hass, undefined, {
        ...renderData(1),
        series: [points],
      }).series[0].areaStyle.color.colorStops;
    expect(below([[START, -20], [START + H, -100]])).toEqual([
      { offset: 0, color: 'rgba(255, 0, 0, 0)' },
      { offset: 1, color: 'rgba(255, 0, 0, 0.5)' },
    ]);
    expect(below([[START, -50], [START + H, 50]]).map((stop: { offset: number }) => stop.offset)).toEqual([0, 0.5, 1]);
    // An inverted y axis draws zero at the top
    const inverted = below([[START, 20], [START + H, 100]], { yaxis: [{ echarts_config: { inverse: true } }] } as Partial<ChartCardConfig>);
    expect(inverted).toEqual([
      { offset: 0, color: 'rgba(255, 0, 0, 0)' },
      { offset: 1, color: 'rgba(255, 0, 0, 0.5)' },
    ]);
    // Stacked, it fills down to the area under it
    expect(below([[START, -20], [START + H, -100]], { stacked: true })[0].color).toBe('rgba(255, 0, 0, 0.5)');
  });

  it('draws an area flat at its opacity with fade: false, as in the classic layout', () => {
    const [flat, faded] = option([{ type: 'area', fade: false }, { type: 'area' }], { layout: 'modern' }).series;
    expect(flat.areaStyle).toEqual({ opacity: 0.7 });
    expect(faded.areaStyle.color.type).toBe('linear');
    const [own] = option([{ type: 'area', fade: false, opacity: 0.2 }], { layout: 'modern' }).series;
    expect(own.areaStyle).toEqual({ opacity: 0.2 });
  });

  it('leaves the color of an area with color_threshold to its thresholds', () => {
    const thresholds = [{ value: 0, color: '#000000' }] as unknown as ChartCardSeriesConfig['thresholds'];
    const [area] = option([{ type: 'area', thresholds }], { layout: 'modern' }).series;
    expect(area.areaStyle.color).toBeUndefined();
  });

  it('rounds the end of the columns, not of stacked ones', () => {
    const [column] = option([{ type: 'column' }], { layout: 'modern' }).series;
    expect(column.itemStyle.borderRadius).toEqual([MODERN_BAR_RADIUS, MODERN_BAR_RADIUS, 0, 0]);
    const [inverted] = option([{ type: 'column', invert: true }], { layout: 'modern' }).series;
    expect(inverted.itemStyle.borderRadius).toEqual([0, 0, MODERN_BAR_RADIUS, MODERN_BAR_RADIUS]);
    const [stacked] = option([{ type: 'column' }], { layout: 'modern', stacked: true }).series;
    expect(stacked.itemStyle.borderRadius).toBeUndefined();
  });

  it('draws faint solid grid lines and axes without lines or ticks', () => {
    const modern = option([{ type: 'line' }], { layout: 'modern' });
    expect(modern.xAxis[0].axisLine.show).toBe(false);
    expect(modern.xAxis[0].axisTick.show).toBe(false);
    expect(modern.xAxis[0].axisLabel.fontSize).toBe(11);
    expect(modern.yAxis[0].splitLine.lineStyle.type).toBe('solid');
    const classic = option([{ type: 'line' }], { layout: 'classic' });
    expect(classic.xAxis[0].axisLine.show).toBe(true);
    expect(classic.yAxis[0].splitLine.lineStyle.type).toBe('dashed');
  });
});

describe('z_index', () => {
  it('draws a series with a higher z_index in front of the others', () => {
    const series = option([{ type: 'area', z_index: 1 }, { type: 'column' }, { type: 'line', z_index: -1 }]).series;
    expect(series.map((serie: any) => serie.z)).toEqual([3, undefined, 1]);
  });
});

describe('modern_tooltip', () => {
  it('shows the name of a series without a colon after it: its value is aligned on the right', () => {
    const html = option([{ name: 'Humidity', type: 'line' }]).tooltip.formatter([
      { seriesId: 'main-0', value: [START + H, 12], axisValue: START + H },
    ]);
    expect(html).toContain('<span>Humidity</span><strong style="margin-left:auto;');
    expect(html).not.toContain('Humidity:');
  });

  it("is the card's tooltip, unless enabled is false", () => {
    expect(option([{ type: 'line' }]).tooltip.formatter).toBeTypeOf('function');
    expect(option([{ type: 'line' }], { modern_tooltip: { enabled: false } }).tooltip.formatter).toBeUndefined();
  });

  it('writes the time with time_format', () => {
    const tooltip = option([{ type: 'line' }], { modern_tooltip: { time_format: '[at] HH:mm' } }).tooltip;
    const html = tooltip.formatter([{ seriesId: 'main-0', value: [START + H, 12], axisValue: START + H }]);
    expect(html).toContain('at 01:00');
  });
});

describe('fadedYAxes', () => {
  // Three series: A and C on the left axis, B on the right one
  const yaxis = [{ id: 'left' }, { id: 'right', opposite: true }] as ChartCardConfig['yaxis'];
  const config = makeConfig([{ name: 'A' }, { name: 'B' }, { name: 'C' }], { yaxis });
  const opacities = (axes: any[] | undefined) => axes?.map((axis) => axis.axisLabel.opacity);

  it('fades the y axes none of the hovered series is drawn on, as apexcharts-card does', () => {
    expect(opacities(fadedYAxes(config, [0, 1, 0], [1]))).toEqual([FADED_YAXIS_OPACITY, 1]);
    expect(opacities(fadedYAxes(config, [0, 1, 0], [0, 2]))).toEqual([1, FADED_YAXIS_OPACITY]);
    const [left] = fadedYAxes(config, [0, 1, 0], [1]) ?? [];
    expect(left).toEqual({
      axisLabel: { opacity: FADED_YAXIS_OPACITY },
      axisLine: { lineStyle: { opacity: FADED_YAXIS_OPACITY } },
      axisTick: { lineStyle: { opacity: FADED_YAXIS_OPACITY } },
      nameTextStyle: { opacity: FADED_YAXIS_OPACITY },
    });
  });

  it('keeps every axis of the series hovered: a series and its compared periods', () => {
    expect(opacities(fadedYAxes(config, [0, 1, 0], [0, 1]))).toEqual([1, 1]);
  });

  it('shows every axis again for undefined', () => {
    expect(opacities(fadedYAxes(config, [0, 1, 0], undefined))).toEqual([1, 1]);
  });

  it('changes nothing with a single y axis, or on a chart without y axes per series', () => {
    expect(fadedYAxes(makeConfig([{ name: 'A' }, { name: 'B' }]), [0, 0], [1])).toBeUndefined();
    expect(fadedYAxes({ ...config, chart_type: 'pie' }, [0, 1, 0], [1])).toBeUndefined();
    expect(fadedYAxes({ ...config, chart_type: 'timeline' }, [0, 1, 0], [1])).toBeUndefined();
  });
});

describe('compared periods in the tooltip', () => {
  const hover = [{ seriesId: 'main-0', value: [START + H, 12], axisValue: START + H }];
  // A series and its copy over the previous period, as compareSeries makes them
  const series: Partial<ChartCardSeriesConfig>[] = [
    { name: 'Power', type: 'line' },
    { name: 'Power', type: 'line', offset: '-1d', compare_of: 0, stroke_dash: [6, 4], stroke_width: 2 },
  ];

  it('lists a copy under its series, with its offset and a sample of its dashed line', () => {
    const html = option(series).tooltip.formatter(hover);
    expect(html).toContain('<span>Power</span>');
    expect(html).toContain('class="compare-row"');
    expect(html).toContain('<span>-1d<span class="compare-change"');
    expect(html).toContain('stroke-dasharray="6 4"');
    expect(html.indexOf('<span>Power</span>')).toBeLessThan(html.indexOf('<span>-1d'));
  });

  // RomRider/apexcharts-card#1411
  it('fades the sample of a line like the line, and not the line of an area', () => {
    const swatch = (type: 'line' | 'area') =>
      option([
        { name: 'Power', type },
        { name: 'Power', type, offset: '-1d', compare_of: 0, stroke_dash: [6, 4], stroke_width: 2, opacity: 0.6 },
      ] as Partial<ChartCardSeriesConfig>[])
        .tooltip.formatter(hover)
        .match(/<line [^>]*>/)?.[0];
    expect(swatch('line')).toContain('stroke-opacity="0.6"');
    expect(swatch('area')).toContain('stroke-opacity="1"');
  });

  it("shows beside its offset the change of the series' value against it, coloured like the header's", () => {
    const data = renderData(2);
    // 12 now, 16 a day back
    data.series = [POINTS, POINTS.map(([x, y]) => [x, y === null ? null : y + 4])];
    const config = makeConfig([
      { name: 'Power', type: 'line', show: { header_stats_color: true } },
      { name: 'Power', type: 'line', offset: '-1d', compare_of: 0, stroke_dash: [6, 4] },
    ] as Partial<ChartCardSeriesConfig>[]);
    const html = buildChartOption(config, hass, undefined, data).tooltip.formatter(hover);
    expect(html).toMatch(/<span>-1d<span class="compare-change" style="[^"]*color:[^"]+;">-25%<\/span><\/span>/);
  });

  it('shows no change with show.tooltip_compare: false', () => {
    const html = option([
      { name: 'Power', type: 'line', show: { tooltip_compare: false } },
      { name: 'Power', type: 'line', offset: '-1d', compare_of: 0, stroke_dash: [6, 4] },
    ] as Partial<ChartCardSeriesConfig>[]).tooltip.formatter(hover);
    expect(html).toContain('<span>-1d</span>');
    expect(html).not.toContain('compare-change');
  });

  it('a column copy shows a square of its opacity', () => {
    const columns = [
      { name: 'Energy', type: 'column' },
      { name: 'Energy', type: 'column', offset: '-1d', compare_of: 0, opacity: 0.35 },
    ] as Partial<ChartCardSeriesConfig>[];
    const html = option(columns).tooltip.formatter(hover);
    expect(html).toContain('fill-opacity="0.35"');
  });

  it('lists a copy, last in the series, right after its own, and draws its column beside it', () => {
    const three = [
      { name: 'A', type: 'column' },
      { name: 'B', type: 'column' },
      { name: 'A', type: 'column', offset: '-1d', compare_of: 0, opacity: 0.35 },
    ] as Partial<ChartCardSeriesConfig>[];
    let indexes: number[] = [];
    (globalThis as { rowsSeen?: (i: number[]) => void }).rowsSeen = (i) => (indexes = i);
    const custom = '[[[ globalThis.rowsSeen(rows.map((r) => r.seriesIndex)); ]]]';
    const built = option(three, { modern_tooltip: { custom } });
    const html = option(three).tooltip.formatter(hover);
    built.tooltip.formatter(hover);
    expect(indexes).toEqual([0, 2, 1]);
    expect(html.indexOf('<span>-1d</span>')).toBeLessThan(html.indexOf('<span>B</span>'));
    expect(built.series.filter((s: any) => s.id?.startsWith('main-')).map((s: any) => s.id)).toEqual([
      'main-0',
      'main-2',
      'main-1',
    ]);
  });

  it('a copy whose series is hidden is a row of its own', () => {
    const built = buildChartOption(makeConfig(series), hass, undefined, {
      ...renderData(2),
      isVisible: (name: string) => !name.startsWith('Power') || name.includes('-1d'),
    });
    const html = built.tooltip.formatter(hover);
    expect(html).not.toContain('class="compare-row"');
  });
});

describe('show.in_tooltip and modern_tooltip.custom', () => {
  const hover = [{ seriesId: 'main-0', value: [START + H, 12], axisValue: START + H }];
  const out = { in_tooltip: false } as ChartCardSeriesConfig['show'];

  it('leaves a series with in_tooltip: false out of the rows, and of ECharts own tooltip', () => {
    const built = option([{ name: 'A' }, { name: 'B', show: out }]);
    const html = built.tooltip.formatter(hover);
    expect(html).toContain('<span>A</span>');
    expect(html).not.toContain('<span>B</span>');
    expect(built.series[0].tooltip).toBeUndefined();
    expect(built.series[1].tooltip).toEqual({ show: false });
  });

  it('gives custom the title, the rows and every point, and shows what it returns', () => {
    const custom =
      "EVAL:({ title, rows, points }) => `${title}|${rows.map((r) => r.name).join()}|${points.map((p) => p.text).join()}`";
    const html = option([{ name: 'A' }, { name: 'B', show: out }], { modern_tooltip: { custom } }).tooltip.formatter(hover);
    const [title, ...rest] = html.split('|');
    expect(title).toContain('01:00');
    expect(rest).toEqual(['A', '12,12']);
  });

  it('runs a [[[ ]]] body with title, rows, points, time and hass by name', () => {
    const custom = "[[[ return `${title}|${rows.map((r) => r.name).join()}|${points.length}|${time.getTime()}|${!!hass}`; ]]]";
    const html = option([{ name: 'A' }, { name: 'B' }], { modern_tooltip: { custom } }).tooltip.formatter(hover);
    const [title, ...rest] = html.split('|');
    expect(title).toContain('01:00');
    expect(rest).toEqual(['A,B', '2', String(START + H), 'true']);
  });

  it("gives each row its series' index and its point's index in the series, as apexcharts-card does", () => {
    const custom = 'EVAL:({ points }) => points.map((p) => `${p.seriesIndex}:${p.dataPointIndex}:${p.point[1]}`).join()';
    const html = option([{ name: 'A' }, { name: 'B' }], { modern_tooltip: { custom } }).tooltip.formatter(hover);
    expect(html).toBe('0:1:12,1:1:12');
  });

  it('gives custom the variables and the card as `this`', () => {
    const custom = '[[[ return this.name + rows.length + variables.unit; ]]]';
    const config = makeConfig([{ name: 'A' }], { modern_tooltip: { custom }, variables: { unit: ' rows' } });
    const built = buildChartOption(config, hass, undefined, renderData(1), { name: 'card ' });
    expect(built.tooltip.formatter(hover)).toBe('card 1 rows');
  });

  it('keeps the usual tooltip when custom returns nothing or fails', () => {
    for (const custom of ['EVAL:() => undefined', 'EVAL:() => { throw new Error("x"); }']) {
      const html = option([{ name: 'A' }], { modern_tooltip: { custom } }).tooltip.formatter(hover);
      expect(html).toContain('<span>A</span>');
    }
  });

  it('is not called when no series has a value to show: there is no tooltip, as in apexcharts-card', () => {
    const custom = "EVAL:() => { globalThis.customCalls = (globalThis.customCalls ?? 0) + 1; return 'mine'; }";
    // A is hidden from the chart, B has a value but is out of the tooltip
    const config = makeConfig([{ name: 'A' }, { name: 'B', show: out }], { modern_tooltip: { custom } });
    const built = buildChartOption(config, hass, undefined, { ...renderData(2), isVisible: (name) => name !== 'A' });
    expect(built.tooltip.formatter(hover)).toBe('');
    expect((globalThis as { customCalls?: number }).customCalls).toBeUndefined();
  });
});

describe('show.chart_stats', () => {
  it('draws a dashed mark line on the series at each stat, labelled with its text', () => {
    const data = { ...renderData(1), statLines: [[{ y: 10, text: '⌀ 10' }]] };
    const built = buildChartOption(makeConfig([{}]), hass, undefined, data);
    const markLine = built.series[0].markLine;
    expect(markLine.lineStyle).toMatchObject({ color: '#ff0000', type: 'dashed' });
    expect(markLine.data).toHaveLength(1);
    expect(markLine.data[0].yAxis).toBe(10);
    expect(markLine.data[0].label.formatter()).toBe('⌀ 10');
  });
});

describe('zoom', () => {
  const zoomOf = (built: { dataZoom?: { id: string }[] }) => built.dataZoom?.find((zoom) => zoom.id === 'zoom');

  it('adds a dataZoom that only the card drives, on with the modern layout', () => {
    expect(zoomOf(option([{}], { layout: 'modern' }))).toMatchObject({
      type: 'inside',
      filterMode: 'none',
      zoomOnMouseWheel: false,
      moveOnMouseMove: false,
      start: 0,
      end: 100,
    });
    expect(zoomOf(option([{}], { layout: 'classic' }))).toBeUndefined();
    expect(zoomOf(option([{}], { layout: 'classic', zoom: true }))).toBeDefined();
    expect(zoomOf(option([{}], { layout: 'modern', zoom: false }))).toBeUndefined();
  });

  it('keeps the window zoomed into when the chart is drawn again', () => {
    const data = { ...renderData(1), zoomWindow: [START + H, START + 2 * H] as [number, number] };
    const built = buildChartOption(makeConfig([{}], { layout: 'modern' }), hass, undefined, data);
    expect(zoomOf(built)).toMatchObject({ startValue: START + H, endValue: START + 2 * H });
  });

  it('only zooms a chart over time without a brush', () => {
    expect(zoomable(makeConfig([{}]))).toBe(true);
    expect(zoomable(makeConfig([{}], { chart_type: 'scatter' }))).toBe(true);
    for (const chart_type of ['timeline', 'pie', 'donut', 'radialBar'] as const) {
      expect(zoomable(makeConfig([{}], { chart_type, layout: 'modern' }))).toBe(false);
    }
    const brush = makeConfig([{ show: { in_brush: true } as ChartCardSeriesConfig['show'] }], { layout: 'modern' });
    expect(zoomable(brush)).toBe(false);
    expect(zoomOf(buildChartOption(brush, hass, undefined, renderData(1)))).toBeUndefined();
  });

  it('follows the zoom of its sync group without zoom, so has the dataZoom in a group', () => {
    const sync = { group: 'g' };
    expect(zoomOf(option([{}], { layout: 'classic', sync }))).toBeDefined();
    expect(zoomOf(option([{}], { layout: 'modern', zoom: false, sync }))).toBeDefined();
  });

  it("puts the dataZoom of echarts_config after the card's, without changing it", () => {
    const built = option([{}], { layout: 'modern', echarts_config: { dataZoom: [{ type: 'slider' }] } });
    expect(built.dataZoom.map((zoom: { id?: string; type: string }) => zoom.id ?? zoom.type)).toEqual(['zoom', 'slider']);
    expect(built.dataZoom[0]).toMatchObject({ id: 'zoom', type: 'inside' });
  });
});

describe('downsample', () => {
  const dense = (n: number) => Array.from({ length: n }, (_, i) => [START + i * 1000, i % 7] as [number, number]);
  const built = (extra: Record<string, unknown>, n = 1500, serie: Record<string, unknown> = {}) => {
    const data = { ...renderData(1), series: [dense(n)] };
    return buildChartOption(makeConfig([serie], { layout: 'modern', ...extra }), hass, undefined, data);
  };
  const sampling = (option: { series: { sampling?: string }[] }) => option.series[0].sampling;
  const zoom = (option: { dataZoom?: { id: string; filterMode?: string }[] }) => option.dataZoom?.find((z) => z.id === 'zoom');

  it('is off by default', () => {
    expect(sampling(built({}))).toBeUndefined();
    expect(sampling(built({ downsample: false }))).toBeUndefined();
    expect(zoom(built({}))?.filterMode).toBe('none');
  });
  it('samples the series with more than 1000 points, and the zoomed window again', () => {
    expect(sampling(built({ downsample: true }))).toBe('lttb');
    expect(sampling(built({ downsample: true }, 900))).toBeUndefined();
    expect(zoom(built({ downsample: true }))?.filterMode).toBe('weakFilter');
  });
  it('takes the threshold given', () => {
    expect(sampling(built({ downsample: { threshold: 2000 } }))).toBeUndefined();
    expect(sampling(built({ downsample: { threshold: 100 } }, 150))).toBe('lttb');
  });
  it('samples columns too', () => {
    expect(sampling(built({ downsample: true }, 1500, { type: 'column' }))).toBe('lttb');
  });
});

describe('headerShowsDots', () => {
  it('is true with the modern layout when the header shows the state of every series of the chart', () => {
    expect(headerShowsDots(makeConfig([{}, {}], withCardDefaults({}) as Partial<ChartCardConfig>))).toBe(true);
  });

  it('is false with another layout, without the states, or when a series is not in the header', () => {
    const states = { show: true, show_states: true };
    expect(headerShowsDots(makeConfig([{}], { layout: 'classic', header: states }))).toBe(false);
    expect(headerShowsDots(makeConfig([{}], { layout: 'modern', header: { show: true } }))).toBe(false);
    expect(headerShowsDots(makeConfig([{}, { show: { in_header: false } as ChartCardSeriesConfig['show'] }], { layout: 'modern', header: states }))).toBe(
      false,
    );
  });
});

describe('the decimals of the y-axis labels', () => {
  const ticks = (list: number[]) => ({ ...renderData(1), yAxisTicks: () => list });

  it('are those of the ticks ECharts placed, without `decimals`, with no step kept at 0.1 or more', () => {
    const built = buildChartOption(makeConfig([{ name: 'A' }]), hass, undefined, ticks([0, 0.05, 0.1]));
    expect(built.yAxis[0].axisLabel.formatter(0.05)).toBe('0.05');
    expect(built.yAxis[0].minInterval).toBeUndefined();
  });

  it('are none with whole-number data, unless the step needs some', () => {
    expect(buildChartOption(makeConfig([{ name: 'A' }]), hass, undefined, ticks([0, 5, 10])).yAxis[0].axisLabel.formatter(5)).toBe('5');
    expect(buildChartOption(makeConfig([{ name: 'A' }]), hass, undefined, ticks([0, 0.5, 1])).yAxis[0].axisLabel.formatter(0.5)).toBe('0.5');
  });

  it('are one before the chart has ticks', () => {
    const data = { ...renderData(1), series: [[[START, 10.5]]] as EntityCachePoints[] };
    expect(buildChartOption(makeConfig([{ name: 'A' }]), hass, undefined, data).yAxis[0].axisLabel.formatter(10)).toBe('10.0');
  });

  it('are those of `decimals` when it is set, with no step finer than they show', () => {
    const config = makeConfig([{ name: 'A' }], { yaxis: [{ decimals: 1 }] });
    const built = buildChartOption(config, hass, undefined, { ...ticks([0, 0.05, 0.1]), seriesYAxisIndex: [0] });
    expect(built.yAxis[0].axisLabel.formatter(0.05)).toBe('0.1');
    expect(built.yAxis[0].minInterval).toBe(0.1);
  });
});

describe('curve', () => {
  // The brush's series are built the same way
  it.each(['modern', 'classic', 'minimal'])('is monotoneCubic by default in the %s layout', (layout) => {
    const built = option([{ type: 'line' }, { type: 'line', curve: 'smooth' }], { layout } as Partial<ChartCardConfig>);
    // monotoneCubic: ECharts' smooth curve, between the points of each segment. smooth: flat at each point
    const curves = built.series.map((serie: any) => [serie.smooth, serie.smoothMonotone]);
    expect(curves.slice(0, 2)).toEqual([
      [true, undefined],
      [true, 'x'],
    ]);
  });
});
