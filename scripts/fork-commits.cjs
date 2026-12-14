/* global module, require */
// The release reads only the fork's own commits.
//
// Each sync with upstream apexcharts-card ends with a merge record (`git merge -s ours`, see UPSTREAM_SYNC.md): it
// brings upstream's commits into the history without their changes, which the fork ports in its own commits. Without
// this, semantic-release would read upstream's commits too: their changes would count twice in the release notes,
// with upstream's pull request numbers linking to this repository's issues, and they would decide the next version.
//
// This plugin stands for @semantic-release/commit-analyzer and @semantic-release/release-notes-generator, and hands
// them the commits that aren't upstream's: `analyzer` and `notes` are their options.

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { execFileSync } = require('child_process');

// The first line of a merge record's message
const MERGE_RECORD = '^chore: merge upstream apexcharts-card';

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1024 * 1024 * 1024 })
    .split('\n')
    .filter(Boolean);
}

/** The hashes of upstream's commits in the history of HEAD: those the merge records brought in */
function upstreamCommits(cwd) {
  const records = git(cwd, 'rev-list', '--merges', `--grep=${MERGE_RECORD}`, 'HEAD');
  if (records.length === 0) return new Set();
  // Upstream's side of each record, and all its history
  const upstreamHeads = records.map((record) => `${record}^2`);
  return new Set(git(cwd, 'rev-list', ...upstreamHeads));
}

/** The context, with only the fork's own commits */
function forkContext(context) {
  const upstream = upstreamCommits(context.cwd);
  const commits = context.commits.filter((commit) => !upstream.has(commit.hash));
  const left = context.commits.length - commits.length;
  if (left) context.logger.log(`Leaving out ${left} commits of upstream apexcharts-card, brought in by merge records`);
  return { ...context, commits };
}

// The plugins are ES modules
async function analyzeCommits(pluginConfig, context) {
  const { analyzeCommits: analyze } = await import('@semantic-release/commit-analyzer');
  return analyze(pluginConfig.analyzer, forkContext(context));
}

async function generateNotes(pluginConfig, context) {
  const { generateNotes: notes } = await import('@semantic-release/release-notes-generator');
  return notes(pluginConfig.notes, forkContext(context));
}

module.exports = { analyzeCommits, generateNotes, upstreamCommits };
