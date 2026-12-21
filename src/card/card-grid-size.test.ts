import { beforeAll, describe, expect, it } from 'vitest';

// The size the real card asks Home Assistant for in a section, and whether it then fills its cell
// (RomRider/apexcharts-card#1383). Just enough browser for the card to load in Node (see card-hass.test.ts)
let Card: any;
beforeAll(async () => {
  const g = globalThis as any;
  g.window ??= g;
  g.HTMLElement ??= class {};
  g.Element ??= g.HTMLElement;
  g.document ??= { createElement: () => ({}), createTreeWalker: () => ({}), createComment: () => ({}), querySelector: () => null };
  const defined: Record<string, any> = {};
  g.customElements ??= { define: (name: string, c: any) => (defined[name] = c), get: (name: string) => defined[name] };
  await import('../echarts-card');
  Card = g.customElements.get('echarts-ha-card');
});

function inSection(config: Record<string, unknown>) {
  const c = new Card();
  c.setConfig({ type: 'custom:echarts-ha-card', series: [{ entity: 'sensor.a' }], ...config });
  c.layout = 'grid';
  return c;
}

describe('a card in a section', () => {
  it('fills 6 rows', () => {
    const c = inSection({});
    expect(c.getGridOptions()).toMatchObject({ rows: 6 });
    expect(c._config.section_mode).toBe(true);
  });

  it.each([360, '20vh'])('is as high as its content with a height of %s', (height) => {
    const c = inSection({ height });
    expect(c.getGridOptions()).toMatchObject({ rows: 'auto' });
    expect(c._config.section_mode).toBe(false);
  });

  it("keeps the user's rows, and section_mode, over a height", () => {
    expect(inSection({ height: 360, grid_options: { rows: 8 } })._config.section_mode).toBe(true);
    const forced = inSection({ height: 360, section_mode: true });
    expect(forced.getGridOptions()).toMatchObject({ rows: 6 });
    expect(forced._config.section_mode).toBe(true);
  });

  it('counts the height of the brush in the rows it needs', () => {
    const rows = (height?: number, in_brush = true) =>
      inSection({
        header: { show: true, title: 'Power', show_states: true },
        series: [{ entity: 'sensor.a', show: { in_brush } }],
        brush: { height },
      }).getGridOptions().min_rows;
    expect(rows(400)).toBeGreaterThan(rows());
    // 4 rows of 56px, 8px apart
    expect(rows(400 + 4 * 64)).toBe(rows(400) + 4);
    expect(rows()).toBe(rows(120));
    // Not without a series in the brush
    expect(rows(400, false)).toBe(rows(undefined, false));
  });
});
