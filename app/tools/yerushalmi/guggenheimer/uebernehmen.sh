#!/bin/bash
# uebernehmen.sh <Traktat>: gelesenen Traktat anwenden, Fehlerlisten zusammenlegen, bauen, prüfen, lokal committen
set -e; cd "$(dirname "$0")"; t=$1
python3 anwenden.py $t | tail -1
if ls textfehler/$t-*.txt >/dev/null 2>&1; then cat textfehler/$t-*.txt | grep . | sort -V > /tmp/$t-tf; rm textfehler/$t-*.txt; mv /tmp/$t-tf textfehler/$t.txt; wc -l textfehler/$t.txt; fi
python3 - $t <<'P'
import json, sys
t = sys.argv[1]; V = json.load(open(f'vorschlag/{t}.json')); F = {l.split('\t')[0] for l in open(f'fertig/{t}.txt')}; assert F == set(V), sorted(set(V) - F)[:5]
P
python3 bauen.py; cd ../../..; node --test tests/yerushalmi-guggenheimer.test.js > /tmp/jg-test || { grep -A8 '^not ok' /tmp/jg-test; exit 1; }
git add -A yerushalmi-guggenheimer bavli-il-view.js tests/yerushalmi-guggenheimer.test.js tools/yerushalmi/guggenheimer/fertig/$t.txt tools/yerushalmi/guggenheimer/korrekturen/$t tools/yerushalmi/guggenheimer/textfehler/$t.txt tools/yerushalmi/guggenheimer/*.{py,sh,md,json}
git commit -qm "Jeruschalmi: $t vollständig Wort für Wort gelesen (Guggenheimer)

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01Pp16gZu1HN1EXhETuuunmf"; git log --oneline -1 | cat
