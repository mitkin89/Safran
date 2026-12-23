#!/usr/bin/env python3
"""stapel.py [Wörter je Stapel]: noch nicht gelesene Kapitel in Stapel teilen."""
import glob, json, os, sys
N = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
for t in 'Pischa Vayehi_Beshalach Shirah Vayassa Amalek Bachodesh Nezikin Kaspa Shabbata'.split():
    V = json.load(open(f'vorschlag/{t}.json')); da = {l[2:].strip() for f in glob.glob(f'korrekturen/{t}/*.txt') for l in open(f) if l.startswith('##')}
    L = [(c, sum(len(s['de']) for s in V[c].values())) for c in sorted(V, key=int) if c not in da]; ges = sum(n for _, n in L)
    if not L: continue
    k = max(1, round(ges / N)); out = [[]]; acc = 0
    for c, n in L:
        if out[-1] and acc + n / 2 > ges / k * len(out): out.append([])
        out[-1].append(c); acc += n
    for s in out: print(t, ' '.join(s), sum(n for c, n in L if c in s))
