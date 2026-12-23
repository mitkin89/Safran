#!/usr/bin/env python3
"""Lesevorlage: show.py <Traktat> <Kap:Hal>[:von-bis] …. Hebräisch mit Nummern, darunter Englisch in Gruppen „n›Text“ (0: nicht zugeordnet)."""
import json, re, sys
V = json.load(open(f'vorschlag/{sys.argv[1]}.json')); strip = lambda w: re.sub('[\u0591-\u05c7]', '', w)
for p in sys.argv[2:]:
    c, h, *r = p.split(':'); lo, hi = ((int(r[0].split('-')[0]), int(r[0].split('-')[-1])) if r else (1, 999)); print('##', f'{c}:{h}')
    for k, s in V.items():
        x = k.split(':')
        if x[:2] != [c, h] or not lo <= int(x[2]) <= hi: continue
        print(x[2] + '  ' + ' '.join(f'{n+1}{strip(w)}' for n, w in enumerate(s['he']) if re.search('[א-ת]', w))); g = []
        for w, a in zip(s['en'], s['a']):
            q = ','.join(map(str, a)) or '0'
            if g and g[-1][0] == q: g[-1][1].append(w)
            else: g.append([q, [w]])
        print('   ' + ' '.join(f"{q}›{' '.join(w)}" for q, w in g))
