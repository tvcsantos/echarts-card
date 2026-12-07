/*
 * Merge of the configuration of a card with its templates (`config_templates`).
 *
 * This module only has type imports so that it can be unit tested without a browser (see `test/unit`).
 */
import type { ChartCardExternalConfig } from './types-config';

/**
 * Merges the configuration over its templates (`ll` is the Lovelace configuration), recursively: `using` are the
 * templates which use this configuration, to detect cycles.
 */
export function mergeConfigTemplates(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/explicit-module-boundary-types
  ll: any,
  config: ChartCardExternalConfig,
  using: string[] = [],
): ChartCardExternalConfig {
  const tpl = config.config_templates;
  if (!tpl) return config;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let result: any = {};
  const tpls = tpl && Array.isArray(tpl) ? tpl : [tpl];
  tpls?.forEach((template) => {
    if (using.includes(template)) {
      throw new Error(`echarts-card template '${template}' uses itself: ${[...using, template].join(' > ')}`);
    }
    if (!hasTemplate(ll?.config?.echarts_card_templates, template)) {
      if (hasTemplate(ll?.config?.apexcharts_card_templates, template)) {
        throw new Error(
          `echarts-card template '${template}' is defined in 'apexcharts_card_templates', ` +
            `move it to 'echarts_card_templates' (and replace its 'apex_config' with 'echarts_config')`,
        );
      }
      throw new Error(`echarts-card template '${template}' is missing from your config!`);
    }
    const value = ll.config.echarts_card_templates[template];
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`echarts-card template '${template}' is empty or is not a configuration`);
    }
    const templateConfig = JSON.parse(JSON.stringify(value));
    const res = mergeConfigTemplates(ll, templateConfig, [...using, template]);
    result = mergeTemplateConfig(result, res);
  });
  result = mergeTemplateConfig(result, config);
  return result as ChartCardExternalConfig;
}

/** Merges a configuration over the one of a template */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mergeTemplateConfig(target: any, source: any): any {
  const result = mergeDeepConfig(target, source);
  // a date format replaces the previous one as a whole: its options are not merged (eg. a `dateStyle` with an `hour`)
  if (source.tooltip_date_format !== undefined) result.tooltip_date_format = source.tooltip_date_format;
  return result;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/explicit-module-boundary-types
export function mergeDeepConfig(target: any, source: any): any {
  const isObject = (obj) => obj && typeof obj === 'object';

  if (!isObject(target) || !isObject(source)) {
    return source;
  }

  Object.keys(source).forEach((key) => {
    const targetValue = target[key];
    const sourceValue = source[key];

    if (Array.isArray(targetValue) && Array.isArray(sourceValue)) {
      target[key] = mergeDeepConfig(targetValue, sourceValue);
    } else if (isObject(targetValue) && isObject(sourceValue)) {
      target[key] = mergeDeepConfig(Object.assign({}, targetValue), sourceValue);
    } else {
      target[key] = sourceValue;
    }
  });

  return target;
}

/**
 * `tooltip_date_format: null` removes the format of the templates, to use the default one: `null` replaces it during
 * the merge, and is removed once all the templates are merged (before the validation of the configuration).
 */
export function removeNullTooltipDateFormat(config: { tooltip_date_format?: unknown }): void {
  if (config.tooltip_date_format === null) delete config.tooltip_date_format;
}

/** The template is defined, even empty (and not a property of every object, eg. `constructor`) */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function hasTemplate(templates: any, name: string): boolean {
  return !!templates && typeof templates === 'object' && Object.prototype.hasOwnProperty.call(templates, name);
}
