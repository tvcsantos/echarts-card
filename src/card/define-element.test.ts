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

  it("leave echarts-card, the card's name before 5.0.0, to other cards", async () => {
    await loadCard();
    expect(defined['echarts-card']).toBeUndefined();
  });

  it('load next to another card that has echarts-card', async () => {
    class OtherCard {}
    defined['echarts-card'] = OtherCard;
    await expect(loadCard()).resolves.toBeDefined();
    expect(defined['echarts-card']).toBe(OtherCard);
    expect(defined['echarts-ha-card']).toBeDefined();
  });
});
