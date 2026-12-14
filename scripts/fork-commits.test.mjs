import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import forkCommits from './fork-commits.cjs';
import config from '../release.config.js';

// A repository: the fork's commits on main, upstream's on its own branch, recorded as merged by a merge record
let cwd;
const hashes = {};
const git = (...args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
  }).trim();
const commit = (name, message) => {
  git('commit', '--allow-empty', '-q', '-m', message);
  hashes[name] = git('rev-parse', 'HEAD');
};

beforeAll(() => {
  cwd = mkdtempSync(join(tmpdir(), 'fork-commits-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Test');
  git('config', 'user.email', 'test@example.com');
  commit('base', 'chore: the fork starts');
  git('checkout', '-q', '-b', 'upstream');
  commit('upstreamFeat', 'feat!: an upstream change (#1233)\n\nBREAKING CHANGE: upstream changes a default');
  commit('upstreamFix', 'fix: an upstream fix (#1318)');
  git('checkout', '-q', 'main');
  commit('port', 'fix: the upstream fix, ported\n\nPorted from upstream apexcharts-card (RomRider/apexcharts-card#1318).');
  git('merge', '-q', '-s', 'ours', '--no-edit', '-m', 'chore: merge upstream apexcharts-card 1.0.0, ported', 'upstream');
  hashes.record = git('rev-parse', 'HEAD');
  // Another merge, which isn't a merge record: its commits are the fork's
  git('checkout', '-q', '-b', 'topic');
  commit('topic', 'feat: a feature of the fork');
  git('checkout', '-q', 'main');
  git('merge', '-q', '--no-ff', '--no-edit', '-m', 'chore: merge topic', 'topic');
});

afterAll(() => rmSync(cwd, { recursive: true, force: true }));

const context = (names) => ({
  cwd,
  commits: names.map((name) => ({ hash: hashes[name], message: git('log', '-1', '--format=%B', hashes[name]) })),
  lastRelease: { gitTag: 'v1.0.0', version: '1.0.0' },
  nextRelease: { version: '1.1.0', gitTag: 'v1.1.0' },
  options: { repositoryUrl: 'https://github.com/tvcsantos/echarts-card.git' },
  logger: { log: () => {} },
});
const options = config.plugins.find((p) => p[0] === './scripts/fork-commits.cjs')[1];

describe('upstreamCommits', () => {
  it("is upstream's side of the merge records, and its history", () => {
    const upstream = forkCommits.upstreamCommits(cwd);
    expect(upstream.has(hashes.upstreamFeat)).toBe(true);
    expect(upstream.has(hashes.upstreamFix)).toBe(true);
  });

  it("leaves the fork's commits, also those of other merges, and the merge records", () => {
    const upstream = forkCommits.upstreamCommits(cwd);
    for (const name of ['port', 'record', 'topic']) expect(upstream.has(hashes[name])).toBe(false);
  });
});

describe('the release', () => {
  const all = ['port', 'upstreamFeat', 'upstreamFix', 'record', 'topic'];

  it("is decided by the fork's commits only", async () => {
    // upstream's breaking change would make it a major release
    expect(await forkCommits.analyzeCommits(options, context(all))).toBe('minor');
  });

  it("has the fork's commits only in its notes", async () => {
    const notes = await forkCommits.generateNotes(options, context(all));
    expect(notes).toContain('the upstream fix, ported');
    expect(notes).toContain('a feature of the fork');
    expect(notes).not.toContain('an upstream');
    expect(notes).not.toContain('BREAKING');
    // upstream's number as one of this repository's; the port links to upstream's
    expect(notes).not.toContain('echarts-card/issues/1318');
    expect(notes).toContain('https://github.com/RomRider/apexcharts-card/issues/1318');
  });
});
