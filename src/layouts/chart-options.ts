/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatOffset, localize } from '../i18n/localize';
import { HomeAssistant } from 'custom-card-helpers';
import parse from 'parse-duration';
import { TinyColor } from '@ctrl/tinycolor';
import {
  DEFAULT_FLOAT_PRECISION,
  HOUR_24,
  NO_VALUE,
  PLAIN_COLOR_TYPES,
  TIMESERIES_TYPES,
} from '../card/const';
import { CandlePoint, ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints, RangePoint } from '../types/types';
import { computeColor, haColor } from '../series/color';
import { areaFadeStops, ColorThreshold, defaultOpacity, fadesOut, findThresholdIndex } from '../series/color-threshold';
import {
  computeName,
  computeTextColor,
  computeUom,
  getLang,
  getValueFromPercent,
  is12Hour,
  myFormatNumber,
  pointObjectOptions,
  prettyPrintTime,
  uniqueSeriesNames,
} from '../utils/utils';
import GraphEntry from '../data/graphEntry';
import { keepsAComponent, tooltipDateFormatOptions } from '../interaction/tooltip-date-format';
import { evalString, liveHass } from '../data/eval-hass';
import { axisLabel, tickDecimals, wholeNumbers } from '../series/yaxis-decimals';
import { changePct, StatLine } from '../header/header-stats';
import { tooltipChange, tooltipCompareFunc } from '../header/header-compare';
import { zoomOn } from '../interaction/zoom';
import { downsampleThreshold } from '../data/downsample';
import { keepEdgePoints } from './edge-points';
import { nowAnnotation } from '../series/annotations';
import { TIMELINE_AXIS_HEIGHT, TIMELINE_ROW_HEIGHT, TimelinePoint } from '../series/timeline';
import {
  HEATMAP_MIN_OPACITY,
  HeatmapCell,
  heatmapDays,
  heatmapRows,
  heatmapScales,
  hourCells,
  scalePosition,
  seriesCells,
} from '../series/heatmap';
import { parseDuration } from '../data/duration';
import {
  axisStateLabel,
  axisStateRange,
  Drawn,
  ownAxisLabels,
  rawLabel,
  valueLabel,
  withStateLabels,
} from '../series/state-values';
import {
  MODERN_AREA_OPACITY,
  MODERN_BAR_RADIUS,
  MODERN_GRID_OPACITY,
  MODERN_LABEL_FONT_SIZE,
  MODERN_LABEL_OPACITY,
  MODERN_STROKE_WIDTH,
} from './modern';
import { placeTooltip, spansDays, timeTooltipOn, tooltipTimeFormatter } from '../interaction/time-tooltip';

/** Height (in px) reserved at the bottom of the chart for the brush, without its `height` option */
export const BRUSH_HEIGHT = 120;
/** Under it, the time labels and the margins leave no brush to drag */
const BRUSH_MIN_HEIGHT = 60;
/** Default width / height ratio of the chart when no `height` is configured */
export const DEFAULT_ASPECT_RATIO = 1.618;

const BRUSH_GRID_BOTTOM = 22;
const BRUSH_GRID_TOP = 14;

/**
 * The height of the brush in px, its time labels included: its `height` option, at least `BRUSH_MIN_HEIGHT`. NaN for
 * anything else than pixels: the card counts the rows it needs in a section before it is on the page.
 */
export function brushPixels(brush: { height?: number | string } | undefined): number {
  const height = brush?.height;
  if (height === undefined || height === '') return BRUSH_HEIGHT;
  if (!/^\d+(\.\d+)?(px)?$/.test(String(height).trim())) return NaN;
  return Math.max(parseFloat(String(height)), BRUSH_MIN_HEIGHT);
}
const GRID_LEFT = 8;
const GRID_RIGHT = 12;
const MULTI_YAXIS_OFFSET = 50;
const COLOR_THRESHOLD_SAMPLES = 48;

export interface ChartTheme {
  text: string;
  background: string;
  fontFamily: string;
}

export interface MinMax {
  min?: number;
  max?: number;
  // The gap between two ticks, when they're shared with the other axes (see force_nice_scale)
  interval?: number;
}

export interface NowMarker {
  x: number;
  color: string;
  label?: string;
}

/** Everything that changes between two updates of the chart */
export interface ChartRenderData {
  theme: ChartTheme;
  /** resolved colors, indexed like `config.series_in_graph` */
  colors: string[];
  /** resolved colors, indexed like `config.series_in_brush` */
  brushColors: string[];
  /** timeseries data, indexed like `config.series_in_graph` */
  series: EntityCachePoints[];
  /** timeseries data, indexed like `config.series_in_brush` */
  brushSeries: EntityCachePoints[];
  /** the bands of the `rangeArea` series, indexed like `config.series_in_graph` (undefined for other series) */
  ranges?: (RangePoint[] | undefined)[];
  /** the candles of the `candlestick` series, indexed like `config.series_in_graph` (undefined for other series) */
  candles?: (CandlePoint[] | undefined)[];
  /** the candles of the `candlestick` series, indexed like `config.series_in_brush` */
  brushCandles?: (CandlePoint[] | undefined)[];
  /** the bands of the `rangeArea` series, indexed like `config.series_in_brush` */
  brushRanges?: (RangePoint[] | undefined)[];
  /**
   * the value the legend shows, indexed like `config.series`, when it doesn't come from the chart's data
   * (`legend_value: raw|before_now|after_now`, and `rangeArea` series), see `legendStates()`
   */
  legendStates?: (number | null | undefined)[];
  /** single values for pie/donut/radialBar, indexed like `config.series_in_graph` */
  values: number[];
  /** min/max of the original (not inverted) data, indexed like `config.series_in_graph` */
  seriesMinMax: MinMax[];
  /** min/max of the original (not inverted) data, indexed like `config.series_in_brush` */
  brushMinMax: MinMax[];
  /** markPoint data (extremas), indexed like `config.series_in_graph` */
  markPoints: any[][];
  // `show.chart_stats` of each series of the chart
  statLines?: StatLine[][];
  // `zoom`: the time window zoomed into, when it is
  zoomWindow?: [number, number];
  now?: NowMarker;
  xMin?: number;
  xMax?: number;
  /** min/max per configured yaxis, indexed like `config.yaxis` */
  yAxisMinMax?: MinMax[];
  /** index of the yaxis for each serie, indexed like `config.series_in_graph` */
  seriesYAxisIndex: number[];
  /** selected range of the brush */
  brushWindow?: [number, number];
  /** whether a serie (by its ECharts name) is currently displayed (not hidden from the legend) */
  isVisible?: (name: string) => boolean;
  /** resolves a configured color (eg. `var(--accent-color)`) */
  resolveColor?: (color: string) => string;
  /** how far the tooltip stays from the pointer, in px: further from a finger (see tooltipGap). 12 without it */
  tooltipGap?: () => number;
  /** chart_type: timeline: one row per series shown in the chart, one bar per state */
  timeline?: TimelineRowData[];
  /** the ticks of a y-axis of the chart, as ECharts placed them: read when it draws their labels */
  yAxisTicks?: (axis: number) => number[] | undefined;
  /**
   * whether a series met states that aren't numbers (on, off, a state_map's), indexed like `config.series`: its values
   * show as these states (RomRider/apexcharts-card#1386). Without, a number the state_map names shows its name
   */
  hasStates?: (boolean | undefined)[];
  /**
   * what a series draws on its y-axis, indexed like `config.series`: states, or numbers its state_map names. Nothing
   * for a band, drawn at its edges
   */
  drawn?: (Drawn | undefined)[];
  /**
   * whether the point a series (by its place in `config.series`) draws at this time only draws its line in or out of
   * the chart (the periods of `statistics` just before and after it): it gets no data label (RomRider/apexcharts-card#1412)
   */
  outsideChart?: (index: number, time: number) => boolean;
}

/** A row of a timeline: its name in the chart, and its bars */
export interface TimelineRowData {
  name: string;
  data: TimelinePoint[];
}

/**
 * Names used by ECharts to identify the series (legend, hide/show).
 * They need to be unique, so duplicates are suffixed with zero-width spaces.
 */
export function getSeriesNames(config: ChartCardConfig, hass: HomeAssistant | undefined): string[] {
  return uniqueSeriesNames(
    config.series_in_graph.map((serie, index) =>
      computeName(index, config.series_in_graph, hass, hass?.states[serie.entity]),
    ),
  );
}

// `card` is `this` in the card's code
export function buildChartOption(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  graphs: (GraphEntry | undefined)[] | undefined,
  data: ChartRenderData,
  card?: unknown,
): any {
  let option: any;
  if (TIMESERIES_TYPES.includes(config.chart_type)) {
    option = buildTimeseriesOption(config, hass, data, card);
  } else if (config.chart_type === 'timeline') {
    option = buildTimelineOption(config, hass, data);
  } else if (config.chart_type === 'heatmap') {
    option = buildHeatmapOption(config, hass, data);
  } else if (config.chart_type === 'radialBar') {
    option = buildRadialBarOption(config, hass, data);
  } else {
    option = buildPieOption(config, hass, graphs, data);
  }
  if (config.echarts_config) {
    const { dataZoom, ...rest } = config.echarts_config;
    if (TIMESERIES_TYPES.includes(config.chart_type) && Array.isArray(rest.series)) {
      rest.series = seriesConfigList(rest.series, config, option.series);
    }
    option = mergeEChartsConfig(option, rest);
    if (dataZoom !== undefined) {
      if (option.dataZoom?.some((zoom: any) => zoom?.id === 'brush' || zoom?.id === 'zoom')) {
        // the brush or the zoom owns the first dataZoom (use `brush.echarts_config` to change the brush), the user's
        // ones come after it
        option.dataZoom = [...option.dataZoom, ...(Array.isArray(dataZoom) ? dataZoom : [dataZoom]).map(cloneConfig)];
      } else {
        option = mergeEChartsConfig(option, { dataZoom });
      }
    }
  }
  if (TIMESERIES_TYPES.includes(config.chart_type)) turnFadesOver(option);
  return option;
}

// The fading fills of the modern areas, as the card made them: an `echarts_config` may replace them
const FADES = new WeakSet<object>();

// An inverted y axis (`inverse`, from an `echarts_config`) draws zero at the other end: the fade of its areas turns over
function turnFadesOver(option: any) {
  const axes = Array.isArray(option.yAxis) ? option.yAxis : [option.yAxis];
  (Array.isArray(option.series) ? option.series : []).forEach((s: any) => {
    const fill = s?.areaStyle?.color;
    if (!fill || typeof fill !== 'object' || !FADES.has(fill) || !axes[s.yAxisIndex ?? 0]?.inverse) return;
    fill.colorStops = fill.colorStops
      .map((stop: { offset: number }) => ({ ...stop, offset: 1 - stop.offset }))
      .reverse();
  });
}

/**
 * The series of the `now` marker, with `now.echarts_config` merged into it. The card keeps what places the marker: its
 * id (the card's `echarts_config.series` finds it by it, see seriesConfigList), the time of its line, which moves on
 * each update, and the text of its label, from `now.label`.
 */
function nowSeries(config: ChartCardConfig, now: NowMarker, background: string): any {
  const s = nowAnnotation(now.x, now.label, now.color, background, config.ha_label_contrast);
  const own = config.now?.echarts_config;
  if (!own) return s;
  // the merge changes `s` itself, down to its line's data
  const { id } = s;
  const { formatter } = s.markLine.label;
  const merged = mergeEChartsConfig(s, own);
  merged.id = id;
  if (!isPlainObject(merged.markLine)) merged.markLine = {};
  merged.markLine.data = [{ xAxis: now.x }];
  merged.markLine.label = { ...(isPlainObject(merged.markLine.label) ? merged.markLine.label : {}), formatter };
  return merged;
}

/**
 * The card's `echarts_config.series` when it's a list, laid out as the ECharts `series` of a chart over time. The list
 * has one item for each series in the chart, in the order of the config, then one for each series of the brush, then
 * one for the `now` marker. The card's series don't come in that order: a compared copy (`compare`) right after its
 * series (see drawOrder), a band as two series, its lower edge first. Here a copy gets the item of its series, like
 * upstream's compare-apex.ts, so the items stay on the same series with comparing on or off; a band's lower edge gets
 * none. The items past those add series after the card's.
 */
export function seriesConfigList(list: unknown[], config: ChartCardConfig, series: { id?: unknown }[]): unknown[] {
  // The position of each series of the list among those of the card's config: a copy has its series'
  const positions = (list: ChartCardSeriesConfig[]) => {
    const own = list.filter((serie) => serie.compare_of === undefined);
    return list.map((serie) => own.findIndex((o) => o.index === (serie.compare_of ?? serie.index)));
  };
  const inGraph = positions(config.series_in_graph);
  const inBrush = positions(config.series_in_brush);
  const graphCount = config.series_in_graph.filter((serie) => serie.compare_of === undefined).length;
  const brushCount = config.series_in_brush.filter((serie) => serie.compare_of === undefined).length;
  const item = (position: number | undefined) => (position === undefined || position < 0 ? undefined : list[position]);
  const laidOut = series.map(({ id }) => {
    const main = /^main-(\d+)$/.exec(String(id));
    if (main) return item(inGraph[Number(main[1])]);
    const brush = /^brush-(\d+)$/.exec(String(id));
    if (brush) {
      const position = inBrush[Number(brush[1])];
      return position === undefined || position < 0 ? undefined : list[graphCount + position];
    }
    if (id === 'annotations') return list[graphCount + brushCount];
    return undefined;
  });
  const used = graphCount + brushCount + (series.some(({ id }) => id === 'annotations') ? 1 : 0);
  return [...laidOut, ...list.slice(used)];
}

/**
 * Whether the chart can be zoomed into: a chart over time without a brush, which zooms it already. Not a timeline,
 * a pie, a donut or a radialBar. Such a chart zooms with a drag when `zoom` is on (see zoomOn), and follows the zoom of
 * its `sync` group even when it is off.
 */
export function zoomable(config: ChartCardConfig): boolean {
  return TIMESERIES_TYPES.includes(config.chart_type) && !config.series_in_brush?.length;
}

// The opacity of the y axes of the faded series, while a series is hovered in the header or the legend
export const FADED_YAXIS_OPACITY = 0.2;

/**
 * The y axes of a chart over time while the series at `kept` (their index in `series_in_graph`) are hovered in the
 * header or the legend: the axes none of them is drawn on are faded with the other series, as in apexcharts-card. All
 * of them as drawn for undefined. A part of the option, merged into the chart's: undefined with a single y axis,
 * which always holds the series hovered
 */
export function fadedYAxes(
  config: ChartCardConfig,
  seriesYAxisIndex: number[],
  kept: number[] | undefined,
): any[] | undefined {
  if (!TIMESERIES_TYPES.includes(config.chart_type) || (config.yaxis?.length ?? 0) < 2) return undefined;
  const keptAxes = new Set(kept?.map((index) => seriesYAxisIndex[index] || 0));
  return (config.yaxis ?? []).map((_, index) => {
    const opacity = kept === undefined || keptAxes.has(index) ? 1 : FADED_YAXIS_OPACITY;
    return {
      axisLabel: { opacity },
      axisLine: { lineStyle: { opacity } },
      axisTick: { lineStyle: { opacity } },
      nameTextStyle: { opacity },
    };
  });
}

function baseOption(data: ChartRenderData, timeseries: boolean): any {
  return {
    backgroundColor: 'transparent',
    animation: true,
    animationDurationUpdate: timeseries ? 0 : 500,
    color: data.colors,
    textStyle: {
      color: data.theme.text,
      fontFamily: data.theme.fontFamily,
    },
  };
}

function tooltipBase(data: ChartRenderData): any {
  return {
    confine: true,
    // Beside the pointer, 12px from a mouse and 40px from a finger, which hid it 20px below (ECharts' default)
    position: (
      point: [number, number],
      _params: unknown,
      _dom: unknown,
      _rect: unknown,
      size: { contentSize: [number, number]; viewSize: [number, number] },
    ) => {
      const [width, height] = size.contentSize;
      const box = { left: 0, top: 0, right: size.viewSize[0], bottom: size.viewSize[1] };
      const place = placeTooltip({ width, height }, box, { x: point[0], y: point[1] }, data.tooltipGap?.() ?? 12);
      return [place.left, place.top];
    },
    backgroundColor: data.theme.background,
    borderColor: alpha(data.theme.text, 0.2),
    borderWidth: 1,
    textStyle: {
      color: data.theme.text,
      fontFamily: data.theme.fontFamily,
      fontSize: 12,
    },
    extraCssText: 'box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);',
  };
}

export interface LegendItem {
  /** name of the series in ECharts */
  name: string;
  displayName: string;
  color: string;
  value?: string;
}

/** Items of the (HTML) legend rendered by the card */
export function getLegendItems(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  data: ChartRenderData,
): LegendItem[] {
  // A timeline and a heatmap show the name of each series next to its row, and a heatmap's colors are its values
  if (config.chart_type === 'timeline' || config.chart_type === 'heatmap') return [];
  const names = getSeriesNames(config, hass);
  return config.series_in_graph.flatMap((serie, index) =>
    serie.show.in_legend
      ? [
          {
            name: names[index],
            displayName: names[index].replace(/\u200b/g, ''),
            color: data.colors[index],
            value: serie.show.legend_value ? legendValue(config, hass, data, index) : undefined,
          },
        ]
      : [],
  );
}

/*
  The legend is rendered in HTML by the card (it wraps nicely), the ECharts legend is
  only kept, hidden, to handle the selection (show/hide) of the series.
*/
function hiddenLegend(names: string[], theme: ChartTheme): any {
  return {
    show: false,
    data: names,
    // used when the legend is handed over to ECharts with `echarts_config.legend.show: true`
    textStyle: { color: theme.text },
    inactiveColor: alpha(theme.text, 0.35),
  };
}

function legendValue(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  data: ChartRenderData,
  index: number,
): string {
  const serie = config.series_in_graph[index];
  const uom =
    config.chart_type === 'radialBar'
      ? '%'
      : computeUom(index, config.series_in_graph, undefined, hass?.states[serie.entity]);
  // `raw`, `before_now` and `after_now` show the series' own value, the way `in_header` does. So does `true` for a
  // rangeArea series, whose chart data is only its band. That value was never inverted.
  const state = data.legendStates?.[serie.index];
  const hasStates = data.hasStates?.[serie.index];
  // A state, without the unit (RomRider/apexcharts-card#1386). A radialBar draws a percentage, which isn't one of the
  // numbers a state_map names
  const named = config.chart_type === 'radialBar' && !hasStates ? { ...serie, state_map: undefined } : serie;
  const label = (value: number) => valueLabel(value, named, hasStates, hass);
  if (state !== undefined) {
    if (state === null) return withUnit(serie, NO_VALUE, uom);
    // `raw`: the entity's own state, also when a transform draws it at another number
    const text = serie.show.legend_value === 'raw' ? rawLabel(hass?.states[serie.entity], serie, hass) : label(state);
    if (text !== undefined) return text;
    if (serie.show.as_duration) return prettyPrintTime(state, serie.show.as_duration);
    return withUnit(serie, myFormatNumber(state, hass?.locale, serie.float_precision) || '', uom);
  }
  let value: number | string | null | undefined = TIMESERIES_TYPES.includes(config.chart_type)
    ? data.series[index]?.slice(-1)[0]?.[1]
    : data.values[index];
  if (serie.invert && TIMESERIES_TYPES.includes(config.chart_type) && value) {
    value = -value;
  }
  if (value === undefined || value === null) {
    return withUnit(serie, NO_VALUE, uom);
  }
  if (typeof value === 'number' && label(value) !== undefined) return label(value) as string;
  if (serie.show.as_duration) {
    return prettyPrintTime(value, serie.show.as_duration);
  }
  return withUnit(serie, myFormatNumber(value, hass?.locale, serie.float_precision) || '', uom);
}

/** A value with its unit, as `show.unit` places it: after the value (true), before it, or not at all (false) */
function withUnit(serie: ChartCardSeriesConfig, value: string, uom: string): string {
  if (serie.show.unit === false) return value;
  return (serie.show.unit === 'before_value' ? `${uom} ${value}` : `${value} ${uom}`).trim();
}

function formatSerieValue(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  serie: ChartCardSeriesConfig,
  index: number,
  value: number,
  uomOverride?: string,
): string {
  if (serie.show.as_duration) {
    return prettyPrintTime(value, serie.show.as_duration);
  }
  const uom =
    uomOverride !== undefined
      ? uomOverride
      : computeUom(index, config.series_in_graph, undefined, hass?.states[serie.entity]);
  return withUnit(serie, myFormatNumber(value, hass?.locale, serie.float_precision) || '', uom);
}

/*
  The open, high, low and close of a candle, as the config gives them (not inverted), one per row: on one line, the
  tooltip overflows the chart
*/
function candleTooltipRow(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  serie: ChartCardSeriesConfig,
  index: number,
  color: string,
  name: string,
  [o, h, l, c]: [number, number, number, number],
): string {
  // `invert` negated each value and swapped the high and the low (see `invertCandles()`)
  const values = serie.invert ? [-o, -l, -h, -c] : [o, h, l, c];
  const lang = getLang(config, hass);
  const labels = (['candle.open', 'candle.high', 'candle.low', 'candle.close'] as const).map((key) => localize(lang, key));
  let rows = labels
    .map(
      (label, i) =>
        `<span>${label}</span><strong>${escapeHtml(formatSerieValue(config, hass, serie, index, values[i]))}</strong>`,
    )
    .join('');
  // The change from the open to the close, like header_stats' diff_pct, of the real values (not the drawn ones)
  const change = changePct(values[0], values[3]);
  if (change !== null) {
    const text = `${change > 0 ? '+' : ''}${myFormatNumber(change, hass?.locale, serie.float_precision)}%`;
    rows += `<span>${escapeHtml(localize(lang, 'candle.change'))}</span><strong>${escapeHtml(text)}</strong>`;
  }
  return (
    `<div style="display:flex;align-items:flex-start;gap:6px;line-height:1.6;">` +
    `<span style="display:inline-block;width:10px;height:10px;margin-top:5px;border-radius:50%;background-color:${color};"></span>` +
    `<span>${escapeHtml(name.replace(/\u200b/g, ''))}</span>` +
    `<span style="margin-left:auto;padding-left:12px;display:inline-grid;grid-template-columns:auto auto;column-gap:6px;">` +
    `${rows}</span></div>`
  );
}

/** The band of a rangeArea series at a point, `min - max`, as the config gives it (not inverted) */
function formatRange(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  serie: ChartCardSeriesConfig,
  index: number,
  [lo, hi]: [number, number],
): string {
  // `invert` negated each edge (see `invertRange()`)
  const [min, max] = serie.invert ? [-lo, -hi] : [lo, hi];
  if (serie.show.as_duration) {
    return `${prettyPrintTime(min, serie.show.as_duration)} - ${prettyPrintTime(max, serie.show.as_duration)}`;
  }
  const minText = myFormatNumber(min, hass?.locale, serie.float_precision) || '';
  return serie.show.unit === 'before_value'
    ? `${formatSerieValue(config, hass, serie, index, min)} - ${myFormatNumber(max, hass?.locale, serie.float_precision)}`
    : `${minText} - ${formatSerieValue(config, hass, serie, index, max)}`;
}

/**
 * A series at the hovered time, as `modern_tooltip.custom` gets it: `text` the value as the tooltip writes it, `point`
 * the point as the card gave it to ECharts (with what a data_generator put after the value), `dataPointIndex` its
 * index in the series' points, `html` its default row
 */
export interface TooltipRow {
  seriesIndex: number;
  dataPointIndex: number;
  name: string;
  color: string;
  value: unknown;
  text: string;
  point: unknown;
  html: string;
}

/**
 * `modern_tooltip.custom`: code (`[[[ ]]]` or `EVAL:`) giving a function of the series at the hovered time that returns
 * the tooltip's HTML. undefined without it, or when it returns nothing or fails: the usual tooltip then
 */
export function customTooltip(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  card?: unknown,
): ((context: { title: string; time: Date; rows: TooltipRow[]; points: TooltipRow[] }) => string | undefined) | undefined {
  const code = config.modern_tooltip?.custom;
  if (!code) return undefined;
  let fn: (context: unknown) => unknown;
  try {
    // The card's `variables`, and the card as `this`
    const codeHass = liveHass(() => hass, { card, variables: config.variables }).hass;
    fn = evalString(code, codeHass, '{ time, title, rows, points }') as (context: unknown) => unknown;
  } catch (e) {
    console.error('echarts-card: modern_tooltip.custom failed', e);
    return undefined;
  }
  return (context) => {
    try {
      const html = fn({ ...context, hass });
      return html ? String(html) : undefined;
    } catch (e) {
      console.error('echarts-card: modern_tooltip.custom failed', e);
      return undefined;
    }
  };
}

// A series in the tooltip: its dot, its name without a colon after it, its value aligned on the right
function tooltipRow(color: string, name: string, value: string): string {
  return (
    `<div style="display:flex;align-items:center;gap:6px;line-height:1.6;">` +
    `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background-color:${color};"></span>` +
    `<span>${escapeHtml(name.replace(/\u200b/g, ''))}</span>` +
    `<strong style="margin-left:auto;padding-left:12px;">${escapeHtml(value)}</strong></div>`
  );
}

// A series drawn over a previous period of another (see compareSeries): that series' index in the chart, the
// offset, and how it's drawn: a line with its `dash` and `width`, else a column, of that `opacity`
export interface ComparedSeries {
  of: number;
  label: string;
  color: string;
  dash?: number | number[];
  width?: number;
  opacity?: number;
}

/**
 * The positions in `series` of the series in the order they're drawn and listed: each series, then the periods
 * `compare` draws it again over. The copies come after all the series in the config (they keep their index whether
 * compared or not), but a copy's column stands beside its series' and its row in the tooltip under it.
 */
export function drawOrder(series: Pick<ChartCardSeriesConfig, 'index' | 'compare_of'>[]): number[] {
  const order: number[] = [];
  series.forEach((serie, position) => {
    if (serie.compare_of !== undefined) return;
    order.push(position);
    series.forEach((copy, at) => {
      if (copy.compare_of === serie.index) order.push(at);
    });
  });
  // Copies whose series isn't in the list
  series.forEach((_, position) => {
    if (!order.includes(position)) order.push(position);
  });
  return order;
}

/** The compared periods of the chart's series, by their index in the chart: undefined for the others */
export function comparedSeries(
  config: ChartCardConfig,
  colors: string[],
  lang?: string,
): (ComparedSeries | undefined)[] {
  return config.series_in_graph.map((serie, index) => {
    if (serie.compare_of === undefined) return undefined;
    const of = config.series_in_graph.findIndex((s) => s.index === serie.compare_of);
    if (of < 0 || !serie.offset) return undefined;
    return {
      of,
      label: formatOffset(serie.offset, lang),
      color: colors[index] ?? haColor(serie.color ?? ''),
      dash: serie.stroke_dash,
      width: serie.stroke_width,
      // The line around an area or a band isn't faded: the opacity is their fill's
      opacity: serie.type !== 'line' && serie.stroke_dash !== undefined ? undefined : serie.opacity,
    };
  });
}

// A sample of how a compared period is drawn, the size of the dots: a bit of its line, or a square of its column
function compareSwatch({ color, dash, width, opacity }: ComparedSeries): string {
  const fill = escapeHtml(color);
  const shape =
    dash !== undefined
      ? `<line x1="0" y1="5" x2="10" y2="5" stroke="${fill}" stroke-opacity="${opacity ?? 1}" ` +
        `stroke-width="${Math.max(1.5, width ?? 2)}" ` +
        `stroke-dasharray="${[dash].flat().join(' ')}"/>`
      : `<rect x="0.5" y="0.5" width="9" height="9" rx="2" fill="${fill}" fill-opacity="${opacity ?? 1}"/>`;
  return `<svg width="10" height="10" viewBox="0 0 10 10" style="display:block;">${shape}</svg>`;
}

// A previous period of a series, under its row: its offset and its value, smaller and dimmer. Beside its offset, the
// change of its series' value against it (show.tooltip_compare)
function compareTooltipRow(sub: ComparedSeries, value: string, change?: { text: string; color?: string }): string {
  const shown = change
    ? `<span class="compare-change" style="margin-left:6px;font-weight:500;${change.color ? `color:${escapeHtml(change.color)};` : ''}">` +
      `${escapeHtml(change.text)}</span>`
    : '';
  return (
    `<div class="compare-row" style="display:flex;align-items:center;gap:6px;line-height:1.5;font-size:0.9em;opacity:0.7;">` +
    `${compareSwatch(sub)}<span>${escapeHtml(sub.label)}${shown}</span>` +
    `<strong style="margin-left:auto;padding-left:12px;">${escapeHtml(value)}</strong></div>`
  );
}

/* ------------------------------------------------------------------------- */
/* Timeseries (line, area, column, scatter)                                  */
/* ------------------------------------------------------------------------- */

function buildTimeseriesOption(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  data: ChartRenderData,
  card?: unknown,
): any {
  const minimal = config.layout === 'minimal';
  const hasBrush = config.series_in_brush.length > 0;
  const brushHeight = hasBrush ? brushPixels(config.brush) : 0;
  const names = getSeriesNames(config, hass);
  const theme = data.theme;
  const lang = getLang(config, hass);
  const hours12 = is12Hour(config, hass);
  const hasColumn = config.series_in_graph.some((serie) => serie.type === 'column');

  const option = baseOption(data, true);

  const timeFormatter = getTimeAxisLabelFormatter(lang, hours12);
  // ECharts lays the grid out around the labels and then computes the ticks again, which can put a
  // label of the time axis right at its edge: keep room for half a label on each side
  const halfLabel = Math.ceil(timeLabelWidth(timeFormatter, theme.fontFamily, parse(config.graph_span) || 0) / 2);
  const gridLeft = Math.max(GRID_LEFT, halfLabel);
  const gridRight = Math.max(GRID_RIGHT, halfLabel);

  const grids: any[] = [
    {
      left: minimal ? 0 : gridLeft,
      right: minimal ? 0 : gridRight,
      top: (minimal ? 4 : 12) + labelsHeadroom(config),
      bottom: brushHeight + (minimal ? 0 : 4),
      outerBoundsMode: 'same',
      // labels and names of the axis (eg. `yAxis.name` in `echarts_config`) stay in the card
      outerBoundsContain: 'all',
    },
  ];

  const modern = config.layout === 'modern';
  const axisLineColor = alpha(theme.text, 0.3);
  const splitLineColor = alpha(theme.text, modern ? MODERN_GRID_OPACITY : 0.12);

  const xAxes: any[] = [
    {
      type: 'time',
      gridIndex: 0,
      min: data.xMin,
      max: data.xMax,
      axisLabel: { show: !minimal, ...axisLabelStyle(config, theme), hideOverlap: true, formatter: timeFormatter },
      axisLine: { show: !minimal && !modern, lineStyle: { color: axisLineColor } },
      axisTick: { show: !minimal && !modern, lineStyle: { color: axisLineColor } },
      splitLine: { show: false },
    },
  ];

  const yAxes: any[] = buildYAxes(config, hass, data, minimal, hasColumn, axisLineColor, splitLineColor);

  const series: any[] = [];
  const visualMaps: any[] = [];

  // Main series
  const totals = computeStackTotals(config, data);
  const { outsideChart } = data;
  drawOrder(config.series_in_graph).forEach((index) => {
    const serie = config.series_in_graph[index];
    const yAxisIndex = data.seriesYAxisIndex[index] || 0;
    const built = buildTimeseriesSerie(config, hass, serie, {
      id: `main-${index}`,
      name: names[index],
      points: data.series[index] || [],
      range: data.ranges?.[index],
      candles: data.candles?.[index],
      color: data.colors[index],
      xAxisIndex: 0,
      yAxisIndex,
      brush: false,
      totals: totals[index],
      hasStates: data.hasStates?.[serie.index],
      markPoints: alignEdgeLabels(data.markPoints[index], data.xMin, data.xMax),
      statLines: data.statLines?.[index],
      theme,
      resolveColor: data.resolveColor,
      haContrast: config.ha_label_contrast,
      outsideChart: outsideChart && ((time) => outsideChart(serie.index, time)),
    });
    const visualMap = buildColorThresholdVisualMap(
      config,
      serie,
      data.colors[index],
      serie.type === 'rangeArea' ? bandMinMax(data.ranges?.[index], serie.invert) : data.seriesMinMax[index],
      data.resolveColor,
    );
    // the series that shows the values comes last (a band is drawn on top of its lower edge)
    series.push(...built);
    if (visualMap) {
      // a band's two series, its lower edge and its height on it, are both colored by their value on the axis
      built.forEach((_, k) => visualMaps.push({ ...visualMap, seriesIndex: series.length - built.length + k }));
    }
  });

  let dataZoom: any[] | undefined = undefined;

  // Brush
  if (hasBrush) {
    const brush: any = {
      grid: {
        left: gridLeft,
        right: gridRight,
        bottom: BRUSH_GRID_BOTTOM,
        height: brushHeight - BRUSH_GRID_BOTTOM - BRUSH_GRID_TOP,
        outerBoundsMode: 'none',
      },
      xAxis: {
        type: 'time',
        gridIndex: 1,
        min: data.xMin,
        max: data.xMax,
        axisLabel: { color: theme.text, hideOverlap: true, formatter: timeFormatter },
        axisLine: { lineStyle: { color: axisLineColor } },
        axisTick: { lineStyle: { color: axisLineColor } },
        splitLine: { show: false },
        axisPointer: { show: false, triggerTooltip: false },
      },
      yAxis: {
        type: 'value',
        gridIndex: 1,
        scale: !config.series_in_brush.some((serie) => serie.type === 'column'),
        axisLabel: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: true, lineStyle: { type: 'dashed', color: splitLineColor } },
        axisPointer: { show: false, triggerTooltip: false },
      },
      dataZoom: {
        type: 'slider',
        id: 'brush',
        xAxisIndex: 0,
        filterMode: 'weakFilter',
        left: gridLeft,
        right: gridRight,
        bottom: BRUSH_GRID_BOTTOM,
        height: brushHeight - BRUSH_GRID_BOTTOM - BRUSH_GRID_TOP,
        startValue: data.brushWindow?.[0],
        endValue: data.brushWindow?.[1],
        showDetail: false,
        showDataShadow: false,
        brushSelect: true,
        realtime: true,
        backgroundColor: 'transparent',
        borderColor: alpha(theme.text, 0.25),
        fillerColor: alpha(theme.text, 0.1),
        handleSize: '45%',
        handleStyle: { color: theme.background, borderColor: alpha(theme.text, 0.6) },
        moveHandleSize: 6,
        moveHandleStyle: { color: alpha(theme.text, 0.4) },
        emphasis: {
          handleStyle: { borderColor: theme.text },
          moveHandleStyle: { color: alpha(theme.text, 0.7) },
        },
      },
      series: config.series_in_brush.map((serie, index) =>
        buildTimeseriesSerie(config, hass, serie, {
          id: `brush-${index}`,
          name: `brush:${index}`,
          points: data.brushSeries[index] || [],
          range: data.brushRanges?.[index],
          candles: data.brushCandles?.[index],
          color: data.brushColors[index],
          xAxisIndex: 1,
          yAxisIndex: 0, // fixed below
          brush: true,
          theme,
          resolveColor: data.resolveColor,
        }),
      ),
    };
    const merged = config.brush?.echarts_config ? mergeEChartsConfig(brush, config.brush.echarts_config) : brush;
    grids.push(merged.grid);
    xAxes.push(merged.xAxis);
    const brushYAxisIndex = yAxes.length;
    yAxes.push(merged.yAxis);
    dataZoom = [merged.dataZoom];
    merged.series.forEach((built: any, index: number) => {
      // `brush.echarts_config` can replace a series by a single object
      const list: any[] = Array.isArray(built) ? built : [built];
      list.forEach((s) => {
        s.yAxisIndex = brushYAxisIndex;
      });
      series.push(...list);
      const serie = config.series_in_brush[index];
      const visualMap = serie
        ? buildColorThresholdVisualMap(
            config,
            serie,
            data.brushColors[index],
            serie.type === 'rangeArea' ? bandMinMax(data.brushRanges?.[index], serie.invert) : data.brushMinMax[index],
            data.resolveColor,
          )
        : undefined;
      if (visualMap) {
        list.forEach((_, k) => visualMaps.push({ ...visualMap, seriesIndex: series.length - list.length + k }));
      }
    });
  }

  // Annotations (now marker)
  if (data.now) series.push(nowSeries(config, data.now, data.theme.background));

  // The day shows when the chart covers more than one day; `modern_tooltip.time_format` replaces the card's format
  const xFormatter =
    tooltipTimeFormatter(config, hass, card) ??
    getXTooltipFormatter(config, hass, data.xMin !== undefined && data.xMax !== undefined && spansDays(data.xMin, data.xMax));
  const custom = customTooltip(config, hass, card);
  // The copies drawn over previous periods (see compareSeries), listed under their series
  const compared = comparedSeries(config, data.colors, getLang(config, hass));
  option.grid = grids;
  option.xAxis = xAxes;
  option.yAxis = yAxes;
  option.series = series;
  option.legend = hiddenLegend(names, data.theme);
  option.visualMap = visualMaps;
  // `zoom`: the card draws the selection (a drag, or a hold then a drag on a phone) and zooms with this dataZoom, which
  // does nothing on its own: no wheel, no pan. It keeps the points out of the window, so the lines reach the edges.
  // In a `sync` group, a chart without `zoom` has it too, to follow the zoom of the others
  if (zoomable(config) && (zoomOn(config) || !!config.sync)) {
    dataZoom = [
      ...(dataZoom || []),
      {
        id: 'zoom',
        type: 'inside',
        xAxisIndex: [0],
        // with `downsample`, the points out of the window are left out, so that zooming in samples fewer points again
        filterMode: downsampleThreshold(config) === undefined ? 'none' : 'weakFilter',
        zoomOnMouseWheel: false,
        moveOnMouseMove: false,
        moveOnMouseWheel: false,
        preventDefaultMouseMove: false,
        ...(data.zoomWindow ? { startValue: data.zoomWindow[0], endValue: data.zoomWindow[1] } : { start: 0, end: 100 }),
      },
    ];
  }
  if (dataZoom) option.dataZoom = dataZoom;
  // A dataZoom leaving out the points outside the window keeps those just outside it (see keepEdgePoints)
  const filtered = dataZoom?.some(
    (zoom) => zoom?.filterMode === 'weakFilter' && [zoom.xAxisIndex ?? 0].flat().includes(0),
  );
  if (filtered) keepEdgePoints(series);
  option.tooltip = {
    ...tooltipBase(data),
    trigger: 'axis',
    axisPointer: {
      type: 'line',
      lineStyle: { color: alpha(theme.text, 0.4), type: 'dashed' },
    },
    // `modern_tooltip.enabled: false`: ECharts' own tooltip, for the series having a point at the hovered time
    formatter: !timeTooltipOn(config) ? undefined : (params: any) => {
      const list = (Array.isArray(params) ? params : [params]).filter(
        (p) => typeof p.seriesId === 'string' && p.seriesId.startsWith('main-'),
      );
      if (!list.length) return '';
      const x: number = Array.isArray(list[0].value) ? list[0].value[0] : list[0].axisValue;
      // ECharts only lists the series having a point exactly at `x`, list every serie like a shared tooltip
      const order = drawOrder(config.series_in_graph);
      const hovered = hoveredPoints(config, data, names, x).sort((a, b) => order.indexOf(a.index) - order.indexOf(b.index));
      const points = hovered.map(({ index, j, point }): TooltipRow => {
        const serie = config.series_in_graph[index];
        const color = data.colors[index];
        const name = names[index].replace(/\u200b/g, '');
        const row = (value: unknown, text: string, point: unknown, html = tooltipRow(color, name, text)) => ({
          seriesIndex: index,
          dataPointIndex: j,
          name,
          color,
          value,
          text,
          point,
          html,
        });
        if (serie.type === 'rangeArea') {
          // A band drawn while its series is on: the value of its series, a state
          const own = bandValue(point);
          if (own !== undefined && own !== null) {
            const label = valueLabel(own, serie, data.hasStates?.[serie.index], hass);
            return row(own, label ?? formatSerieValue(config, hass, serie, index, own), point);
          }
          const band = point[1] as [number, number];
          const value = serie.invert ? [-band[0], -band[1]] : [band[0], band[1]];
          return row(value, formatRange(config, hass, serie, index, [band[0], band[1]]), point);
        }
        if (serie.type === 'candlestick') {
          const [o, h, l, c] = point[1] as [number, number, number, number];
          const value = serie.invert ? [-o, -l, -h, -c] : [o, h, l, c];
          const text = value.map((v) => formatSerieValue(config, hass, serie, index, v)).join(' / ');
          const html = candleTooltipRow(config, hass, serie, index, color, name, [o, h, l, c]);
          return row(value, text, point, html);
        }
        let value = point[1] as number;
        if (serie.invert && value) value = -value;
        // A state, without the unit (RomRider/apexcharts-card#1386)
        const label = valueLabel(value, serie, data.hasStates?.[serie.index], hass);
        return row(value, label ?? formatSerieValue(config, hass, serie, index, value), point);
      });
      // `show.in_tooltip: false`: no row, but in the points `modern_tooltip.custom` gets
      const rows = points.filter(({ seriesIndex }) => config.series_in_graph[seriesIndex].show.in_tooltip !== false);
      // No value to show: no tooltip, and `modern_tooltip.custom` isn't called
      if (!rows.length) return '';
      const title = escapeHtml(xFormatter(x));
      const html = custom?.({ title, time: new Date(x), rows, points });
      if (html !== undefined) return html;
      // The compared periods of a series listed under it, with their offset
      const listed = new Set(rows.map(({ seriesIndex }) => seriesIndex));
      const rowHtml = ({ seriesIndex, html, text, value }: TooltipRow) => {
        const sub = compared[seriesIndex];
        if (!sub || !listed.has(sub.of)) return html;
        // The change of its series' value against it, coloured like the header's
        const base = config.series_in_graph[sub.of];
        const own = rows.find((row) => row.seriesIndex === sub.of)?.value;
        const change =
          typeof own === 'number' && typeof value === 'number'
            ? tooltipChange(tooltipCompareFunc(base.show.tooltip_compare), own, value, {
                // The rows' values are the real ones, an inverted series' too
                invert: false,
                format: (v) => String(myFormatNumber(v, hass?.locale, base.float_precision)),
                unit: computeUom(sub.of, config.series_in_graph, undefined, hass?.states[base.entity]),
                colored: base.show.header_stats_color,
              })
            : undefined;
        return compareTooltipRow(sub, text, change);
      };
      return `<div style="font-weight:500;margin-bottom:4px;">${title}</div>${rows.map(rowHtml).join('')}`;
    },
  };
  return option;
}

// The colors of the candles closing higher than they opened (up) and lower (down), ApexCharts' ones
export const CANDLE_UP_COLOR = '#00B746';
export const CANDLE_DOWN_COLOR = '#EF403C';

/*
  A candlestick series: ECharts' own, on the time axis. A candle is drawn in the up color when it closes higher than
  it opened, in the down color otherwise; `echarts_config` changes them (`itemStyle.color`, `color0`,
  `borderColor` and `borderColor0`). The series' color is its color in the legend and the header.
*/
function buildCandlestickSerie(serie: ChartCardSeriesConfig, opts: SerieBuildOptions): any {
  const opacity = serie.opacity !== undefined ? serie.opacity : defaultOpacity(serie.type);
  const s: any = {
    id: opts.id,
    name: opts.name,
    type: 'candlestick',
    xAxisIndex: opts.xAxisIndex,
    yAxisIndex: opts.yAxisIndex,
    // ECharts' order: open, close, lowest, highest. A gap has no candle.
    data: (opts.candles || []).map(([x, [o, h, l, c]]) =>
      o === null || h === null || l === null || c === null ? [x, '-', '-', '-', '-'] : [x, o, c, l, h],
    ),
    encode: { x: 0, y: [1, 2, 3, 4] },
    color: opts.color,
    barMaxWidth: 24,
    itemStyle: {
      color: CANDLE_UP_COLOR,
      color0: CANDLE_DOWN_COLOR,
      borderColor: CANDLE_UP_COLOR,
      borderColor0: CANDLE_DOWN_COLOR,
      // the wick of the candles
      borderWidth: serie.stroke_width !== undefined ? serie.stroke_width : 1,
      opacity,
    },
    // Hovering the series in the header or the legend fades the others (see _highlightSeries). The card's marks of
    // the tooltip's points don't (`notBlur`), nor does ECharts' own
    emphasis: { focus: 'series' },
  };
  if (serie.z_index !== undefined) s.z = 2 + serie.z_index;
  // `show.in_tooltip: false`: ECharts' own tooltip leaves it out too
  if (serie.show.in_tooltip === false) s.tooltip = { show: false };
  if (opts.brush) {
    s.silent = true;
    s.tooltip = { show: false };
  } else {
    if (opts.markPoints && opts.markPoints.length > 0) {
      s.markPoint = { silent: true, animation: false, symbol: 'circle', symbolSize: 8, data: opts.markPoints };
    }
    statMarkLine(s, opts);
  }
  return serie.echarts_config ? mergeEChartsConfig(s, serie.echarts_config) : s;
}

/**
 * `show.chart_stats`: a dashed line across the chart in the series' color at each stat, its value on the right. On the
 * series, so it is hidden with it from the legend or the header
 */
function statMarkLine(s: any, opts: SerieBuildOptions): void {
  if (!opts.statLines?.length) return;
  const color = typeof opts.color === 'string' ? opts.color : opts.theme.text;
  s.markLine = {
    silent: true,
    animation: false,
    symbol: ['none', 'none'],
    lineStyle: { color, type: 'dashed', width: 1 },
    label: {
      position: 'insideEndTop',
      color: computeTextColor(color, opts.haContrast),
      backgroundColor: color,
      // outlined in the card's background, to stand out from the bars behind it
      borderColor: opts.theme.background,
      borderWidth: 2,
      padding: [2, 4],
      borderRadius: 2,
      fontSize: 11,
    },
    // a function so that the label is displayed as it is written (no `{b}` templates)
    data: opts.statLines.map(({ y, text }) => ({ yAxis: y, label: { formatter: () => text } })),
  };
}

/* Labels of the points close to the sides of the chart are drawn towards the inside so that they are not cut */
function alignEdgeLabels(
  points: any[] | undefined,
  xMin: number | undefined,
  xMax: number | undefined,
): any[] | undefined {
  if (!points || xMin === undefined || xMax === undefined || xMax <= xMin) return points;
  return points.map((point) => {
    const x = Array.isArray(point?.coord) ? point.coord[0] : undefined;
    if (typeof x !== 'number' || !point.label) return point;
    const ratio = (x - xMin) / (xMax - xMin);
    const align = ratio < 0.1 ? 'left' : ratio > 0.9 ? 'right' : undefined;
    if (!align) return point;
    return { ...point, label: { ...point.label, align, offset: [align === 'left' ? -6 : 6, 0] } };
  });
}

/* Room for the labels drawn above the points (extremas, datalabels) so that they don't get cut at the top of the chart */
function labelsHeadroom(config: ChartCardConfig): number {
  const extremas = config.series_in_graph.map((serie) => serie.show.extremas).filter((e) => !!e);
  if (extremas.length) {
    return extremas.some((e) => e === 'time' || e === 'min+time' || e === 'max+time') ? 36 : 20;
  }
  // datalabels of the columns are drawn inside them
  return config.series_in_graph.some((serie) => serie.show.datalabels && serie.type !== 'column') ? 16 : 0;
}

interface SerieBuildOptions {
  id: string;
  name: string;
  points: EntityCachePoints;
  /** the band of a `rangeArea` series */
  range?: RangePoint[];
  /** the candles of a `candlestick` series */
  candles?: CandlePoint[];
  color: string;
  xAxisIndex: number;
  yAxisIndex: number;
  brush: boolean;
  totals?: Map<number, number>;
  /** whether the series met states: its data labels show them (RomRider/apexcharts-card#1386) */
  hasStates?: boolean;
  markPoints?: any[];
  statLines?: StatLine[];
  theme: ChartTheme;
  resolveColor?: (color: string) => string;
  /** `ha_label_contrast`: black or white on a color as Home Assistant's history graph picks it (see computeTextColor) */
  haContrast?: boolean;
  /** whether its point drawn at this time is outside the chart: it gets no data label (see ChartRenderData.outsideChart) */
  outsideChart?: (time: number) => boolean;
}

/*
  No data label on the points that only draw the line in and out of the chart (RomRider/apexcharts-card#1412): around
  the formatter of the series' `echarts_config` too, which replaces the card's
*/
function withoutOutsideLabels(s: any, outsideChart: ((time: number) => boolean) | undefined): void {
  const format = s.label?.formatter;
  if (!outsideChart || typeof format !== 'function') return;
  s.label = {
    ...s.label,
    formatter: function (this: unknown, params: any) {
      const time = Array.isArray(params?.value) ? params.value[0] : undefined;
      return typeof time === 'number' && outsideChart(time) ? '' : format.call(this, params);
    },
  };
}

/*
  The ECharts series of a series of the card. A `rangeArea` series is a band: its lower edge, and on top of it,
  stacked, the height of the band, filled. Both have the series' name, so the legend shows and hides them together.
*/
function buildTimeseriesSerie(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  serie: ChartCardSeriesConfig,
  opts: SerieBuildOptions,
): any[] {
  if (serie.type === 'candlestick' && !config.chart_type) return [buildCandlestickSerie(serie, opts)];
  const type = config.chart_type === 'scatter' ? 'scatter' : serie.type === 'column' ? 'bar' : 'line';
  const isArea = serie.type === 'area' || serie.type === 'rangeArea';
  const band = serie.type === 'rangeArea' && type === 'line';
  const modern = config.layout === 'modern';
  // The modern layout fades areas out from their opacity at the top, unless `fade: false`: from a higher one than the
  // classic flat fill
  const fades = modern && fadesOut(serie);
  const opacity = serie.opacity !== undefined ? serie.opacity : fades ? MODERN_AREA_OPACITY : defaultOpacity(serie.type);
  // The edges of the band, from the lowest one: an inverted band has its low edge above its high one
  const edges = (opts.range || []).map(([x, [lo, hi]]): [number, number | null, number | null] =>
    lo === null || hi === null ? [x, null, null] : [x, Math.min(lo, hi), Math.max(lo, hi)],
  );
  const s: any = {
    id: opts.id,
    name: opts.name,
    type,
    xAxisIndex: opts.xAxisIndex,
    yAxisIndex: opts.yAxisIndex,
    data: band
      ? edges.map(([x, lo, hi]) => [x, lo === null || hi === null ? null : hi - lo])
      : (opts.points || []).map(styledPoint),
    color: opts.color,
    // Hovering the series in the header or the legend fades the others (see _highlightSeries). The card's marks of
    // the tooltip's points don't (`notBlur`), nor does ECharts' own
    emphasis: { focus: 'series' },
  };
  // `downsample`: a long line, area or column series is drawn with about one point per pixel, its peaks kept. Not a
  // band, whose two stacked series would be sampled apart: the card merges its points instead (see
  // downsampleRenderData)
  const threshold = downsampleThreshold(config);
  if (!band && threshold !== undefined && s.data.length > threshold) s.sampling = 'lttb';

  if (type === 'line') {
    const strokeWidth =
      serie.stroke_width !== undefined
        ? serie.stroke_width
        : [undefined, 'line', 'area'].includes(serie.type)
          ? modern
            ? MODERN_STROKE_WIDTH
            : 5
          : 0;
    s.showSymbol = false;
    s.symbol = 'circle';
    s.symbolSize = 6;
    s.connectNulls = false;
    switch (serie.curve || 'monotoneCubic') {
      case 'straight':
        s.smooth = false;
        break;
      case 'stepline':
        s.step = 'end';
        break;
      // Flat at each point: ECharts keeps the handles of the points level
      case 'smooth':
        s.smooth = true;
        s.smoothMonotone = 'x';
        break;
      // monotoneCubic: ECharts keeps the handles of each segment between its two points, the curve never goes above or
      // below them, nor flattens at each point
      default:
        s.smooth = true;
        break;
    }
    s.lineStyle = {
      width: strokeWidth,
      type: strokeDash(serie.stroke_dash),
      opacity: isArea ? 1 : opacity,
    };
    if (isArea) {
      s.areaStyle = { opacity };
      // An area of the modern layout fades out towards zero, in its own color: upwards below it. Not with
      // color_threshold, whose visualMap colors it, nor a band, stacked on its lower edge, nor with `fade: false`: flat,
      // as in the classic layout. A stacked area fills down to the one under it: it fades out towards the bottom
      if (fades && !serie.thresholds?.length) {
        const stops = config.stacked
          ? areaFadeStops([], opacity)
          : areaFadeStops((opts.points || []).map((point) => point[1] as number | null), opacity);
        s.areaStyle = { opacity: 1, color: fadingFill(opts.color, stops, opts.resolveColor) };
      }
    }
  } else if (type === 'bar') {
    s.itemStyle = { opacity };
    // Rounded at their end in the modern layout, unless stacked: only the top of a stack would be
    if (modern && !s.stack && !config.stacked) {
      s.itemStyle.borderRadius = serie.invert
        ? [0, 0, MODERN_BAR_RADIUS, MODERN_BAR_RADIUS]
        : [MODERN_BAR_RADIUS, MODERN_BAR_RADIUS, 0, 0];
    }
  } else {
    s.symbolSize = 8;
    s.itemStyle = { opacity };
  }
  // `z_index`: a series with a higher one is drawn in front of the others, whatever its type (ECharts' default z is 2)
  if (serie.z_index !== undefined) s.z = 2 + serie.z_index;
  // `show.in_tooltip: false`: ECharts' own tooltip leaves it out too
  if (serie.show.in_tooltip === false) s.tooltip = { show: false };

  if (band) {
    s.stack = `band-${opts.id}`;
    // the height of the band goes on its lower edge even when that edge is below 0 (ECharts' default only stacks
    // values of the same sign)
    s.stackStrategy = 'all';
  } else if (config.stacked) {
    s.stack = stackName(serie, type);
  }

  // color_threshold on plain color series: each point gets the color of its threshold
  if (
    (PLAIN_COLOR_TYPES.includes(config.chart_type as string) || serie.type === 'column') &&
    serie.thresholds &&
    serie.thresholds.length > 0
  ) {
    const thresholds = serie.thresholds;
    const defColor = opts.color;
    s.itemStyle = {
      ...(s.itemStyle || {}),
      color: (params: any) => {
        const value = Array.isArray(params.value) ? params.value[1] : params.value;
        // `invert` draws the opposite of the value
        return thresholdStepColor(thresholds, serie.invert ? -value : value, defColor, opts.resolveColor);
      },
    };
  }

  if (opts.brush) {
    s.silent = true;
    s.tooltip = { show: false };
    s.lineStyle && (s.lineStyle.width = Math.min(s.lineStyle.width, 2));
  } else {
    if (serie.show.datalabels && !band) {
      const totals = opts.totals;
      s.label = {
        show: true,
        position: type === 'bar' ? 'inside' : 'top',
        color: computeTextColor(opts.color, opts.haContrast),
        backgroundColor: opts.color,
        padding: [2, 4],
        borderRadius: 2,
        fontSize: 11,
        formatter: (params: any) => {
          const x = Array.isArray(params.value) ? params.value[0] : undefined;
          let value = Array.isArray(params.value) ? params.value[1] : params.value;
          if (serie.show.datalabels === 'total') {
            const total = totals?.get(x);
            return total === undefined ? '' : myFormatNumber(total, hass?.locale, serie.float_precision) || '';
          }
          if (value === null || value === undefined) return '';
          if (serie.invert && value) value = -value;
          const label = valueLabel(value, serie, opts.hasStates, hass);
          return label ?? (myFormatNumber(value, hass?.locale, serie.float_precision) || '');
        },
      };
      s.labelLayout = { hideOverlap: true };
      if (type === 'line') {
        // ECharts only draws the labels of a line on its symbols: they are kept, invisible, except on hover
        s.showSymbol = true;
        s.itemStyle = { ...(s.itemStyle || {}), opacity: 0 };
        s.emphasis = { ...s.emphasis, itemStyle: { opacity: 1 } };
        s.label.opacity = 1;
      }
    }
    if (opts.markPoints && opts.markPoints.length > 0) {
      s.markPoint = {
        silent: true,
        animation: false,
        symbol: 'circle',
        symbolSize: 8,
        data: opts.markPoints,
      };
    }
    statMarkLine(s, opts);
  }

  const result = serie.echarts_config ? mergeEChartsConfig(s, serie.echarts_config) : s;
  withoutOutsideLabels(result, opts.outsideChart);
  if (!band) return [result];
  // The lower edge of the band, under it: drawn like the band's top edge, never in the tooltip
  const lower: any = {
    id: `${opts.id}-low`,
    name: opts.name,
    type: 'line',
    xAxisIndex: opts.xAxisIndex,
    yAxisIndex: result.yAxisIndex,
    stack: s.stack,
    stackStrategy: s.stackStrategy,
    data: edges.map(([x, lo]) => [x, lo]),
    color: opts.color,
    showSymbol: false,
    connectNulls: false,
    smooth: s.smooth,
    smoothMonotone: s.smoothMonotone,
    step: s.step,
    lineStyle: { ...s.lineStyle },
    z: result.z,
    silent: true,
    tooltip: { show: false },
    emphasis: { disabled: true },
  };
  return [lower, result];
}

function buildYAxes(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  data: ChartRenderData,
  minimal: boolean,
  hasColumn: boolean,
  axisLineColor: string,
  splitLineColor: string,
): any[] {
  // The modern layout's grid lines are solid and faint
  const modern = config.layout === 'modern';
  const splitLineType = modern ? 'solid' : 'dashed';
  const labelFormatter = (decimals: number) => (value: number) => axisLabel(value, hass?.locale, decimals);
  // ticks closer than the displayed precision would show the same label several times
  const minInterval = (decimals: number) => Math.pow(10, -decimals);
  // Without `decimals`: those its labels need, none for whole-number data unless its step needs some (yaxis-decimals)
  const autoFormatter = (axis: number) => {
    const values = data.series.flatMap((points, index) => {
      if ((data.seriesYAxisIndex[index] ?? 0) !== axis) return [];
      const bands = data.ranges?.[index] ?? data.candles?.[index];
      return bands ? bands.flatMap((point) => point[1]) : points.map((point) => point[1]);
    });
    const base = wholeNumbers(values) ? 0 : DEFAULT_FLOAT_PRECISION;
    return (value: number) => {
      const ticks = data.yAxisTicks?.(axis);
      return axisLabel(value, hass?.locale, ticks ? tickDecimals(ticks, base) : base);
    };
  };
  /*
    An axis whose series all draw states (RomRider/apexcharts-card#1386) shows them, from the lowest to the highest:
    the states drawn at a tick name it, the other ticks are empty. Unless its echarts_config writes its own labels.
  */
  const axisSeries = (axis: number) => config.series_in_graph.filter((_, index) => (data.seriesYAxisIndex[index] ?? 0) === axis);
  const drawnOf = (serie: { index: number }) => data.drawn?.[serie.index];
  const stateAxis = (axis: number, own: unknown, formatter: (value: number) => string) => {
    if (ownAxisLabels(own)) return { formatter };
    const range = axisStateRange(axisSeries(axis), drawnOf);
    // A number the state_map names shows its name, on an axis of numbers too
    const labels = withStateLabels(formatter, (value) => axisStateLabel(axisSeries(axis), value, drawnOf, hass));
    if (!range) return { formatter: labels };
    return {
      formatter: labels,
      // Every state, also those the chart doesn't show: ECharts gives a function the range of the data
      min: (extent: { min: number }) => Math.min(extent.min, range[0]),
      max: (extent: { max: number }) => Math.max(extent.max, range[1]),
    };
  };
  if (!config.yaxis) {
    const states = stateAxis(0, config.echarts_config?.yAxis, autoFormatter(0));
    return [
      {
        type: 'value',
        gridIndex: 0,
        show: !minimal,
        scale: !hasColumn,
        ...(states.min ? { min: states.min, max: states.max } : {}),
        axisLabel: {
          ...axisLabelStyle(config, data.theme),
          hideOverlap: true,
          formatter: states.formatter,
        },
        axisLine: { show: false },
        splitLine: { show: !minimal, lineStyle: { type: splitLineType, color: splitLineColor } },
      },
    ];
  }
  const sideCount = { left: 0, right: 0 };
  return config.yaxis.map((yaxis, index) => {
    const position = yaxis.opposite ? 'right' : 'left';
    const offset = sideCount[position] * MULTI_YAXIS_OFFSET;
    sideCount[position] += 1;
    const minMax = data.yAxisMinMax?.[index];
    const states = stateAxis(
      index,
      yaxis.echarts_config,
      yaxis.decimals === undefined ? autoFormatter(index) : labelFormatter(yaxis.decimals),
    );
    const axis: any = {
      type: 'value',
      gridIndex: 0,
      position,
      offset,
      // An axis no series uses (e.g. all of them have `in_chart: false`) has nothing to show
      show: minimal ? false : (yaxis.show === undefined ? true : yaxis.show) && data.seriesYAxisIndex.includes(index),
      scale: !hasColumn,
      // null (and not undefined) so that a previous value is cleared when the option is merged
      min: minMax?.min ?? states.min ?? null,
      max: minMax?.max ?? states.max ?? null,
      ...(yaxis.force_nice_scale ? { interval: minMax?.interval ?? null } : {}),
      ...(yaxis.decimals === undefined ? {} : { minInterval: minInterval(yaxis.decimals) }),
      axisLabel: {
        ...axisLabelStyle(config, data.theme),
        hideOverlap: true,
        formatter: states.formatter,
      },
      axisLine: { show: !modern && (config.yaxis?.length || 0) > 1, lineStyle: { color: axisLineColor } },
      splitLine: { show: !minimal && index === 0, lineStyle: { type: splitLineType, color: splitLineColor } },
    };
    if (yaxis.echarts_config) {
      return mergeEChartsConfig(axis, yaxis.echarts_config);
    }
    return axis;
  });
}

function computeStackTotals(config: ChartCardConfig, data: ChartRenderData): (Map<number, number> | undefined)[] {
  if (!config.series_in_graph.some((serie) => serie.show.datalabels === 'total')) {
    return [];
  }
  const stackKey = (serie: ChartCardSeriesConfig) =>
    !config.stacked ? `serie-${serie.index}` : stackName(serie, serie.type === 'column' ? 'bar' : 'line');
  const byStack: Record<string, Map<number, number>> = {};
  config.series_in_graph.forEach((serie, index) => {
    const key = stackKey(serie);
    const map = byStack[key] || (byStack[key] = new Map<number, number>());
    (data.series[index] || []).forEach(([x, y]) => {
      if (y === null) return;
      map.set(x, (map.get(x) || 0) + (serie.invert ? -y : y));
    });
  });
  return config.series_in_graph.map((serie) => byStack[stackKey(serie)]);
}

/**
 * Each type of series stacks on its own: columns (by `stack_group`) with columns, areas with areas, lines with lines. Each
 * compared period too, with a group of its own (see compareSeries): not on top of the current one
 */
export function stackName(serie: ChartCardSeriesConfig, type: string): string {
  if (type === 'bar') return `bar-${serie.stack_group || ''}`;
  const name = serie.type === 'area' ? 'area' : type;
  return serie.compare_of === undefined ? name : `${name}-${serie.stack_group || ''}`;
}

function strokeDash(dash: number | number[] | undefined): string | number[] {
  if (dash === undefined) return 'solid';
  if (Array.isArray(dash)) return dash.length && dash.some((d) => d > 0) ? dash : 'solid';
  return dash > 0 ? [dash, dash] : 'solid';
}

/* ------------------------------------------------------------------------- */
/* color_threshold                                                           */
/* ------------------------------------------------------------------------- */

function buildColorThresholdVisualMap(
  config: ChartCardConfig,
  serie: ChartCardSeriesConfig,
  defColor: string,
  minMax: MinMax | undefined,
  resolveColor?: (color: string) => string,
): any | undefined {
  if (
    PLAIN_COLOR_TYPES.includes(config.chart_type as string) ||
    serie.type === 'column' ||
    // a candle is drawn in the up or the down color
    serie.type === 'candlestick' ||
    !serie.thresholds ||
    serie.thresholds.length === 0 ||
    minMax?.min === undefined ||
    minMax?.max === undefined ||
    minMax.min === null ||
    minMax.max === null
  ) {
    return undefined;
  }
  const opacity = serie.opacity !== undefined ? serie.opacity : defaultOpacity(serie.type);
  // data is inverted, but thresholds are expressed on the original value
  const lo = serie.invert ? -minMax.max : minMax.min;
  const hi = serie.invert ? -minMax.min : minMax.max;
  const thresholds = serie.thresholds;
  const colorAt = (displayed: number) =>
    thresholdGradientColor(thresholds, serie.invert ? -displayed : displayed, defColor, opacity, resolveColor);
  if (hi <= lo) {
    // One value, one color. ECharts makes the gradient of a line from the finite ends of the pieces: without any, it throws.
    // `outOfRange` colors the rest: an area below its line, or a stacked line, drawn away from its own value.
    const color = colorAt(lo);
    return {
      type: 'piecewise',
      show: false,
      dimension: 1,
      pieces: [{ min: lo, max: lo, color }],
      outOfRange: { color },
    };
  }
  const colors: string[] = [];
  for (let i = 0; i < COLOR_THRESHOLD_SAMPLES; i++) {
    colors.push(colorAt(lo + ((hi - lo) * i) / (COLOR_THRESHOLD_SAMPLES - 1)));
  }
  return {
    type: 'continuous',
    show: false,
    dimension: 1,
    min: lo,
    max: hi,
    inRange: { color: colors },
    outOfRange: { color: colors[colors.length - 1] },
  };
}

/**
 * The lowest and highest values of a band, as the config gives them (not inverted), for its `color_threshold`. A band
 * is stacked on its lower edge, so its own values are heights. But ECharts lays the colors of a line's visualMap out
 * along the y axis, by the value at each height of it, so the band and its edges are still colored by their values.
 */
export function bandMinMax(range: RangePoint[] | undefined, invert = false): MinMax {
  let min = Infinity;
  let max = -Infinity;
  for (const [, edges] of range ?? []) {
    for (const drawn of edges) {
      if (drawn === null) continue;
      // `invert` negated each edge (see `invertRange()`)
      const value = invert ? -drawn : drawn;
      if (value < min) min = value;
      if (value > max) max = value;
    }
  }
  return min <= max ? { min, max } : {};
}

/** Color (with opacity) of a value, interpolated between the 2 surrounding thresholds */
export function thresholdGradientColor(
  thresholds: ColorThreshold[],
  value: number,
  defColor: string,
  defaultOpacity: number,
  resolveColor: (color: string) => string = computeColor,
): string {
  const color = (thres: ColorThreshold) => new TinyColor(resolveColor(thres.color || defColor));
  const opacity = (thres: ColorThreshold) => (thres.opacity === undefined ? defaultOpacity : thres.opacity);
  const index = thresholds.findIndex((thres) => thres.value > value);
  let result: TinyColor;
  let op: number;
  if (index < 0) {
    result = color(thresholds[thresholds.length - 1]);
    op = opacity(thresholds[thresholds.length - 1]);
  } else if (index === 0) {
    result = color(thresholds[0]);
    op = opacity(thresholds[0]);
  } else {
    const prev = thresholds[index - 1];
    const next = thresholds[index];
    const factor = (value - prev.value) / (next.value - prev.value);
    result = color(prev).mix(color(next), factor * 100);
    op = opacity(prev) + (opacity(next) - opacity(prev)) * factor;
  }
  return result.setAlpha(op).toRgbString();
}

/**
 * Color of the threshold that applies to the value: the highest one lower than or equal to it (a threshold applies
 * from its value upward). Below the first threshold, the color of the first one.
 */
export function thresholdStepColor(
  thresholds: ColorThreshold[],
  value: number,
  defColor: string,
  resolveColor: (color: string) => string = computeColor,
): string {
  const index = Math.max(findThresholdIndex(thresholds, value), 0);
  return resolveColor(thresholds[index].color || defColor);
}

/* ------------------------------------------------------------------------- */
/* Pie / Donut                                                               */
/* ------------------------------------------------------------------------- */

function buildPieOption(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  graphs: (GraphEntry | undefined)[] | undefined,
  data: ChartRenderData,
): any {
  const names = getSeriesNames(config, hass);
  const option = baseOption(data, false);
  option.legend = hiddenLegend(names, data.theme);
  option.series = [
    {
      id: 'pie',
      type: 'pie',
      radius: config.chart_type === 'donut' ? ['48%', '85%'] : '85%',
      center: ['50%', '50%'],
      itemStyle: { borderColor: data.theme.background, borderWidth: 2 },
      // Hovering a slice, or its series in the header or the legend, fades the other slices (see _highlightSeries)
      emphasis: { focus: 'self' },
      labelLine: { show: false },
      label: {
        show: true,
        position: 'inside',
        color: '#fff',
        textBorderColor: 'rgba(0, 0, 0, 0.45)',
        textBorderWidth: 2,
        fontSize: 12,
        formatter: (params: any) => {
          const serie = config.series_in_graph[params.dataIndex];
          if (!serie || serie.show.datalabels === false) return '';
          if (serie.show.datalabels === 'percent') {
            return `${myFormatNumber(params.percent, hass?.locale, serie.float_precision)}%`;
          }
          return myFormatNumber(graphs?.[serie.index]?.lastState, hass?.locale, serie.float_precision) || '';
        },
      },
      data: config.series_in_graph.map((serie, index) => {
        const item = {
          name: names[index],
          value: data.values[index],
          itemStyle: {
            color: plainColor(serie, data.colors[index], data.values[index], data.resolveColor),
          },
        };
        // a pie is a single ECharts series: the options of a serie apply to its item
        return serie.echarts_config ? mergeEChartsConfig(item, serie.echarts_config) : item;
      }),
    },
  ];
  option.tooltip = {
    ...tooltipBase(data),
    trigger: 'item',
    formatter: (params: any) => {
      const serie = config.series_in_graph[params.dataIndex];
      if (!serie) return '';
      return tooltipRow(
        data.colors[params.dataIndex],
        names[params.dataIndex],
        formatSerieValue(config, hass, serie, params.dataIndex, params.value),
      );
    },
  };
  return option;
}

/* ------------------------------------------------------------------------- */
/* RadialBar                                                                 */
/* ------------------------------------------------------------------------- */

function buildRadialBarOption(config: ChartCardConfig, hass: HomeAssistant | undefined, data: ChartRenderData): any {
  const names = getSeriesNames(config, hass);
  const option = baseOption(data, false);
  const count = config.series_in_graph.length;
  const center = ['50%', '50%'];
  // category 0 is the innermost ring, series 0 is drawn as the outermost one
  const categories = names.map((_, index) => names[count - 1 - index]);
  const ringIndex = (index: number) => count - 1 - index;
  option.legend = hiddenLegend(names, data.theme);
  option.polar = { radius: ['28%', '80%'], center };
  option.angleAxis = { type: 'value', min: 0, max: 100, startAngle: 90, clockwise: true, show: false };
  option.radiusAxis = { type: 'category', data: categories, show: false };
  option.series = [
    {
      id: 'track',
      name: 'track',
      type: 'bar',
      coordinateSystem: 'polar',
      data: categories.map(() => 100),
      roundCap: true,
      barGap: '-100%',
      barCategoryGap: '30%',
      silent: true,
      animation: false,
      z: 1,
      tooltip: { show: false },
      itemStyle: { color: 'rgba(128, 128, 128, 0.2)' },
    },
    ...config.series_in_graph.map((serie, index) => {
      const value = data.values[index];
      const s: any = {
        id: `main-${index}`,
        name: names[index],
        type: 'bar',
        coordinateSystem: 'polar',
        roundCap: true,
        barGap: '-100%',
        barCategoryGap: '30%',
        z: 2,
        color: data.colors[index],
        data: categories.map((_, cat) =>
          cat === ringIndex(index)
            ? {
                value: Math.max(0, Math.min(100, value || 0)),
                // The thresholds are values of the series, not percentages of its min..max
                itemStyle: {
                  color: plainColor(
                    serie,
                    data.colors[index],
                    getValueFromPercent(value, serie.min, serie.max),
                    data.resolveColor,
                  ),
                },
              }
            : '-',
        ),
      };
      return serie.echarts_config ? mergeEChartsConfig(s, serie.echarts_config) : s;
    }),
  ];
  if (count === 1) {
    const serie = config.series_in_graph[0];
    // An empty gauge is the simplest way to display a label centered on the polar
    option.series.push({
      id: 'center-label',
      type: 'gauge',
      center,
      radius: '0%',
      silent: true,
      animation: false,
      pointer: { show: false },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      title: { show: false },
      detail: {
        offsetCenter: [0, 0],
        fontSize: 22,
        fontWeight: 'bold',
        color: data.theme.text,
        formatter: () => `${myFormatNumber(data.values[0], hass?.locale, serie.float_precision)}%`,
      },
      data: [{ value: data.values[0] }],
    });
  }
  option.tooltip = {
    ...tooltipBase(data),
    trigger: 'item',
    formatter: (params: any) => {
      if (typeof params.seriesId !== 'string' || !params.seriesId.startsWith('main-')) return '';
      const index = Number(params.seriesId.slice(5));
      const serie = config.series_in_graph[index];
      if (!serie) return '';
      return tooltipRow(
        data.colors[index],
        names[index],
        formatSerieValue(config, hass, serie, index, data.values[index], '%'),
      );
    },
  };
  return option;
}

function plainColor(
  serie: ChartCardSeriesConfig,
  color: string,
  value: number,
  resolveColor?: (color: string) => string,
): string {
  if (serie.thresholds && serie.thresholds.length > 0) {
    return thresholdStepColor(serie.thresholds, value, color, resolveColor);
  }
  return color;
}

/* ------------------------------------------------------------------------- */
/* Formatters                                                                */
/* ------------------------------------------------------------------------- */

function getTimeAxisLabelFormatter(lang: string, hours12: boolean): (value: number) => string {
  const hourCycle: any = hours12 ? { hour12: true, hour: 'numeric' } : { hourCycle: 'h23', hour: '2-digit' };
  const fYear = new Intl.DateTimeFormat(lang, { year: 'numeric' });
  const fMonth = new Intl.DateTimeFormat(lang, { month: 'short', year: '2-digit' });
  const fDay = new Intl.DateTimeFormat(lang, { day: '2-digit', month: 'short' });
  const fMinute = new Intl.DateTimeFormat(lang, { ...hourCycle, minute: '2-digit' });
  const fSecond = new Intl.DateTimeFormat(lang, { ...hourCycle, minute: '2-digit', second: '2-digit' });
  return (value: number) => {
    const date = new Date(value);
    if (date.getHours() === 0 && date.getMinutes() === 0 && date.getSeconds() === 0 && date.getMilliseconds() === 0) {
      if (date.getDate() === 1) {
        return date.getMonth() === 0 ? fYear.format(date) : fMonth.format(date);
      }
      return fDay.format(date);
    }
    if (date.getSeconds() !== 0 || date.getMilliseconds() !== 0) {
      return fSecond.format(date);
    }
    return fMinute.format(date);
  };
}

let measureContext: CanvasRenderingContext2D | null | undefined;

/* Width (in px) of the widest label the time axis is likely to display */
function timeLabelWidth(formatter: (value: number) => string, fontFamily: string, span: number): number {
  if (measureContext === undefined) {
    measureContext = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
  }
  if (!measureContext) return 0;
  measureContext.font = `12px ${fontFamily}`;
  const samples = [
    new Date(2000, 11, 28, 22, 58).getTime(),
    new Date(2000, 11, 28).getTime(),
    new Date(2000, 10, 1).getTime(),
  ];
  // labels with seconds only appear on short spans
  if (span <= 15 * 60 * 1000) samples.push(new Date(2000, 11, 28, 22, 58, 58).getTime());
  const context = measureContext;
  return Math.max(...samples.map((sample) => context.measureText(formatter(sample)).width));
}

/** The formatters of the date of the tooltip, by language and options: the chart options are built at each update */
const tooltipDateFormatters = new Map<string, Intl.DateTimeFormat>();

// `withDay`: the date shows too, when the chart covers more than one day
function getXTooltipFormatter(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  withDay = false,
): (value: number) => string {
  const lang = getLang(config, hass);
  const context = {
    format: config.tooltip_date_format,
    hours12: is12Hour(config, hass),
    timeOnly: !withDay && (parse(config.graph_span) || 0) < HOUR_24 && !config.span?.offset,
  };
  const options = tooltipDateFormatOptions(context);
  // The key holds the time zone of the browser, which can change: a formatter keeps the one it was created with. It
  // holds `timeOnly` too: the fallback below depends on it. Building it costs about 20µs per update, which is less than
  // `keepsAComponent()`
  const key = JSON.stringify([lang, options, context.timeOnly, new Intl.DateTimeFormat().resolvedOptions().timeZone]);
  let format = tooltipDateFormatters.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(lang, options);
    // none of the options of `tooltip_date_format` is supported by the browser: the default format, with its 12h/24h
    if (!keepsAComponent(options, format)) {
      const hours = { hour12: context.format?.hour12, hourCycle: context.format?.hourCycle };
      format = new Intl.DateTimeFormat(lang, tooltipDateFormatOptions({ ...context, format: hours }));
    }
    // a few formats in a dashboard, but the configuration can be edited many times
    if (tooltipDateFormatters.size >= 50) tooltipDateFormatters.clear();
    tooltipDateFormatters.set(key, format);
  }
  const formatter = format;
  return (value: number) => formatter.format(value);
}

/* ------------------------------------------------------------------------- */
/* Timeline                                                                  */
/* ------------------------------------------------------------------------- */

// Share of the height of a row taken by its bars, unless `echarts_config` has a `barWidth`
const TIMELINE_BAR_HEIGHT = 0.7;
// The size of the text of the bars: with a `barWidth`, thinner bars have none
const TIMELINE_LABEL_SIZE = 12;
// A bar narrower than this has no room for its label
const TIMELINE_MIN_LABEL_WIDTH = 16;

// The thickness of the bars of a row, from a `barWidth` as ECharts takes it for its own bars: a number of px, or a
// percentage of the row. At most the row, so that the bars don't cover those of the next one
function timelineBarHeight(row: number, barWidth: unknown): number {
  const size = parseFloat(String(barWidth));
  if (!(size > 0)) return row * TIMELINE_BAR_HEIGHT;
  return Math.min(row, String(barWidth).trim().endsWith('%') ? (row * size) / 100 : size);
}

/*
  chart_type: timeline: one row per series, drawn against a category axis, and one bar per state, drawn by a custom
  series. The rows are in the order of the series, from the top.
*/
function buildTimelineOption(config: ChartCardConfig, hass: HomeAssistant | undefined, data: ChartRenderData): any {
  const minimal = config.layout === 'minimal';
  const theme = data.theme;
  const rows = data.timeline || [];
  const names = getSeriesNames(config, hass);
  // a row per series in the chart, even before its states are known
  const rowNames = names.length ? names : rows.map((row) => row.name);
  const lang = getLang(config, hass);
  const hours12 = is12Hour(config, hass);
  const timeFormatter = getTimeAxisLabelFormatter(lang, hours12);
  const xFormatter = getXTooltipFormatter(config, hass);
  const axisLineColor = alpha(theme.text, 0.3);
  const splitLineColor = alpha(theme.text, 0.12);
  const halfLabel = Math.ceil(timeLabelWidth(timeFormatter, theme.fontFamily, parse(config.graph_span) || 0) / 2);

  const bars: (TimelinePoint & { row: number })[] = rows.flatMap((row, index) =>
    row.data.map((point) => ({ ...point, row: index })),
  );

  const option = baseOption(data, true);
  option.grid = [
    {
      left: minimal ? 0 : GRID_LEFT,
      right: minimal ? 0 : Math.max(GRID_RIGHT, halfLabel),
      top: minimal ? 0 : 8,
      bottom: minimal ? 0 : 4,
      outerBoundsMode: 'same',
      outerBoundsContain: 'all',
    },
  ];
  option.xAxis = [
    {
      type: 'time',
      gridIndex: 0,
      min: data.xMin,
      max: data.xMax,
      axisLabel: { show: !minimal, color: theme.text, hideOverlap: true, formatter: timeFormatter },
      axisLine: { show: !minimal, lineStyle: { color: axisLineColor } },
      axisTick: { show: !minimal, lineStyle: { color: axisLineColor } },
      splitLine: { show: !minimal, lineStyle: { type: 'dashed', color: splitLineColor } },
    },
  ];
  option.yAxis = [
    {
      type: 'category',
      gridIndex: 0,
      inverse: true,
      show: !minimal,
      data: rowNames,
      axisLabel: { color: theme.text, formatter: (name: string) => name.replace(/\u200b/g, '') },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: false },
    },
  ];
  const series: any[] = [
    {
      id: 'timeline',
      name: 'timeline',
      type: 'custom',
      xAxisIndex: 0,
      yAxisIndex: 0,
      // the bars are cut at the edges of the chart in renderItem
      clip: false,
      encode: { x: [1, 2], y: 0 },
      data: bars.map((bar) => [bar.row, bar.y[0], bar.y[1]]),
      renderItem: (params: any, api: any) => {
        const bar = bars[params.dataIndex];
        if (!bar) return null;
        const start = api.coord([bar.y[0], bar.row]);
        const end = api.coord([bar.y[1], bar.row]);
        // ECharts ignores it on a custom series: read from the option once `echarts_config` is merged into it
        const { barWidth } = series[0];
        const height = timelineBarHeight(api.size([0, 1])[1], barWidth);
        const area = params.coordSys;
        const x1 = Math.max(start[0], area.x);
        const x2 = Math.min(end[0], area.x + area.width);
        if (x2 <= x1) return null;
        const width = x2 - x1;
        // show.datalabels: the state written on its bars, when it fits. The rows are the series in the chart.
        const label =
          !!config.series_in_graph[bar.row]?.show.datalabels &&
          width >= TIMELINE_MIN_LABEL_WIDTH &&
          (barWidth === undefined || height >= TIMELINE_LABEL_SIZE);
        return {
          type: 'rect',
          shape: { x: x1, y: start[1] - height / 2, width, height },
          style: { fill: bar.fillColor },
          textContent: label
            ? {
                style: {
                  text: bar.label,
                  fill: bar.textColor,
                  fontFamily: theme.fontFamily,
                  fontSize: TIMELINE_LABEL_SIZE,
                  width: width - 6,
                  overflow: 'truncate',
                  ellipsis: '…',
                },
              }
            : undefined,
          textConfig: label ? { position: 'inside' } : undefined,
        };
      },
    },
  ];
  if (data.now) series.push(nowSeries(config, data.now, data.theme.background));
  option.series = series;
  option.tooltip = {
    ...tooltipBase(data),
    trigger: 'item',
    formatter: (params: any) => {
      const bar = params?.seriesId === 'timeline' ? bars[params.dataIndex] : undefined;
      if (!bar) return '';
      const [start, end] = bar.y;
      const duration = prettyPrintTime(Math.round((end - start) / 1000), 'second');
      return (
        `<div style="font-weight:500;margin-bottom:4px;">${escapeHtml(bar.x.replace(/\u200b/g, ''))}</div>` +
        `<div style="display:flex;align-items:center;gap:6px;line-height:1.6;">` +
        `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background-color:${bar.fillColor};"></span>` +
        `<strong>${escapeHtml(bar.label)}</strong></div>` +
        `<div>${escapeHtml(xFormatter(start))} – ${escapeHtml(xFormatter(end))} (${escapeHtml(duration)})</div>`
      );
    },
  };
  return option;
}

/** Default height of a timeline chart, in px: a row per series in the chart, and room for the time axis */
export function timelineHeight(config: Pick<ChartCardConfig, 'series_in_graph'>): number {
  return Math.max(config.series_in_graph.length, 1) * TIMELINE_ROW_HEIGHT + TIMELINE_AXIS_HEIGHT;
}

/* ------------------------------------------------------------------------- */
/* Heatmap                                                                   */
/* ------------------------------------------------------------------------- */

// The space left between two cells, in px, when they are wide enough to keep one
const HEATMAP_GAP = 1;
// Narrower cells touch, square: their gaps and corners would be most of them, a texture of stripes
const HEATMAP_MIN_SPACED = 8;
// The corners of a cell in the modern layout
const HEATMAP_RADIUS = 2;
// The size of the values written in the cells (`show.datalabels`), and the smallest cell they fit in
const HEATMAP_LABEL_SIZE = 11;
const HEATMAP_MIN_LABEL_WIDTH = 24;

// A cell as the chart draws it: where it is (a row, or a day and a time of the day), its colors and its text
interface DrawnCell extends HeatmapCell {
  row: number;
  day?: number;
  slot?: number;
  color: string;
  textColor: string;
  label: string;
}

/*
  chart_type: heatmap. A cell per group_by bucket of a series, colored by its value: from its series' color, faint at
  the lowest value, to the full color at the highest, or along its color_threshold. The cells are drawn by a custom
  series per series of the chart, so that the legend and the header can hide or show them.
  - `heatmap.rows: series` (the default): a row per series, time across, like a timeline
  - `heatmap.rows: hours`: one series, a column per day, a row per bucket of the day (its group_by duration)
*/
function buildHeatmapOption(config: ChartCardConfig, hass: HomeAssistant | undefined, data: ChartRenderData): any {
  const hours = heatmapRows(config) === 'hours';
  const minimal = config.layout === 'minimal';
  const theme = data.theme;
  const names = getSeriesNames(config, hass);
  const series = config.series_in_graph;
  const lang = getLang(config, hass);
  const hours12 = is12Hour(config, hass);
  const resolve = data.resolveColor ?? ((color: string) => color);
  const axisLineColor = alpha(theme.text, 0.3);
  const labelStyle = axisLabelStyle(config, theme);
  const { min, max } = heatmapWindow(data);

  // the buckets each series has a value in, cut to the chart
  const days = hours ? heatmapDays(min, max) : [];
  const cells: (HeatmapCell & { day?: number; slot?: number })[][] = series.map((serie, index) => {
    const points = data.series[index] ?? [];
    const bucket = parseDuration(serie.group_by.duration, `series[${serie.index}].group_by.duration`);
    return hours ? hourCells(points, bucket.ms, days) : seriesCells(points, bucket, min, max);
  });
  const scales = heatmapScales(series, cells);
  const drawn: DrawnCell[][] = cells.map((row, index) => {
    const serie = series[index];
    const base = resolve(data.colors[index] || theme.text);
    return row.map((cell) => {
      const color = serie.thresholds?.length
        ? thresholdGradientColor(serie.thresholds, cell.value, base, 1, data.resolveColor)
        : alpha(base, HEATMAP_MIN_OPACITY + (1 - HEATMAP_MIN_OPACITY) * scalePosition(cell.value, scales[index]));
      // the text is written on the color as it shows, over the card's background
      const fill = new TinyColor(color);
      const shown = new TinyColor(theme.background).mix(fill.clone().setAlpha(1), fill.getAlpha() * 100);
      return {
        ...cell,
        row: index,
        color,
        textColor: computeTextColor(shown.toRgbString(), config.ha_label_contrast),
        label:
          valueLabel(cell.value, serie, data.hasStates?.[serie.index], hass) ??
          myFormatNumber(cell.value, hass?.locale, serie.float_precision) ??
          '',
      };
    });
  });

  const option = baseOption(data, true);
  option.legend = hiddenLegend(names, theme);
  option.grid = [
    {
      left: minimal ? 0 : GRID_LEFT,
      right: minimal ? 0 : GRID_RIGHT,
      top: minimal ? 0 : 8,
      bottom: minimal ? 0 : 4,
      outerBoundsMode: 'same',
      outerBoundsContain: 'all',
    },
  ];
  const plainAxis = {
    axisLine: { show: !minimal, lineStyle: { color: axisLineColor } },
    axisTick: { show: false },
    splitLine: { show: false },
  };
  const timeFormat = new Intl.DateTimeFormat(
    lang,
    hours12 ? { hour: 'numeric', minute: '2-digit', hour12: true } : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
  );
  let timeText: (cell: DrawnCell) => string;
  if (hours) {
    const slotMs = parseDuration(series[0]?.group_by.duration ?? '1h', 'group_by.duration').ms;
    const slots = Math.round(HOUR_24 / slotMs);
    // the times of the day on the clock, not the hours since midnight: the same on the days of a change of time
    const slotTime = (slot: number) => timeFormat.format(new Date(2000, 0, 1, 0, 0, 0, slot * slotMs));
    // the days of a week by their names, longer spans by their dates
    const dayAxis = new Intl.DateTimeFormat(
      lang,
      days.length > 7 ? { day: 'numeric', month: 'short' } : { weekday: 'short' },
    );
    const dayTooltip = new Intl.DateTimeFormat(lang, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    option.xAxis = [
      {
        type: 'category',
        gridIndex: 0,
        data: days.map((day) => dayAxis.format(day)),
        axisLabel: { show: !minimal, ...labelStyle, hideOverlap: true },
        ...plainAxis,
      },
    ];
    option.yAxis = [
      {
        type: 'category',
        gridIndex: 0,
        inverse: true,
        show: !minimal,
        data: Array.from({ length: slots }, (_, slot) => slotTime(slot)),
        axisLabel: { ...labelStyle, hideOverlap: true },
        ...plainAxis,
        axisLine: { show: false },
      },
    ];
    timeText = (cell) =>
      `${dayTooltip.format(days[cell.day ?? 0])}, ${slotTime(cell.slot ?? 0)} – ${slotTime((cell.slot ?? 0) + 1)}`;
  } else {
    const timeFormatter = getTimeAxisLabelFormatter(lang, hours12);
    // A bucket starts on a minute: without seconds, unless `tooltip_date_format` says otherwise
    const minutes = new Intl.DateTimeFormat(lang, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: hours12 ? 'numeric' : '2-digit',
      minute: '2-digit',
      ...(hours12 ? { hour12: true } : { hourCycle: 'h23' }),
    });
    const xFormatter = config.tooltip_date_format
      ? getXTooltipFormatter(config, hass)
      : (value: number) => minutes.format(value);
    const halfLabel = Math.ceil(timeLabelWidth(timeFormatter, theme.fontFamily, parse(config.graph_span) || 0) / 2);
    option.grid[0].right = minimal ? 0 : Math.max(GRID_RIGHT, halfLabel);
    option.xAxis = [
      {
        type: 'time',
        gridIndex: 0,
        min,
        max,
        axisLabel: { show: !minimal, ...labelStyle, hideOverlap: true, formatter: timeFormatter },
        ...plainAxis,
        axisTick: { show: !minimal, lineStyle: { color: axisLineColor } },
      },
    ];
    option.yAxis = [
      {
        type: 'category',
        gridIndex: 0,
        inverse: true,
        show: !minimal,
        data: names,
        axisLabel: { ...labelStyle, formatter: (name: string) => name.replace(/\u200b/g, '') },
        ...plainAxis,
        axisLine: { show: false },
      },
    ];
    // the day once when the cell ends on the day it starts (or at its midnight)
    const sameDay = (start: number, end: number) => new Date(start).toDateString() === new Date(end - 1).toDateString();
    timeText = (cell) =>
      `${xFormatter(cell.start)} – ${sameDay(cell.start, cell.end) ? timeFormat.format(cell.end) : xFormatter(cell.end)}`;
  }

  option.series = series.map((serie, index) => {
    const row = drawn[index];
    const s: any = {
      id: `main-${index}`,
      name: names[index],
      type: 'custom',
      xAxisIndex: 0,
      yAxisIndex: 0,
      // the cells are cut at the edges of the chart in renderItem
      clip: false,
      encode: hours ? { x: 0, y: 1 } : { x: [0, 1], y: 2 },
      data: row.map((cell) => (hours ? [cell.day, cell.slot, cell.value] : [cell.start, cell.end, index, cell.value])),
      renderItem: (params: any, api: any) => {
        const cell = row[params.dataIndex];
        if (!cell) return null;
        let [x1, x2, y1, y2] = [0, 0, 0, 0];
        if (hours) {
          const [x, y] = api.coord([cell.day, cell.slot]);
          const [width, height] = api.size([1, 1]);
          [x1, x2, y1, y2] = [x - width / 2, x + width / 2, y - height / 2, y + height / 2];
        } else {
          const [start, y] = api.coord([cell.start, index]);
          const [end] = api.coord([cell.end, index]);
          const height = api.size([0, 1])[1];
          [x1, x2, y1, y2] = [start, end, y - height / 2, y + height / 2];
        }
        const area = params.coordSys;
        // on whole pixels: cells that touch share their edge, with no seam where their antialiased edges meet
        [x1, x2, y1, y2] = [Math.max(x1, area.x), Math.min(x2, area.x + area.width), y1, y2].map(Math.round);
        if (x2 <= x1) return null;
        // a gap between the cells, unless they are too thin to keep one
        const gapX = x2 - x1 >= HEATMAP_MIN_SPACED ? HEATMAP_GAP / 2 : 0;
        const gapY = y2 - y1 >= HEATMAP_MIN_SPACED ? HEATMAP_GAP / 2 : 0;
        const width = x2 - x1 - 2 * gapX;
        const height = y2 - y1 - 2 * gapY;
        // show.datalabels: the value written in its cell, when it fits
        const label = !!serie.show.datalabels && width >= HEATMAP_MIN_LABEL_WIDTH && height >= HEATMAP_LABEL_SIZE + 2;
        return {
          type: 'rect',
          shape: {
            x: x1 + gapX,
            y: y1 + gapY,
            width,
            height,
            r: config.layout === 'modern' && gapX && gapY ? HEATMAP_RADIUS : 0,
          },
          style: { fill: cell.color },
          textContent: label
            ? {
                style: {
                  text: cell.label,
                  fill: cell.textColor,
                  fontFamily: theme.fontFamily,
                  fontSize: HEATMAP_LABEL_SIZE,
                  width: width - 4,
                  overflow: 'truncate',
                  ellipsis: '…',
                },
              }
            : undefined,
          textConfig: label ? { position: 'inside' } : undefined,
        };
      },
    };
    return serie.echarts_config ? mergeEChartsConfig(s, serie.echarts_config) : s;
  });
  if (data.now && !hours) option.series.push(nowSeries(config, data.now, theme.background));
  option.tooltip = {
    ...tooltipBase(data),
    trigger: 'item',
    formatter: (params: any) => {
      const index = Number(/^main-(\d+)$/.exec(String(params?.seriesId))?.[1]);
      const serie = series[index];
      const cell = drawn[index]?.[params.dataIndex];
      if (!serie || !cell) return '';
      const value =
        valueLabel(cell.value, serie, data.hasStates?.[serie.index], hass) ??
        formatSerieValue(config, hass, serie, index, cell.value);
      return (
        `<div style="font-weight:500;margin-bottom:4px;">${escapeHtml(timeText(cell))}</div>` +
        tooltipRow(cell.color, names[index], value)
      );
    },
  };
  return option;
}

// The time the heatmap covers: the chart's x-axis, or else its points
function heatmapWindow(data: ChartRenderData): { min: number; max: number } {
  const times = data.series.flatMap((points) => (points.length ? [points[0][0], points[points.length - 1][0]] : []));
  return {
    min: data.xMin ?? (times.length ? Math.min(...times) : 0),
    max: data.xMax ?? (times.length ? Math.max(...times) : 0),
  };
}

/* ------------------------------------------------------------------------- */
/* Helpers                                                                   */
/* ------------------------------------------------------------------------- */

/** Position of the point of the (sorted) data closest to `x`, -1 without points */
function nearestIndex(points: [number, unknown][], x: number): number {
  if (!points.length) return -1;
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] < x) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 && Math.abs(points[lo - 1][0] - x) <= Math.abs(points[lo][0] - x) ? lo - 1 : lo;
}

/**
 * How far from its point a column or a candle is listed in the tooltip: half the smallest spacing of its series'
 * points, so not across a hole in its data, where nothing is drawn. A line, an area or a band is drawn across, so it
 * is listed at any distance
 */
export function tooltipReach(type: ChartCardSeriesConfig['type'], points: [number, unknown][]): number {
  if (type !== 'column' && type !== 'candlestick') return Infinity;
  let spacing = Infinity;
  for (let k = 1; k < points.length; k++) spacing = Math.min(spacing, points[k][0] - points[k - 1][0]);
  return spacing / 2;
}

/**
 * The point of each visible series of the chart the tooltip shows at `time`: its nearest, when it has a value and, for
 * a column or a candle, when `time` is in its slot (see tooltipReach). `index` is the series in
 * `config.series_in_graph`, `j` the position of the `point` in its data (`data.series`, `data.ranges` or `data.candles`),
 * as given to ECharts. The series with `show.in_tooltip: false` too. Not the points outside the chart (`xMin` to `xMax`)
 */
export function hoveredPoints(
  config: ChartCardConfig,
  data: ChartRenderData,
  names: string[],
  time: number,
): { index: number; j: number; point: [number, unknown] }[] {
  return config.series_in_graph.flatMap((serie, index) => {
    if (data.isVisible && !data.isVisible(names[index])) return [];
    const points: [number, unknown][] =
      (serie.type === 'rangeArea'
        ? data.ranges?.[index]
        : serie.type === 'candlestick'
          ? data.candles?.[index]
          : data.series[index]) ?? [];
    // Not a point outside the chart, which only draws the line in or out of it: the nearest inside
    const { xMin = -Infinity, xMax = Infinity } = data;
    const first = points.findIndex(([x]) => x >= xMin);
    const after = points.findIndex(([x]) => x > xMax);
    const k = first === -1 ? -1 : nearestIndex(points.slice(first, after === -1 ? points.length : after), time);
    const j = k < 0 ? -1 : k + first;
    if (j < 0 || Math.abs(points[j][0] - time) > tooltipReach(serie.type, points)) return [];
    const value = points[j][1];
    const empty = Array.isArray(value) ? value.some((v) => v === null) : value === null || value === undefined;
    return empty && (bandValue(points[j]) ?? null) === null ? [] : [{ index, j, point: points[j] }];
  });
}

// The value of its series a band carries where it is only drawn while that series is on (see band-edges.ts)
function bandValue(point: unknown): number | null | undefined {
  return Array.isArray(point) && Array.isArray(point[1]) && point.length > 2 ? (point[2] as number | null) : undefined;
}

// A data_generator point given as an object, `{ x, y, fillColor }` (ApexCharts' format): its own color, for a column or
// a marker. Any other point is left as it is
function styledPoint(point: any): any {
  const options = Array.isArray(point) ? pointObjectOptions(point) : undefined;
  if (!options) return point;
  const itemStyle: Record<string, unknown> = {};
  if (typeof options.fillColor === 'string') itemStyle.color = options.fillColor;
  if (typeof options.strokeColor === 'string') itemStyle.borderColor = options.strokeColor;
  return { value: [point[0], point[1]], ...(Object.keys(itemStyle).length ? { itemStyle } : {}) };
}

// The labels of the axes: smaller and muted in the modern layout
function axisLabelStyle(config: ChartCardConfig, theme: ChartTheme): { color: string; fontSize?: number } {
  return config.layout === 'modern'
    ? { color: alpha(theme.text, MODERN_LABEL_OPACITY), fontSize: MODERN_LABEL_FONT_SIZE }
    : { color: theme.text };
}

// A vertical gradient from `color` at `opacity` at the top of the area to transparent at its bottom
function fadingFill(
  color: string,
  stops: { offset: number; opacity: number }[],
  resolveColor?: (color: string) => string,
): any {
  const base = resolveColor ? resolveColor(color) : color;
  const fill = {
    type: 'linear',
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: stops.map(({ offset, opacity }) => ({ offset, color: alpha(base, opacity) })),
  };
  FADES.add(fill);
  return fill;
}

function alpha(color: string, value: number): string {
  return new TinyColor(color).setAlpha(value).toRgbString();
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* Only object literals: class instances (eg. `new echarts.graphic.LinearGradient()`) are kept as they are */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function cloneConfig(value: any): any {
  if (Array.isArray(value)) return value.map(cloneConfig);
  if (isPlainObject(value)) {
    const result: Record<string, unknown> = {};
    Object.keys(value).forEach((key) => (result[key] = cloneConfig(value[key])));
    return result;
  }
  return value;
}

/**
 * Merges a user provided ECharts configuration into a generated option.
 * - objects are merged recursively
 * - arrays are merged item by item (null items are skipped)
 * - an object merged into an array is merged into every item of the array
 *   (eg. `yAxis: { ... }` applies to every Y axis)
 * The source is never mutated.
 */
export function mergeEChartsConfig(target: any, source: any): any {
  if (Array.isArray(source)) {
    if (Array.isArray(target)) {
      source.forEach((item, index) => {
        if (item === null || item === undefined) return;
        target[index] = index < target.length ? mergeEChartsConfig(target[index], item) : cloneConfig(item);
      });
      return target;
    }
    return cloneConfig(source);
  }
  if (isPlainObject(source)) {
    if (Array.isArray(target)) {
      return target.map((item) => mergeEChartsConfig(item, source));
    }
    if (isPlainObject(target)) {
      Object.keys(source).forEach((key) => {
        target[key] = key in target ? mergeEChartsConfig(target[key], source[key]) : cloneConfig(source[key]);
      });
      return target;
    }
    return cloneConfig(source);
  }
  return source;
}

/**
 * Returns a copy of an `echarts_config` with its code (`[[[ ]]]` or `EVAL:`) replaced by its result. The card calls it
 * each time it builds the chart (see `_runEChartsConfig`): the results of the code (functions, or any object the code
 * returns) are taken as they are and never walked into.
 * A `null` value (in YAML, a key with nothing under it) counts as not set: it would otherwise replace the card's or
 * ECharts' defaults and break the chart. `EVAL:null` still sets `null`. In arrays, `null` is kept, so that the other
 * values keep their position (and a `null` item leaves the generated one as it is, see `mergeEChartsConfig()`).
 * The code can read `hass` (see `liveHass()`).
 */
export function evalConfig<T>(config: T, hass?: HomeAssistant): T {
  return evalValue(config, hass) as T;
}

function evalValue(value: unknown, hass: HomeAssistant | undefined): unknown {
  if (typeof value === 'string') return evalString(value, hass as HomeAssistant);
  if (Array.isArray(value)) return value.map((item) => evalValue(item, hass));
  if (!isPlainObject(value)) return value;
  const result: Record<string, unknown> = {};
  Object.entries(value).forEach(([key, item]) => {
    if (item !== null) result[key] = evalValue(item, hass);
  });
  return result;
}
