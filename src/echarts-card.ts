import { LitElement, html, TemplateResult, PropertyValues, CSSResultGroup } from 'lit';
import { property, customElement } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ClassInfo, classMap } from 'lit/directives/class-map.js';
import {
  ChartCardConfig,
  ChartCardSeriesConfig,
  ChartCardYAxis,
  EntityCachePoints,
  HistoryPoint,
  minmax_type,
  RangePoint,
  CandlePoint,
  YAxisBound,
  ActionHandlerDetail,
} from './types';
import { HomeAssistant } from 'custom-card-helpers';
import { historyCache } from './history-cache';
import { stateOnRight, statesAlignClass } from './header-states';
import * as pjson from '../package.json';
import { computeColor, computeColors } from './color';
import {
  computeName,
  computeTextColor,
  computeUom,
  formatDate,
  getLang,
  getPercentFromValue,
  is12Hour,
  log,
  myFormatNumber,
  offsetData,
  invertData,
  prettyPrintTime,
  validateInterval,
  validateOffset,
  getLovelace,
  isUsingServerTimezone,
  serverTimeToChartTime,
  seriesShowWithDefaults,
} from './utils';
import echarts, { ECharts } from './echarts';
import { stylesCard } from './styles';
import { HassEntityState } from 'home-assistant-js-websocket';
import {
  BRUSH_HEIGHT,
  buildChartOption,
  ChartRenderData,
  DEFAULT_ASPECT_RATIO,
  evalConfig,
  getLegendItems,
  getSeriesNames,
  LegendItem,
  MinMax,
  stackName,
  timelineHeight,
  TimelineRowData,
} from './chart-options';
import { liveHass, TrackedHass, trackedEntityChanged } from './eval-hass';
import { historyState, legendStates, rawState } from './series-state';
import { nextUpdate } from './next-update';
import { entityNameFormatterChanged, withSeriesName } from './entity-name';
import { getEntitySuggestion } from './entity-suggestion';
import { fireEvent } from './fire-event';
import { extremaLabelOffsets, extremaOnLowSide, extremaPlot, ExtremaPlot } from './extremas';
import GraphEntry from './graphEntry';
import {
  headerActions,
  lookUpStatistics,
  refreshInterval,
  StatisticEntities,
  statisticIdsToLookUp,
  withStatisticEntities,
} from './statistic-entity';
import { parseRangeSelector, presetConfig, RangePreset, rangeLabel, rangeNow, RangeSelector } from './range-selector';
import { invertRange, rangeAreaConfigError } from './range-area';
import { candlestickConfigError, invertCandles } from './candlestick';
import { applyYAxisBound, axisSeries, parseYAxisBound, stackedMinMax, stackedPoints, yAxisBound } from './yaxis';
import { chartBuckets, columnBucketDuration, padColumnBuckets } from './column-buckets';
import { alignBuckets, groupedChartEnd } from './bucket-align';
import { Duration, offsetPointTime, offsetWindow, parseDuration, parseOffset } from './duration';
import { sectionGridOptions, sectionMode } from './section-mode';
import './editor';
import { stubConfig } from './stub-config';
import { withCardDefaults } from './card-defaults';
import { headerIsLegend } from './layouts/modern';
import { gestureAction, TOGGLE_SERIES } from './series-toggle';
import { headerStats, statLines, statName, statsConfigError, statSymbol } from './header-stats';
import { spanDates } from './span';
import { createCheckers } from 'ts-interface-checker';
import { validateTooltipDateFormat } from './tooltip-date-format';
import { timeAxisMin } from './time-axis';
import { mergeConfigTemplates, mergeDeepConfig, removeNullTooltipDateFormat } from './config-templates';
import {
  ActionConfig,
  ActionsConfig,
  ChartCardExternalConfig,
  ChartCardSeriesExternalConfig,
  ChartCardSeriesShowConfigExt,
} from './types-config';
import exportedTypeSuite from './types-config-ti';
import {
  stateLabel,
  StateColors,
  timelineConfigError,
  timelineRowEnd,
  timelineSeries,
  TimelineRow,
  toSegments,
} from './timeline';
import { DEFAULT_FILL_RAW, DEFAULT_UPDATE_DELAY, NO_VALUE, TIMESERIES_TYPES } from './const';
import {
  DEFAULT_COLORS,
  DEFAULT_DURATION,
  DEFAULT_FUNC,
  DEFAULT_GROUP_BY_FILL,
  DEFAULT_GRAPH_SPAN,
  DEFAULT_SERIE_TYPE,
  HOUR_24,
} from './const';
import { TinyColor } from '@ctrl/tinycolor';
import { actionHandler } from './action-handler-directive';
import { headerThresholdColor, ParsedThreshold, parseThresholds, resolveThresholds } from './color-threshold';

/* eslint no-console: 0 */
console.info(
  `%c ECHARTS-CARD %c v${pjson.version} `,
  'color: orange; font-weight: bold; background: black',
  'color: white; font-weight: bold; background: dimgray',
);

declare global {
  // Home Assistant performs the actions of the cards that fire it
  interface HASSDomEvents {
    'hass-action': { config: ActionsConfig; action: 'tap' | 'hold' | 'double_tap' };
  }
  interface Window {
    // Cards listed in the dashboard's card picker
    customCards?: {
      type: string;
      name: string;
      preview?: boolean;
      description?: string;
      getEntitySuggestion?: typeof getEntitySuggestion;
    }[];
  }
}

// Exposed so that `EVAL:` functions in `echarts_config` can use the ECharts API (eg. echarts.graphic.LinearGradient)
if (!('echarts' in globalThis)) Object.assign(globalThis, { echarts });

// Whether a tap, hold or double tap does something
function hasAction(action: ActionConfig | undefined): boolean {
  return !!action?.action && action.action !== 'none';
}

// The lowest and highest value of the history of a series, without its gaps (empty without values)
function historyMinMax(graph: GraphEntry | undefined): MinMax {
  let min = Infinity;
  let max = -Infinity;
  // A loop, not Math.min(...array): spreading a large history overflows the call stack
  for (const [, value] of graph?.history || []) {
    if (value === null) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return min <= max ? { min, max } : {};
}


// Purges the history cache as the card loads; the series wait for it before reading the cache
historyCache();

@customElement('echarts-card')
// eslint-disable-next-line @typescript-eslint/no-unused-vars
class ChartsCard extends LitElement {
  private _hass?: HomeAssistant;

  private _chart?: ECharts;

  private _resizeObserver?: ResizeObserver;

  private _resizeFrame?: number;

  private _loaded = false;

  @property({ type: Boolean }) private _updating = false;

  // The `hass` of the `EVAL:` code, and the entities it read
  private _evalHass?: TrackedHass;

  // What one of those entities changing during an update left to do after it: draw the chart again, or update
  // it first when a y-axis `min` or `max` depends on the states (the update computes the range of the y-axes)
  private _evalPending?: 'redraw' | 'update';

  // The `color_threshold` of each series, by series index, as `parseThresholds` read it
  private _thresholds: (ParsedThreshold[] | undefined)[] = [];

  private _graphs: (GraphEntry | undefined)[] | undefined;

  @property({ attribute: false }) private _config?: ChartCardConfig;

  private _entities: HassEntityState[] = [];

  // The hass Home Assistant gave the card. `_hass` is the same, with the statistic entities added.
  private _sourceHass?: HomeAssistant;

  // Statistics read without an entity (see statistic-entity.ts), and those being looked up
  private _statisticEntities: StatisticEntities = {};

  private _statisticLookups = new Set<string>();

  private _interval?: number;

  private _intervalTimeout?: ReturnType<typeof setInterval>;

  private _colors: string[] = [];

  private _brushColors: string[] = [];

  private _headerColors: string[] = [];

  private _graphSpan: number = HOUR_24;

  // graph_span, which can follow the calendar (`1month`); _graphSpan is its fixed length
  private _graphSpanDuration: Duration = { ms: HOUR_24 };

  private _offset: Duration | undefined = undefined;

  @property({ attribute: false }) private _headerState: (number | null)[] = [];

  // The value of each series just before or after now, for `legend_value: before_now|after_now`
  private _legendNow: (number | null | undefined)[] = [];

  // chart_type: timeline: the current state of each series shown in the header, with its color
  @property({ attribute: false }) private _headerText: ({ label: string; color: string } | null)[] = [];

  private _dataLoaded = false;

  // Series `offset`s from the config, and how far each one moves the current span, in ms (set by _getSpanDates)
  private _seriesOffsetDuration: (Duration | undefined)[] = [];

  private _seriesOffset: number[] = [];

  // Where each series with a calendar `offset` stops fetching (set by _getSpanDates), see offsetWindow
  private _seriesOffsetEnd: (number | undefined)[] = [];

  private _seriesTimeDelta: number[] = [];

  private _updateDelay: number = DEFAULT_UPDATE_DELAY;

  private _brushSelectionSpan = 0;

  // full range displayed in the brush
  private _brushRange?: [number, number];

  // range selected in the brush
  private _brushWindow?: [number, number];

  private _yAxisConfig?: ChartCardYAxis[];

  // index of the yaxis for each serie, indexed like `series_in_graph`
  private _seriesYAxisIndex: number[] = [];

  // The series (positions in `series_in_graph`) that were hidden from the legend when the y-axes' automatic range
  // was last computed
  private _rangeHiddenSeries: number[] = [];

  // What the last update drew, and the span it covered: the chart is drawn again from them (see _redraw)
  private _lastRenderData?: ChartRenderData;

  private _lastSpan?: { start: Date; end: Date };

  // Set when the user shows times in the server's time zone: see serverTimeToChartTime.
  private _toChartTime?: (ts: number) => number;

  @property({ attribute: false }) _lastUpdated: Date = new Date();

  @property({ type: Boolean }) private _warning = false;

  @property({ attribute: false }) private _legendItems: LegendItem[] = [];

  // selection state of the series in the legend (name => visible)
  @property({ attribute: false }) private _legendSelected: Record<string, boolean> = {};

  // `show.header_stats` of each series, in the order it asks for them, computed at each update
  private _headerStats: (number | null)[][] = [];

  // The config as setConfig got it, templates merged: a `range_selector` preset is applied to it
  private _rawConfig?: ChartCardExternalConfig;

  // The config as Home Assistant gave it, to apply again when the layout changes
  private _givenConfig?: ChartCardExternalConfig;

  private _layout?: string;

  private _rangeSelector?: RangeSelector;

  // The name of the preset shown, and how many steps the arrows moved the chart from now (back when negative)
  @property({ attribute: false }) private _rangePreset?: string;

  @property({ attribute: false }) private _rangeShift = 0;

  // How far one step of the arrows moves the chart
  private _rangeStep?: Duration;

  // The chart must load its data again after the update that runs: the arrows moved it meanwhile
  private _rerunUpdate = false;

  // An entity changed state while an update ran: update again once it is over
  private _stateChanged = false;

  // The y axis of each series in the chart (by position in series_in_graph) and the plot area, as last drawn:
  // the extrema labels go below the line only where they fit above the x axis
  private _extremaPlots: (ExtremaPlot | undefined)[] = [];

  public connectedCallback() {
    super.connectedCallback();
    if (this._config && this._hass && !this._loaded) {
      this._initialLoad();
    } else if (this._config && this._hass && this._chart && !this._config.update_interval) {
      window.requestAnimationFrame(() => {
        this._updateOnInterval();
      });
    }
    if (this._chart) {
      this._observeResize();
    }
    if (this._config?.update_interval) {
      window.requestAnimationFrame(() => {
        this._updateOnInterval();
      });
    }
    this._restartInterval();
  }

  disconnectedCallback() {
    this._stopInterval();
    this._updating = false;
    // ECharts keeps every chart in a global registry until it is disposed, so a chart left alive here keeps the
    // whole card in memory after HA discards it (dashboard save or navigation). connectedCallback rebuilds it
    // through _initialLoad().
    this._destroyCharts();
    super.disconnectedCallback();
  }

  private _stopInterval(): void {
    if (this._intervalTimeout) {
      clearInterval(this._intervalTimeout);
      this._intervalTimeout = undefined;
    }
  }

  private _restartInterval(): void {
    this._stopInterval();
    const hasStatisticEntity = !!this._config?.series.some((serie) => this._statisticEntities[serie.entity]);
    const interval = refreshInterval(this._config?.update_interval ? this._interval : undefined, hasStatisticEntity);
    if (interval) {
      this._intervalTimeout = setInterval(() => this._updateOnInterval(), interval);
    }
  }

  private _updateOnInterval(): void {
    if (!this._updating && this._hass && !this._rangeEnded()) {
      this._updating = true;
      this._updateData();
    }
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties);
    if (this._config && this._hass && this.isConnected && !this._loaded) {
      this._initialLoad();
    }
  }

  private _firstDataLoad() {
    if (this._updating || this._dataLoaded || !this._chart || !this._config || !this._hass) return;
    this._dataLoaded = true;
    this._updating = true;
    this._updateData().then(() => {
      if (!this._config) return;
      const names = getSeriesNames(this._config, this._hass);
      this._config.series_in_graph.forEach((serie, index) => {
        if (serie.show.hidden_by_default) {
          this._chart?.dispatchAction({ type: 'legendUnSelect', name: names[index] });
        }
      });
    });
  }

  public set hass(hass: HomeAssistant) {
    const previousStates = this._hass?.states;
    // A rename of an entity, device or area changes the names, not the states
    const namesChanged = entityNameFormatterChanged(this._sourceHass, hass);
    this._sourceHass = hass;
    this._hass = hass;
    if (!this._config || !this._graphs || !hass) return;
    this._lookUpStatistics(hass);
    hass = withStatisticEntities(hass, this._statisticEntities);
    this._hass = hass;

    this._graphs.map((graph) => {
      if (graph) graph.hass = hass;
    });

    let updated = namesChanged;
    let rawHeaderStatesUpdated = false;
    this._config.series.forEach((serie, index) => {
      const entityState = (hass && hass.states[serie.entity]) || undefined;
      if (!entityState) {
        this._entities[index] = entityState;
      } else if (
        this._entities[index] !== entityState ||
        // The band of a range follows the states of its edges
        [serie.range?.low?.entity, serie.range?.high?.entity].some(
          (edge) => edge && previousStates?.[edge] !== hass.states[edge],
        )
      ) {
        this._entities[index] = entityState;
        updated = true;
        if (serie.show.in_header === 'raw') {
          this._headerState[index] = rawState(entityState, serie.attribute, serie.float_precision);
          rawHeaderStatesUpdated = true;
        }
      }
    });
    if (rawHeaderStatesUpdated) {
      this._headerState = [...this._headerState];
    }
    if (this._config.series.some((_, index) => this._entities[index] === undefined)) {
      this._warning = true;
      return;
    } else if (this._warning) {
      this._warning = false;
      this._reset();
    }
    if (updated) {
      this._entities = [...this._entities];
      if (this._config.update_interval) {
        // The interval updates the data
      } else if (this._updating) {
        // The update that runs may have fetched the history before this change
        this._stateChanged = true;
      } else if (!this._dataLoaded) {
        this._firstDataLoad();
      } else if (!this._rangeEnded()) {
        this._updateAfterDelay();
      }
    }
    if (this._evalHass && trackedEntityChanged(this._evalHass.entities, previousStates, hass.states)) {
      // A bound that is a function or reads an entity changes with the states
      const dynamic = (bound?: YAxisBound) => bound?.type === minmax_type.FUNCTION || !!bound?.read;
      const bounds = this._yAxisConfig?.some((yaxis) => dynamic(yaxis.min_bound) || dynamic(yaxis.max_bound));
      // So does a color_threshold value that reads an entity or is a function
      const thresholds = this._thresholds.some((parsed) => parsed?.some((thres) => thres.dynamic));
      this._refreshForEval(bounds || thresholds || this._evalPending === 'update' ? 'update' : 'redraw');
    }
  }

  // Looks up the statistics that series read without an entity, then shows them like entities
  private _lookUpStatistics(hass: HomeAssistant): void {
    if (!this._config) return;
    const ids = statisticIdsToLookUp(this._config.series, hass.states, this._statisticEntities).filter(
      (id) => !this._statisticLookups.has(id),
    );
    if (ids.length === 0) return;
    ids.forEach((id) => this._statisticLookups.add(id));
    lookUpStatistics(hass, ids).then((found) => {
      ids.forEach((id) => this._statisticLookups.delete(id));
      this._statisticEntities = { ...this._statisticEntities, ...found };
      if (this.isConnected) this._restartInterval();
      if (this._sourceHass) this.hass = this._sourceHass;
      this.requestUpdate();
    });
  }

  // The `EVAL:` code read an entity that changed: draw the chart again, so that its formatters run again, after
  // an update of the data when a y-axis `min` or `max` depends on the states. Not during an update: after it.
  private _refreshForEval(refresh: 'redraw' | 'update') {
    if (!this._chart) return;
    if (this._updating) {
      this._evalPending = refresh;
      return;
    }
    this._evalPending = undefined;
    if (refresh === 'update') {
      this._updating = true;
      this._updateData();
      return;
    }
    this._redraw();
  }

  private _destroyCharts() {
    this._evalPending = undefined;
    this._rerunUpdate = false;
    this._stateChanged = false;
    this._extremaPlots = [];
    this._lastRenderData = undefined;
    this._lastSpan = undefined;
    this._rangeHiddenSeries = [];
    this._resizeObserver?.disconnect();
    this._resizeObserver = undefined;
    if (this._chart) {
      this._chart.dispose();
      this._chart = undefined;
      this._loaded = false;
      this._dataLoaded = false;
      this._brushRange = undefined;
      this._brushWindow = undefined;
      this._legendSelected = {};
    }
  }

  private _reset() {
    this._updating = false;
    this._destroyCharts();
    if (this._config && this._hass && !this._loaded) {
      this._initialLoad();
    }
  }

  public setConfig(config: ChartCardExternalConfig) {
    // `entities` is the old name of `series`
    let configDup: ChartCardExternalConfig & { entities?: ChartCardSeriesExternalConfig[] } = JSON.parse(
      JSON.stringify(config),
    );
    if (configDup.entities) {
      configDup.series = configDup.entities;
      delete configDup.entities;
    }
    try {
      if (configDup.config_templates) {
        configDup.config_templates =
          configDup.config_templates && Array.isArray(configDup.config_templates)
            ? configDup.config_templates
            : [configDup.config_templates];
        configDup = mergeConfigTemplates(getLovelace(), configDup);
      }
      checkNoApexConfig(configDup);
      removeNullTooltipDateFormat(configDup);
      const { ChartCardExternalConfig } = createCheckers(exportedTypeSuite);
      if (!configDup.experimental?.disable_config_validation) {
        ChartCardExternalConfig.strictCheck(configDup);
      }
      this._rawConfig = configDup;
      this._rangeSelector = configDup.range_selector ? parseRangeSelector(configDup.range_selector) : undefined;
      this._rangeShift = 0;
      const selector = this._rangeSelector;
      if (selector) {
        // Every preset is applied once, so that a mistake in any of them shows now, not on a click
        selector.presets.forEach((preset) => this._applyPreset(preset));
        // Keep the preset shown when the config comes again (dashboard editor, card wrappers), if it still exists
        const current = selector.presets.find((preset) => preset.name === this._rangePreset);
        const shown = current ?? selector.presets.find((preset) => preset.name === selector.default);
        this._rangePreset = shown?.name;
        if (shown) this._applyPreset(shown);
      } else {
        this._rangePreset = undefined;
        this._applyConfig(configDup);
      }
      this._givenConfig = config;
    } catch (e) {
      throw new Error(`/// echarts-card version ${pjson.version} /// ${e instanceof Error ? e.message : e}`);
    }
    // Statistics without an entity are looked up again: one may have been imported since
    this._statisticEntities = {};
    this._statisticLookups.clear();
    this._rebuild();
  }

  // Applies a preset of the range_selector to the config
  private _applyPreset(preset: RangePreset) {
    if (!this._rawConfig || !this._rangeSelector) return;
    const config = presetConfig(this._rawConfig, preset, this._rangeSelector.adapt_period);
    try {
      this._applyConfig(config);
    } catch (e) {
      throw new Error(`range_selector preset '${preset.name}': ${e instanceof Error ? e.message : e}`);
    }
    this._rangeStep = this._rangeSelector.navigation?.step ?? this._graphSpanDuration;
  }

  // Reads a config whose templates are merged: throws on a mistake
  private _applyConfig(configDup: ChartCardExternalConfig) {
    if (configDup.all_series_config) {
      configDup.series.forEach((serie, index) => {
        const allDup = JSON.parse(JSON.stringify(configDup.all_series_config));
        configDup.series[index] = withSeriesName(
          mergeDeepConfig(allDup, serie) as ChartCardSeriesExternalConfig,
          serie,
        );
      });
    }
    const timelineError = timelineConfigError(configDup);
    if (timelineError) throw new Error(timelineError);
    const rangeAreaError = rangeAreaConfigError(configDup);
    if (rangeAreaError) throw new Error(rangeAreaError);
    const candlestickError = candlestickConfigError(configDup);
    if (candlestickError) throw new Error(candlestickError);
    const statsError = statsConfigError(configDup);
    if (statsError) throw new Error(statsError);
    // checked before the state of the card is reset. Only used by the timeseries charts, but checked for all, eg.
    // when it comes from a template
    validateTooltipDateFormat(configDup.tooltip_date_format);
    const timeseries = TIMESERIES_TYPES.includes(configDup.chart_type) || configDup.chart_type === 'timeline';
    // writes the dates of the timeseries charts and of `show.last_updated` (an empty locale is the language of
    // Home-Assistant, see `getLang()`)
    if (configDup.locale && (timeseries || configDup.show?.last_updated)) {
      try {
        new Intl.DateTimeFormat(configDup.locale);
      } catch (e) {
        throw new Error(`locale: ${(e as Error).message}`);
      }
    }
    // the card can be configured several times (eg. in the editor): start from the defaults
    this._interval = undefined;
    this._graphSpanDuration = parseDuration(configDup.graph_span || DEFAULT_GRAPH_SPAN, 'graph_span');
    this._graphSpan = this._graphSpanDuration.ms;
    this._offset = configDup.span?.offset ? parseOffset(configDup.span.offset, 'span.offset') : undefined;
    this._brushSelectionSpan = 0;
    this._seriesOffsetDuration = [];
    this._seriesOffset = [];
    this._seriesOffsetEnd = [];
    this._seriesTimeDelta = [];
    this._updateDelay = DEFAULT_UPDATE_DELAY;
    this._headerColors = [];
    this._headerState = [];
    this._legendNow = [];
    this._headerText = [];
    this._entities = [];
    if (configDup.update_interval) {
      this._interval = validateInterval(configDup.update_interval, 'update_interval');
    }
    if (configDup.span?.end && configDup.span?.start) {
      throw new Error(`span: Only one of 'start' or 'end' is allowed.`);
    }
    if (configDup.brush?.selection_span) {
      this._brushSelectionSpan = validateInterval(configDup.brush.selection_span, 'brush.selection_span');
    }
    configDup.series.forEach((serie, index) => {
      if (serie.offset) {
        this._seriesOffsetDuration[index] = parseOffset(serie.offset, `series[${index}].offset`);
        this._seriesOffset[index] = this._seriesOffsetDuration[index]?.ms || 0;
      }
      if (serie.time_delta) {
        this._seriesTimeDelta[index] = validateOffset(serie.time_delta, `series[${index}].time_delta`);
      }
    });
    if (configDup.update_delay) {
      this._updateDelay = validateInterval(configDup.update_delay, `update_delay`);
    }

    // The defaults of 4.0.0: the modern layout, and the header with the colored states (see card-defaults.ts)
    const config = withCardDefaults(configDup);
    // In a sections view, the card fills its cell unless `section_mode: false`
    config.section_mode = sectionMode(configDup.section_mode, this._layout);
    this._config = config;

    const defColors = this._config?.color_list || DEFAULT_COLORS;
    this._colors = [];
    this._brushColors = [];
    if (this._config) {
      this._graphs = this._config.series.map((serie, index) => {
        serie.index = index;
        serie.ignore_history = !!(
          this._config?.chart_type &&
          ['donut', 'pie', 'radialBar'].includes(this._config?.chart_type) &&
          (!serie.group_by || serie.group_by?.func === 'raw') &&
          !serie.data_generator &&
          !serie.statistics &&
          !serie.offset
        );
        this._headerColors[index] = serie.color || defColors[index % defColors.length];
        serie.fill_raw = serie.fill_raw || DEFAULT_FILL_RAW;
        serie.timeline = this._config?.chart_type === 'timeline';
        // A timeline shows the current state until now, like Home Assistant's history graph
        serie.extend_to = serie.extend_to !== undefined ? serie.extend_to : serie.timeline ? 'now' : 'end';
        serie.type = this._config?.chart_type ? undefined : serie.type || DEFAULT_SERIE_TYPE;
        if (!serie.group_by) {
          serie.group_by = { duration: DEFAULT_DURATION, func: DEFAULT_FUNC, fill: DEFAULT_GROUP_BY_FILL };
        } else {
          // The close of a candle is the last value of its bucket
          const candleFunc = serie.type === 'candlestick' && serie.group_by.duration ? 'last' : DEFAULT_FUNC;
          serie.group_by.duration = serie.group_by.duration || DEFAULT_DURATION;
          serie.group_by.func = serie.group_by.func || candleFunc;
          serie.group_by.fill = serie.group_by.fill || DEFAULT_GROUP_BY_FILL;
        }
        if (!serie.entity && serie.range?.low?.entity) {
          // No value of its own: the low edge's entity gives its name, unit and actions
          serie.entity = serie.range.low.entity;
          serie.band_only = true;
        }
        serie.show = seriesShowWithDefaults(
          serie.band_only
            ? { in_header: false, legend_value: false, ...(serie.show as ChartCardSeriesShowConfigExt) }
            : serie.show,
        );
        validateInterval(serie.group_by.duration, `series[${index}].group_by.duration`);

        if (serie.entity) {
          const editMode = getLovelace()?.editMode;
          // disable caching for editor
          const caching = editMode === true ? false : config.cache;
          const graphEntry = new GraphEntry(index, this._graphSpan, caching, serie, this._config?.span);
          if (this._hass) graphEntry.hass = this._hass;
          return graphEntry;
        }
        return undefined;
      });
      this._config.series_in_graph = [];
      this._config.series_in_brush = [];
      this._config.series.forEach((serie, index) => {
        if (serie.show.in_chart) {
          this._colors.push(this._headerColors[index]);
          config.series_in_graph.push(serie);
        }
        if (serie.show.in_brush) {
          this._brushColors.push(this._headerColors[index]);
          config.series_in_brush.push(serie);
        }
      });
      if (this._config.yaxis && this._config.yaxis.length > 1) {
        if (
          this._config.series_in_graph.some((serie) => {
            return !serie.yaxis_id;
          })
        ) {
          throw new Error(`Multiple yaxis detected: Some series are missing the 'yaxis_id' configuration.`);
        }
        if (
          this._config.yaxis.some((yaxis) => {
            return !yaxis.id;
          })
        ) {
          throw new Error(`Multiple yaxis detected: Some yaxis are missing an 'id'.`);
        }
      }
      // The code of `EVAL:` reads the card's hass of the moment it runs, even if the card has none yet.
      const evalHass = liveHass(() => this._hass);
      this._evalHass = evalHass;
      this._yAxisConfig = this._generateYAxisConfig(this._config);
      this._yAxisConfig?.forEach((yaxis) => {
        const min = parseYAxisBound(yaxis.min, evalHass.hass);
        const max = parseYAxisBound(yaxis.max, evalHass.hass);
        [yaxis.min, yaxis.min_type, yaxis.min_bound] = [min.value, min.type, min];
        [yaxis.max, yaxis.max_type, yaxis.max_bound] = [max.value, max.type, max];
      });
      // Thresholds get their values on each update of the data (see _resolveThresholds)
      this._thresholds = config.series.map((serie, index) =>
        serie.color_threshold?.length
          ? parseThresholds(serie.color_threshold, evalHass.hass, `series[${index}]`)
          : undefined,
      );
      // Evaluate the `EVAL:` values once, they are reused on every update
      const evalOptions = <T>(options: T): T => evalConfig(options, evalHass.hass);
      if (config.echarts_config) config.echarts_config = evalOptions(config.echarts_config);
      if (config.brush?.echarts_config) config.brush.echarts_config = evalOptions(config.brush.echarts_config);
      config.yaxis?.forEach((yaxis) => {
        if (yaxis.echarts_config) yaxis.echarts_config = evalOptions(yaxis.echarts_config);
      });
      config.series.forEach((serie) => {
        if (serie.echarts_config) serie.echarts_config = evalOptions(serie.echarts_config);
      });
    }
  }

  // Rebuilds the chart and reloads the data, after a new config
  private _rebuild() {
    this._reset();
    if (this.isConnected) this._restartInterval();
    // Read the entities of the new config now instead of waiting for the next state change
    if (this._sourceHass) this.hass = this._sourceHass;
  }

  // A preset of the range_selector was picked. Picking the one shown brings the chart back to now.
  private _selectRangePreset(name: string) {
    const preset = this._rangeSelector?.presets.find((p) => p.name === name);
    if (!preset) return;
    if (name === this._rangePreset) {
      if (this._rangeShift !== 0) this._moveRange(-this._rangeShift);
      return;
    }
    try {
      this._applyPreset(preset);
    } catch (e) {
      log(e);
      return;
    }
    this._rangePreset = name;
    this._rangeShift = 0;
    // The chart is rebuilt: keep the card's height meanwhile, else a scrolled pop-up or page jumps back to the top
    const card = this.shadowRoot?.querySelector<HTMLElement>('ha-card');
    if (card) card.style.minHeight = `${card.offsetHeight}px`;
    this._rebuild();
  }

  // The arrows of the range_selector: moves the chart by `steps` steps (back when negative)
  private _moveRange(steps: number) {
    const navigation = this._rangeSelector?.navigation;
    const shift = this._rangeShift + steps;
    if (!navigation || shift > navigation.max) return;
    this._rangeShift = shift;
    // The brush selection starts again at the end of the new window
    this._brushRange = undefined;
    this._brushWindow = undefined;
    if (this._updating) {
      this._rerunUpdate = true;
    } else if (this._chart) {
      this._updating = true;
      this._updateData();
    }
  }

  // The "now" of the chart: the real now, moved by the arrows of the range_selector
  private _viewNow(now: number = Date.now()): number {
    const timezone = isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
    return rangeNow(now, this._rangeStep ?? this._graphSpanDuration, this._rangeShift, timezone);
  }

  // The arrows moved the chart to a window that has ended: its data won't change any more
  private _rangeEnded(): boolean {
    return this._rangeShift < 0 && this._getSpanDates().end.getTime() <= Date.now();
  }

  /*
    Returns the yaxis configuration and fills `_seriesYAxisIndex`. The `series_id` of each yaxis lists the positions in
    `series_in_graph` of the series drawn against it (see `axisSeries()`).
  */
  private _generateYAxisConfig(config: ChartCardConfig): ChartCardYAxis[] | undefined {
    this._seriesYAxisIndex = [];
    if (!config.yaxis) return undefined;
    const yAxisConfig: ChartCardYAxis[] = config.yaxis.map((yaxis) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { echarts_config, ...rest } = yaxis;
      return JSON.parse(JSON.stringify(rest));
    });
    this._seriesYAxisIndex = config.series_in_graph.map((serie, serieIndex) => {
      let idx = -1;
      if (config.yaxis?.length !== 1) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        idx = config.yaxis!.findIndex((yaxis) => {
          return yaxis.id === serie.yaxis_id;
        });
      } else {
        idx = 0;
      }
      if (idx < 0) {
        throw new Error(`yaxis_id: ${serie.yaxis_id} doesn't exist.`);
      }
      const yaxis = yAxisConfig[idx];
      yaxis.series_id = [...(yaxis.series_id || []), serieIndex];
      return idx;
    });
    return yAxisConfig;
  }

  static get styles(): CSSResultGroup {
    return stylesCard;
  }

  protected render(): TemplateResult {
    if (!this._config || !this._hass) return html``;
    // Until the recorder says whether the statistics without an entity exist
    if (this._statisticLookups.size > 0) return html``;
    if (this._warning || this._config.series.some((_, index) => this._entities[index] === undefined)) {
      return this._renderWarnings();
    }

    const spinnerClass: ClassInfo = {
      'lds-ring': this._config.show?.loading && this._updating ? true : false,
    };
    const headerShown =
      !!this._config.header?.show && (!!this._config.header.show_states || !this._config.header.standard_format);
    // In the header, next to the title: above the chart when there is no header
    const rangeInHeader = this._rangeSelector?.position === 'header' && headerShown;
    const wrapperClasses: ClassInfo = {
      wrapper: true,
      'with-header': this._config.header?.show || true,
      'range-bottom': this._rangeSelector?.position === 'bottom',
    };
    const haCardClasses: ClassInfo = {
      section: this._config.section_mode || false,
      modern: this._config.layout === 'modern',
    };
    // The modern layout puts the legend at the top, like the minimal one; none when the header is the legend
    const legendOnTop = this._config.layout === 'minimal' || this._config.layout === 'modern';

    const standardHeaderTitle = this._config.header?.standard_format ? this._config.header?.title : undefined;

    return html`
      <ha-card header=${ifDefined(standardHeaderTitle)} class=${classMap(haCardClasses)}>
        <div id="spinner-wrapper">
          <div id="spinner" class=${classMap(spinnerClass)}>
            <div></div>
            <div></div>
            <div></div>
            <div></div>
          </div>
        </div>
        <div class=${classMap(wrapperClasses)}>
          ${headerShown ? this._renderHeader(rangeInHeader) : html``}
          ${this._rangeSelector && !rangeInHeader ? this._renderRangeSelector() : html``}
          <div id="graph-wrapper">
            ${legendOnTop ? this._renderLegend() : html``}
            <div id="graph"></div>
            ${!legendOnTop ? this._renderLegend() : html``}
          </div>
        </div>
        ${this._renderLastUpdated()} ${this._renderVersion()}
      </ha-card>
    `;
  }

  private _renderLegend(): TemplateResult {
    if (!this._legendItems.length || (this._config && headerIsLegend(this._config))) return html``;
    const classes: ClassInfo = {
      top: this._config?.layout === 'minimal' || this._config?.layout === 'modern',
      modern: this._config?.layout === 'modern',
    };
    return html`
      <div id="legend" class=${classMap(classes)}>
        ${this._legendItems.map((item) => {
          const itemClasses: ClassInfo = {
            legend__item: true,
            hidden: this._legendSelected[item.name] === false,
          };
          return html`
            <div
              class=${classMap(itemClasses)}
              role="button"
              tabindex="0"
              @click=${() => this._toggleSeries(item.name)}
              @keydown=${(ev: KeyboardEvent) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  this._toggleSeries(item.name);
                }
              }}
              @mouseenter=${() => this._highlightSeries(item.name, true)}
              @mouseleave=${() => this._highlightSeries(item.name, false)}
            >
              <span class="legend__marker" style="background-color: ${item.color};"></span>
              <span class="legend__name">${item.displayName}${item.value !== undefined ? ':' : ''}</span>
              ${item.value !== undefined ? html`<span class="legend__value">${item.value}</span>` : html``}
            </div>
          `;
        })}
      </div>
    `;
  }

  private _toggleSeries(name: string) {
    this._chart?.dispatchAction({ type: 'legendToggleSelect', name });
  }

  private _highlightSeries(name: string, highlight: boolean) {
    if (this._legendSelected[name] === false) return;
    const pie = this._config?.chart_type === 'pie' || this._config?.chart_type === 'donut';
    this._chart?.dispatchAction({
      type: highlight ? 'highlight' : 'downplay',
      ...(pie ? { name } : { seriesName: name }),
    });
  }

  private _renderWarnings(): TemplateResult {
    return html`
      <ha-card class="warning">
        <hui-warning>
          <div style="font-weight: bold;">echarts-card</div>
          ${this._config?.series.map((_, index) =>
            !this._entities[index]
              ? html` <div>Entity not available: ${this._config?.series[index].entity}</div> `
              : html``,
          )}
        </hui-warning>
      </ha-card>
    `;
  }

  private _renderHeader(withRange = false): TemplateResult {
    const classes: ClassInfo = {
      floating: this._config?.header?.floating || false,
    };
    const title =
      !this._config?.header?.standard_format && (this._config?.header?.title || this._config?.header?.icon)
        ? this._renderTitle()
        : html``;
    return html`
      <div id="header" class=${classMap(classes)}>
        ${withRange ? html`<div id="header__top">${title}${this._renderRangeSelector()}</div>` : title}
        ${this._config?.header?.show_states ? this._renderStates() : html``}
      </div>
    `;
  }

  // The presets of the range_selector, as buttons or a dropdown, and its arrows
  private _renderRangeSelector(): TemplateResult {
    const selector = this._rangeSelector;
    if (!selector) return html``;
    const navigation = selector.navigation;
    const classes: ClassInfo = { [`align-${selector.align}`]: true };
    return html`
      <div id="range" class=${classMap(classes)}>
        ${navigation
          ? html`<div class="range-nav">
              <button
                class="range-arrow"
                aria-label="Previous period"
                title="Previous period"
                @click=${() => this._moveRange(-1)}
              >
                <ha-icon icon="mdi:chevron-left"></ha-icon>
              </button>
              ${navigation.show_range ? html`<span class="range-label">${this._rangeLabel()}</span>` : html``}
              <button
                class="range-arrow"
                aria-label="Next period"
                title="Next period"
                ?disabled=${this._rangeShift >= navigation.max}
                @click=${() => this._moveRange(1)}
              >
                <ha-icon icon="mdi:chevron-right"></ha-icon>
              </button>
            </div>`
          : html``}
        ${selector.type === 'dropdown'
          ? html`<select
              class="range-select"
              aria-label="Chart period"
              @change=${(ev: Event) => this._selectRangePreset((ev.target as HTMLSelectElement).value)}
            >
              ${selector.presets.map(
                (preset) =>
                  html`<option value=${preset.name} ?selected=${preset.name === this._rangePreset}>
                    ${preset.label}
                  </option>`,
              )}
            </select>`
          : html`<div class="range-presets" role="group" aria-label="Chart period">
              ${selector.presets.map((preset) => {
                const active = preset.name === this._rangePreset;
                return html`<button
                  class=${classMap({ 'range-preset': true, active })}
                  aria-pressed=${active ? 'true' : 'false'}
                  aria-label=${preset.label}
                  title=${preset.label}
                  @click=${() => this._selectRangePreset(preset.name)}
                >
                  ${preset.icon ? html`<ha-icon .icon=${preset.icon}></ha-icon>` : preset.label}
                </button>`;
              })}
            </div>`}
      </div>
    `;
  }

  // The text between the arrows: the window the chart shows
  private _rangeLabel(): string {
    if (!this._config) return '';
    const { start, end } = this._getSpanDates();
    const preset = this._rangeSelector?.presets.find((p) => p.name === this._rangePreset);
    const options = {
      start: start.getTime(),
      end: end.getTime(),
      now: Date.now(),
      shift: this._rangeShift,
      graphSpan: this._graphSpanDuration,
      span: this._config.span,
      lang: getLang(this._config, this._hass),
      timezone: isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined,
      hour12: is12Hour(this._config, this._hass),
      rangeLabel: preset?.range_label,
      hass: this._hass as HomeAssistant,
    };
    try {
      return rangeLabel(options);
    } catch (e) {
      // A mistake in the `range_label` code: show the default text
      log(e);
      return rangeLabel({ ...options, rangeLabel: undefined });
    }
  }

  private _renderTitle(): TemplateResult {
    const classes =
      this._config?.header?.disable_actions ||
      !this._config?.header?.title_actions ||
      (this._config?.header?.title_actions?.tap_action?.action === 'none' &&
        (!this._config?.header?.title_actions?.hold_action?.action ||
          this._config?.header?.title_actions?.hold_action?.action === 'none') &&
        (!this._config?.header?.title_actions?.double_tap_action?.action ||
          this._config?.header?.title_actions?.double_tap_action?.action === 'none'))
        ? 'disabled'
        : 'actions';

    return html`<div
      id="header__title"
      class="${classes}"
      @action=${(ev: CustomEvent<ActionHandlerDetail | undefined>) => {
        this._handleTitleAction(ev);
      }}
      .actionHandler=${actionHandler({
        hasDoubleClick: hasAction(this._config?.header?.title_actions?.double_tap_action),
        hasHold: hasAction(this._config?.header?.title_actions?.hold_action),
      })}
    >
      ${this._config?.header?.icon ? html`<ha-icon .icon=${this._config.header.icon}></ha-icon>` : ''}<span
        >${this._config?.header?.title ?? ''}</span
      >
      ${classes === 'actions' ? html`<ha-ripple></ha-ripple>` : ''}
    </div>`;
  }

  private _renderStates(): TemplateResult {
    return html`
      <div id="header__states" class="${statesAlignClass(this._config?.header)}">
        ${this._config?.series.map((serie, index) => {
          const timeline = this._config?.chart_type === 'timeline';
          const text = this._headerText[index];
          if (
            serie.show.in_header &&
            (timeline
              ? serie.show.null_in_header || !!text
              : (serie.show.null_in_header || this._headerState?.[index] !== null) &&
                (serie.show.zero_in_header || this._headerState?.[index] !== 0))
          ) {
            // A statistic without an entity has no more-info to open on a tap. With layout: modern, the header is the
            // legend: a tap hides or shows the series
            const actions = headerActions(
              serie.header_actions,
              !!this._statisticEntities[serie.entity],
              this._config?.layout === 'modern',
            );
            const inChart = this._config?.series_in_graph.findIndex((graphSerie) => graphSerie.index === index) ?? -1;
            const chartName = inChart >= 0 ? this._chartSeriesName(inChart) : undefined;
            const hidden = chartName !== undefined && this._legendSelected[chartName] === false;
            const disabled =
              this._config?.header?.disable_actions ||
              (actions?.tap_action?.action === 'none' &&
                (!actions?.hold_action?.action || actions?.hold_action?.action === 'none') &&
                (!actions?.double_tap_action?.action || actions?.double_tap_action?.action === 'none'));
            return html`
              <div
                id="states__state"
                class="${disabled ? 'disabled' : 'actions'}${hidden ? ' hidden' : ''}${stateOnRight(
                  this._config?.header,
                  this._config?.yaxis,
                  serie,
                )
                  ? ' right'
                  : ''}"
                @action=${(ev: CustomEvent<ActionHandlerDetail | undefined>) => {
                  this._handleAction(ev, actions, serie.entity, chartName);
                }}
                @mouseenter=${() =>
                  chartName !== undefined &&
                  !hidden &&
                  serie.show.highlight_on_hover &&
                  this._config?.layout === 'modern' &&
                  this._highlightSeries(chartName, true)}
                @mouseleave=${() => chartName !== undefined && this._highlightSeries(chartName, false)}
                .actionHandler=${actionHandler({
                  hasDoubleClick: hasAction(actions?.double_tap_action),
                  hasHold: hasAction(actions?.hold_action),
                })}
              >
                ${timeline
                  ? html`<div id="state__value">
                      <span
                        id="state"
                        style="${text && this._config?.header?.colorize_states ? `color: ${text.color};` : ''}"
                        >${text?.label ?? NO_VALUE}</span
                      >
                    </div>`
                  : html`<div id="state__value">
                      ${!serie.show.as_duration && serie.show.unit === 'before_value'
                        ? html`<span id="uom">${computeUom(index, this._config?.series, this._entities)}</span>`
                        : ''}
                      <span id="state" style="${this._computeHeaderStateColor(serie, this._headerState?.[index])}"
                        >${this._headerState?.[index] === 0
                          ? 0
                          : serie.show.as_duration
                          ? prettyPrintTime(this._headerState?.[index], serie.show.as_duration)
                          : this._computeLastState(this._headerState?.[index], index) || NO_VALUE}</span
                      >
                      ${!serie.show.as_duration && serie.show.unit === true
                        ? html`<span id="uom">${computeUom(index, this._config?.series, this._entities)}</span>`
                        : ''}
                    </div>`}
                ${serie.show.name_in_header
                  ? html`<div id="state__name">
                      ${this._config && headerIsLegend(this._config)
                        ? html`<span class="legend-dot" style="background: ${this._headerColors[index]}"></span>`
                        : ''}${computeName(index, this._config?.series, this._hass, this._entities[index])}
                    </div>`
                  : ''}
                ${this._renderHeaderStats(serie, index)}
                ${disabled ? '' : html`<ha-ripple></ha-ripple>`}
              </div>
            `;
          } else {
            return html``;
          }
        })}
      </div>
    `;
  }

  // `show.header_stats`: a small line under the series' value, `↓ 31.2  ⌀ 48.7  ↑ 64`
  private _renderHeaderStats(serie: ChartCardSeriesConfig, index: number): TemplateResult | string {
    const stats = serie.show.header_stats;
    const values = this._headerStats[index];
    if (!stats?.length || !values?.length) return '';
    return html`<div id="state__stats">
      ${stats.map(
        (stat, i) =>
          html`<span title="${statName(stat)}"
            >${statSymbol(stat)} ${values[i] === null ? NO_VALUE : this._formatStat(serie, values[i], index)}</span
          >`,
      )}
    </div>`;
  }

  private _formatStat(serie: ChartCardSeriesConfig, value: number, index: number): string | number | null {
    return serie.show.as_duration ? prettyPrintTime(value, serie.show.as_duration) : this._computeLastState(value, index);
  }

  // The stats of a series over the points the chart shows (see headerStats)
  private _seriesStats(serie: ChartCardSeriesConfig, stats: string[] | undefined, start: Date, end: Date) {
    const graph = this._graphs?.[serie.index];
    if (!graph || !stats?.length || this._config?.chart_type === 'timeline') return [];
    const [from, to] = this._seriesWindow(serie.index, start, end);
    return headerStats(graph.history, from, to, stats, serie.group_by.func === 'raw');
  }

  // The name of a series of the chart, by its position in `series_in_graph`, as the chart and its legend know it
  private _chartSeriesName(inChart: number): string | undefined {
    if (!this._config) return undefined;
    return getSeriesNames(this._config, this._hass)[inChart];
  }

  private _renderLastUpdated(): TemplateResult {
    if (this._config?.show?.last_updated) {
      return html` <div id="last_updated">${formatDate(this._config, this._hass, this._lastUpdated, true)}</div> `;
    }
    return html``;
  }

  private _renderVersion(): TemplateResult {
    if (this._config?.show?.version) {
      return html` <div id="version_info">echarts-card v${pjson.version}</div> `;
    }
    return html``;
  }

  private async _initialLoad() {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await this.updateComplete;
    // Disconnected while waiting: building the chart now would leak it.
    if (!this.isConnected) return;
    const graph = this.shadowRoot?.querySelector('#graph') as HTMLElement | null;
    if (!this._chart && graph && this._config) {
      this._loaded = true;
      this._applyHeight(graph);
      this._chart = echarts.init(graph, undefined, { renderer: 'svg' });
      this._chart.on('datazoom', () => this._onBrushZoom());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const onSelection = (params: any) => {
        if (!params?.selected) return;
        this._legendSelected = { ...params.selected };
        this._onLegendSelection();
      };
      this._chart.on('legendselectchanged', onSelection);
      this._chart.on('legendselected', onSelection);
      this._chart.on('legendunselected', onSelection);
      this._observeResize();
      this.shadowRoot?.querySelector<HTMLElement>('ha-card')?.style.removeProperty('min-height');
      this._firstDataLoad();
    }
  }

  private _observeResize() {
    const graph = this.shadowRoot?.querySelector('#graph') as HTMLElement | null;
    if (!graph || typeof ResizeObserver === 'undefined') return;
    this._resizeObserver?.disconnect();
    this._resizeObserver = new ResizeObserver(() => {
      if (this._resizeFrame) cancelAnimationFrame(this._resizeFrame);
      this._resizeFrame = requestAnimationFrame(() => {
        this._resizeFrame = undefined;
        this._applyHeight(graph);
        this._chart?.resize();
      });
    });
    this._resizeObserver.observe(graph);
  }

  /*
    The y-axes' automatic range only counts the series shown: compute it again when a series is hidden or shown from
    the legend (also when `hidden_by_default` hides one).
  */
  private _onLegendSelection() {
    const chart = this._chart;
    if (!chart || !this._yAxisConfig || !this._lastRenderData) return;
    const hidden = this._hiddenSeries();
    if (
      hidden.length === this._rangeHiddenSeries.length &&
      hidden.every((index, i) => index === this._rangeHiddenSeries[i])
    ) {
      return;
    }
    // Not from within ECharts' own event: let it finish its action first
    setTimeout(() => {
      if (chart === this._chart) this._redraw();
    });
  }

  /* The positions in `series_in_graph` of the series hidden from the legend */
  private _hiddenSeries(): number[] {
    if (!this._config) return [];
    return getSeriesNames(this._config, this._hass).flatMap((name, index) =>
      this._legendSelected[name] === false ? [index] : [],
    );
  }

  /* Sets the height of the chart container (the width always follows the card) */
  private _applyHeight(graph: HTMLElement) {
    if (!this._config) return;
    if (this._config.section_mode) {
      graph.style.height = '';
      return;
    }
    const brushHeight = this._config.series_in_brush.length ? BRUSH_HEIGHT : 0;
    let height: string;
    if (this._config.height !== undefined) {
      const configured =
        typeof this._config.height === 'number' || /^\d+(\.\d+)?$/.test(this._config.height)
          ? `${this._config.height}px`
          : this._config.height;
      height = brushHeight ? `calc(${configured} + ${brushHeight}px)` : configured;
    } else if (this._config.chart_type === 'timeline') {
      height = `${timelineHeight(this._config)}px`;
    } else {
      const width = graph.clientWidth;
      if (!width) return;
      height = `${Math.round(width / DEFAULT_ASPECT_RATIO) + brushHeight}px`;
    }
    if (graph.style.height !== height) graph.style.height = height;
  }

  /* Keeps track of the range selected in the brush */
  private _onBrushZoom() {
    if (!this._chart || !this._brushRange) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dataZoom = ((this._chart.getOption() as any)?.dataZoom || []).find((zoom) => zoom?.id === 'brush');
    if (!dataZoom) return;
    const [min, max] = this._brushRange;
    const startValue =
      typeof dataZoom.startValue === 'number' ? dataZoom.startValue : min + ((max - min) * (dataZoom.start ?? 0)) / 100;
    const endValue =
      typeof dataZoom.endValue === 'number' ? dataZoom.endValue : min + ((max - min) * (dataZoom.end ?? 100)) / 100;
    this._brushWindow = [startValue, endValue];
  }

  /* Theme colors are read from the card itself so that view themes and card-mod are honored */
  private _getTheme(): ChartRenderData['theme'] {
    const style = getComputedStyle(this);
    const resolve = (variable: string, fallback: string) => {
      const color = new TinyColor(style.getPropertyValue(variable).trim());
      return color.isValid ? color.toHexString() : fallback;
    };
    return {
      text: resolve('--primary-text-color', '#212121'),
      background: resolve('--card-background-color', '#ffffff'),
      fontFamily: style.fontFamily || 'Roboto, Noto, sans-serif',
    };
  }

  private async _updateData() {
    if (!this._config || !this._chart || !this._graphs) {
      // nothing to update yet (eg. an `update_interval` tick before the chart is created)
      this._updating = false;
      return;
    }
    // If the chart is disposed or replaced while this update runs, whoever did it has already reset _updating, and a
    // new load may own it now: leave it alone then.
    const chart = this._chart;
    // Set on every update, so that a change of the user's time zone setting is picked up.
    this._toChartTime = isUsingServerTimezone(this._hass)
      ? serverTimeToChartTime(this._hass?.config.time_zone)
      : undefined;

    try {
      const { start, end } = this._getSpanDates();
      const now = new Date();
      // Moved by the arrows of the range_selector, like the window: for the values "at now" of the header and legend
      const viewNow = this._viewNow(now.getTime());
      this._lastUpdated = now;
      const editMode = getLovelace()?.editMode;
      // The cache only keeps the history up to now: not for a window the arrows moved
      const caching = editMode === true || this._rangeShift !== 0 ? false : this._config.cache;
      const promise = this._graphs.map((graph, index) => {
        if (graph) graph.cache = caching;
        const [from, to] = this._seriesWindow(index, start, end);
        return graph?._updateHistory(new Date(from), new Date(to));
      });
      await Promise.all(promise);
      // the card has been reset (eg. new configuration) while fetching the history: a newer update takes over
      if (chart !== this._chart) return;
      const theme = this._getTheme();
      const renderData: ChartRenderData = {
        theme,
        colors: computeColors(this._colors, this),
        brushColors: computeColors(this._brushColors, this),
        resolveColor: (color) => computeColor(color, this),
        series: [],
        brushSeries: [],
        values: [],
        seriesMinMax: this._config.series_in_graph.map((serie) => historyMinMax(this._graphs?.[serie.index])),
        brushMinMax: this._config.series_in_brush.map((serie) => historyMinMax(this._graphs?.[serie.index])),
        markPoints: [],
        ranges: [],
        brushRanges: [],
        candles: [],
        brushCandles: [],
        seriesYAxisIndex: this._seriesYAxisIndex,
        isVisible: (name) => this._legendSelected[name] !== false,
      };
      this._resolveThresholds(start, end);
      if (this._config.chart_type === 'timeline') {
        renderData.timeline = this._timelineSeries(start, end, now, getSeriesNames(this._config, this._hass));
        renderData.now = this._computeNowAnnotation(start, end, new Date(this._chartTime(now.getTime())));
        renderData.xMin = timeAxisMin(this._chartTime(end.getTime()), this._graphSpanDuration);
        renderData.xMax = this._chartTime(end.getTime());
      } else if (TIMESERIES_TYPES.includes(this._config.chart_type)) {
        this._graphs.forEach((graph, index) => {
          const serie = this._config?.series[index];
          if (!graph || !serie) return;
          const seriesNow = viewNow + (this._seriesOffset[index] || 0);
          const headerState = historyState(serie.show.in_header, graph, seriesNow);
          if (headerState !== undefined) this._headerState[index] = headerState;
          this._legendNow[index] = historyState(serie.show.legend_value, graph, seriesNow);
          if (!serie.show.in_chart && !serie.show.in_brush) {
            return;
          }
          if (serie.type === 'rangeArea') {
            // A rangeArea series draws its band, its history is the value shown in the header and legend
            const band = this._rangeAreaData(serie, graph.range, end, now);
            if (serie.show.in_chart) {
              renderData.series.push([]);
              renderData.ranges?.push(band);
              renderData.candles?.push(undefined);
            }
            if (serie.show.in_brush) {
              renderData.brushSeries.push([]);
              renderData.brushRanges?.push(band);
              renderData.brushCandles?.push(undefined);
            }
            return;
          }
          if (serie.type === 'candlestick') {
            // A candlestick series draws its candles, its history is the value shown in the header and legend
            const candles = this._candleData(serie, graph.candles);
            if (serie.show.in_chart) {
              renderData.series.push([]);
              renderData.ranges?.push(undefined);
              renderData.candles?.push(candles);
            }
            if (serie.show.in_brush) {
              renderData.brushSeries.push([]);
              renderData.brushRanges?.push(undefined);
              renderData.brushCandles?.push(candles);
            }
            return;
          }
          if (serie.show.in_chart) {
            renderData.ranges?.push(undefined);
            renderData.candles?.push(undefined);
          }
          if (serie.show.in_brush) {
            renderData.brushRanges?.push(undefined);
            renderData.brushCandles?.push(undefined);
          }
          if (graph.history.length === 0) {
            if (serie.show.in_chart) renderData.series.push([]);
            if (serie.show.in_brush) renderData.brushSeries.push([]);
            return;
          }
          let data: EntityCachePoints = offsetData(graph.history, this._drawnAt(index));
          if (this._config?.series[index].type !== 'column' && this._config?.series[index].extend_to) {
            const lastPoint = data[data.length - 1];
            if (
              this._config?.series[index].extend_to === 'end' &&
              lastPoint[0] < this._chartTime(end.getTime())
            ) {
              data.push([this._chartTime(end.getTime()), lastPoint[1]]);
            } else if (
              this._config?.series[index].extend_to === 'now' &&
              lastPoint[0] < this._chartTime(now.getTime())
            ) {
              data.push([this._chartTime(now.getTime()), lastPoint[1]]);
            }
          }
          if (this._config?.series[index].type === 'column') {
            const bucket = columnBucketDuration(this._config.series[index]);
            if (bucket) {
              data = padColumnBuckets(
                data,
                bucket,
                this._chartTime(start.getTime()),
                this._findEndOfChart(new Date(this._chartTime(end.getTime())), false, false),
              );
            }
          }
          const groupBy = this._config?.series[index].group_by;
          if (groupBy && groupBy.func !== 'raw' && groupBy.align && groupBy.align !== 'start') {
            const bucket = parseDuration(groupBy.duration, `series[${index}].group_by.duration`);
            data = alignBuckets(data, bucket, groupBy.align);
          }
          const result = this._config?.series[index].invert ? invertData(data) : data;
          if (this._config?.series[index].show.in_chart) renderData.series.push(result);
          if (this._config?.series[index].show.in_brush) renderData.brushSeries.push(result);
        });
        renderData.markPoints = this._computeMinMaxPointsAnnotations(start, end, theme);
        renderData.statLines = this._config.series_in_graph.map((serie) =>
          serie.show.chart_stats?.length
            ? statLines(
                serie.show.chart_stats,
                this._seriesStats(serie, serie.show.chart_stats, start, end),
                (value) => this._formatStat(serie, value, serie.index),
                serie.invert,
              )
            : [],
        );
        renderData.now = this._computeNowAnnotation(start, end, new Date(this._chartTime(now.getTime())));
        if (this._yAxisConfig) {
          renderData.yAxisMinMax = this._computeYAxisAutoMinMax(start, end);
        }
        const xMin = timeAxisMin(this._chartTime(end.getTime()), this._graphSpanDuration);
        const xMax = this._findEndOfChart(new Date(this._chartTime(end.getTime())), false);
        renderData.xMin = xMin;
        renderData.xMax = xMax;
        if (this._config.series_in_brush.length) {
          renderData.brushWindow = this._computeBrushWindow(xMin, xMax);
        }
      } else {
        // No timeline charts
        renderData.values = this._graphs.flatMap((graph, index) => {
          if (!graph) return [];
          let data = 0;
          if (graph.history.length === 0) {
            if (this._config?.series[index].show.in_header !== 'raw') {
              this._headerState[index] = null;
            }
            data = 0;
          } else {
            const lastState = graph.lastState;
            data = lastState || 0;
            if (this._config?.series[index].show.in_header !== 'raw') {
              this._headerState[index] = lastState;
            }
          }
          if (!this._config?.series[index].show.in_chart) {
            return [];
          }
          if (this._config?.chart_type === 'radialBar') {
            return [getPercentFromValue(data, this._config.series[index].min, this._config.series[index].max)];
          } else {
            return [data];
          }
        });
      }
      this._headerStats = this._config.series.map((serie) => this._seriesStats(serie, serie.show.header_stats, start, end));
      this._headerState = [...this._headerState];
      renderData.legendStates = legendStates(this._config.series, this._legendNow, this._hass?.states || {});
      this._lastRenderData = renderData;
      this._lastSpan = { start, end };
      this._draw(renderData);
    } catch (err) {
      log(err);
    } finally {
      // Callers set _updating before calling: it must be cleared on every exit path, otherwise no later update
      // (update_interval, state change) will ever run again.
      if (this._chart === chart) {
        this._updating = false;
        const next = nextUpdate({
          moved: this._rerunUpdate,
          stateChanged: this._stateChanged,
          rangeEnded: this._stateChanged && this._rangeEnded(),
          evalPending: this._evalPending,
        });
        if (next === 'now') {
          // The arrows moved the chart while this update ran
          this._rerunUpdate = false;
          this._updating = true;
          this._updateData();
        } else if (next === 'delayed') {
          this._stateChanged = false;
          // That update refreshes the data for the `EVAL:` code too: only the redraw is left
          if (this._evalPending) this._evalPending = 'redraw';
          this._updateAfterDelay();
        } else {
          this._stateChanged = false;
          if (next) this._refreshForEval(next);
        }
      }
    }
  }

  private _draw(renderData: ChartRenderData) {
    if (!this._chart || !this._config) return;
    const option = buildChartOption(this._config, this._hass, this._graphs, renderData);
    // `legend.show` set in `echarts_config` hands the legend over to ECharts (true) or hides it (false)
    this._legendItems =
      this._config.echarts_config?.legend?.show !== undefined
        ? []
        : getLegendItems(this._config, this._hass, renderData);
    // Merged so that the state kept by ECharts (zoom, legend selection, ...) survives the updates
    this._chart.setOption(option, { replaceMerge: ['visualMap'] });
    this._placeExtremaLabels(renderData);
  }

  /*
    The extrema labels go below the line only if they fit above the x axis, which depends on the y axes ECharts
    picks while drawing: once drawn, place them again and draw them again if they moved.
  */
  private _placeExtremaLabels(renderData: ChartRenderData) {
    if (!this._chart || !this._config || !this._lastSpan) return;
    if (!this._config.series_in_graph.some((serie) => serie.show.extremas)) return;
    this._extremaPlots = this._drawnExtremaPlots();
    const markPoints = this._computeMinMaxPointsAnnotations(this._lastSpan.start, this._lastSpan.end, renderData.theme);
    if (JSON.stringify(markPoints) === JSON.stringify(renderData.markPoints)) return;
    renderData.markPoints = markPoints;
    const option = buildChartOption(this._config, this._hass, this._graphs, renderData);
    this._chart.setOption(option, { replaceMerge: ['visualMap'] });
  }

  // The y axis each series of the chart is drawn on, with the plot area: undefined before the chart is drawn
  private _drawnExtremaPlots(): (ExtremaPlot | undefined)[] {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const model = (this._chart as any)?.getModel?.();
    const rect = model?.getComponent('grid', 0)?.coordinateSystem?.getRect?.();
    if (!model || !rect) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const axes = (this._config?.series_in_graph || []).map((_, index): any => {
      const axis = model.getComponent('yAxis', this._seriesYAxisIndex[index] || 0)?.axis;
      const extent = axis?.scale?.getExtent?.();
      return extent ? { min: extent[0], max: extent[1], reversed: !!axis.inverse } : undefined;
    });
    return axes.map((_, index) => extremaPlot(axes, index, rect.height, rect.y));
  }

  /*
    Draws the chart again from the data of the last update: the y-axes' automatic range is computed again for the
    series shown, and the formatters (the `EVAL:` ones too) run again.
  */
  private _redraw() {
    const renderData = this._lastRenderData;
    if (!this._chart || !this._config || !renderData) return;
    try {
      if (this._yAxisConfig && this._lastSpan) {
        renderData.yAxisMinMax = this._computeYAxisAutoMinMax(this._lastSpan.start, this._lastSpan.end);
      }
      this._draw(renderData);
    } catch (err) {
      log(err);
    }
  }

  // The time range series `index` shows over the chart's `start`..`end`: moved by its offset (see offsetWindow)
  private _seriesWindow(index: number, start: Date, end: Date): [number, number] {
    const shift = this._seriesOffset[index] || 0;
    return [start.getTime() + shift, this._seriesOffsetEnd[index] ?? end.getTime() + shift];
  }

  /*
    Where a point of series `index` is drawn: moved by its time_delta (when `timeDelta`), its offset (see
    offsetPointTime) and to the chart's time zone (when `chartTime`). undefined for a point the chart has no date for.
  */
  private _drawnAt(index: number, chartTime = true, timeDelta = true): (ts: number) => number | undefined {
    const offset = this._seriesOffsetDuration[index];
    const delta = timeDelta ? this._seriesTimeDelta[index] || 0 : 0;
    const timezone = isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
    return (ts) => {
      const moved = offset ? offsetPointTime(ts + delta, offset, timezone) : ts + delta;
      return moved === undefined || !chartTime ? moved : this._chartTime(moved);
    };
  }

  // An entity changed state: update the data once Home Assistant's recorder has written it in the history
  private _updateAfterDelay() {
    this._updating = true;
    setTimeout(() => this._updateData(), this._updateDelay);
  }

  private _chartTime(ts: number): number {
    return this._toChartTime ? this._toChartTime(ts) : ts;
  }

  /* The band of a rangeArea series as the chart draws it: moved like its history, extended, aligned and inverted */
  private _rangeAreaData(
    serie: ChartCardSeriesConfig,
    points: RangePoint[],
    end: Date,
    now: Date,
  ): RangePoint[] {
    if (points.length === 0) return [];
    let data: RangePoint[] = offsetData(points, this._drawnAt(serie.index));
    const lastPoint = data[data.length - 1];
    const extendTo =
      serie.extend_to === 'end'
        ? this._chartTime(end.getTime())
        : serie.extend_to === 'now'
        ? this._chartTime(now.getTime())
        : undefined;
    if (extendTo !== undefined && lastPoint[0] < extendTo) data.push([extendTo, lastPoint[1]]);
    const groupBy = serie.group_by;
    if (groupBy.func !== 'raw' && groupBy.align && groupBy.align !== 'start') {
      data = alignBuckets(data, parseDuration(groupBy.duration, `series[${serie.index}].group_by.duration`), groupBy.align);
    }
    return serie.invert ? invertRange(data) : data;
  }

  /*
    The candles of a candlestick series as the chart draws them: moved like its history, aligned and inverted. Not
    extended (`extend_to`): a copy of the last candle would be a candle that never was.
  */
  private _candleData(serie: ChartCardSeriesConfig, points: CandlePoint[]): CandlePoint[] {
    if (points.length === 0) return [];
    let data: CandlePoint[] = offsetData(points, this._drawnAt(serie.index));
    const groupBy = serie.group_by;
    if (groupBy.func !== 'raw' && groupBy.align && groupBy.align !== 'start') {
      data = alignBuckets(data, parseDuration(groupBy.duration, `series[${serie.index}].group_by.duration`), groupBy.align);
    }
    return serie.invert ? invertCandles(data) : data;
  }

  // The values of each series' color_threshold for this update: `80%` follows the series' range over the span,
  // entities and `EVAL:` functions the states of the moment
  private _resolveThresholds(start: Date, end: Date) {
    this._config?.series.forEach((serie, index) => {
      const parsed = this._thresholds[index];
      if (!parsed) return;
      const range = this._graphs?.[index]?.minMaxWithTimestampForYAxis(...this._seriesWindow(index, start, end));
      const [min, max] = [range?.min[1], range?.max[1]];
      serie.thresholds = resolveThresholds(
        parsed,
        typeof min === 'number' && typeof max === 'number' ? { min, max } : undefined,
      );
    });
  }

  /*
    Selected range of the brush: follows the end of the chart when the selection is at the end,
    otherwise keeps the selection where the user put it.
  */
  private _computeBrushWindow(min: number, max: number): [number, number] {
    const span = this._brushSelectionSpan ? this._brushSelectionSpan : this._graphSpan / 4;
    const previousRange = this._brushRange;
    const previousWindow = this._brushWindow;
    this._brushRange = [min, max];
    const atEnd =
      previousRange &&
      previousWindow &&
      Math.abs(previousWindow[1] - previousRange[1]) <= Math.max(1000, (previousRange[1] - previousRange[0]) / 1000);
    if (!previousWindow || atEnd) {
      this._brushWindow = [Math.max(min, max - span), max];
    } else {
      const [currentMin, currentMax] = previousWindow;
      this._brushWindow =
        currentMin < min ? [min, Math.min(max, min + (currentMax - currentMin))] : [currentMin, currentMax];
    }
    return this._brushWindow;
  }

  private _computeMinMaxPointsAnnotations(
    start: Date,
    end: Date,
    theme: ChartRenderData['theme'],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): any[][] {
    const sameDay =
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate();
    return (
      this._config?.series_in_graph.map((serie, index) => {
        if (!serie.show.extremas) return [];
        const { min, max } = this._graphs?.[serie.index]?.minMaxWithTimestamp(
          ...this._seriesWindow(serie.index, start, end),
          -(this._seriesTimeDelta[serie.index] || 0),
        ) || {
          min: [0, null],
          max: [0, null],
        };
        const bgColor = computeColor(this._colors[index], this);
        const txtColor = computeTextColor(bgColor);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const extremas: any[] = [];
        if (min[0] && ['min', 'min+time', true, 'time'].includes(serie.show.extremas)) {
          const withTime = serie.show.extremas === 'time' || serie.show.extremas === 'min+time';
          extremas.push(
            ...this._getPointAnnotationStyle(
              min,
              this._drawnAt(serie.index, true, false),
              bgColor,
              txtColor,
              theme,
              serie,
              serie.invert,
              sameDay,
              withTime,
              'min',
              this._extremaPlots[index],
            ),
          );
        }
        if (max[0] && ['max', 'max+time', true, 'time'].includes(serie.show.extremas)) {
          const withTime = serie.show.extremas === 'time' || serie.show.extremas === 'max+time';
          extremas.push(
            ...this._getPointAnnotationStyle(
              max,
              this._drawnAt(serie.index, true, false),
              bgColor,
              txtColor,
              theme,
              serie,
              serie.invert,
              sameDay,
              withTime,
              'max',
              this._extremaPlots[index],
            ),
          );
        }
        return extremas;
      }) || []
    );
  }

  private _getPointAnnotationStyle(
    value: HistoryPoint,
    // Where the point is drawn (see _drawnAt): undefined for a 29 February the chart doesn't show
    drawnAt: (ts: number) => number | undefined,
    bgColor: string,
    txtColor: string,
    theme: ChartRenderData['theme'],
    serie: ChartCardSeriesConfig,
    invert = false,
    sameDay: boolean,
    withTime: boolean,
    which: 'min' | 'max',
    plot?: ExtremaPlot,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const points: any[] = [];
    const x = drawnAt(value[0]);
    if (x === undefined) return points;
    const coord = [x, invert && value[1] ? -value[1] : value[1]];
    // Under the lowest point of a line and over its highest one, so that the labels don't cover the line around it,
    // unless they don't fit there. The time label is past the value label.
    const below = extremaLabelOffsets(coord[1], extremaOnLowSide(which, serie, coord[1]), withTime, plot).value > 0;
    const position = below ? 'bottom' : 'top';
    points.push({
      coord,
      symbol: 'circle',
      symbolSize: 8,
      itemStyle: { color: theme.background, borderColor: bgColor, borderWidth: 2 },
      label: {
        show: true,
        position,
        distance: 6,
        formatter: myFormatNumber(value[1], this._hass?.locale, serie.float_precision) || '',
        color: txtColor,
        backgroundColor: bgColor,
        borderColor: theme.background,
        borderWidth: 2,
        borderRadius: 3,
        padding: [2, 4],
        fontSize: 11,
      },
    });
    if (withTime) {
      let bgColorTime = new TinyColor(theme.background);
      bgColorTime =
        bgColorTime.isValid && bgColorTime.getLuminance() > 0.5 ? bgColorTime.darken(20) : bgColorTime.lighten(20);
      const txtColorTime = computeTextColor(bgColorTime.toHexString());
      let options: Intl.DateTimeFormatOptions = { timeStyle: 'medium' };
      if (!sameDay) {
        options.dateStyle = 'medium';
      }
      const hours12: Intl.DateTimeFormatOptions = is12Hour(this._config, this._hass)
        ? { hour12: true }
        : { hourCycle: 'h23' };
      options = { ...options, ...hours12 };
      const lang = getLang(this._config, this._hass);
      points.push({
        coord,
        symbol: 'circle',
        symbolSize: 0,
        label: {
          show: true,
          position,
          distance: 26,
          formatter: `${Intl.DateTimeFormat(lang, options).format(this._chartTime(value[0]))}`,
          color: txtColorTime,
          backgroundColor: bgColorTime.toHexString(),
          borderRadius: 2,
          padding: [2, 4],
          fontSize: 8,
          fontWeight: 200,
        },
      });
    }
    return points;
  }

  private _computeNowAnnotation(start: Date, end: Date, now: Date): ChartRenderData['now'] {
    // Once the arrows of the range_selector moved the chart, now shows only when it is in the window
    const real = Date.now();
    const nowShown = this._rangeShift === 0 || (real >= start.getTime() && real <= end.getTime());
    if (this._config?.now?.show && nowShown) {
      return {
        x: now.getTime(),
        color: computeColor(this._config.now.color || 'var(--primary-color)', this),
        label: this._config.now.label,
      };
    }
    return undefined;
  }

  // `hidden`: the positions in `series_in_graph` of the series hidden from the legend, left out of the range
  private _computeYAxisAutoMinMax(start: Date, end: Date, hidden = this._hiddenSeries()): MinMax[] | undefined {
    if (!this._config || !this._yAxisConfig) return undefined;
    this._rangeHiddenSeries = hidden;
    return this._yAxisConfig.map((yaxis) => {
      const result: MinMax = {};
      if (yaxis.min_type === minmax_type.FIXED) result.min = yaxis.min as number;
      if (yaxis.max_type === minmax_type.FIXED) result.max = yaxis.max as number;
      // a plain `auto` bound is left to ECharts, which rounds it to a nice value
      const computeMin =
        yaxis.min_type !== minmax_type.FIXED && (yaxis.min_type !== minmax_type.AUTO || yaxis.align_to !== undefined);
      const computeMax =
        yaxis.max_type !== minmax_type.FIXED && (yaxis.max_type !== minmax_type.AUTO || yaxis.align_to !== undefined);
      if (!computeMin && !computeMax) return result;
      const series = this._config ? axisSeries(this._config, yaxis, hidden) : [];
      const minMax = series.map(({ index: id }) => {
        const lMinMax = this._graphs?.[id]?.minMaxWithTimestampForYAxis(...this._seriesWindow(id, start, end));
        if (!lMinMax) return undefined;
        if (this._config?.series[id].invert) {
          const cmin = lMinMax.min[1];
          const cmax = lMinMax.max[1];
          if (cmin !== null) {
            lMinMax.max[1] = -cmin;
          }
          if (cmax !== null) {
            lMinMax.min[1] = -cmax;
          }
        }
        return lMinMax;
      });
      let min: number | null = null;
      let max: number | null = null;
      minMax.forEach((elt) => {
        if (!elt) return;
        if (min === undefined || min === null) {
          min = elt.min[1];
        } else if (elt.min[1] !== null && min > elt.min[1]) {
          min = elt.min[1];
        }
        if (max === undefined || max === null) {
          max = elt.max[1];
        } else if (elt.max[1] !== null && max < elt.max[1]) {
          max = elt.max[1];
        }
      });
      if (this._config?.stacked) {
        // Stacked series are drawn on top of each other: make room for the whole stack
        const stacked = stackedMinMax(
          series.flatMap((serie) => {
            const history = this._graphs?.[serie.index]?.history;
            if (!history) return [];
            const [from, to] = this._seriesWindow(serie.index, start, end);
            const points = stackedPoints(serie, history, from, to, 0, this._drawnAt(serie.index, false));
            return [{ ...points, group: stackName(serie, serie.type === 'column' ? 'bar' : 'line') }];
          }),
        );
        if (stacked) {
          min = min === null ? stacked.min : Math.min(min, stacked.min);
          max = max === null ? stacked.max : Math.max(max, stacked.max);
        }
      }
      if (yaxis.align_to !== undefined) {
        if (min !== null && yaxis.min_type !== minmax_type.FIXED) {
          if (min % yaxis.align_to !== 0) {
            min = min >= 0 ? min - (min % yaxis.align_to) : -(yaxis.align_to + (min % yaxis.align_to) - min);
          }
        }
        if (max !== null && yaxis.max_type !== minmax_type.FIXED) {
          if (max % yaxis.align_to !== 0) {
            max = max >= 0 ? yaxis.align_to - (max % yaxis.align_to) + max : max - (max % yaxis.align_to);
          }
        }
      }
      if (min !== null && computeMin) {
        result.min = applyYAxisBound(true, min, yAxisBound(yaxis, true));
      }
      if (max !== null && computeMax) {
        result.max = applyYAxisBound(false, max, yAxisBound(yaxis, false));
      }
      return result;
    });
  }

  /*
    chart_type: timeline: one row per series shown in the chart, one bar per state, and the
    current state of each series for the header.
  */
  private _timelineSeries(start: Date, end: Date, now: Date, names: string[]): TimelineRowData[] {
    const config = this._config;
    if (!config) return [];
    const colors = new StateColors(
      config.color_list || DEFAULT_COLORS,
      config.series.map((serie) => serie.state_map),
    );
    const chartStart = this._chartTime(start.getTime());
    const chartEnd = this._chartTime(end.getTime());
    const chartNow = this._chartTime(now.getTime());
    const rows: TimelineRow[] = [];
    const headerText: ({ label: string; color: string } | null)[] = [];
    this._graphs?.forEach((graph, index) => {
      const serie = config.series[index];
      if (!graph) return;
      const states = offsetData(graph.states, this._drawnAt(index));
      const format = this._stateFormatter(serie);
      const row: TimelineRow = { name: '', segments: [], stateMap: serie.state_map, format };
      if (states.length > 0) {
        const rowEnd = timelineRowEnd(serie.extend_to, states[states.length - 1][0], chartNow, chartEnd);
        row.segments = toSegments(states, chartStart, rowEnd);
      }
      const current = graph.lastStateText;
      // Colors are given in row order, so that a state gets the same color in the header and the chart
      const colorOf = (state: string) => computeColor(colors.color(state, serie.state_map), this);
      if (serie.show.in_chart) {
        row.name = names[rows.length] ?? '';
        rows.push(row);
      }
      headerText[index] =
        current === null ? null : { label: stateLabel(current, serie.state_map, format), color: colorOf(current) };
    });
    this._headerText = headerText;
    return timelineSeries(
      rows,
      colors,
      (color) => computeColor(color, this),
      computeColor('var(--primary-text-color)', this),
    );
  }

  // Home Assistant's own text for a state of the series' entity or attribute ("Open" for a door's "on")
  private _stateFormatter(serie: ChartCardSeriesConfig): ((state: string) => string) | undefined {
    const hass = this._hass as
      | (HomeAssistant & {
          formatEntityState?: (stateObj: HassEntityState, state?: string) => string;
          formatEntityAttributeValue?: (stateObj: HassEntityState, attribute: string, value?: unknown) => string;
        })
      | undefined;
    const stateObj = hass?.states[serie.entity];
    // With a transform, the states are the transform's results, not the entity's: shown as they are
    if (!hass || !stateObj || serie.transform) return undefined;
    const attribute = serie.attribute;
    if (attribute) {
      if (!hass.formatEntityAttributeValue) return undefined;
      return (state) => hass.formatEntityAttributeValue?.(stateObj, attribute, state) ?? state;
    }
    if (!hass.formatEntityState) return undefined;
    return (state) => hass.formatEntityState?.(stateObj, state) ?? state;
  }

  private _computeHeaderStateColor(serie: ChartCardSeriesConfig, value: number | null): string {
    let color = '';
    if (this._config?.header?.colorize_states) {
      if (
        serie.show.header_color_threshold &&
        serie.thresholds &&
        serie.thresholds.length > 0 &&
        value !== null
      ) {
        color = headerThresholdColor(serie, value, this._headerColors[serie.index], this) || '';
      } else {
        // The color is used as-is here: when it is a CSS variable, the browser resolves it itself, and computeColor()
        // reads those variables from this very element, so the chart and the header always match.
        return this._headerColors && this._headerColors.length > 0 ? `color: ${this._headerColors[serie.index]};` : '';
      }
    }
    return color ? `color: ${color};` : '';
  }

  private _computeLastState(value: number | null, index: number): string | number | null {
    if (value === null) return value;
    return myFormatNumber(value, this._hass?.locale, this._config?.series[index].float_precision);
  }

  /*
    Makes the chart end at the last timestamp of the data when everything displayed is a
    column and group_by is enabled for every serie, unless a serie is drawn at the middle or
    the end of its buckets (group_by.align). With `aligned: false`, the start of the last
    bucket whatever the align, which is where column padding stops.
  */
  private _findEndOfChart(end: Date, brush: boolean, aligned = true): number {
    const series = (brush ? this._config?.series_in_brush : this._config?.series_in_graph) || [];
    // `end` is in chart time, which the browser's time zone shows: calendar durations are counted there.
    return groupedChartEnd(end.getTime(), chartBuckets(series, aligned));
  }

  /**
   * The time range the chart shows now. Also sets how far each series `offset` moves it (_seriesOffset) and
   * where that series stops (_seriesOffsetEnd): a calendar offset (`-1month`) moves it by the length of the
   * months before its start, and stops at the end of that month.
   */
  private _getSpanDates(): { start: Date; end: Date } {
    const timezone = isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
    const { start, end } = spanDates(
      this._viewNow(),
      this._graphSpanDuration,
      this._config?.span,
      this._offset,
      timezone,
    );
    this._seriesOffsetDuration.forEach((offset, index) => {
      if (!offset) return;
      const window = offsetWindow(start.getTime(), end.getTime(), offset, timezone);
      this._seriesOffset[index] = window.shift;
      this._seriesOffsetEnd[index] = window.end;
    });
    return { start, end };
  }

  private _handleAction(
    ev: CustomEvent<ActionHandlerDetail | undefined>,
    actions: ActionsConfig | undefined,
    entity: string,
    chartName?: string,
  ) {
    const action = ev.detail?.action;
    if (!this._hass || (action !== 'tap' && action !== 'hold' && action !== 'double_tap')) return;
    // `toggle-series`, the card's own action: hides the series in the chart, or shows it again
    if (gestureAction(actions, action)?.action === TOGGLE_SERIES) {
      if (chartName !== undefined) this._toggleSeries(chartName);
      return;
    }
    fireEvent(this, 'hass-action', { config: { ...actions, entity }, action });
  }

  private _handleTitleAction(ev: CustomEvent<ActionHandlerDetail | undefined>) {
    const action = ev.detail?.action;
    if (!this._hass || (action !== 'tap' && action !== 'hold' && action !== 'double_tap')) return;
    fireEvent(this, 'hass-action', { config: { ...this._config?.header?.title_actions }, action });
  }

  public getCardSize(): number {
    return 3;
  }

  public getGridOptions() {
    return sectionGridOptions(this._rawConfig?.section_mode);
  }

  // Home Assistant's layout for the card: `grid` in a section, given after the config
  public set layout(layout: string | undefined) {
    if (layout === this._layout) return;
    this._layout = layout;
    if (this._givenConfig && this._rawConfig?.section_mode === undefined) this.setConfig(this._givenConfig);
  }

  public get layout() {
    return this._layout;
  }

  // The card the card picker adds (stub-config.ts)
  static getStubConfig(hass: HomeAssistant, entities: string[], entitiesFallback: string[]) {
    return stubConfig(hass, entities, entitiesFallback);
  }

  // The visual editor (editor.ts)
  static getConfigElement() {
    return document.createElement('echarts-card-editor');
  }
}

// Configure the preview in the Lovelace card picker
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'echarts-card',
  name: 'ECharts Card',
  preview: true,
  description: 'A graph card based on Apache ECharts',
  getEntitySuggestion,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function checkNoApexConfig(config: any) {
  const where: string[] = [];
  if (config?.apex_config !== undefined) where.push('apex_config');
  if (config?.brush?.apex_config !== undefined) where.push('brush.apex_config');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  config?.yaxis?.forEach?.((yaxis: any, index: number) => {
    if (yaxis?.apex_config !== undefined) where.push(`yaxis[${index}].apex_config`);
  });
  if (where.length) {
    throw new Error(
      `${where.join(
        ', ',
      )}: echarts-card uses Apache ECharts instead of ApexCharts and 'apex_config' is not supported. ` +
        `Use 'echarts_config' with ECharts options instead (https://echarts.apache.org/en/option.html).`,
    );
  }
}
