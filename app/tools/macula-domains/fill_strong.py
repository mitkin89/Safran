#!/usr/bin/env python3
"""Wörter ohne Lexikonnummer in app/domains/<Buch>.js nachtragen.

MACULA lässt bei manchen Wörtern @strongnumberx leer, vor allem beim zweiten Teil mehrteiliger Namen (Beer-Scheba,
Ramot-Gilead). Das Westminster-Wort in Safran, auf das die Kategorie schon abgebildet ist (Vers und Wortnummer), trägt
das OSHB-Lemma (data-l); dessen letzte Nummer wird übernommen. build.py macht das beim nächsten Bau ebenso.
Aufruf: python3 tools/macula-domains/fill_strong.py"""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
VERSION = 'Westminster Leningrad Codex (OSHB, mit Morphologie)'
PRE = 'window.SDBH_DOM=window.SDBH_DOM||{};window.SDBH_DOM['
total = filled = 0
for f in sorted((ROOT / 'domains').glob('*.js')):
    if f.name in ('labels.js', 'lexicon.js'): continue
    head, body = f.read_text(encoding='utf-8').split('\n', 1)
    i = body.index(']=') + 2; book = json.loads(body[len(PRE):i - 2]); D = json.loads(body[i:].rstrip().rstrip(';'))
    doc = json.loads((ROOT / 'bundled' / 'own' / book / 'he' / f'{VERSION}.json').read_text(encoding='utf-8'))
    n = 0
    for c, verses in D['ch'].items():
        for vi, row in verses.items():
            if row[-1]: continue
            total += 1
            v, w = map(int, vi.split(':'))
            try: html = doc['text'][int(c) - 1][v - 1]
            except IndexError: continue
            lem = re.findall(r'<span class="w" data-l="([^"]*)" data-m="[^"]*">', html)
            if w >= len(lem): continue
            m = re.match(r'^(\d+)(?: ([a-z]))?$', lem[w].split('/')[-1].strip())
            if m: row[-1] = m.group(1) + (m.group(2) or ''); n += 1
    if n:
        filled += n
        f.write_text(head + '\n' + PRE + json.dumps(book) + ']=' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print(f'ohne Nummer: {total}, nachgetragen: {filled}')
