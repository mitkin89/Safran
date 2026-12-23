#!/usr/bin/env python3
"""stapel.py <Traktat> [Wörter je Stapel]: noch nicht gelesene Seiten in Stapel teilen."""
import json, re, sys, glob
fn = re.sub('[^A-Za-z]', '_', sys.argv[1]); N = int(sys.argv[2]) if len(sys.argv) > 2 else 8000
V = json.load(open(f'vorschlag/{fn}.json')); da = {l[2:].strip() for f in [*glob.glob(f'korrekturen/{fn}.txt'), *glob.glob(f'korrekturen/{fn}/*.txt')] for l in open(f) if l.startswith('##')}
L = [(f"{int(i)//2+1}{'ab'[int(i)%2]}", sum(len(s['de']) for s in V[i].values())) for i in sorted(V, key=int)]
if fn == 'Berakhot': da |= {'2a', '2b', '3a', '3b'}
L = [x for x in L if x[1] and x[0] not in da]; ges = sum(n for _, n in L); k = max(1, round(ges / N)); out = [[]]; acc = 0
for p, n in L:
    if acc + n / 2 > ges / k * len(out): out.append([])
    out[-1].append(p); acc += n
for s in out: print(f'{s[0]}–{s[-1]}', len(s), 'Seiten:', ' '.join(s))
