import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import typescript from 'rollup-plugin-typescript2';
import commonjs from '@rollup/plugin-commonjs';
import nodeResolve from '@rollup/plugin-node-resolve';
import { getBabelOutputPlugin } from '@rollup/plugin-babel';
import terser from '@rollup/plugin-terser';
import serve from 'rollup-plugin-serve';
import json from '@rollup/plugin-json';
import replace from '@rollup/plugin-replace';
import license from 'rollup-plugin-license';

// eslint-disable-next-line no-undef
const dev = process.env.ROLLUP_WATCH;

const require = createRequire(import.meta.url);
const rootDir = dirname(fileURLToPath(import.meta.url));

const readText = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n').trim();

// License files that ship inside a package but are not picked up as its LICENSE/NOTICE.
const extraNotices = {
  echarts: () => [
    [
      'd3.js (included in Apache ECharts)',
      join(dirname(require.resolve('echarts/package.json')), 'licenses/LICENSE-d3'),
    ],
  ],
};

// Public-domain style licenses that do not require their text to be reproduced.
const noticeFreeLicenses = new Set(['Unlicense', 'CC0-1.0', '0BSD']);

// Marketplace and HACS download the JavaScript file on its own, so it has to carry
// the notices of every package bundled into it. They are built from the modules that
// end up in the chunk, after tree-shaking.
const renderNotices = (dependencies) => {
  const missing = [];
  const sections = [...dependencies]
    .sort((a, b) => (a.self === b.self ? a.name.localeCompare(b.name) : a.self ? -1 : 1))
    .flatMap((dep) => {
      const spdx = /^\(.*\)$/.test(dep.license) ? dep.license : `(${dep.license})`;
      const title = dep.self ? 'ECharts Card' : `${dep.name}@${dep.version} ${spdx}`;
      const licenseText = dep.self ? readText(join(rootDir, 'LICENSE')) : dep.licenseText && dep.licenseText.trim();
      if (!licenseText && !noticeFreeLicenses.has(dep.license)) missing.push(`${dep.name}@${dep.version}`);
      const section = [title, licenseText, dep.noticeText && dep.noticeText.trim()].filter(Boolean).join('\n\n');
      const extras = (extraNotices[dep.name] || (() => []))().map(([name, path]) => `${name}\n\n${readText(path)}`);
      return [section, ...extras];
    });
  if (missing.length) {
    throw new Error(`No license text found for bundled packages: ${missing.join(', ')}`);
  }
  return `/*!\n${sections.join('\n\n---\n\n').replace(/\*\//g, '* /')}\n*/`;
};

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
  nodeResolve({ browser: true }),
  commonjs(),
  typescript(),
  json(),
  // Transpile the whole bundle, dependencies included (ECharts and Lit ship recent syntax), for every
  // browser that can load the card: it is loaded as a module. Classes stay classes: Lit and custom elements
  // need them.
  getBabelOutputPlugin({
    babelrc: false,
    configFile: false,
    compact: false,
    presets: [
      [
        '@babel/preset-env',
        {
          targets: 'supports es6-module',
          modules: false,
          bugfixes: true,
        },
      ],
    ],
  }),
  // eslint-disable-next-line no-undef
  dev && !process.env.NO_SERVE && serve(serveopts),
  !dev &&
    terser({
      format: {
        comments: false,
      },
      mangle: {
        safari10: true,
      },
    }),
  // Runs after terser so the notices are not stripped with the other comments.
  !dev &&
    license({
      cwd: rootDir,
      sourcemap: false,
      thirdParty: { includeSelf: true, multipleVersions: true },
      banner: {
        commentStyle: 'none',
        content: '<%= data.renderNotices(dependencies) %>',
        data: { renderNotices },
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
