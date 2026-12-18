# Sections Views

In a Home Assistant sections view, the card aligns with the grid of the section: it takes the full width and 6 rows, and the chart fills that height. This is automatic.
You can also define the `grid_options` manually as with any other card and it will change the size of the card in the dashboard.
With `section_mode: false`, the card keeps the height of its content instead.
`grid_options.rows: auto` does the same: the card is as high as its content, so set the chart's height with [`height`](main.md).

```yaml
type: custom:echarts-card
grid_options:
  rows: 4 # default is 6
  columns: 6 # default is 12
```

When you resize the card, it can't be made smaller than what it shows around the chart needs, so the chart keeps some height: 2 rows for a chart alone, with a title or a line of compact states, 3 with stacked states, 4 with Home Assistant's title (`standard_format`) and the states, and a `range_selector` above the chart too, 5 with it at the bottom. A table of states adds rows with the series, the legend of the classic and minimal layouts adds its lines, and a brush asks for at least 6 rows. A `grid_options.rows` you set yourself is kept, even when it is smaller (down to 1 row): the chart then gets less room.

![sections](../images/sections.png)
