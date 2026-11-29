#!/usr/bin/env bash
# Fix for Prisma engine downloads failing (e.g. sandbox proxy resets the
# download during `npm install`). Downloads the official Prisma engine
# binaries with curl (which handles the proxy) into node_modules.
# Usage: bash scripts/fix-prisma-engines.sh
# Then re-run the Prisma command that failed.
set -euo pipefail

# Engines version for the installed prisma package (prints like 7.10.1).
PRISMA_VERSION=$(node -p "require('./node_modules/prisma/package.json').version")
# Resolve the engines commit for that version via the CLI (it prints the URL
# it tried). Fall back to asking the CLI for its version.
COMMIT=$(CHECKPOINT_DISABLE=1 DO_NOT_TRACK=1 ./node_modules/.bin/prisma --version 2>&1 \
  | grep -oE "all_commits/[0-9a-f]{40}" | head -1 | cut -d/ -f2 || true)

if [ -z "$COMMIT" ]; then
  echo "Could not determine the engines commit. Run this after a failed prisma command"
  echo "and make sure node_modules/@prisma/engines exists."
  exit 1
fi

TARGET="debian-openssl-3.0.x"
ENG="node_modules/@prisma/engines"
mkdir -p "$ENG"

for BIN in schema-engine prisma-fmt; do
  OUT="$ENG/$BIN-$TARGET"
  if [ -x "$OUT" ]; then
    echo "$BIN already present, skipping."
    continue
  fi
  echo "Downloading $BIN ($PRISMA_VERSION, $COMMIT)..."
  curl -sL --retry 3 --max-time 180 \
    -o "$OUT.gz" \
    "https://binaries.prisma.sh/all_commits/$COMMIT/$TARGET/$BIN.gz"
  gunzip -f "$OUT.gz"
  chmod +x "$OUT"
  echo "Installed $OUT"
done

echo "Done. Retry your Prisma command."
