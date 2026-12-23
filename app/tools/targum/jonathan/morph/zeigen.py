#!/usr/bin/env python3
"""zeigen.py <Buch> <Kapitel>[:von-bis] – Wörter mit hebräischem Gegenstück und Vorschlag. „Onkelos:Genesis“ für die Kontrollstelle (Vorlage ohne Genesis)."""
from gemein import *; b = sys.argv[1]; k, _, s = sys.argv[2].partition(':'); a, e = (list(map(int, s.split('-'))) * 2)[:2] if s else (1, 999); k = int(k)
onk = b.startswith('Onkelos:'); b = b.split(':')[-1]; M = B.Modell([r for r in B.corpus() if not onk or r[0] != b])
W = woerter(b, 'Targum Onkelos' if onk else 'Targum Jonathan'); IL = B.js('targum-il.js')['Onkelos'][b] if onk else None
if IL is None:
    s = open(f'{A}/targum-jonathan/{b.replace(" ", "_")}.js', encoding='utf8').read().split('\n', 1)[1]; IL = json.loads(s[s.index(']=') + 2:].strip().rstrip(';'))
H = B.west(b); DE = deutsch(); G, K = (B.collections.defaultdict(B.collections.Counter) for _ in 'ab')  # schon gelesene Formen, mit und ohne Vokale
if not onk:
    for bb, f in fertig():
        if bb.replace('_', ' ') == b or not os.path.exists(f'{A}/targum-jonathan-morph/{bb}.js'): continue  # nur fertig gebaute Bücher
        WW = woerter(bb.replace('_', ' '))
        for (c, v, n), (t, _) in lesen(f, WW)[0].items(): z = '+'.join('='.join((x[0], x[1] + ':' + x[2])) for x in t); G[WW[c - 1][v - 1][n - 1]][z] += 1; K[B.cons(WW[c - 1][v - 1][n - 1])]['+'.join((x[1] + ':' + x[2]) for x in t)] += 1
def teile(w, p):  # Konsonantenteile auf das vokalisierte Wort legen
    r, i = [], 0
    for k, (l, m, x) in enumerate(p):
        n, j = len(x), i
        while j < len(w) and (n or not re.match('[א-ת]', w[j])): n -= bool(re.match('[א-ת]', w[j])); j += 1
        r.append((w[i:j] if k < len(p) - 1 else w[i:], l, m)); i = j
    return r
for i, ws in enumerate(W[k - 1], 1):
    if not a <= i <= e: continue
    he = B.heb(H[k - 1][i - 1]); hw = re.findall(r'<span class="w"[^>]*>(.*?)</span>', H[k - 1][i - 1]); ks = IL[k - 1][i - 1].split(); print(f'# {k}:{i}')
    if len(ks) != len(ws): ks = ['-'] * len(ws)
    for n, (w, x) in enumerate(zip(ws, ks), 1):
        ix = [int(z) - 1 for z in x.split(',')] if x != '-' else []; p, art = M.best(w, [he[z][0] for z in ix if z < len(he)])
        if G.get(w): v = 'gelesen: ' + '  oder  '.join(z + (f' (×{c})' if len(G[w]) > 1 else '') for z, c in G[w].most_common(3))
        elif p:
            q = teile(w, p); v = '+'.join(f'{x}={l}:{".".join(y for y in m.split(".") if y != "-")}' for x, l, m in q) + '   ' + '; '.join(f'{LEX.get(l, [""])[0]} „{DE.get(l) or LEX.get(l, ["", "", ""])[2][:45] + ("" if l in DE else " [DE fehlt]")}“' for x, l, m in q if not (len(B.cons(x)) == 1 and l in DE)); art = 'teil' if '?' in art else art
        else: v = '–'
        if not G.get(w) and K.get(B.cons(w)): v += '   | ähnlich gelesen: ' + '  oder  '.join(f'{z} (×{c})' for z, c in K[B.cons(w)].most_common(2))
        print(f'{n} {w}   [{" ".join(hw[z] for z in ix if z < len(hw))}]   {v}{"  (unsicher)" if v[0] != "g" and ("?" in art or art == "teil") else ""}')
