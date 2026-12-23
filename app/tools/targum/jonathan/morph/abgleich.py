#!/usr/bin/env python3
"""abgleich.py – Uneinheitliches zwischen den gelesenen Büchern: neue Lexeme, Bedeutungen, gleiche Form mit verschiedenem Lexem/Stamm/Wortart/Genus."""
from gemein import *; C = B.collections; P = C.defaultdict(lambda: C.defaultdict(list)); NEU = C.defaultdict(lambda: C.defaultdict(list)); LT = C.defaultdict(lambda: C.defaultdict(list)); W = {}
for b, f in fertig():
    t = b.replace('_', ' '); W.setdefault(t, woerter(t)); o, e = lesen(f, W[t]); assert not e, (f, e[:3])
    for (c, v, n), (ts, note) in o.items():
        ref = f'{t[:4]}{c}:{v}.{n}'
        for p, l, m in ts:
            if l[0] == '=': NEU[B.cons(l.split('/')[0])][l + ' ' + m.split('.')[0]].append(ref)
            g = m.split('~')[0].split('.'); k = '.'.join(g[:2]) if g[0] == 'verb' else g[0] + '.' + g[1][0] if g[0] in ('subs', 'adjv') and len(g) > 1 else g[0]
            P[p][(l, k)].append(ref); LT[l][k].append(ref)
a = sys.argv[1]
if a == 'neu':
    for k in sorted(NEU): print(k, ' || '.join(f'{l} ×{len(r)} {r[0]}' for l, r in NEU[k].items()))
if a == 'form':
    for p, d in sorted(P.items(), key=lambda x: -sum(map(len, x[1].values()))):
        if len(d) > 1: print(p, ' | '.join(f'{l}/{LEX[l][0] if l[0] != "=" else ""} {k} ×{len(r)} {r[0]}' for (l, k), r in sorted(d.items(), key=lambda x: -len(x[1]))))
if a == 'lex':
    for l, d in LT.items():
        if len(d) > 1: print(l, LEX[l][0] if l[0] != '=' else '', ' | '.join(f'{k} ×{len(r)} {r[0]}' for k, r in sorted(d.items(), key=lambda x: -len(x[1]))))
if a == 'de':
    D_ = C.defaultdict(lambda: C.defaultdict(int)); M = deutsch()
    for b, f in fertig():
        for z in open(f, encoding='utf8'):
            m = re.match(r'% DE ([0-9a-z]+)=(.+)', z.strip())
            if m and m[1] not in M: D_[m[1]][m[2].strip()] += 1
    print(sum(1 for _ in D_), 'Bedeutungen, uneinheitlich:'); [print(l, LEX[l][0], '„' + LEX[l][2][:50] + '“', dict(d)) for l, d in D_.items() if len(d) > 1]
