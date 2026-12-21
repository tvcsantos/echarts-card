// The card's own element names: a prefix no other card uses, so that two cards can be installed side by side
export const CARD_ELEMENT = 'echarts-ha-card';

// The card's first element name, deprecated: kept so the dashboards that use `custom:echarts-card` still work.
// Another card (maciejparol/ha-echarts-card) uses it too: whichever loads first keeps it. To drop in a major version
export const LEGACY_CARD_ELEMENT = 'echarts-card';

// Defines a custom element only when its name is free. `customElements.define` throws on a name already defined,
// which would stop the rest of the bundle: the card then only misses the elements another card took
export function defineElement(name: string, element: CustomElementConstructor): boolean {
  if (customElements.get(name)) return false;
  customElements.define(name, element);
  return true;
}
