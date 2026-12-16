import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import GraphEntry from './graphEntry';
import { sharedRequest } from './shared-request';
import { statisticsSlot } from './statistics-slot';

const store = vi.hoisted(() => new Map<string, any>());
vi.mock('localforage', () => ({
  default: {
    getItem: async (key: string) => (store.has(key) ? structuredClone(store.get(key)) : null),
    setItem: async (key: string, value: unknown) => store.set(key, structuredClone(value)),
    removeItem: async (key: string) => store.delete(key),
    iterate: async () => undefined,
    config: () => undefined,
    clear: async () => store.clear(),
  },
}));

const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const T0 = Date.UTC(2024, 0, 10);
const ENTITY = 'sensor.test';

const entry = (config: Record<string, unknown> = {}, cache = false) =>
  new GraphEntry(
    0,
    DAY,
    cache,
    { entity: ENTITY, type: 'line', group_by: { func: 'raw', duration: '1h', fill: 'last' }, ...config } as any,
    undefined,
  );

beforeEach(() => {
  store.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('sharedRequest', () => {
  it('gives one answer to the same request while it runs, then asks again', async () => {
    const connection = {};
    const request = vi.fn(async () => ({}));
    const [a, b] = await Promise.all([sharedRequest(connection, 'a', request), sharedRequest(connection, 'a', request)]);
    expect(a).toBe(b);
    expect(request).toHaveBeenCalledTimes(1);
    await sharedRequest(connection, 'a', request);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('keeps other requests and other connections apart', async () => {
    const connection = {};
    const request = vi.fn(async () => ({}));
    await Promise.all([
      sharedRequest(connection, 'a', request),
      sharedRequest(connection, 'b', request),
      sharedRequest({}, 'a', request),
    ]);
    expect(request).toHaveBeenCalledTimes(3);
  });

  it('fails for every caller, then asks again', async () => {
    const connection = {};
    const request = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('ok');
    const results = await Promise.allSettled([
      sharedRequest(connection, 'a', request),
      sharedRequest(connection, 'a', request),
    ]);
    expect(results.map((r) => r.status)).toEqual(['rejected', 'rejected']);
    expect(await sharedRequest(connection, 'a', request)).toBe('ok');
  });
});

describe('statisticsSlot', () => {
  const at = (now: number) => statisticsSlot(now - DAY, now, now);

  it('is the same until Home Assistant has written new statistics', () => {
    expect(at(T0 + MIN + SEC)).toBe(at(T0 + 4 * MIN));
    expect(at(T0 + 4 * MIN)).not.toBe(at(T0 + 5 * MIN + SEC));
    // The window is the one of the next 5 minutes already, the statistics of the last ones aren't there yet
    expect(at(T0 + 5 * MIN + SEC)).not.toBe(at(T0 + 6 * MIN + SEC));
  });

  it('sets apart a window right on the start of a period', () => {
    const now = T0 + 3 * MIN;
    expect(statisticsSlot(T0, now, now)).not.toBe(statisticsSlot(T0 + 1, now, now));
    expect(statisticsSlot(T0, now, now)).not.toBe(statisticsSlot(T0 - 1, now, now));
  });
});

describe('the history of an entity several series show', () => {
  const history = [0, 1, 2, 3, 4, 5].map((i) => {
    const at = new Date(T0 + i * HOUR).toISOString();
    return { entity_id: ENTITY, state: String(i), last_changed: at, last_updated: at, attributes: {} };
  });
  const setUp = (series: GraphEntry[]) => {
    const callApi = vi.fn(async (_method: string, url: string) => {
      const start = new Date((/period\/([^?]+)/.exec(url) as RegExpExecArray)[1]).getTime();
      // Without skip_initial_state, the state in effect at the start comes first, stamped with it
      const before = url.includes('skip_initial_state') ? [] : history.filter((h) => Date.parse(h.last_updated) < start).slice(-1);
      const stamp = new Date(start).toISOString();
      return [
        [
          ...before.map((h) => ({ ...h, last_changed: stamp, last_updated: stamp })),
          ...history.filter((h) => Date.parse(h.last_updated) >= start && Date.parse(h.last_updated) <= Date.now()),
        ],
      ];
    });
    const hass = { connection: {}, locale: {}, config: {}, states: { [ENTITY]: { attributes: {} } }, callApi } as any;
    series.forEach((s) => (s.hass = hass));
    const load = (now: number) => {
      vi.setSystemTime(now);
      return Promise.all(series.map((s) => s._updateHistory(new Date(now - DAY), new Date(now))));
    };
    return { callApi, load };
  };
  const funcs = ['min', 'avg', 'max'].map((func) => ({ group_by: { func, duration: '2h', fill: 'last' } }));

  it('is asked for once per update, each series with its own values', async () => {
    const series = funcs.map((config) => entry(config));
    const { callApi, load } = setUp(series);
    await load(T0 + 6 * HOUR);
    expect(callApi).toHaveBeenCalledTimes(1);
    expect(series.map((s) => s.lastState)).toEqual([4, 4.5, 5]);
    await load(T0 + 6 * HOUR + MIN);
    expect(callApi).toHaveBeenCalledTimes(2);
  });

  it('is asked for apart when the series need different windows', async () => {
    const { callApi, load } = setUp([entry(), entry(funcs[0])]);
    await load(T0 + 6 * HOUR);
    expect(callApi).toHaveBeenCalledTimes(2);
  });

  // Each one leaves the initial state out of the answer: once, not once per series
  it('is whole for every series with a transform, from the cache too', async () => {
    const config = { transform: 'return Number(x) * 10;' };
    const series = [entry({ ...config, fill_raw: 'null' }, true), entry({ ...config, fill_raw: 'last' }, true)];
    const { callApi, load } = setUp(series);
    await load(T0 + 2.5 * HOUR);
    await load(T0 + 5.5 * HOUR);
    expect(callApi).toHaveBeenCalledTimes(2);
    series.forEach((s) => expect(s.history.map(([, value]) => value)).toEqual([0, 10, 20, 30, 40, 50]));
  });
});

describe('statistics kept until Home Assistant has new ones', () => {
  const setUp = (series: GraphEntry[], rows = true) => {
    const callWS = vi.fn(async (msg: { start_time: string; end_time: string }) => {
      const [start, end] = [Date.parse(msg.start_time), Date.parse(msg.end_time)];
      const list: unknown[] = [];
      for (let t = Math.ceil(start / HOUR) * HOUR; rows && t < end && t + HOUR <= Date.now(); t += HOUR) {
        const value = (t - T0) / HOUR;
        list.push({ start: t, end: t + HOUR, mean: value, min: value - 1, max: value + 1, sum: value, state: value, change: 1 });
      }
      return list.length ? { [ENTITY]: list } : {};
    });
    const hass = { connection: {}, locale: {}, config: {}, states: { [ENTITY]: { attributes: {} } }, callWS } as any;
    series.forEach((s) => (s.hass = hass));
    const load = (now: number, span = DAY) => {
      vi.setSystemTime(now);
      return Promise.all(series.map((s) => s._updateHistory(new Date(now - span), new Date(now))));
    };
    return { callWS, load };
  };
  const hourly = { statistics: { type: 'mean', period: 'hour', align: 'start' } };
  const NOW = T0 + 10 * HOUR + 2 * MIN;

  it('asks once for the updates of the same 5 minutes', async () => {
    const series = entry(hourly);
    const { callWS, load } = setUp([series]);
    await load(NOW);
    const { history } = series;
    expect(series.lastState).toBe(9);
    for (let i = 1; i <= 10; i++) await load(NOW + i * 10 * SEC);
    expect(callWS).toHaveBeenCalledTimes(1);
    expect(series.history).toEqual(history);
    await load(NOW + 5 * MIN);
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it('shows a new hour once it is there', async () => {
    const series = entry(hourly);
    const { load } = setUp([series]);
    await load(T0 + 10 * HOUR + 59 * MIN);
    expect(series.lastState).toBe(9);
    await load(T0 + 11 * HOUR + 2 * MIN);
    expect(series.lastState).toBe(10);
  });

  it('asks again for another window', async () => {
    const { callWS, load } = setUp([entry(hourly)]);
    await load(NOW);
    await load(NOW, 2 * DAY);
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it('gives the same points as asking each time, as the window moves', async () => {
    const [kept, asked] = [entry(hourly), entry(hourly)];
    asked.keepStatistics = false;
    const a = setUp([kept]);
    const b = setUp([asked]);
    for (let now = T0 + 8 * HOUR + 50 * MIN; now < T0 + 10 * HOUR + 10 * MIN; now += 20 * SEC) {
      await a.load(now, 3 * HOUR);
      await b.load(now, 3 * HOUR);
      // The simulated statistics are there right on the hour, not those of Home Assistant: a minute at most apart
      if (now % HOUR >= MIN) expect(kept.history).toEqual(asked.history);
    }
    expect(a.callWS.mock.calls.length).toBeLessThan(b.callWS.mock.calls.length / 4);
  });

  it('asks on every update with update_interval', async () => {
    const series = entry(hourly);
    series.keepStatistics = false;
    const { callWS, load } = setUp([series]);
    await load(NOW);
    await load(NOW + SEC);
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it('asks again when there were none', async () => {
    const { callWS, load } = setUp([entry(hourly)], false);
    await load(NOW);
    await load(NOW + SEC);
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it('asks again after a failed request', async () => {
    const series = entry(hourly);
    const { callWS, load } = setUp([series]);
    callWS.mockRejectedValueOnce(new Error('offline'));
    await expect(load(NOW)).rejects.toThrow('offline');
    await load(NOW + SEC);
    expect(series.lastState).toBe(9);
  });

  it('asks once for several series of the same statistics', async () => {
    const series = ['min', 'mean', 'max'].map((type) => entry({ statistics: { ...hourly.statistics, type } }));
    const { callWS, load } = setUp(series);
    await load(NOW);
    expect(callWS).toHaveBeenCalledTimes(1);
    expect(series.map((s) => s.lastState)).toEqual([8, 9, 10]);
  });
});
