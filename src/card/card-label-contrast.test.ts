import { beforeAll, describe, expect, it, vi } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';

// Just enough browser for the card to load in Node (see card-hass.test.ts). The labels of `now`, `chart_stats` and the
// data labels are in labels.test.ts, those of `extremas` in annotations.test.ts
let Card: any;
beforeAll(async () => {
  const g = globalThis as any;
  g.window ??= g;
  g.HTMLElement ??= class {};
  g.Element ??= g.HTMLElement;
  g.document ??= { createElement: () => ({}), createTreeWalker: () => ({}), createComment: () => ({}), querySelector: () => null };
  g.window.getComputedStyle ??= () => ({ getPropertyValue: () => '#dbdbdb' });
  const defined: Record<string, any> = {};
  g.customElements ??= { define: (name: string, c: any) => (defined[name] = c), get: (name: string) => defined[name] };
  await import('../echarts-card');
  Card = g.customElements.get('echarts-ha-card');
});

const hass = {
  states: { 'sensor.a': { entity_id: 'sensor.a', state: 'off', attributes: {}, last_updated: '', last_changed: '' } },
  language: 'en',
  locale: {},
  config: { time_zone: 'UTC' },
} as unknown as HomeAssistant;

// A grey where both rules differ
const GREY = '#9e9e9e';
const cardWith = (config: Record<string, unknown>) => {
  const c = new Card();
  c._initialLoad = vi.fn();
  c.setConfig({ type: 'custom:echarts-ha-card', ...config });
  c.hass = hass;
  return c;
};

// Ported from upstream apexcharts-card (RomRider/apexcharts-card#1410)
describe('ha_label_contrast', () => {
  it('picks the text color of a timeline bar', () => {
    const bar = (config: Record<string, unknown>) => {
      const c = cardWith({ chart_type: 'timeline', series: [{ entity: 'sensor.a', state_map: { off: { color: GREY } } }], ...config });
      c._graphs = [{ states: [[0, 'off']] }];
      const end = new Date(3600e3);
      return c._timelineSeries(new Date(0), end, end, ['A'])[0].data.map((point: any) => point.textColor);
    };
    expect(bar({})).toEqual(['#000']);
    expect(bar({ ha_label_contrast: false })).toEqual(['#000']);
    expect(bar({ ha_label_contrast: true })).toEqual(['#fff']);
  });

  it('refuses another value', () => {
    expect(() => cardWith({ ha_label_contrast: 'white', series: [{ entity: 'sensor.a' }] })).toThrow(/ha_label_contrast/);
  });
});
