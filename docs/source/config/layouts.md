# Layouts

A layout changes the look of the chart. You can still change anything with `echarts_config`.

* `modern` (the default): the look of Home Assistant's own charts. Thin lines, areas that fade out towards zero, rounded columns, faint horizontal grid lines and axes without borders or ticks, and no legend: the header names the series (a [polar area or a funnel](../charts/category.md#header-and-tooltip) shows its legend when the header doesn't name every slice or stage). To get a legend, set `echarts_config: {legend: {show: true}}`: it is the ECharts legend, which you place yourself (see [ECharts options](../advanced/echarts-config.md)). When the header shows the state of every series of the chart (or its name, on a [bar chart or a radar](../charts/category.md#header-and-tooltip) and an [xy chart](../charts/xy.md)), the header is the legend: each name gets a dot of the series' color (`show_dots: false` in the [`header`](header.md) hides the dots), and a tap on a series hides or shows it in the chart (see [`toggle-series`](actions.md)), and hovering it fades the other series (see [`highlight_on_hover`](series.md#series-show-options)). A series' own `stroke_width` and `opacity` still apply: with `opacity`, an area fades out from it. An area is strongest at its value furthest from zero and as strong at the same distance on both sides, so one below zero fades upwards. To draw an area flat instead, without leaving the modern layout, set `fade: false` on the series.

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

## Show only one series

In the legend of the `classic` and `minimal` layouts, a click on a series hides it or shows it again. To show only that series, click it with Ctrl (Cmd on a Mac) held, or press it for half a second, on a touch screen too. The same again shows every series again. A plain click still hides or shows the series clicked, also the only one shown. From the keyboard, it's Enter, and Ctrl+Enter or Cmd+Enter.

In the header of the `modern` layout, a click with Ctrl or Cmd held does the same, and a long press opens the more-info dialog. To show only one series with a long press there too, set it on each series:

```yaml
series:
  - entity: sensor.indoor_temperature
    header_actions:
      tap_action:
        action: toggle-series
      hold_action:
        action: isolate-series
```

The ECharts legend (`echarts_config: {legend: {show: true}}`) only hides and shows series.

### Differences from Home Assistant

The gestures are those of the legend of Home Assistant's own history and statistics charts. The card differs from it on purpose in three ways:

| | Home Assistant | This card | Why |
| --- | --- | --- | --- |
| When a long press acts | After half a second, the finger still down | When you let go, after half a second or more | The legend responds to a press like the card's header: a circle shows that the press is long enough, and scrolling cancels it |
| Long press with a mouse | Does nothing more than a click | Shows only that series, like a click with Ctrl or Cmd | The same: one way to press in the whole card |
| Click on the name | Opens the more-info dialog by default, only the icon hides or shows the series | Hides or shows the series, like the icon | A click on the name has always done this in the card |
