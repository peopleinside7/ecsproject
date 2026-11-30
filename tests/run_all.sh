#!/usr/bin/env bash
# 전체 검사 — 판정은 반드시 이 스크립트로
set -u; cd "$(dirname "$0")"; fail=0
( cd ../build && python3 assemble.py --gas >/dev/null && python3 assemble.py --demo ) || exit 1
for t in parse_test.js ui_test.js adapter_test.js gas_test.js; do echo "== $t"; node "$t" > /tmp/map_$t.log 2>&1 && tail -1 /tmp/map_$t.log || { fail=1; tail -15 /tmp/map_$t.log; }; done
[ $fail = 0 ] && echo "ALL PASS" || { echo "FAILED"; exit 1; }
