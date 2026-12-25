# Sections Views

In a Home Assistant sections view, the card aligns with the grid of the section: it takes the full width and 6 rows, and the chart fills that height. This is automatic.
You can also define the `grid_options` manually as with any other card and it will change the size of the card in the dashboard.
With `section_mode: false`, the card keeps the height of its content instead.
`grid_options.rows: auto` does the same: the card is as high as its content, so set the chart's height with [`height`](main.md).
A `height` (eg. `360` or `20vh`, not a percentage) does it too, unless you set `grid_options.rows` or `section_mode` yourself: the chart can't both keep that height and fill a cell. With a `height` set by code, add `grid_options.rows: auto`: Home Assistant can ask for the card's size before the code has run.

```yaml
type: custom:echarts-ha-card
grid_options:
  rows: 4 # default is 6
  columns: 6 # default is 12
```

When you resize the card, it can't be made smaller than what it shows around the chart needs, so the chart keeps some height: 2 rows for a chart alone, with a title or a line of compact states, 3 with stacked states, 4 with Home Assistant's title (`standard_format`) and the states, and a `range_selector` above the chart too, 5 with it at the bottom. A table of states adds rows with the series, and so does the list of the slices of a [polar area or a funnel](../charts/category.md#header-and-legend), up to 12 of them (not those a `data_generator` names, which the card doesn't know yet). The scale of colors of a [heatmap](../charts/heatmap.md) and the title under an [xy chart](../charts/xy.md) can add one, the legend of the classic and minimal layouts adds its lines, and a brush asks for at least 6 rows, more when its [`height`](brush.md) makes it higher than 120px. A `grid_options.rows` you set yourself is kept, even when it is smaller (down to 1 row): the chart then gets less room.

!!! note "Known limit"
    The card estimates the lines its header states take. When they wrap on more (many series, or a narrow section), the chart gets less room, and with a small `grid_options.rows` the bottom of the card can be cut off. Home Assistant asks for the card's size before the card knows its width. Use `grid_options.rows: auto` or more rows in that case. On a polar area or a funnel, the title and the list of slices take at most half of the card, and the list scrolls.

![sections](../images/sections.png)
