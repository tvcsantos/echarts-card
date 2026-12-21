# Migrating from apexcharts-card

1. Install ECharts Card. It can be installed alongside `apexcharts-card` while you migrate your dashboards.
2. Replace `type: custom:apexcharts-card` by `type: custom:echarts-ha-card`.
3. If you use [configuration templates](templates.md#configuration-templates), rename `apexcharts_card_templates` to `echarts_card_templates`.
4. Remove `apex_config` (top level, in `brush` and in `yaxis`): the ApexCharts options don't exist in ECharts, and the card shows an error until it is removed. Use `echarts_config` instead, here are the equivalents of the most common options:

| ApexCharts (`apex_config`) | Now |
| -------------------------- | --- |
| `chart.height: 250` | `height: 250` (main option) |
| `chart.height: 200` in the `apex_config` of `brush` | `brush: { height: 200 }` |
| `chart.toolbar` / `chart.zoom` | `echarts_config: { toolbox: { feature: { dataZoom: {}, restore: {} } } }` |
| `legend.show: false` | `echarts_config: { legend: { show: false } }`, or `show.in_legend: false` on a series |
| `legend.position: top` | `layout: minimal` (or use the ECharts legend, see above) |
| `dataLabels.enabled: true` | `show.datalabels: true` on the series |
| `grid.show: false` | `echarts_config: { yAxis: { splitLine: { show: false } } }` |
| `xaxis.labels.show: false` | `echarts_config: { xAxis: { axisLabel: { show: false } } }` |
| `yaxis.tickAmount: 4` | `yaxis: [{ echarts_config: { splitNumber: 4 } }]` |
| `yaxis.labels.formatter` | `yaxis: [{ echarts_config: { axisLabel: { formatter: '[[[ return (value) => ...; ]]]' } } }]` |
| `tooltip.enabled: false` | `echarts_config: { tooltip: { show: false } }` |
| `tooltip.x.format: 'dd MMM HH:mm'` | `tooltip_date_format: { day: 2-digit, month: short, hour: 2-digit, minute: 2-digit, hourCycle: h23 }` (main option, see [tooltip_date_format](../config/tooltip.md#tooltip_date_format-option)). The locale decides the order and punctuation (`Dec 04, 14:00` in English, `04 de dez., 14:00` in Portuguese). Without `hourCycle`, the time follows `hours_12` |
| `annotations.xaxis` / `annotations.yaxis` | `markLine` / `markArea` in the `echarts_config` of a series |
| `fill.type: gradient` | `areaStyle.color` with `[[[ return new echarts.graphic.LinearGradient(...); ]]]` in the `echarts_config` of a series |

If you get stuck while migrating, ask in the [ECharts Card topic](https://community.home-assistant.io/t/echarts-card-the-continuation-of-apexcharts-card-a-highly-customizable-graph-card/1038376) on the Home Assistant Community forum.
