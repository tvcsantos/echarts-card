import 'array-flat-polyfill';
import { LitElement, html, TemplateResult, PropertyValues, CSSResultGroup } from 'lit';
import { property, customElement, eventOptions } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ClassInfo, classMap } from 'lit/directives/class-map.js';
import {
  ChartCardConfig,
  ChartCardSeriesConfig,
  ChartCardYAxis,
  EntityCachePoints,
  EntityEntryCache,
  HistoryPoint,
  minmax_type,
} from './types';
import { handleAction, HomeAssistant } from 'custom-card-helpers';
import localForage from 'localforage';
import * as pjson from '../package.json';
import {
  computeColor,
  computeColors,
  computeName,
  computeTextColor,
  computeUom,
  decompress,
  formatDate,
  getLang,
  getPercentFromValue,
  interpolateColor,
  is12Hour,
  log,
  mergeConfigTemplates,
  mergeDeep,
  mergeDeepConfig,
  myFormatNumber,
  offsetData,
  prettyPrintTime,
  truncateFloat,
  validateInterval,
  validateOffset,
  getLovelace,
  isUsingServerTimezone,
  computeTimezoneDiffWithLocal,
} from './utils';
import echarts, { ECharts } from './echarts';
import { Ripple } from '@material/mwc-ripple';
import { stylesCard } from './styles';
import { HassEntity } from 'home-assistant-js-websocket';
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
} from './chart-options';
import GraphEntry from './graphEntry';
import { createCheckers } from 'ts-interface-checker';
import {
  ActionsConfig,
  ChartCardColorThreshold,
  ChartCardExternalConfig,
  ChartCardSeriesExternalConfig,
} from './types-config';
import exportedTypeSuite from './types-config-ti';
import {
  DEFAULT_FILL_RAW,
  DEFAULT_SHOW_IN_CHART,
  DEFAULT_SHOW_IN_HEADER,
  DEFAULT_SHOW_IN_LEGEND,
  DEFAULT_SHOW_LEGEND_VALUE,
  DEFAULT_SHOW_NAME_IN_HEADER,
  DEFAULT_SHOW_NULL_IN_HEADER,
  DEFAULT_SHOW_ZERO_IN_HEADER,
  DEFAULT_SHOW_OFFSET_IN_NAME,
  DEFAULT_UPDATE_DELAY,
  moment,
  NO_VALUE,
  TIMESERIES_TYPES,
} from './const';
import {
  DEFAULT_COLORS,
  DEFAULT_DURATION,
  DEFAULT_FUNC,
  DEFAULT_GROUP_BY_FILL,
  DEFAULT_GRAPH_SPAN,
  DEFAULT_SERIE_TYPE,
  HOUR_24,
} from './const';
import parse from 'parse-duration';
import tinycolor from '@ctrl/tinycolor';
import { actionHandler } from './action-handler-directive';
import { OverrideFrontendLocaleData } from './types-ha';

/* eslint no-console: 0 */
console.info(
  `%c ECHARTS-CARD %c v${pjson.version} `,
  'color: orange; font-weight: bold; background: black',
  'color: white; font-weight: bold; background: dimgray',
);

// Exposed so that `EVAL:` functions in `echarts_config` can use the ECharts API (eg. echarts.graphic.LinearGradient)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
if (!(globalThis as any).echarts) (globalThis as any).echarts = echarts;

localForage.config({
  name: 'echarts-card',
  version: 1.0,
  storeName: 'entity_history_cache',
  description: 'echarts-card uses caching for the entity history',
});

localForage
  .iterate((data, key) => {
    const value: EntityEntryCache = key.endsWith('-raw') ? data : decompress(data);
    if (value.card_version !== pjson.version) {
      localForage.removeItem(key);
    }
    const start = new Date();
    start.setTime(start.getTime() - value.span);
    if (new Date(value.last_fetched) < start) {
      localForage.removeItem(key);
    }
  })
  .catch((err) => {
    console.warn('Purging has errored: ', err);
  });

@customElement('echarts-card')
// eslint-disable-next-line @typescript-eslint/no-unused-vars
class ChartsCard extends LitElement {
  private _hass?: HomeAssistant;

  private _chart?: ECharts;

  private _resizeObserver?: ResizeObserver;

  private _resizeFrame?: number;

  private _loaded = false;

  @property({ type: Boolean }) private _updating = false;

  // an update could not run (another one was running or the page was hidden): it is done as soon as possible
  private _updateQueued = false;

  private _isPageVisible = typeof document === 'undefined' || document.visibilityState !== 'hidden';

  private _graphs: (GraphEntry | undefined)[] | undefined;

  @property({ attribute: false }) private _config?: ChartCardConfig;

  private _entities: HassEntity[] = [];

  private _interval?: number;

  private _intervalTimeout?: NodeJS.Timeout;

  private _colors: string[] = [];

  private _brushColors: string[] = [];

  private _headerColors: string[] = [];

  private _graphSpan: number = HOUR_24;

  private _offset = 0;

  @property({ attribute: false }) private _headerState: (number | null)[] = [];

  private _dataLoaded = false;

  private _seriesOffset: number[] = [];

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

  private _serverTimeOffset = 0;

  @property({ attribute: false }) _lastUpdated: Date = new Date();

  @property({ type: Boolean }) private _warning = false;

  @property({ attribute: false }) private _legendItems: LegendItem[] = [];

  // selection state of the series in the legend (name => visible)
  @property({ attribute: false }) private _legendSelected: Record<string, boolean> = {};

  public connectedCallback() {
    super.connectedCallback();
    document.addEventListener('visibilitychange', this._handleVisibilityChange);
    this._isPageVisible = document.visibilityState !== 'hidden';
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
      // Valid because setConfig has been done.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      this._intervalTimeout = setInterval(() => this._updateOnInterval(), this._interval!);
    }
  }

  disconnectedCallback() {
    document.removeEventListener('visibilitychange', this._handleVisibilityChange);
    if (this._intervalTimeout) {
      clearInterval(this._intervalTimeout);
    }
    this._resizeObserver?.disconnect();
    this._updating = false;
    super.disconnectedCallback();
  }

  // No update while the page is hidden: the data is refreshed once it is visible again
  private _handleVisibilityChange = (): void => {
    const visible = document.visibilityState !== 'hidden';
    if (visible === this._isPageVisible) return;
    this._isPageVisible = visible;
    if (visible) this._flushQueued();
  };

  // Runs the update which could not be done earlier, if there is one and if it can be done now
  private _flushQueued(delay = 0): void {
    if (!this._updateQueued || this._updating || !this._hass || !this.isConnected || !this._isPageVisible) return;
    this._updateQueued = false;
    this._updating = true;
    const run = () => {
      this._updateData().finally(() => this._flushQueued(this._config?.update_interval ? 0 : this._updateDelay));
    };
    if (delay > 0) {
      setTimeout(run, delay);
    } else {
      run();
    }
  }

  private _updateOnInterval(): void {
    if (this._dataLoaded && !this._isPageVisible) {
      this._updateQueued = true;
      return;
    }
    if (!this._updating && this._hass) {
      this._updating = true;
      this._updateData().finally(() => this._flushQueued());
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
    this._updateData()
      .then(() => {
        if (this._config?.experimental?.hidden_by_default) {
          const names = getSeriesNames(this._config, this._hass);
          this._config.series_in_graph.forEach((serie, index) => {
            if (serie.show.hidden_by_default) {
              this._chart?.dispatchAction({ type: 'legendUnSelect', name: names[index] });
            }
          });
        }
      })
      .finally(() => this._flushQueued(this._config?.update_interval ? 0 : this._updateDelay));
  }

  public set hass(hass: HomeAssistant) {
    this._hass = hass;
    if (!this._config || !this._graphs || !hass) return;

    this._graphs.map((graph) => {
      if (graph) graph.hass = hass;
    });

    let updated = false;
    let rawHeaderStatesUpdated = false;
    this._config.series.forEach((serie, index) => {
      const entityState = (hass && hass.states[serie.entity]) || undefined;
      if (!entityState) {
        this._entities[index] = entityState;
      } else if (entityState && this._entities[index] !== entityState) {
        this._entities[index] = entityState;
        updated = true;
        if (this._graphs && this._graphs[index]) {
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          this._graphs[index]!.hass = this._hass!;
        }
        if (serie.show.in_header === 'raw') {
          this._headerState[index] = truncateFloat(
            serie.attribute ? entityState.attributes[serie.attribute] : entityState.state,
            serie.float_precision,
          ) as number;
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
      if (!this._config.update_interval) {
        if (this._dataLoaded && (this._updating || !this._isPageVisible)) {
          // not lost: done once the running update is finished or the page is visible again
          this._updateQueued = true;
        } else if (!this._updating) {
          if (!this._dataLoaded) {
            this._firstDataLoad();
          } else {
            this._updating = true;
            // give time to HA's recorder component to write the data in the history
            setTimeout(() => {
              this._updateData().finally(() => this._flushQueued(this._updateDelay));
            }, this._updateDelay);
          }
        }
      }
    }
  }

  private _reset() {
    if (this._chart) {
      this._resizeObserver?.disconnect();
      this._resizeObserver = undefined;
      this._chart.dispose();
      this._chart = undefined;
      this._loaded = false;
      this._dataLoaded = false;
      this._updating = false;
      this._serverTimeOffset = 0;
      this._brushRange = undefined;
      this._brushWindow = undefined;
      this._legendSelected = {};
    }
    if (this._config && this._hass && !this._loaded) {
      this._initialLoad();
    }
  }

  public setConfig(config: ChartCardExternalConfig) {
    let configDup: ChartCardExternalConfig = JSON.parse(JSON.stringify(config));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if ((configDup as any).entities) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      configDup.series = (configDup as any).entities;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (configDup as any).entities;
    }
    configDup = configDup as ChartCardExternalConfig;
    try {
      if (configDup.config_templates) {
        configDup.config_templates =
          configDup.config_templates && Array.isArray(configDup.config_templates)
            ? configDup.config_templates
            : [configDup.config_templates];
        configDup = mergeConfigTemplates(getLovelace(), configDup);
      }
      checkNoApexConfig(configDup);
      const { ChartCardExternalConfig } = createCheckers(exportedTypeSuite);
      if (!configDup.experimental?.disable_config_validation) {
        ChartCardExternalConfig.strictCheck(configDup);
      }
      if (configDup.all_series_config) {
        configDup.series.forEach((serie, index) => {
          const allDup = JSON.parse(JSON.stringify(configDup.all_series_config));
          configDup.series[index] = mergeDeepConfig(allDup, serie);
        });
      }
      // the card can be configured several times (eg. in the editor): start from the defaults
      this._interval = undefined;
      this._graphSpan = HOUR_24;
      this._offset = 0;
      this._brushSelectionSpan = 0;
      this._seriesOffset = [];
      this._seriesTimeDelta = [];
      this._updateDelay = DEFAULT_UPDATE_DELAY;
      this._headerColors = [];
      if (configDup.update_interval) {
        this._interval = validateInterval(configDup.update_interval, 'update_interval');
      }
      if (configDup.graph_span) {
        this._graphSpan = validateInterval(configDup.graph_span, 'graph_span');
      }
      if (configDup.span?.offset) {
        this._offset = validateOffset(configDup.span.offset, 'span.offset');
      }
      if (configDup.span?.end && configDup.span?.start) {
        throw new Error(`span: Only one of 'start' or 'end' is allowed.`);
      }
      if (configDup.brush?.selection_span) {
        this._brushSelectionSpan = validateInterval(configDup.brush.selection_span, 'brush.selection_span');
      }
      configDup.series.forEach((serie, index) => {
        if (serie.offset) {
          this._seriesOffset[index] = validateOffset(serie.offset, `series[${index}].offset`);
        }
        if (serie.time_delta) {
          this._seriesTimeDelta[index] = validateOffset(serie.time_delta, `series[${index}].time_delta`);
        }
      });
      if (configDup.update_delay) {
        this._updateDelay = validateInterval(configDup.update_delay, `update_delay`);
      }

      this._config = mergeDeep(
        {
          graph_span: DEFAULT_GRAPH_SPAN,
          cache: true,
          useCompress: false,
          show: { loading: true },
        },
        configDup,
      );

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
          if (!this._headerColors[index]) {
            this._headerColors[index] = defColors[index % defColors.length];
          }
          if (serie.color) {
            this._headerColors[index] = serie.color;
          }
          serie.fill_raw = serie.fill_raw || DEFAULT_FILL_RAW;
          serie.extend_to = serie.extend_to !== undefined ? serie.extend_to : 'end';
          serie.type = this._config?.chart_type ? undefined : serie.type || DEFAULT_SERIE_TYPE;
          if (!serie.group_by) {
            serie.group_by = { duration: DEFAULT_DURATION, func: DEFAULT_FUNC, fill: DEFAULT_GROUP_BY_FILL };
          } else {
            serie.group_by.duration = serie.group_by.duration || DEFAULT_DURATION;
            serie.group_by.func = serie.group_by.func || DEFAULT_FUNC;
            serie.group_by.fill = serie.group_by.fill || DEFAULT_GROUP_BY_FILL;
          }
          if (!serie.show) {
            serie.show = {
              in_legend: DEFAULT_SHOW_IN_LEGEND,
              legend_value: DEFAULT_SHOW_LEGEND_VALUE,
              in_header: DEFAULT_SHOW_IN_HEADER,
              in_chart: DEFAULT_SHOW_IN_CHART,
              name_in_header: DEFAULT_SHOW_NAME_IN_HEADER,
              null_in_header: DEFAULT_SHOW_NULL_IN_HEADER,
              zero_in_header: DEFAULT_SHOW_ZERO_IN_HEADER,
              offset_in_name: DEFAULT_SHOW_OFFSET_IN_NAME,
            };
          } else {
            serie.show.in_legend = serie.show.in_legend === undefined ? DEFAULT_SHOW_IN_LEGEND : serie.show.in_legend;
            serie.show.legend_value =
              serie.show.legend_value === undefined ? DEFAULT_SHOW_LEGEND_VALUE : serie.show.legend_value;
            serie.show.in_chart = serie.show.in_chart === undefined ? DEFAULT_SHOW_IN_CHART : serie.show.in_chart;
            serie.show.in_header =
              serie.show.in_header === undefined
                ? !serie.show.in_chart && serie.show.in_brush
                  ? false
                  : DEFAULT_SHOW_IN_HEADER
                : serie.show.in_header;
            serie.show.name_in_header =
              serie.show.name_in_header === undefined ? DEFAULT_SHOW_NAME_IN_HEADER : serie.show.name_in_header;
            serie.show.null_in_header =
              serie.show.null_in_header === undefined ? DEFAULT_SHOW_NULL_IN_HEADER : serie.show.null_in_header;
            serie.show.zero_in_header =
              serie.show.zero_in_header === undefined ? DEFAULT_SHOW_ZERO_IN_HEADER : serie.show.zero_in_header;
            serie.show.offset_in_name =
              serie.show.offset_in_name === undefined ? DEFAULT_SHOW_OFFSET_IN_NAME : serie.show.offset_in_name;
          }
          validateInterval(serie.group_by.duration, `series[${index}].group_by.duration`);
          if (serie.color_threshold && serie.color_threshold.length > 0) {
            const sorted: ChartCardColorThreshold[] = JSON.parse(JSON.stringify(serie.color_threshold));
            sorted.sort((a, b) => (a.value < b.value ? -1 : 1));
            serie.color_threshold = sorted;
          }

          if (serie.entity) {
            const editMode = getLovelace()?.editMode;
            // disable caching for editor
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            const caching = editMode === true ? false : this._config!.cache;
            const graphEntry = new GraphEntry(
              index,
              // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
              this._graphSpan!,
              // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
              caching,
              serie,
              this._config?.span,
            );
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
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            this._config!.series_in_graph.push(serie);
          }
          if (this._config?.experimental?.brush && serie.show.in_brush) {
            this._brushColors.push(this._headerColors[index]);
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            this._config!.series_in_brush.push(serie);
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
        this._yAxisConfig = this._generateYAxisConfig(this._config);
        if (this._yAxisConfig) {
          this._yAxisConfig.forEach((yaxis) => {
            [yaxis.min, yaxis.min_type] = this._getTypeOfMinMax(yaxis.min);
            [yaxis.max, yaxis.max_type] = this._getTypeOfMinMax(yaxis.max);
          });
        }
        // Evaluate `EVAL:` javascript once, it is reused on every update
        evalConfig(this._config.echarts_config);
        evalConfig(this._config.brush?.echarts_config);
        this._config.yaxis?.forEach((yaxis) => evalConfig(yaxis.echarts_config));
        this._config.series.forEach((serie) => evalConfig(serie.echarts_config));
        this._headerColors = this._headerColors.slice(0, this._config?.series.length);
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (e: any) {
      throw new Error(`/// echarts-card version ${pjson.version} /// ${e.message}`);
    }
    // The configuration changed on a card already drawn (eg. in the editor): start from a clean chart
    if (this._chart) {
      this._entities = [];
      this._headerState = [];
      this._reset();
      if (this._hass) this.hass = this._hass;
    }
    // `update_interval` might have changed
    if (this.isConnected) {
      if (this._intervalTimeout) clearInterval(this._intervalTimeout);
      this._intervalTimeout = undefined;
      if (this._config?.update_interval && this._interval) {
        const interval = this._interval;
        this._intervalTimeout = setInterval(() => this._updateOnInterval(), interval);
      }
    }
  }

  /* Returns the yaxis configuration and fills `_seriesYAxisIndex` */
  private _generateYAxisConfig(config: ChartCardConfig): ChartCardYAxis[] | undefined {
    this._seriesYAxisIndex = [];
    if (!config.yaxis) return undefined;
    const yAxisConfig: ChartCardYAxis[] = config.yaxis.map((yaxis) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { echarts_config, ...rest } = yaxis;
      return JSON.parse(JSON.stringify(rest));
    });
    this._seriesYAxisIndex = config.series_in_graph.map((serie) => {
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
      yaxis.series_id = [...(yaxis.series_id || []), serie.index];
      return idx;
    });
    return yAxisConfig;
  }

  static get styles(): CSSResultGroup {
    return stylesCard;
  }

  protected render(): TemplateResult {
    if (!this._config || !this._hass) return html``;
    if (this._warning || this._config.series.some((_, index) => this._entities[index] === undefined)) {
      return this._renderWarnings();
    }

    const spinnerClass: ClassInfo = {
      'lds-ring': this._config.show?.loading && this._updating ? true : false,
    };
    const wrapperClasses: ClassInfo = {
      wrapper: true,
      'with-header': this._config.header?.show || true,
    };
    const haCardClasses: ClassInfo = {
      section: this._config.section_mode || false,
    };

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
          ${this._config.header?.show && (this._config.header.show_states || !this._config.header.standard_format)
            ? this._renderHeader()
            : html``}
          <div id="graph-wrapper">
            ${this._config.layout === 'minimal' ? this._renderLegend() : html``}
            <div id="graph"></div>
            ${this._config.layout !== 'minimal' ? this._renderLegend() : html``}
          </div>
        </div>
        ${this._renderLastUpdated()} ${this._renderVersion()}
      </ha-card>
    `;
  }

  private _renderLegend(): TemplateResult {
    if (!this._legendItems.length) return html``;
    const classes: ClassInfo = { top: this._config?.layout === 'minimal' };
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

  private _renderHeader(): TemplateResult {
    const classes: ClassInfo = {
      floating: this._config?.header?.floating || false,
    };
    return html`
      <div id="header" class=${classMap(classes)}>
        ${!this._config?.header?.standard_format && this._config?.header?.title ? this._renderTitle() : html``}
        ${this._config?.header?.show_states ? this._renderStates() : html``}
      </div>
    `;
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
      @action=${(ev) => {
        this._handleTitleAction(ev);
      }}
      .actionHandler=${actionHandler({
        hasDoubleClick:
          this._config?.header?.title_actions?.double_tap_action?.action &&
          this._config?.header?.title_actions.double_tap_action.action !== 'none',
        hasHold:
          this._config?.header?.title_actions?.hold_action?.action &&
          this._config?.header?.title_actions?.hold_action.action !== 'none',
      })}
      @focus="${(ev) => {
        this.handleRippleFocus(ev, 'title');
      }}"
      @blur="${(ev) => {
        this.handleRippleBlur(ev, 'title');
      }}"
      @mousedown="${(ev) => {
        this.handleRippleActivate(ev, 'title');
      }}"
      @mouseup="${(ev) => {
        this.handleRippleDeactivate(ev, 'title');
      }}"
      @touchstart="${(ev) => {
        this.handleRippleActivate(ev, 'title');
      }}"
      @touchend="${(ev) => {
        this.handleRippleDeactivate(ev, 'title');
      }}"
      @touchcancel="${(ev) => {
        this.handleRippleDeactivate(ev, 'title');
      }}"
    >
      <span>${this._config?.header?.title}</span>
      <mwc-ripple unbounded id="ripple-title"></mwc-ripple>
    </div>`;
  }

  private _renderStates(): TemplateResult {
    return html`
      <div id="header__states">
        ${this._config?.series.map((serie, index) => {
          if (
            serie.show.in_header &&
            (serie.show.null_in_header || this._headerState?.[index] !== null) &&
            (serie.show.zero_in_header || this._headerState?.[index] !== 0)
          ) {
            return html`
              <div
                id="states__state"
                class="${this._config?.header?.disable_actions ||
                (serie.header_actions?.tap_action?.action === 'none' &&
                  (!serie.header_actions?.hold_action?.action ||
                    serie.header_actions?.hold_action?.action === 'none') &&
                  (!serie.header_actions?.double_tap_action?.action ||
                    serie.header_actions?.double_tap_action?.action === 'none'))
                  ? 'disabled'
                  : 'actions'}"
                @action=${(ev) => {
                  this._handleAction(ev, serie);
                }}
                .actionHandler=${actionHandler({
                  hasDoubleClick:
                    serie.header_actions?.double_tap_action?.action &&
                    serie.header_actions.double_tap_action.action !== 'none',
                  hasHold:
                    serie.header_actions?.hold_action?.action && serie.header_actions?.hold_action.action !== 'none',
                })}
                @focus="${(ev) => {
                  this.handleRippleFocus(ev, index);
                }}"
                @blur="${(ev) => {
                  this.handleRippleBlur(ev, index);
                }}"
                @mousedown="${(ev) => {
                  this.handleRippleActivate(ev, index);
                }}"
                @mouseup="${(ev) => {
                  this.handleRippleDeactivate(ev, index);
                }}"
                @touchstart="${(ev) => {
                  this.handleRippleActivate(ev, index);
                }}"
                @touchend="${(ev) => {
                  this.handleRippleDeactivate(ev, index);
                }}"
                @touchcancel="${(ev) => {
                  this.handleRippleDeactivate(ev, index);
                }}"
              >
                <div id="state__value">
                  <span id="state" style="${this._computeHeaderStateColor(serie, this._headerState?.[index])}"
                    >${this._headerState?.[index] === 0
                      ? 0
                      : serie.show.as_duration
                      ? prettyPrintTime(this._headerState?.[index], serie.show.as_duration)
                      : this._computeLastState(this._headerState?.[index], index) || NO_VALUE}</span
                  >
                  ${!serie.show.as_duration
                    ? html`<span id="uom">${computeUom(index, this._config?.series, this._entities)}</span>`
                    : ''}
                </div>
                ${serie.show.name_in_header
                  ? html`<div id="state__name">${computeName(index, this._config?.series, this._entities)}</div>`
                  : ''}
                <mwc-ripple unbounded id="ripple-${index}"></mwc-ripple>
              </div>
            `;
          } else {
            return html``;
          }
        })}
      </div>
    `;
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
    if (isUsingServerTimezone(this._hass)) {
      this._serverTimeOffset = computeTimezoneDiffWithLocal(this._hass?.config.time_zone);
    }
    const graph = this.shadowRoot?.querySelector('#graph') as HTMLElement | null;
    if (!this._chart && graph && this._config) {
      this._loaded = true;
      this._applyHeight(graph);
      this._chart = echarts.init(graph, undefined, { renderer: 'svg' });
      this._chart.on('datazoom', () => this._onBrushZoom());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const onSelection = (params: any) => {
        if (params?.selected) this._legendSelected = { ...params.selected };
      };
      this._chart.on('legendselectchanged', onSelection);
      this._chart.on('legendselected', onSelection);
      this._chart.on('legendunselected', onSelection);
      this._observeResize();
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
      const color = tinycolor(style.getPropertyValue(variable).trim());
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
    const chart = this._chart;

    const { start, end } = this._getSpanDates();
    const now = new Date();
    this._lastUpdated = now;
    const editMode = getLovelace()?.editMode;
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const caching = editMode === true ? false : this._config!.cache;
    try {
      const promise = this._graphs.map((graph, index) => {
        if (graph) graph.cache = caching;
        return graph?._updateHistory(
          this._seriesOffset[index] ? new Date(start.getTime() + this._seriesOffset[index]) : start,
          this._seriesOffset[index] ? new Date(end.getTime() + this._seriesOffset[index]) : end,
        );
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
        seriesMinMax: this._config.series_in_graph.map((serie) => ({
          min: this._graphs?.[serie.index]?.min,
          max: this._graphs?.[serie.index]?.max,
        })),
        brushMinMax: this._config.series_in_brush.map((serie) => ({
          min: this._graphs?.[serie.index]?.min,
          max: this._graphs?.[serie.index]?.max,
        })),
        markPoints: [],
        seriesYAxisIndex: this._seriesYAxisIndex,
        isVisible: (name) => this._legendSelected[name] !== false,
      };
      if (TIMESERIES_TYPES.includes(this._config.chart_type)) {
        this._graphs.forEach((graph, index) => {
          if (!graph) return;
          const inHeader = this._config?.series[index].show.in_header;
          if (inHeader && inHeader !== 'raw') {
            if (inHeader === 'after_now' || inHeader === 'before_now') {
              // before_now / after_now
              this._headerState[index] = graph.nowValue(
                now.getTime() + (this._seriesOffset[index] ? this._seriesOffset[index] : 0),
                inHeader === 'before_now',
              );
            } else {
              // not raw
              this._headerState[index] = graph.lastState;
            }
          }
          if (!this._config?.series[index].show.in_chart && !this._config?.series[index].show.in_brush) {
            return;
          }
          if (graph.history.length === 0) {
            if (this._config?.series[index].show.in_chart) renderData.series.push([]);
            if (this._config?.series[index].show.in_brush) renderData.brushSeries.push([]);
            return;
          }
          let data: EntityCachePoints = [];
          const offset =
            this._serverTimeOffset + (this._seriesOffset[index] || 0) - (this._seriesTimeDelta[index] || 0);
          if (offset) {
            data = offsetData(graph.history, offset);
          } else {
            data = [...graph.history];
          }
          if (this._config?.series[index].type !== 'column' && this._config?.series[index].extend_to) {
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            const lastPoint = data.slice(-1)[0]!;
            if (
              this._config?.series[index].extend_to === 'end' &&
              lastPoint[0] < end.getTime() - this._serverTimeOffset
            ) {
              data.push([end.getTime() - this._serverTimeOffset, lastPoint[1]]);
            } else if (
              this._config?.series[index].extend_to === 'now' &&
              lastPoint[0] < now.getTime() - this._serverTimeOffset
            ) {
              data.push([now.getTime() - this._serverTimeOffset, lastPoint[1]]);
            }
          }
          const result = this._config?.series[index].invert ? this._invertData(data) : data;
          if (this._config?.series[index].show.in_chart) renderData.series.push(result);
          if (this._config?.series[index].show.in_brush) renderData.brushSeries.push(result);
        });
        renderData.markPoints = this._computeMinMaxPointsAnnotations(start, end, theme);
        renderData.now = this._computeNowAnnotation(new Date(now.getTime() - this._serverTimeOffset));
        if (this._yAxisConfig) {
          renderData.yAxisMinMax = this._computeYAxisAutoMinMax(start, end);
        }
        const xMin = start.getTime() - this._serverTimeOffset;
        const xMax = this._findEndOfChart(new Date(end.getTime() - this._serverTimeOffset), false);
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
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            return [getPercentFromValue(data, this._config.series[index].min, this._config.series[index].max)];
          } else {
            return [data];
          }
        });
      }
      this._headerState = [...this._headerState];
      const option = buildChartOption(this._config, this._hass, this._graphs, renderData);
      // `legend.show` set in `echarts_config` hands the legend over to ECharts (true) or hides it (false)
      this._legendItems =
        this._config.echarts_config?.legend?.show !== undefined
          ? []
          : getLegendItems(this._config, this._hass, renderData);
      // Merged so that the state kept by ECharts (zoom, legend selection, ...) survives the updates
      this._chart.setOption(option, { replaceMerge: ['visualMap'] });
    } catch (err) {
      log(err);
    }
    this._updating = false;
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
          this._seriesOffset[serie.index]
            ? new Date(start.getTime() + this._seriesOffset[serie.index]).getTime()
            : start.getTime(),
          this._seriesOffset[serie.index]
            ? new Date(end.getTime() + this._seriesOffset[serie.index]).getTime()
            : end.getTime(),
          this._serverTimeOffset - (this._seriesTimeDelta[serie.index] || 0),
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
              this._seriesOffset[serie.index],
              bgColor,
              txtColor,
              theme,
              serie,
              serie.invert,
              sameDay,
              withTime,
            ),
          );
        }
        if (max[0] && ['max', 'max+time', true, 'time'].includes(serie.show.extremas)) {
          const withTime = serie.show.extremas === 'time' || serie.show.extremas === 'max+time';
          extremas.push(
            ...this._getPointAnnotationStyle(
              max,
              this._seriesOffset[serie.index],
              bgColor,
              txtColor,
              theme,
              serie,
              serie.invert,
              sameDay,
              withTime,
            ),
          );
        }
        return extremas;
      }) || []
    );
  }

  private _getPointAnnotationStyle(
    value: HistoryPoint,
    offset: number,
    bgColor: string,
    txtColor: string,
    theme: ChartRenderData['theme'],
    serie: ChartCardSeriesConfig,
    invert = false,
    sameDay: boolean,
    withTime: boolean,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const points: any[] = [];
    const coord = [offset ? value[0] - offset : value[0], invert && value[1] ? -value[1] : value[1]];
    points.push({
      coord,
      symbol: 'circle',
      symbolSize: 8,
      itemStyle: { color: theme.background, borderColor: bgColor, borderWidth: 2 },
      label: {
        show: true,
        position: 'top',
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
      let bgColorTime = tinycolor(theme.background);
      bgColorTime =
        bgColorTime.isValid && bgColorTime.getLuminance() > 0.5 ? bgColorTime.darken(20) : bgColorTime.lighten(20);
      const txtColorTime = computeTextColor(bgColorTime.toHexString());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let options: any = { timeStyle: 'medium' };
      if (!sameDay) {
        options.dateStyle = 'medium';
      }
      options = { ...options, ...(is12Hour(this._config, this._hass) ? { hour12: true } : { hourCycle: 'h23' }) };
      const lang = getLang(this._config, this._hass);
      points.push({
        coord,
        symbol: 'circle',
        symbolSize: 0,
        label: {
          show: true,
          position: 'top',
          distance: 26,
          formatter: `${Intl.DateTimeFormat(lang, options).format(value[0])}`,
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

  private _computeNowAnnotation(now: Date): ChartRenderData['now'] {
    if (this._config?.now?.show) {
      return {
        x: now.getTime(),
        color: computeColor(this._config.now.color || 'var(--primary-color)', this),
        label: this._config.now.label,
      };
    }
    return undefined;
  }

  private _computeYAxisAutoMinMax(start: Date, end: Date): MinMax[] | undefined {
    if (!this._config || !this._yAxisConfig) return undefined;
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
      const minMax = yaxis.series_id?.map((id) => {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const lMinMax = this._graphs![id]?.minMaxWithTimestampForYAxis(
          this._seriesOffset[id] ? new Date(start.getTime() + this._seriesOffset[id]).getTime() : start.getTime(),
          this._seriesOffset[id] ? new Date(end.getTime() + this._seriesOffset[id]).getTime() : end.getTime(),
        );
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
      minMax?.forEach((elt) => {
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
      if (yaxis.align_to !== undefined) {
        if (min !== null && yaxis.min_type !== minmax_type.FIXED) {
          if (min % yaxis.align_to !== 0) {
            min = min >= 0 ? min - (min % yaxis.align_to) : -(yaxis.align_to + (min % yaxis.align_to) - min);
          }
        }
        if (max !== null && yaxis.max_type !== minmax_type.FIXED) {
          if (max % yaxis.align_to !== 0) {
            max = max >= 0 ? yaxis.align_to - (max % yaxis.align_to) + max : (max % yaxis.align_to) - max;
          }
        }
      }
      if (min !== null && computeMin) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        result.min = this._getMinMaxBasedOnType(true, min, yaxis.min as number, yaxis.min_type!);
      }
      if (max !== null && computeMax) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        result.max = this._getMinMaxBasedOnType(false, max, yaxis.max as number, yaxis.max_type!);
      }
      return result;
    });
  }

  private _getMinMaxBasedOnType(isMin: boolean, value: number, configMinMax: number, type: minmax_type): number {
    switch (type) {
      case minmax_type.AUTO:
        return value;
      case minmax_type.SOFT:
        if ((isMin && value > configMinMax) || (!isMin && value < configMinMax)) {
          return configMinMax;
        } else {
          return value;
        }
      case minmax_type.ABSOLUTE:
        return value + configMinMax;
      default:
        return value;
    }
  }

  private _getTypeOfMinMax(value?: 'auto' | number | string): [number | undefined, minmax_type] {
    const regexFloat = /[+-]?\d+(\.\d+)?/g;
    if (typeof value === 'number') {
      return [value, minmax_type.FIXED];
    } else if (value === undefined || value === 'auto') {
      return [undefined, minmax_type.AUTO];
    }
    if (typeof value === 'string' && value !== 'auto') {
      const matched = value.match(regexFloat);
      if (!matched || matched.length !== 1) {
        throw new Error(`Bad yaxis min/max format: ${value}`);
      }
      const floatValue = parseFloat(matched[0]);
      if (value.startsWith('~')) {
        return [floatValue, minmax_type.SOFT];
      } else if (value.startsWith('|') && value.endsWith('|')) {
        return [floatValue, minmax_type.ABSOLUTE];
      }
    }
    throw new Error(`Bad yaxis min/max format: ${value}`);
  }

  private _computeHeaderStateColor(serie: ChartCardSeriesConfig, value: number | null): string {
    let color = '';
    if (this._config?.header?.colorize_states) {
      if (
        this._config.experimental?.color_threshold &&
        serie.show.header_color_threshold &&
        serie.color_threshold &&
        serie.color_threshold.length > 0 &&
        value !== null
      ) {
        const index = serie.color_threshold.findIndex((thres) => {
          return thres.value > value;
        });
        if (index < 0) {
          color = computeColor(
            serie.color_threshold[serie.color_threshold.length - 1].color || this._headerColors[serie.index],
            this,
          );
        } else if (index === 0) {
          color = computeColor(serie.color_threshold[0].color || this._headerColors[serie.index], this);
        } else {
          const prev = serie.color_threshold[index - 1];
          const next = serie.color_threshold[index];
          if (serie.type === 'column') {
            color = computeColor(prev.color || this._headerColors[serie.index], this);
          } else {
            const factor = (value - prev.value) / (next.value - prev.value);
            color = interpolateColor(
              computeColor(prev.color || this._headerColors[serie.index], this),
              computeColor(next.color || this._headerColors[serie.index], this),
              factor,
            );
          }
        }
      } else {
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
    column and group_by is enabled for every serie
  */
  private _findEndOfChart(end: Date, brush: boolean): number {
    const localEnd = new Date(end);
    let offsetEnd: number | undefined = 0;
    const series = brush ? this._config?.series_in_brush : this._config?.series_in_graph;
    const onlyGroupBy = series?.reduce((acc, serie) => {
      return acc && serie.group_by.func !== 'raw';
    }, series?.length > 0);
    if (onlyGroupBy) {
      offsetEnd = series?.reduce((acc, serie) => {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        const dur = parse(serie.group_by.duration)!;
        if (acc === -1 || dur < acc) {
          return dur;
        }
        return acc;
      }, -1);
    }
    return new Date(localEnd.getTime() - (offsetEnd ? offsetEnd : 0)).getTime();
  }

  private _invertData(data: EntityCachePoints): EntityCachePoints {
    return data.map((item) => {
      if (item[1] === null) return item;
      return [item[0], -item[1]];
    });
  }

  private _getSpanDates(): { start: Date; end: Date } {
    let end = new Date();
    let start = new Date(end.getTime() - this._graphSpan + 1);
    const curMoment = moment();
    if ((this._hass?.locale as OverrideFrontendLocaleData).time_zone === 'server') {
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      curMoment.tz(this._hass!.config.time_zone);
    }
    if (this._config?.span?.start) {
      // Just Span
      const startM = curMoment.startOf(this._config.span.start);
      start = startM.toDate();
      end = new Date(start.getTime() + this._graphSpan);
    } else if (this._config?.span?.end) {
      const endM = curMoment.endOf(this._config.span.end);
      end = new Date(endM.toDate().getTime() + 1);
      start = new Date(end.getTime() - this._graphSpan + 1);
    }
    if (this._offset) {
      end.setTime(end.getTime() + this._offset);
      start.setTime(start.getTime() + this._offset);
    }
    return { start, end };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private _handleAction(ev: any, serieConfig: ChartCardSeriesConfig) {
    if (ev.detail?.action) {
      const configDup: ActionsConfig = serieConfig.header_actions
        ? JSON.parse(JSON.stringify(serieConfig.header_actions))
        : {};

      switch (ev.detail.action) {
        case 'tap':
        case 'hold':
        case 'double_tap':
          configDup.entity = configDup[`${ev.detail.action}_action`]?.entity || serieConfig.entity;
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          handleAction(this, this._hass!, configDup, ev.detail.action);
          break;
        default:
          break;
      }
    }
    return;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private _handleTitleAction(ev: any) {
    if (ev.detail?.action) {
      const configDup: ActionsConfig = this._config?.header?.title_actions
        ? JSON.parse(JSON.stringify(this._config?.header?.title_actions))
        : {};

      switch (ev.detail.action) {
        case 'tap':
        case 'hold':
        case 'double_tap':
          configDup.entity = configDup[`${ev.detail.action}_action`]?.entity;
          // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          handleAction(this, this._hass!, configDup, ev.detail.action);
          break;
        default:
          break;
      }
    }
    return;
  }

  // backward compatibility
  @eventOptions({ passive: true })
  private handleRippleActivate(evt: Event, index: number | string): void {
    const r = this.shadowRoot?.getElementById(`ripple-${index}`) as Ripple;
    r && typeof r.startFocus === 'function' && r.startPress(evt);
  }

  private handleRippleDeactivate(_, index: number | string): void {
    const r = this.shadowRoot?.getElementById(`ripple-${index}`) as Ripple;
    r && typeof r.startFocus === 'function' && r.endPress();
  }

  private handleRippleFocus(_, index: number | string): void {
    const r = this.shadowRoot?.getElementById(`ripple-${index}`) as Ripple;
    r && typeof r.startFocus === 'function' && r.startFocus();
  }

  private handleRippleBlur(_, index: number | string): void {
    const r = this.shadowRoot?.getElementById(`ripple-${index}`) as Ripple;
    r && typeof r.startFocus === 'function' && r.endFocus();
  }

  public getCardSize(): number {
    return 3;
  }

  public getGridOptions() {
    if (!this._config?.section_mode) {
      return {};
    }
    return {
      rows: 6,
      columns: 12,
      min_rows: 2,
      min_columns: 6,
    };
  }

  static getStubConfig(hass: HomeAssistant, entities: string[], entitiesFallback: string[]) {
    const entityFilter = (stateObj: HassEntity): boolean => {
      return !isNaN(Number(stateObj.state));
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const _arrayFilter = (array: any[], conditions: Array<(value: any) => boolean>, maxSize: number) => {
      if (!maxSize || maxSize > array.length) {
        maxSize = array.length;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const filteredArray: any[] = [];

      for (let i = 0; i < array.length && filteredArray.length < maxSize; i++) {
        let meetsConditions = true;

        for (const condition of conditions) {
          if (!condition(array[i])) {
            meetsConditions = false;
            break;
          }
        }

        if (meetsConditions) {
          filteredArray.push(array[i]);
        }
      }

      return filteredArray;
    };
    const _findEntities = (
      hass: HomeAssistant,
      maxEntities: number,
      entities: string[],
      entitiesFallback: string[],
      includeDomains?: string[],
      entityFilter?: (stateObj: HassEntity) => boolean,
    ) => {
      const conditions: Array<(value: string) => boolean> = [];

      if (includeDomains?.length) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        conditions.push((eid) => includeDomains!.includes(eid.split('.')[0]));
      }

      if (entityFilter) {
        conditions.push((eid) => hass.states[eid] && entityFilter(hass.states[eid]));
      }

      const entityIds = _arrayFilter(entities, conditions, maxEntities);

      if (entityIds.length < maxEntities && entitiesFallback.length) {
        const fallbackEntityIds = _findEntities(
          hass,
          maxEntities - entityIds.length,
          entitiesFallback,
          [],
          includeDomains,
          entityFilter,
        );

        entityIds.push(...fallbackEntityIds);
      }

      return entityIds;
    };
    const includeDomains = ['sensor'];
    const maxEntities = 2;

    const foundEntities = _findEntities(hass, maxEntities, entities, entitiesFallback, includeDomains, entityFilter);
    const conf = {
      header: { show: true, title: 'ECharts-Card', show_states: true, colorize_states: true },
      series: [] as ChartCardSeriesExternalConfig[],
    };
    if (foundEntities[0]) {
      conf.series[0] = {
        entity: foundEntities[0],
        data_generator: `// REMOVE ME
const now = new Date();
const data = [];
for(let i = 0; i <= 24; i++) {
  data.push([now.getTime() - i * 1000 * 60 * 60, Math.floor((Math.random() * 10) + 1)])
}
return data.reverse();
`,
      };
    }
    if (foundEntities[1]) {
      conf.series[1] = {
        entity: foundEntities[1],
        type: 'column',
        data_generator: `// REMOVE ME
const now = new Date();
const data = [];
for(let i = 0; i <= 24; i++) {
  data.push([now.getTime() - i * 1000 * 60 * 60, Math.floor((Math.random() * 10) + 1)])
}
return data.reverse();
`,
      };
    }
    return conf;
  }
}

// Configure the preview in the Lovelace card picker
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).customCards = (window as any).customCards || [];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).customCards.push({
  type: 'echarts-card',
  name: 'ECharts Card',
  preview: true,
  description: 'A graph card based on Apache ECharts',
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
