#!/bin/sh
# Copies the demo dashboard (demo/) into the documentation, at docs/source/demo/, where the documentation's "Demo" tab
# links to it. With the built card (dist/echarts-card.js) when there is one: the docs published with a release must
# have it (--require-card); the check of a pull request's docs only needs the page.
#
# Usage: scripts/docs-demo.sh [--require-card]

set -e

ROOT=$(cd "$(dirname "$0")/.." && pwd)
TARGET="${ROOT}/docs/source/demo"
CARD="${ROOT}/dist/echarts-card.js"

rm -rf "${TARGET}"
mkdir -p "${TARGET}"
cp -R "${ROOT}/demo/." "${TARGET}/"

if [ -f "${CARD}" ]; then
  cp "${CARD}" "${TARGET}/"
  echo "Demo copied to docs/source/demo, with the card built in dist/"
elif [ "$1" = "--require-card" ]; then
  echo "No card in dist/: run npm run build first"
  exit 1
else
  echo "Demo copied to docs/source/demo, without the card (no dist/echarts-card.js)"
fi
