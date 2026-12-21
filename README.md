> [!WARNING]
> ## Move your cards to `custom:echarts-ha-card`
>
> Since 4.6.0, the card's type is **`custom:echarts-ha-card`**. `type: custom:echarts-card` still works for now, but it is deprecated and **will be removed in a future major version**: the cards that still use it will then stop working. Another card ([`maciejparol/ha-echarts-card`](https://github.com/maciejparol/ha-echarts-card)) uses the same name, so with both installed, `custom:echarts-card` may already show the other card.
>
> **Replace `type: custom:echarts-card` by `type: custom:echarts-ha-card` in your dashboards now.** Nothing else changes. See [Renamed from `custom:echarts-card`](https://tvcsantos.github.io/echarts-card/stable/installation/#renamed-from-customecharts-card).

> [!NOTE]
> ## `echarts-ha-card`: `apexcharts-card` drawn with Apache ECharts
>
> This card is a fork of [`apexcharts-card`](https://github.com/RomRider/apexcharts-card) that renders its charts with [Apache ECharts](https://github.com/apache/echarts) (Apache License 2.0) instead of ApexCharts.js. It keeps all of its options, **except `apex_config`**, which is replaced by [`echarts_config`](https://tvcsantos.github.io/echarts-card/stable/advanced/echarts-config/). See [Migrating from apexcharts-card](https://tvcsantos.github.io/echarts-card/stable/advanced/migrating/).
>
> It started when the ApexCharts licence required a paid **OEM / Redistribution licence** to ship ApexCharts inside a card like this one, and `apexcharts-card` was archived. ApexCharts has since added an [open-source exception](https://apexcharts.com/license/#open-source) to its licence, so `apexcharts-card` is maintained again ([RomRider/apexcharts-card#1129](https://github.com/RomRider/apexcharts-card/issues/1129)). Both cards now exist side by side: use the one you prefer.
>
> Questions and help: [ECharts Card topic on the Home Assistant Community forum](https://community.home-assistant.io/t/echarts-card-the-continuation-of-apexcharts-card-a-highly-customizable-graph-card/1038376).

[![License](https://img.shields.io/github/license/tvcsantos/echarts-card.svg)](LICENSE)
![Downloads](https://img.shields.io/github/downloads/tvcsantos/echarts-card/total)
![GitHub Activity](https://img.shields.io/github/commit-activity/y/tvcsantos/echarts-card.svg?label=commits)
[![Stable](https://img.shields.io/github/release/tvcsantos/echarts-card.svg)](https://github.com/tvcsantos/echarts-card/releases/latest)
[![Beta](https://img.shields.io/github/package-json/v/tvcsantos/echarts-card/dev?label=release%40dev)](https://github.com/tvcsantos/echarts-card/releases)

# ECharts Card

Based on [apexcharts-card](https://github.com/RomRider/apexcharts-card) by [@RomRider](https://github.com/RomRider).

[![Header](docs/source/images/Header.png)](https://tvcsantos.github.io/echarts-card/stable/demo/)

> [!TIP]
> **[Try the live demo](https://tvcsantos.github.io/echarts-card/stable/demo/)**: every kind of chart on a Home Assistant dashboard, fed by the sensors of a simulated home. Open the configuration of any card, change it and see the chart change, right in your browser.

This is a highly customizable graph card for [Home-Assistant](https://www.home-assistant.io)'s Lovelace UI.

It is based on [Apache ECharts](https://echarts.apache.org) and lets you customize the chart with any of the library's options.

It is also inspired by the great [`mini-graph-card`](https://github.com/kalkih/mini-graph-card) by [@kalkih](https://github.com/kalkih)

## Documentation

- [Live demo](https://tvcsantos.github.io/echarts-card/stable/demo/)
- [Stable version documentation](https://tvcsantos.github.io/echarts-card/)
- [Dev version documentation](https://tvcsantos.github.io/echarts-card/dev/)
- [ECharts Card topic on the Home Assistant Community forum](https://community.home-assistant.io/t/echarts-card-the-continuation-of-apexcharts-card-a-highly-customizable-graph-card/1038376)

## Installation

[![Open ECharts Card in Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=tvcsantos&repository=echarts-card&category=plugin)

Open the card in your Home Assistant instance and install it from the Home Assistant [Marketplace](https://www.home-assistant.io/integrations/marketplace/) (**Settings** > **Marketplace**). On Home Assistant 2026.10 or older, use [HACS](https://hacs.xyz/) instead. If prompted, add `https://github.com/tvcsantos/echarts-card` as a custom repository in the **Dashboard** category.
<!-- ha-marketplace:exclude-start -->
For a manual install, see the [installation guide](https://tvcsantos.github.io/echarts-card/stable/installation/).
<!-- ha-marketplace:exclude-end -->

## Quick start

```yaml
type: custom:echarts-ha-card
series:
  - entity: sensor.temperature
```

Every option is described in the [documentation](https://tvcsantos.github.io/echarts-card/).

## Development

The CI builds the card with Node.js 22.

```sh
npm ci
npm run build # generates src/types/types-config-ti.ts from src/types/types-config.ts, lints and bundles dist/echarts-card.js
npm test      # runs the unit tests (src/**/*.test.ts) with Vitest
```

The documentation is in [`docs/source`](docs/source), built with [Zensical](https://zensical.org):

```sh
pip install -r docs/requirements.txt
cd docs && zensical serve
```

The live demo is in [`demo`](demo): see [Demo dashboard](https://tvcsantos.github.io/echarts-card/stable/development/#demo-dashboard) to run it.

## Licence

This card is free and open source, released under the [MIT licence](LICENSE). It includes [Apache ECharts](https://github.com/apache/echarts), released under the [Apache License 2.0](https://github.com/apache/echarts/blob/master/LICENSE).
