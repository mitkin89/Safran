#!/bin/bash
# uebernehmen.sh <Traktat>: gelesenen Traktat anwenden, Fehlerliste zusammenlegen, bauen, prüfen, lokal committen
set -e; cd "$(dirname "$0")"; fn=${1// /_}
python3 anwenden.py "$1" | tail -1
if ls textfehler/$fn-*.txt >/dev/null 2>&1; then cat textfehler/$fn-*.txt | grep . | sort -t: -k1,1V -k2,2n > /tmp/$fn-tf; rm textfehler/$fn-*.txt; mv /tmp/$fn-tf textfehler/$fn.txt; wc -l textfehler/$fn.txt; fi
python3 bauen.py; cd ../../..; node --test tests/bavli-goldschmidt.test.js > /tmp/bg-test || { grep '^not ok' /tmp/bg-test; exit 1; }
git add -A bavli-goldschmidt tools/bavli/goldschmidt/fertig/$fn.txt tools/bavli/goldschmidt/korrekturen/$fn tools/bavli/goldschmidt/textfehler/$fn.txt tools/bavli/goldschmidt/*.py tools/bavli/goldschmidt/*.sh tools/bavli/goldschmidt/*.md
git commit -qm "Bavli: $1 vollständig Wort für Wort gelesen (Goldschmidt)

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Pp16gZu1HN1EXhETuuunmf"; git log --oneline -1
