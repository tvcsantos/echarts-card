import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineElement } from './define-element';

// Just enough browser for the card to load in Node (see card-hass.test.ts), with an empty registry for each test
let defined: Record<string, any>;
beforeEach(() => {
  const g = globalThis as any;
  g.window ??= g;
  g.HTMLElement ??= class {};
  g.Element ??= g.HTMLElement;
  g.document ??= { createElement: () => ({}), createTreeWalker: () => ({}), createComment: () => ({}), querySelector: () => null };
  defined = {};
  g.customElements = {
    define: (name: string, c: any) => {
      if (defined[name]) throw new Error(`'${name}' has already been used with this registry`);
      defined[name] = c;
    },
    get: (name: string) => defined[name],
  };
  g.window.customCards = [];
  vi.resetModules();
});

const loadCard = () => import('../echarts-card');

describe('defineElement', () => {
  it('defines a free name', () => {
    class A {}
    expect(defineElement('x-a', A as any)).toBe(true);
    expect(defined['x-a']).toBe(A);
  });

  it('leaves a taken name to the element that has it, without throwing', () => {
    class Other {}
    class A {}
    defined['x-a'] = Other;
    expect(defineElement('x-a', A as any)).toBe(false);
    expect(defined['x-a']).toBe(Other);
  });
});

describe('the card elements', () => {
  it('are all named echarts-ha-card', async () => {
    await loadCard();
    for (const name of ['echarts-ha-card', 'echarts-ha-card-editor', 'echarts-ha-card-calendar', 'echarts-ha-card-action-handler'])
      expect(defined[name], name).toBeDefined();
    expect((globalThis as any).window.customCards.map((c: any) => c.type)).toEqual(['echarts-ha-card']);
  });

  it('keep echarts-card for the dashboards that use it, and ask once to move to the new name', async () => {
    await loadCard();
    const Legacy = defined['echarts-card'];
    expect(Object.getPrototypeOf(Legacy)).toBe(defined['echarts-ha-card']);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const config = { type: 'custom:echarts-card', series: [{ entity: 'sensor.a' }] };
    new Legacy().setConfig(config);
    new Legacy().setConfig(config);
    const asked = warn.mock.calls.filter((call) => String(call[1]).includes('is deprecated'));
    expect(asked).toEqual([['echarts-card: ', "'type: custom:echarts-card' is deprecated and will be removed in a future major version, use 'type: custom:echarts-ha-card' instead"]]);
    warn.mockRestore();
  });

  it('load next to another card that has echarts-card', async () => {
    class OtherCard {}
    defined['echarts-card'] = OtherCard;
    await expect(loadCard()).resolves.toBeDefined();
    expect(defined['echarts-card']).toBe(OtherCard);
    expect(defined['echarts-ha-card']).toBeDefined();
  });
});
