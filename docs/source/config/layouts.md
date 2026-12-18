# Layouts

A layout changes the look of the chart. You can still change anything with `echarts_config`.

* `modern` (the default): the look of Home Assistant's own charts. Thin lines, areas that fade out towards zero, rounded columns, faint horizontal grid lines and axes without borders or ticks, and no legend: the header names the series. To get a legend, set `echarts_config: {legend: {show: true}}`: it is the ECharts legend, which you place yourself (see [ECharts options](../advanced/echarts-config.md)). When the header shows the state of every series of the chart, the header is the legend: each name gets a dot of the series' color (`show_dots: false` in the [`header`](header.md) hides the dots), and a tap on a series hides or shows it in the chart (see [`toggle-series`](actions.md)), and hovering it fades the other series (see [`highlight_on_hover`](series.md#series-show-options)). A series' own `stroke_width` and `opacity` still apply: with `opacity`, an area fades out from it. An area is strongest at its value furthest from zero and as strong at the same distance on both sides, so one below zero fades upwards. To draw an area flat instead, without leaving the modern layout, set `fade: false` on the series.

    ![modern](../images/modern.png)

    ![An area that fades towards zero on both sides](../images/area_fade_zero.png)

    ```yaml
    yaxis:
      - id: temperature
      - id: dark
        show: false
        min: 0
        max: 1
    series:
      - entity: sensor.temperature
        yaxis_id: temperature
      - entity: binary_sensor.dark_outside
        type: area
        fade: false
        opacity: 0.2
        curve: stepline
        stroke_width: 0
        yaxis_id: dark
        show:
          in_header: false
    ```

    ![A flat area in the modern layout](../images/area_fade.png)

* `classic`: the look of the card before 4.0.0: thicker lines, flat areas, dashed grid lines, an axis line with ticks under the chart and the legend at the bottom. Any other name than `modern` and `minimal` gives it too.

* `minimal`: the classic look without the grid and the axes, with the legend at the top.

    ![minimal](../images/minimal.png)

For code junkies, you'll find the default options I use in [`src/layouts/chart-options.ts`](https://github.com/tvcsantos/echarts-card/blob/main/src/layouts/chart-options.ts), and those of the `modern` layout in [`modern.ts`](https://github.com/tvcsantos/echarts-card/blob/main/src/layouts/modern.ts)
