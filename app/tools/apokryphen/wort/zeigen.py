#!/usr/bin/env python3
"""zeigen.py <Buch> <Kapitel>[:von-bis] – griechische Wörter mit Nummern, darunter der deutsche Text."""
import sys; from daten import *
c, _, v = sys.argv[2].partition(':'); a, b = (list(map(int, v.split('-'))) * 2)[:2] if v else (1, 999)
for i, (g, d) in enumerate(laden(sys.argv[1])[int(c) - 1], 1):
    if a <= i <= b: print(i, ' '.join(f'{n}{w}' for n, w in enumerate(g, 1)), '\n   ', ' '.join(d))
