#!/bin/sh
# Every node checker from docs/HANDOFF.md, one line of result each.
# Run from the repo root: sh tools/audit/checks.sh
# Exit status is the number of checkers that failed.
# A checker may rewrite reports under dist/; restore them afterwards if you did not mean to change them.
fail=0
run() {
  name="$1"; shift
  out=$("$@" 2>&1); code=$?
  printf '%-14s exit %s | %s\n' "$name" "$code" "$(printf '%s' "$out" | tail -1 | cut -c1-160)"
  [ "$code" -ne 0 ] && fail=$((fail+1))
}
run check-math node tools/check-math.mjs --rh --quiet
run check-moments node tools/check-moments.mjs --quiet
run check-morphs node tools/check-morphs.mjs --quiet
run check-gpu node tools/check-gpu.mjs
run check-volume node tools/check-volume.mjs
run check-map node tools/check-map.mjs
run check-atlas node tools/check-atlas.mjs
run check-one node tools/check-one.mjs --quiet
run check-data node tools/check-data.mjs --quiet
run check-build node tools/check-build.mjs --quiet
run data-validate node -e "import('./js/data/index.js').then(m=>{const v=m.validate();console.log(JSON.stringify(v).slice(0,200));if(v&&v.errors&&v.errors.length)process.exit(1)})"
exit $fail
