#!/usr/bin/env python3
"""Freies „und/u.“ zum nächsten zugeordneten Wort, dessen hebräisches Gegenstück mit ו beginnt (Vorschlag, vor dem Lesen)."""
import glob, json, re
kons = lambda w: re.sub('[^א-ת]', '', w); n = 0
for f in glob.glob('vorschlag/*.json'):
    V = json.load(open(f))
    for S in V.values():
        for s in S.values():
            for x, w in enumerate(s['de']):
                if s['a'][x] or re.sub(r'[„“"(]', '', w).lower() not in ('und', 'u.', 'aber', 'auch'): continue
                for y in range(x + 1, min(x + 6, len(s['de']))):
                    if s['a'][y]:
                        z = [k for k in s['a'][y] if kons(s['he'][k-1]).startswith('ו')]
                        if z: s['a'][x] = z[:1]; n += 1
                        break
    json.dump(V, open(f, 'w'), ensure_ascii=False)
print(n, 'ergänzt')
