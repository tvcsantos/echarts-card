# Development

The CI builds the card with Node.js 22.

```sh
npm ci
npm run build # generates src/types/types-config-ti.ts from src/types/types-config.ts, lints and bundles dist/echarts-card.js
npm test      # runs the unit tests (src/**/*.test.ts) with Vitest
```

## Testing in Home Assistant

The development container (`.devcontainer`, for VS Code) runs a Home Assistant at http://localhost:8123, user `test`,
password `test`. It loads the card built by `scripts/test-worktree.sh`, from the main checkout or from any git worktree
inside the repository, and rebuilds it on every change:

```sh
scripts/test-worktree.sh          # the main checkout
scripts/test-worktree.sh <name>   # .claude/worktrees/<name>, or the worktree of a branch
scripts/test-worktree.sh --pick   # choose from the list of worktrees
```

The "yaml" dashboard shows the main checkout's `test/ui-lovelace.yaml`, and "yaml (worktree)" (`/lovelace-worktree`)
the selected worktree's. In VS Code, the "debug" launch starts Home Assistant and asks which worktree to test.

`test/ui-lovelace.yaml` only lists the views: each is a file in `test/views`, and what several views share is in
`test/views/shared`. Home Assistant reads the dashboard again only when `test/ui-lovelace.yaml` changes: after editing a
view, touch that file.

## Demo dashboard

`demo/` is a dashboard that looks like a Home Assistant sections view, with the built card (`dist/echarts-card.js`)
and no Home Assistant behind it: `demo/fake-hass.js` simulates the sensors of a home (rooms heated by thermostats, house
and solar power, energy meters, electricity prices, doors, lights...) and answers the card's history and statistics
requests. The data is computed from the time, so the charts are the same after a reload and move on with the clock.
Each card has a button that shows its configuration, which can be changed in place.

```sh
npm run build
python3 -m http.server 8765   # from the root of the repository, then open http://localhost:8765/demo/
```

The views are the YAML files of `demo/views`, in Home Assistant's sections format, listed in `VIEWS` in `demo/app.js`.
Besides `custom:echarts-ha-card`, the demo knows the `heading`, `markdown`, `button`, `grid` and `vertical-stack` cards.
A card's `cache` is off: the history is made in the page. The page loads the fonts, the icons and `js-yaml` from
jsDelivr, and `./echarts-card.js` when it is published next to it, else `../dist/echarts-card.js`.

When the card asks Home Assistant for something new, `demo/fake-hass.js` has to answer it too. The CI checks that every
chart of the demo has data; to check it locally, after `npm run build`: `npx playwright test demo --project=chromium`.

The documentation's "Demo" tab is this dashboard: `scripts/docs-demo.sh` copies `demo/` into `docs/source/demo/`
(ignored by git), with the card built in `dist/`. The release does it before publishing the docs, so each version of the
documentation has the demo of its own card; the docs check of a pull request copies the page only. To see it in the
documentation locally:

```sh
npm run build
scripts/docs-demo.sh
cd docs && zensical serve
```

## Docs pictures

The "Docs screenshots" and "Docs examples" views of the test dashboard hold the cards of the documentation's pictures.
In the development container:

1. `python3 test/docs-data.py` writes 7 days of history for the entities that only exist for the pictures.
2. `test/docs-data.js` creates their current states and statistics. Run it in the browser, with the Playwright MCP
   (the headless browser `.mcp.json` registers for Claude Code) signed in to the container's Home Assistant.
3. Take each card at a 540px wide viewport.

`python3 test/docs-examples.py` rebuilds the "Docs examples" view (`test/views/docs-examples.yaml`) from the YAML
that follows each `<!-- example: <name> -->` line in `docs/source/examples`: run it after changing an example.

## Syncing with upstream

Changes from [apexcharts-card](https://github.com/RomRider/apexcharts-card) are ported to ECharts, not merged as they
are. [UPSTREAM_SYNC.md](https://github.com/tvcsantos/echarts-card/blob/dev/UPSTREAM_SYNC.md) records every sync: what
was synced, what was left out and why. Each sync updates it, following the steps it describes.
