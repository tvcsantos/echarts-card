/// <reference types="node" />
import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import { mergeConfigTemplates, removeNullTooltipDateFormat } from './config-templates';
import type { ChartCardExternalConfig } from '../types/types-config';

function lovelace(templates: Record<string, any>) {
  return { config: { echarts_card_templates: templates } };
}

function card(config: Record<string, any>): ChartCardExternalConfig {
  return { type: 'custom:echarts-ha-card', series: [{ entity: 'sensor.x' }], ...config } as ChartCardExternalConfig;
}

const TEMPLATES = lovelace({
  styled: { tooltip_date_format: { dateStyle: 'medium', timeStyle: 'short' }, header: { show: true } },
  monthly: { tooltip_date_format: { year: 'numeric', month: 'long' }, header: { title: 'Monthly' } },
  // a template using another one
  monthly12h: { config_templates: ['styled'], tooltip_date_format: { year: 'numeric', month: 'short', hour12: true } },
});

describe('mergeConfigTemplates', () => {
  it('merges the other options of the templates and of the card', () => {
    const merged = mergeConfigTemplates(TEMPLATES, card({ config_templates: ['styled', 'monthly'] }));
    assert.deepEqual(merged.header, { show: true, title: 'Monthly' });
  });

  it("merges the card's variables with those of its templates: the card's win", () => {
    const templates = lovelace({ power: { variables: { unit: 'W', room: 'kitchen' } } });
    const merged = mergeConfigTemplates(templates, card({ config_templates: 'power', variables: { room: 'office' } }));
    assert.deepEqual(merged.variables, { unit: 'W', room: 'office' });
  });

  it('replaces the date format of a template with the one of the next template', () => {
    const merged = mergeConfigTemplates(TEMPLATES, card({ config_templates: ['styled', 'monthly'] }));
    assert.deepEqual(merged.tooltip_date_format, { year: 'numeric', month: 'long' });
  });

  it('replaces the date format of a template with the one of a template using it', () => {
    const merged = mergeConfigTemplates(TEMPLATES, card({ config_templates: ['monthly12h'] }));
    assert.deepEqual(merged.tooltip_date_format, { year: 'numeric', month: 'short', hour12: true });
    assert.deepEqual(merged.header, { show: true });
  });

  it('replaces the date format of the templates with the one of the card', () => {
    for (const format of [{ hour: 'numeric' }, { hour12: false }, {}]) {
      const config = card({ config_templates: ['styled'], tooltip_date_format: format });
      const merged = mergeConfigTemplates(TEMPLATES, config);
      assert.deepEqual(merged.tooltip_date_format, format);
    }
  });

  it('keeps the date format of the templates when the card has none', () => {
    const merged = mergeConfigTemplates(TEMPLATES, card({ config_templates: ['styled'] }));
    assert.deepEqual(merged.tooltip_date_format, { dateStyle: 'medium', timeStyle: 'short' });
  });

  it('removes the date format of the templates with null', () => {
    const config = card({ config_templates: ['monthly12h'], tooltip_date_format: null });
    const merged = mergeConfigTemplates(TEMPLATES, config);
    assert.equal(merged.tooltip_date_format, null);
    removeNullTooltipDateFormat(merged);
    assert.equal('tooltip_date_format' in merged, false);
    assert.deepEqual(merged.header, { show: true });
  });

  it('does not modify the templates', () => {
    const templates = lovelace({ styled: { tooltip_date_format: { dateStyle: 'medium' } } });
    mergeConfigTemplates(templates, card({ config_templates: ['styled'], tooltip_date_format: { hour: 'numeric' } }));
    assert.deepEqual(templates.config.echarts_card_templates.styled, { tooltip_date_format: { dateStyle: 'medium' } });
  });
});

describe('mergeConfigTemplates errors', () => {
  it('rejects a template which uses itself', () => {
    const templates = lovelace({ a: { config_templates: ['b'] }, b: { config_templates: 'a' }, c: {} });
    assert.throws(
      () => mergeConfigTemplates(templates, card({ config_templates: ['c', 'a'] })),
      /^Error: echarts-card template 'a' uses itself: a > b > a$/,
    );
    const itself = lovelace({ a: { config_templates: ['a'] } });
    assert.throws(() => mergeConfigTemplates(itself, card({ config_templates: 'a' })), /'a' uses itself: a > a/);
  });

  it('accepts a template used twice without a cycle', () => {
    const templates = lovelace({ base: { header: { show: true } }, a: { config_templates: ['base'] } });
    const merged = mergeConfigTemplates(templates, card({ config_templates: ['base', 'a'] }));
    assert.deepEqual(merged.header, { show: true });
  });

  it('reports a missing template, even without a Lovelace configuration', () => {
    for (const ll of [lovelace({}), null, undefined, {}]) {
      assert.throws(
        () => mergeConfigTemplates(ll, card({ config_templates: ['x'] })),
        /^Error: echarts-card template 'x' is missing from your config!$/,
      );
    }
    for (const empty of [null, 'base', []]) {
      assert.throws(
        () => mergeConfigTemplates(lovelace({ base: empty }), card({ config_templates: ['base'] })),
        /^Error: echarts-card template 'base' is empty or is not a configuration$/,
        JSON.stringify(empty),
      );
    }
    // a property of every object isn't a template
    assert.throws(
      () => mergeConfigTemplates(lovelace({}), card({ config_templates: ['constructor'] })),
      /^Error: echarts-card template 'constructor' is missing from your config!$/,
    );
  });
});

describe('removeNullTooltipDateFormat', () => {
  it('only removes null', () => {
    const config = { tooltip_date_format: {} };
    removeNullTooltipDateFormat(config);
    assert.deepEqual(config, { tooltip_date_format: {} });
  });
});
