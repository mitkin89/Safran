#!/usr/bin/env python3
"""messen.py <gold.txt>: Vorschlag gegen von Hand gelesene Abschnitte („Traktat Stelle n Text|n Text…“)."""
import json, sys
from texte import *
c = {}; V = {}
for l in open(sys.argv[1]):
    t, r, z = l.rstrip('\n').split(' ', 2); V.setdefault(t, json.load(open(f'vorschlag/{t}.json'))); s = V[t][r]; W = []; G = []
    for g in z.split('|'):
        n, w = g.split(' ', 1)
        for x in w.split(' '): W.append(x); G.append(set() if n == '-' else set(map(int, n.split(','))))
    assert W == s['en'], (r, [(a, b) for a, b in zip(W, s['en']) if a != b][:3])
    for w, g, a in zip(W, G, s['a']):
        a = set(a) - {0}; k = 'gleich' if a == g else 'überschneidet' if a & g else 'offen' if not a else 'falsch'; c[k] = c.get(k, 0) + 1
        if '-v' in sys.argv and k in ('offen', 'falsch'): print(r, w, sorted(a), '≠', sorted(g))
n = sum(c.values()); print(n, {k: f'{v/n:.1%}' for k, v in c.items()})
