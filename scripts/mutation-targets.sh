#!/usr/bin/env bash
# Comma-separated logic files a PR must leave without surviving mutants: every changed
# source file plus the source file behind every changed test. What only draws, plays
# sound, wires the page or boots the app stays out.
set -euo pipefail
base="$1"
# A deleted test counts too: removing it can leave its source with surviving mutants.
git diff --name-only --diff-filter=AMRD "$base"...HEAD -- src tests |
  while read -r f; do
    case "$f" in
      tests/*.test.ts)
        src="src/${f#tests/}"
        src="${src%.test.ts}.ts"
        [ -f "$src" ] && echo "$src"
        ;;
      *) [ -f "$f" ] && echo "$f" ;;
    esac
  done |
  grep -E '^src/.*\.ts$' |
  grep -vE '\.d\.ts$|^src/main\.ts$|^src/core/types\.ts$|^src/render/|^src/app/(app|hud)\.ts$|^src/audio/web-player\.ts$|^src/worker/generator\.worker\.ts$|^src/i18n/locales/' |
  sort -u | paste -sd, -
