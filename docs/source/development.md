# Development

The CI builds the card with Node.js 22.

```sh
npm ci
npm run build # generates src/types/types-config-ti.ts from src/types/types-config.ts, lints and bundles dist/echarts-card.js
npm test      # runs the unit tests (src/**/*.test.ts) with Vitest
```

## Syncing with upstream

Changes from [apexcharts-card](https://github.com/RomRider/apexcharts-card) are ported to ECharts, not merged as they
are. [UPSTREAM_SYNC.md](https://github.com/tvcsantos/echarts-card/blob/dev/UPSTREAM_SYNC.md) records every sync: what
was synced, what was left out and why. Each sync updates it, following the steps it describes.
