#!/usr/bin/env python3
"""Lesevorlage: show.py <Traktat> <Blatt>[:von-bis] …. Hebräisch mit Nummern, darunter Deutsch in Gruppen „n›Text“ (?: unsicher, 0: nicht zugeordnet)."""
import json, re, sys
T = sys.argv[1]; V = json.load(open(f"vorschlag/{re.sub('[^A-Za-z]', '_', T)}.json"))
strip = lambda w: re.sub('[\u0591-\u05af\u05b0-\u05bd\u05bf\u05c4-\u05c7]', '', w)
for p in sys.argv[2:]:
    p, _, r = p.partition(':'); lo, hi = ((int(r.split('-')[0]), int(r.split('-')[-1])) if r else (1, 9999))
    i = 2 * int(p[:-1]) - (2 if p[-1] == 'a' else 1); print('##', p)
    for j, s in sorted(V.get(str(i), {}).items(), key=lambda x: int(x[0])):
        if not lo <= int(j) + 1 <= hi: continue
        print(f"{int(j)+1}  " + ' '.join(f'{k+1}{strip(w)}' for k, w in enumerate(s['he']) if re.search('[א-ת]', w)))
        g = []
        for w, a, c in zip(s['de'], s['a'], s['s']):
            k = ','.join(map(str, a)) or '0'
            if g and g[-1][0] == k: g[-1][1].append(w)
            else: g.append([k, [w]])
        print('   ' + ' '.join(f"{k}›{' '.join(w)}" for k, w in g))
