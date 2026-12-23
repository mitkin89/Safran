#!/usr/bin/env python3
"""lesung/ → app/kautzsch-il/<Titel>.js (faul geladen). Format wie mekhilta-wuensche: je Kapitel [griechischer Vers, „n[,n]:Text|…“]; „v/n“ = Wort n in Vers v desselben Kapitels, „-“ ohne Gegenstück."""
import json, os, re, sys; from daten import *; from pruefen import lesen
A = f'{APP}/kautzsch-il'; os.makedirs(A, exist_ok=True); W = L = V = 0
fertig = {}
for b, t in BUECHER.items():
    t = 'Ben Sira' if b == 'Sir' else t  # Titel in Safran; griechische Datei unter „Jesus Sirach (Septuaginta)“
    pages = {}
    for c, verse in enumerate(laden(b), 1):
        fehler, out = lesen(b, c, verse)
        if fehler: sys.exit('\n'.join([b] + fehler))
        rows = []
        for i, (g, d) in enumerate(verse, 1):
            gr = []
            for a, w in out.get(i, []):
                a = sorted(set(a), key=lambda z: [int(x) for x in ('0/' + z if '/' not in z else z).split('/')]); k = ','.join(a) or '-'; W += len(w); L += len(w) * bool(a); assert '|' not in ''.join(w)
                if gr and gr[-1][0] == k: gr[-1][1].extend(w)
                else: gr.append((k, list(w)))
            rows.append([' '.join(g), '|'.join(f'{k}:{" ".join(w)}' for k, w in gr)]); V += 1
        pages[str(c) + (' LXX' if b.endswith('LXX') else '')] = rows
    pages = fertig[t] = {**fertig.get(t, {}), **pages}  # Bel und Susanna: beide griechischen Fassungen in einer Datei
    fn = re.sub('[^A-Za-z]', '_', t); d = {'read': list(pages), 'pages': pages}
    open(f'{A}/{fn}.js', 'w', encoding='utf8').write('// Erzeugt von tools/apokryphen/wort/bauen.py\n(window.KAUTZSCH_IL=window.KAUTZSCH_IL||{})[' + json.dumps(fn) + ']=' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'{V} Verse, {W} deutsche Wörter, {L} zugeordnet ({100 * L / W:.1f} %)')
