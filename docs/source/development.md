# Development

The CI builds the card with Node.js 22.

```sh
npm ci
npm run build # generates src/types/types-config-ti.ts from src/types/types-config.ts, lints and bundles dist/echarts-card.js
npm test      # runs the unit tests (src/**/*.test.ts) with Vitest
```
