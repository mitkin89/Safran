#!/usr/bin/env python3
"""zeigen.py <Buch> <Kapitel>[:von-bis] – griechische Wörter mit Nummern, darunter der deutsche Text."""
import sys; from daten import *; from pruefen import lesen
c, _, v = sys.argv[2].partition(':'); a, b = (list(map(int, v.split('-'))) * 2)[:2] if v else (1, 999)
K = laden(sys.argv[1])[int(c) - 1]
if sys.argv[1] in STROM:
    for i, (g, _) in enumerate(K, 1):
        if a <= i <= b: print(i, ' '.join(f'{n}{w}' for n, w in enumerate(g, 1)))
    print('\nDeutsch (⟨n⟩ = Verszahl der deutschen Fassung, nicht mitschreiben; mit etwas Überstand):')
    print(' '.join(f'⟨{i}⟩ ' + ' '.join(w) for i, w in enumerate(strom(sys.argv[1])[int(c) - 1], 1) if a - 3 <= i <= b + 3)); sys.exit()
for i, (g, d) in enumerate(K, 1):
    if a <= i <= b: print(i, ' '.join(f'{n}{w}' for n, w in enumerate(g, 1)), '\n   ', ' '.join(d))
