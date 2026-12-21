---
hide:
  - navigation
---

# ECharts Card

[![Stable](https://img.shields.io/github/release/tvcsantos/echarts-card.svg)](https://github.com/tvcsantos/echarts-card/releases/latest) [![Beta](https://img.shields.io/github/package-json/v/tvcsantos/echarts-card/dev?label=release%40dev)](https://github.com/tvcsantos/echarts-card/releases) ![Downloads](https://img.shields.io/github/downloads/tvcsantos/echarts-card/total) [![License](https://img.shields.io/github/license/tvcsantos/echarts-card.svg)](licence.md)

![Header](images/Header.png)

A highly customizable graph card for [Home Assistant](https://www.home-assistant.io)'s dashboards, drawn with [Apache ECharts](https://echarts.apache.org).

It is a fork of [`apexcharts-card`](https://github.com/RomRider/apexcharts-card) by [@RomRider](https://github.com/RomRider), and keeps all of its options, **except `apex_config`**, which is replaced by [`echarts_config`](advanced/echarts-config.md). Coming from `apexcharts-card`? See [Migrating from apexcharts-card](advanced/migrating.md). New in 4.0: see [What's new](v4/index.md). Coming from v3 of this card? See [Migrating from v3](v4/migration.md) for what changes and how to keep the v3 look. It is also inspired by the great [`mini-graph-card`](https://github.com/kalkih/mini-graph-card) by [@kalkih](https://github.com/kalkih).

!!! warning "Move your cards to `custom:echarts-ha-card`"

    Since 4.6.0, the card's type is **`custom:echarts-ha-card`**. `type: custom:echarts-card` still works for now, but it is deprecated and **will be removed in a future major version**: the cards that still use it will then stop working.

    **Replace `type: custom:echarts-card` by `type: custom:echarts-ha-card` in your dashboards now.** Nothing else changes. See [Renamed from `custom:echarts-card`](installation.md#renamed-from-customecharts-card).

!!! note "Why a fork?"

    It started when the ApexCharts licence required a paid OEM / Redistribution licence to ship ApexCharts inside a card like this one, and `apexcharts-card` was archived. ApexCharts has since added an [open-source exception](https://apexcharts.com/license/#open-source) to its licence, so `apexcharts-card` is maintained again ([RomRider/apexcharts-card#1129](https://github.com/RomRider/apexcharts-card/issues/1129)). Both cards now exist side by side: use the one you prefer.

## Get started

1. [Install the card](installation.md).
2. Add it to a dashboard, from the card picker or in YAML:

    ```yaml
    type: custom:echarts-ha-card
    series:
      - entity: sensor.temperature
    ```

3. Pick the options you need in [Configuration](config/main.md), or start from one of the [examples](examples/basics.md) or [recipes](examples/recipes.md).

To see the card first, open the [demo](demo/index.html): a dashboard of every kind of chart, with the sensors of a simulated home, where you can change the configuration of each card.

## Need help?

Ask in the [ECharts Card topic](https://community.home-assistant.io/t/echarts-card-the-continuation-of-apexcharts-card-a-highly-customizable-graph-card/1038376) on the Home Assistant Community forum, or [open an issue](https://github.com/tvcsantos/echarts-card/issues) on GitHub.
