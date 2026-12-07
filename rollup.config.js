import { readFileSync } from 'fs';
import typescript from 'rollup-plugin-typescript2';
import commonjs from '@rollup/plugin-commonjs';
import nodeResolve from '@rollup/plugin-node-resolve';
import babel from '@rollup/plugin-babel';
import { terser } from 'rollup-plugin-terser';
import serve from 'rollup-plugin-serve';
import json from '@rollup/plugin-json';
import replace from '@rollup/plugin-replace';

// eslint-disable-next-line no-undef
const dev = process.env.ROLLUP_WATCH;

// Marketplace and HACS download the JavaScript file on its own.
const bundleNotices = [
  ['ECharts Card', 'LICENSE'],
  ['Apache ECharts', 'node_modules/echarts/LICENSE', 'node_modules/echarts/NOTICE'],
  ['d3.js (included in Apache ECharts)', 'node_modules/echarts/licenses/LICENSE-d3'],
  ['ZRender', 'node_modules/zrender/LICENSE'],
  ['tslib', 'node_modules/tslib/LICENSE.txt'],
]
  .map(([name, ...paths]) => {
    const notices = paths.map((path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n').trim());
    return [name, ...notices].join('\n\n');
  })
  .join('\n\n');

const serveopts = {
  contentBase: ['./dist'],
  host: '0.0.0.0',
  port: 5000,
  allowCrossOrigin: true,
  headers: {
    'Access-Control-Allow-Origin': '*',
  },
};

const plugins = [
  // ECharts relies on process.env.NODE_ENV to strip its development checks
  replace({
    preventAssignment: true,
    values: { 'process.env.NODE_ENV': JSON.stringify('production') },
  }),
  nodeResolve({}),
  commonjs(),
  typescript(),
  json(),
  babel({
    exclude: 'node_modules/**',
    babelHelpers: 'bundled',
    babelrc: false,
    presets: [
      '@babel/preset-env',
      {
        useBuiltIns: 'entry',
        targets: '> 0.25%, not dead',
      },
    ],
  }),
  dev && serve(serveopts),
  !dev &&
    terser({
      format: {
        comments: false,
        preamble: `/*!\n${bundleNotices.replace(/\*\//g, '* /')}\n*/`,
      },
      mangle: {
        safari10: true,
      },
    }),
];

export default [
  {
    input: 'src/echarts-card.ts',
    output: {
      dir: './dist',
      format: 'es',
      sourcemap: dev ? true : false,
    },
    plugins: [...plugins],
    watch: {
      exclude: 'node_modules/**',
    },
  },
];
