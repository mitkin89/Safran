#!/usr/bin/env python3
"""zeigen.py <Buch> <Kapitel>[:von-bis] – Wörter mit hebräischem Gegenstück und Vorschlag. „Onkelos:Genesis“ für die Kontrollstelle (Vorlage ohne Genesis)."""
from gemein import *; b = sys.argv[1]; k, _, s = sys.argv[2].partition(':'); a, e = (list(map(int, s.split('-'))) * 2)[:2] if s else (1, 999); k = int(k)
onk = b.startswith('Onkelos:'); b = b.split(':')[-1]; M = B.Modell([r for r in B.corpus() if not onk or r[0] != b])
W = woerter(b, 'Targum Onkelos' if onk else 'Targum Jonathan'); IL = B.js('targum-il.js')['Onkelos'][b] if onk else None
if IL is None:
    s = open(f'{A}/targum-jonathan/{b.replace(" ", "_")}.js', encoding='utf8').read().split('\n', 1)[1]; IL = json.loads(s[s.index(']=') + 2:].strip().rstrip(';'))
H = B.west(b)
for i, ws in enumerate(W[k - 1], 1):
    if not a <= i <= e: continue
    he = B.heb(H[k - 1][i - 1]); hw = re.findall(r'<span class="w"[^>]*>(.*?)</span>', H[k - 1][i - 1]); ks = IL[k - 1][i - 1].split(); print(f'# {k}:{i}')
    if len(ks) != len(ws): ks = ['-'] * len(ws)
    for n, (w, x) in enumerate(zip(ws, ks), 1):
        ix = [int(z) - 1 for z in x.split(',')] if x != '-' else []; p, art = M.best(w, [he[z][0] for z in ix if z < len(he)])
        v = ' + '.join(f'{t[2]}={t[0]} {LEX.get(t[0], [""])[0]} ({LEX.get(t[0], ["", ""])[1]}) „{LEX.get(t[0], ["", "", ""])[2][:40]}“ {t[1]}' for t in p) if p else '–'
        print(f'{n} {w}   [{" ".join(hw[z] for z in ix if z < len(hw))}]   {v}{"  (unsicher)" if "?" in art or art == "teil" else ""}')
