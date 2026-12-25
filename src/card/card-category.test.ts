import { beforeAll, describe, expect, it, vi } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';

// The slots of a bar chart drawn by the card, from the current states (no history). Same browser stubs as card-hass.test.ts
let Card: any;
beforeAll(async () => {
  const g = globalThis as any;
  g.window ??= g;
  g.HTMLElement ??= class {};
  g.Element ??= g.HTMLElement;
  g.document ??= { createElement: () => ({}), createTreeWalker: () => ({}), createComment: () => ({}), querySelector: () => null };
  g.getComputedStyle ??= () => ({ getPropertyValue: () => '' });
  const defined: Record<string, any> = {};
  g.customElements ??= { define: (name: string, c: any) => (defined[name] = c), get: (name: string) => defined[name] };
  await import('../echarts-card');
  Card = g.customElements.get('echarts-ha-card');
});

const state = (entity_id: string, value: string, friendly_name: string) => ({
  entity_id,
  state: value,
  attributes: { friendly_name },
  last_updated: '2026-12-23T10:00:00Z',
  last_changed: '2026-12-23T10:00:00Z',
});
const hass = {
  states: {
    'sensor.kitchen': state('sensor.kitchen', '21', 'Kitchen'),
    'sensor.bedroom': state('sensor.bedroom', '19', 'Bedroom'),
    'sensor.panel': state('sensor.panel', '7', 'Panel'),
    'binary_sensor.front': state('binary_sensor.front', 'on', 'Front'),
    'binary_sensor.back': state('binary_sensor.back', 'off', 'Back'),
    'sensor.mode': state('sensor.mode', 'eco', 'Mode'),
  },
  language: 'en',
  locale: {},
  config: { time_zone: 'UTC' },
} as unknown as HomeAssistant;

// `previous`: the state of each entity in the history Home Assistant gives, which the series with an offset load
const drawn = async (card: Record<string, unknown>, previous: Record<string, string> = {}) => {
  const c = new Card();
  c._initialLoad = vi.fn();
  c.setConfig({ type: 'custom:echarts-ha-card', chart_type: 'bar', cache: false, ...card });
  c.hass = {
    ...hass,
    callApi: async (_method: string, url: string) => {
      const [, from, entity] = /history\/period\/([^?]+)\?filter_entity_id=([^&]+)/.exec(url) ?? [];
      const at = decodeURIComponent(from);
      return [[{ entity_id: entity, state: previous[entity], attributes: {}, last_changed: at, last_updated: at }]];
    },
  };
  const { start, end } = c._getSpanDates();
  await c._loadSeries(start, end, Date.now());
  return { card: c, ...c._categoryData() };
};

// The chart as the card draws it: the option it gives ECharts, with the series named in `hidden` hidden
const optionOf = async (card: any, hidden: string[] = []) => {
  const chart = {
    getWidth: () => 400,
    getHeight: () => 300,
    resize: vi.fn(),
    setOption: vi.fn(),
    dispatchAction: vi.fn(({ type, name }: { type: string; name: string }) => {
      card._legendSelected = { ...card._legendSelected, [name]: type === 'legendSelect' };
    }),
  };
  card._chart = chart;
  card._legendSelected = Object.fromEntries(hidden.map((name) => [name, false]));
  Object.defineProperty(card, 'updateComplete', { value: Promise.resolve(true), configurable: true });
  card._updating = true;
  await card._updateData('loaded');
  return { chart, option: chart.setOption.mock.calls.at(-1)?.[0] };
};
// The color of each slot of a series of the chart
const slotColors = (serie: any): string[] => serie.data.map((point: any) => serie.itemStyle.color({ value: point.value ?? point }));

describe('a bar chart', () => {
  it('draws a series with entities and a series of its own in their slots', async () => {
    const { slots, card } = await drawn({
      series: [
        { name: 'Temperature', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom', name: 'Room' }] },
        { entity: 'sensor.panel' },
      ],
    });
    expect(slots).toEqual({
      labels: ['Kitchen', 'Room', 'Panel'],
      data: [
        [21, 19, null],
        [null, null, 7],
      ],
      sources: [
        [2, 3, undefined],
        [undefined, undefined, 1],
      ],
    });
    // The unit and the states of a value are those of its entry
    expect(card._slotSerie(0, 1)).toBe(card._config.series[3]);
    expect(card._slotSerie(1, 2)).toBe(card._config.series[1]);
    expect(card._slotSerie(1, 0)).toBeUndefined();
    // The series with entities loads nothing of its own
    expect(card._graphs.map((graph: unknown) => !!graph)).toEqual([false, true, true, true]);
  });

  it("warns of no missing entity for a series with entities, which takes its first entry's", async () => {
    const { card } = await drawn({ series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }] }] });
    expect(card._warning).toBe(false);
    expect(card._entities[0]).toBe(hass.states['sensor.kitchen']);
    const missing = await drawn({ series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.none' }] }] });
    expect(missing.card._warning).toBe(true);
  });

  it("shows the states of the entries in the header with show.in_header, in their series' colour", async () => {
    const { card } = await drawn({
      header: { show: true, show_states: true },
      series: [
        {
          name: 'Temperature',
          show: { in_header: true },
          entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom', show: { in_header: false } }],
        },
        { entity: 'sensor.panel', color: 'red' },
        { name: 'Raw', entities: [{ entity: 'sensor.panel', show: { in_header: 'raw' } }] },
      ],
    });
    const shown = card._config.series.filter((serie: any) => card._stateShown(serie)).map((serie: any) => serie.index);
    // Kitchen and the panel's entry: not the series with entities, not Bedroom
    expect(shown).toEqual([1, 3, 5]);
    expect(card._headerState[3]).toBe(21);
    expect(card._headerState[5]).toBe(7);
    expect(card._headerName(card._config.series[3])).toBe('Temperature · Kitchen');
    expect(card._headerName(card._config.series[5])).toBe('Raw · Panel');
    expect(card._headerName(card._config.series[1])).toBe('Panel');
    // An entry has the colour its series draws it with
    expect(card._headerColors[3]).toBe(card._headerColors[0]);
    expect(card._headerColors[4]).toBe(card._headerColors[0]);
    expect(card._headerColors[5]).toBe(card._headerColors[2]);
    expect(card._headerColors[1]).not.toBe(card._headerColors[0]);
  });

  it('hides, shows and highlights the series of an entry from its state in the header', async () => {
    const { card } = await drawn({
      series: [{ name: 'T', show: { in_header: true }, entities: [{ entity: 'sensor.kitchen' }] }, { entity: 'sensor.panel' }],
    });
    const kitchen = card._config.series[2];
    expect(card._stateEntry(kitchen).classes).not.toContain('hidden');
    card._legendSelected = { T: false };
    expect(card._stateEntry(kitchen).classes).toContain('hidden');
    const handle = vi.spyOn(card, '_handleAction').mockImplementation(() => undefined);
    card._stateEntry(kitchen).onAction({ detail: { action: 'tap' } });
    // Its own entity for the other actions, its series in the chart, the series' compared periods
    expect(handle).toHaveBeenCalledWith(expect.anything(), expect.anything(), 'sensor.kitchen', 'T', 0);
  });

  it('counts the entries in the header in the minimum rows of the card, not their series', () => {
    const minRows = (series: unknown[]) => {
      const c = new Card();
      c.setConfig({ type: 'custom:echarts-ha-card', chart_type: 'bar', grid_options: { columns: 6 }, header: { show: true, show_states: true }, series });
      return c.getGridOptions().min_rows;
    };
    const entities = ['sensor.kitchen', 'sensor.bedroom', 'sensor.panel', 'sensor.none'].map((entity, index) => ({ entity, name: `E${index}` }));
    const none = minRows([{ entity: 'sensor.panel', show: { in_header: false } }]);
    expect(minRows([{ name: 'T', entities }])).toBe(none);
    expect(minRows([{ name: 'T', show: { in_header: true }, entities }])).toBeGreaterThan(minRows([{ entity: 'sensor.panel' }]));
  });

  it('draws the previous period of each slot beside it, and compares the header with it', async () => {
    const { slots, card } = await drawn(
      {
        header: { show: true, show_states: true },
        series: [
          {
            name: 'Temperature',
            compare: true,
            show: { in_header: true },
            entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom', name: 'Room' }],
          },
          { entity: 'sensor.panel', compare: true },
        ],
      },
      { 'sensor.kitchen': '20', 'sensor.bedroom': '18', 'sensor.panel': '6' },
    );
    // The series, their copies over the 24h before, the entries of the series, then those of its copy
    expect(card._config.series.map((serie: any) => [serie.entity, serie.compare_of, serie.entry_of])).toEqual([
      [undefined, undefined, undefined],
      ['sensor.panel', undefined, undefined],
      [undefined, 0, undefined],
      ['sensor.panel', 1, undefined],
      ['sensor.kitchen', undefined, 0],
      ['sensor.bedroom', undefined, 0],
      ['sensor.kitchen', 4, 2],
      ['sensor.bedroom', 5, 2],
    ]);
    expect(slots).toEqual({
      labels: ['Kitchen', 'Room', 'Panel'],
      data: [
        [21, 19, null],
        [null, null, 7],
        [20, 18, null],
        [null, null, 6],
      ],
      sources: [
        [4, 5, undefined],
        [undefined, undefined, 1],
        [6, 7, undefined],
        [undefined, undefined, 3],
      ],
    });
    // The header compares each state with its previous period's
    expect(card._comparedValues[4]).toBe(20);
    expect(card._comparedValues[5]).toBe(18);
    expect(card._comparedValues[1]).toBe(6);
    expect(card._renderCompared(card._config.series[4])?.offset).toBe('-24h');
  });

  it('starts with the categories', async () => {
    const { slots } = await drawn({ categories: ['Garage', 'Room'], series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom', name: 'Room' }] }] });
    expect(slots).toEqual({ labels: ['Garage', 'Room', 'Kitchen'], data: [[null, 19, 21]], sources: [[undefined, 2, 1]] });
  });
});

describe('the slots of entries with an offset', () => {
  it("are those of their names, without the offset, which the series' name in the header shows once", async () => {
    const rooms = [
      { entity: 'sensor.kitchen', name: 'Kitchen' },
      { entity: 'sensor.bedroom', name: 'Bedroom' },
    ];
    const { slots, card } = await drawn(
      {
        categories: ['Kitchen', 'Bedroom'],
        series: [
          { name: 'Today', entities: rooms },
          { name: 'Yesterday', offset: '-1d', show: { in_header: true }, entities: rooms },
        ],
      },
      { 'sensor.kitchen': '18', 'sensor.bedroom': '17' },
    );
    expect(slots.labels).toEqual(['Kitchen', 'Bedroom']);
    expect(slots.data).toEqual([
      [21, 19],
      [18, 17],
    ]);
    expect(card._headerName(card._config.series[4])).toBe('Yesterday (-1d) · Kitchen');
  });
});

describe('the legend of a bar chart', () => {
  it('shows the value of a series of its own, whatever its slot', async () => {
    const { card } = await drawn({ series: [{ entity: 'sensor.panel' }, { name: 'T', entities: [{ entity: 'sensor.kitchen' }] }] });
    expect(card._legendNow[0]).toBe(7);
  });
});

describe('color_threshold in a bar chart', () => {
  const steps = [
    { value: 0, color: '#00ff00' },
    { value: 20, color: '#ff0000' },
  ];
  const colors = async (card: any) => slotColors((await optionOf(card)).option.series[0]);

  it("compares the value, not the opposite that invert draws, of the series or of the entry", async () => {
    const kitchen = { entity: 'sensor.kitchen' };
    const bedroom = { entity: 'sensor.bedroom' };
    const inverted = await drawn({ series: [{ name: 'T', invert: true, color_threshold: steps, entities: [kitchen, bedroom] }] });
    expect(inverted.slots.data[0]).toEqual([-21, -19]);
    expect(await colors(inverted.card)).toEqual(['#ff0000', '#00ff00']);
    const entry = await drawn({ series: [{ name: 'T', color_threshold: steps, entities: [{ ...kitchen, invert: true }, bedroom] }] });
    expect(await colors(entry.card)).toEqual(['#ff0000', '#00ff00']);
  });

  it('gives percentages the range of the values of the entries', async () => {
    const color_threshold = [
      { value: '0%', color: '#00ff00' },
      { value: '50%', color: '#ff0000' },
    ];
    // 7 to 21: 50% is 14
    const { card } = await drawn({
      series: [{ name: 'T', color_threshold, entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom' }, { entity: 'sensor.panel' }] }],
    });
    expect(await colors(card)).toEqual(['#ff0000', '#ff0000', '#00ff00']);
  });
});

describe('a polar area or a funnel', () => {
  it('draws one row of values: the entries of its series, or a slot per series', async () => {
    const entries = await drawn({
      chart_type: 'polarArea',
      series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom', name: 'Room' }] }],
    });
    expect(entries.slots).toEqual({ labels: ['Kitchen', 'Room'], data: [[21, 19]], sources: [[1, 2]] });
    const plain = await drawn({ chart_type: 'funnel', categories: ['Garage'], series: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.panel' }] });
    expect(plain.slots).toEqual({ labels: ['Garage', 'Kitchen', 'Panel'], data: [[null, 21, 7]], sources: [[undefined, 0, 1]] });
    expect(plain.card._slotSerie(0, 2)).toBe(plain.card._config.series[1]);
  });

  // The colour of each slot: a series per slice of a polar area, an item per stage of a funnel
  const colorsOf = async (card: any, chart_type: string) => {
    const { option } = await optionOf(card);
    return chart_type === 'polarArea'
      ? option.series.map((serie: any) => serie.color)
      : option.series[0].data.map((item: any) => item.itemStyle.color);
  };

  it('gives an empty slot of the categories no colour of the palette, which the next slot has', async () => {
    for (const chart_type of ['polarArea', 'funnel']) {
      const { card } = await drawn({
        chart_type,
        color_list: ['#112233', '#445566'],
        categories: ['Garage'],
        series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }] }],
      });
      expect(await colorsOf(card, chart_type)).toEqual(['rgba(128, 128, 128, 0.5)', '#112233']);
    }
  });

  it('gives each slot its colour, an entry its own as a series has, in the header too', async () => {
    const { card } = await drawn({
      chart_type: 'funnel',
      color_list: ['#112233', '#445566'],
      series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom' }] }],
    });
    const colors = await colorsOf(card, 'funnel');
    expect(colors).toEqual([card._headerColors[1], card._headerColors[2]]);
    expect(colors[0]).not.toEqual(colors[1]);
    // In a bar chart, an entry has its series' colour
    const bar = await drawn({ series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom' }] }] });
    expect(bar.card._headerColors[1]).toEqual(bar.card._headerColors[2]);
  });
});

describe('a treemap', () => {
  it("draws a group of tiles per series with entities, one for the series of their own, each tile its series'", async () => {
    const { card, groups } = await drawn({
      chart_type: 'treemap',
      series: [{ entity: 'sensor.panel' }, { name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom', name: 'Room' }] }],
    });
    expect(groups).toEqual([
      { name: '', labels: ['Panel'], values: [7], sources: [0] },
      { name: 'T', labels: ['Kitchen', 'Room'], values: [21, 19], sources: [2, 3] },
    ]);
    expect(card._slotSerie(1, 1)).toBe(card._config.series[3]);
  });
});

describe('the chart series a state of the header acts on', () => {
  const entries = { name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom', name: 'Room' }] };

  it("is an entry's series in a bar chart", async () => {
    const { card } = await drawn({ series: [{ entity: 'sensor.panel' }, entries] });
    expect(card._inChart(card._config.series[3])).toBe(1);
    expect(card._inChart(card._config.series[0])).toBe(0);
  });

  it("is a polar area's slice of the series or the entry", async () => {
    const own = await drawn({ chart_type: 'polarArea', categories: ['Garage'], series: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.panel' }] });
    expect(own.card._inChart(own.card._config.series[1])).toBe(2);
    const entry = await drawn({ chart_type: 'polarArea', series: [entries] });
    expect(entry.card._inChart(entry.card._config.series[2])).toBe(1);
  });

  it("is a funnel's stage of the series or the entry", async () => {
    const { card } = await drawn({ chart_type: 'funnel', series: [entries] });
    expect(card._inChart(card._config.series[2])).toBe(1);
  });

  it("is an entry's group in a treemap, none for a series of its own, whose group the others share", async () => {
    const { card } = await drawn({ chart_type: 'treemap', series: [{ entity: 'sensor.panel' }, entries] });
    expect(card._inChart(card._config.series[3])).toBe(1);
    expect(card._inChart(card._config.series[0])).toBe(-1);
  });
});

describe('in a sync group', () => {
  it("doesn't take the group's zoom, a window of time its slots don't have", async () => {
    const { card } = await drawn({ sync: { group: 'g' }, series: [{ name: 'Temperature', entities: [{ entity: 'sensor.kitchen' }] }] });
    card._chart = { dispatchAction: vi.fn() };
    card._syncMember.zoom({ min: 1, max: 2 });
    expect(card._chart.dispatchAction).not.toHaveBeenCalled();
    expect(card._zoomWindow).toBeUndefined();
  });
});

describe('the buttons of other cards', () => {
  // The names each command hides, one after the other from all shown
  const hiddenBy = async (card: Record<string, unknown>, ...commands: Record<string, unknown>[]) => {
    const { runCommand, readCommand } = await import('../interaction/series-command');
    const { card: c } = await drawn(card);
    const names: string[][] = [];
    for (const command of commands) {
      await optionOf(c);
      const read = readCommand({ echarts_card: command });
      if (read) runCommand(read, [c._seriesChart()]);
      names.push(Object.keys(c._legendSelected).filter((name) => c._legendSelected[name] === false).sort());
    }
    return names;
  };
  const hide = (series: Record<string, unknown>) => ({ action: 'hide-series', series });
  const entries = { name: 'T', id: 't', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom', name: 'Room' }] };

  it("reach a polar area's slices, an entry's and those of a series with entities by its id or index", async () => {
    const own = { chart_type: 'polarArea', categories: ['Garage'], series: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.panel' }] };
    expect(await hiddenBy(own, hide({ entity: 'sensor.panel' }), { action: 'isolate-series', series: { entity: 'sensor.kitchen' } })).toEqual([['Panel'], ['Garage', 'Panel']]);
    const one = { chart_type: 'polarArea', series: [entries] };
    expect(await hiddenBy(one, hide({ entity: 'sensor.bedroom' }), hide({ id: 't' }), hide({ index: 0 }))).toEqual([['Room'], ['Kitchen', 'Room'], ['Kitchen', 'Room']]);
  });

  it("reach a treemap's group of entries, not the group the series of their own share, and a funnel's stages", async () => {
    const treemap = { chart_type: 'treemap', series: [{ entity: 'sensor.panel' }, entries] };
    expect(await hiddenBy(treemap, hide({ entity: 'sensor.panel' }), hide({ entity: 'sensor.bedroom' }), hide({ index: 1 }))).toEqual([[], ['T'], ['T']]);
    expect(await hiddenBy({ chart_type: 'funnel', series: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.panel' }] }, hide({ entity: 'sensor.kitchen' }))).toEqual([['Kitchen']]);
  });

  it("reach an entry's series in a bar chart, as a tap on its state does", async () => {
    expect(await hiddenBy({ series: [{ entity: 'sensor.panel' }, entries] }, hide({ entity: 'sensor.bedroom' }))).toEqual([['T']]);
  });
});

describe('the header of a polar area', () => {
  it('dims a hidden slice, past the number of series too', async () => {
    const { card } = await drawn({
      chart_type: 'polarArea',
      series: [{ name: 'T', show: { in_header: true }, entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom' }] }],
    });
    await optionOf(card, ['Bedroom']);
    expect(card._stateEntry(card._config.series[1]).classes).not.toContain('hidden');
    expect(card._stateEntry(card._config.series[2]).classes).toContain('hidden');
  });
});

describe('a new config on the same card', () => {
  it("leaves no slots of a category chart to a time chart's tooltip and data labels", async () => {
    const { card } = await drawn({ series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom' }] }] });
    expect(card._slotSerie(0, 0)).toBeDefined();
    card.setConfig({ type: 'custom:echarts-ha-card', series: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom' }] });
    expect(card._slotSerie(0, 0)).toBeUndefined();
  });
});

describe('the y axis of a bar chart with yaxis', () => {
  it('fits the series shown, from the slots, when one is hidden', async () => {
    const { card } = await drawn({
      yaxis: [{ align_to: 1 }],
      series: [{ name: 'T', entities: [{ entity: 'sensor.kitchen' }, { entity: 'sensor.bedroom' }] }, { entity: 'sensor.panel' }],
    });
    const { option } = await optionOf(card);
    expect(option.yAxis[0].max).toBe(21);
    card._legendSelected = { T: false };
    card._redraw();
    expect(card._chart.setOption.mock.calls.at(-1)[0].yAxis[0].max).toBe(7);
  });
});

describe('the y axis of the states of entries', () => {
  const doors = { name: 'Doors', entities: [{ entity: 'binary_sensor.front' }, { entity: 'binary_sensor.back' }] };

  it('shows the states of the entries, as for series of their own', async () => {
    const { option } = await optionOf((await drawn({ series: [doors] })).card);
    expect([1, 0, 0.5].map((value) => option.yAxis[0].axisLabel.formatter(value))).toEqual(['on', 'off', '']);
  });

  it('goes from the lowest to the highest state, also those the chart shows none of', async () => {
    const mode = { entity: 'sensor.mode', state_map: { away: { value: 0 }, eco: { value: 1 }, comfort: { value: 2 } } };
    const range = async (card: Record<string, unknown>) => {
      const [axis] = (await optionOf((await drawn(card)).card)).option.yAxis;
      return [axis.min({ min: 0.5 }), axis.max({ max: 0.5 })];
    };
    expect(await range({ series: [doors] })).toEqual([0, 1]);
    expect(await range({ yaxis: [{}], series: [mode] })).toEqual([0, 2]);
    expect(await range({ yaxis: [{}], series: [{ name: 'Modes', entities: [mode] }] })).toEqual([0, 2]);
  });
});

describe('the y axis range of a bar chart with yaxis', () => {
  const axis = async (card: Record<string, unknown>) => {
    const [yaxis] = (await optionOf((await drawn({ yaxis: [{ align_to: 1 }], ...card })).card)).option.yAxis;
    // An inverted 0 is -0, the same to ECharts
    return [yaxis.min + 0, yaxis.max + 0];
  };

  it('reaches the top of the stacked columns of a slot', async () => {
    const rooms = { name: 'T', entities: [{ entity: 'sensor.kitchen', name: 'Kitchen' }, { entity: 'sensor.bedroom', name: 'Bedroom' }] };
    expect(await axis({ stacked: true, series: [rooms, { entity: 'sensor.panel', name: 'Kitchen' }] })).toEqual([0, 28]);
  });

  it('counts a line beside the columns, and an inverted series below zero', async () => {
    const line = { entity: 'sensor.kitchen', name: 'Kitchen', type: 'line' };
    expect(await axis({ series: [{ entity: 'sensor.panel', name: 'Kitchen' }, line] })).toEqual([0, 21]);
    expect(await axis({ series: [{ entity: 'sensor.kitchen', invert: true }] })).toEqual([-21, 0]);
  });
});
