#!/usr/bin/env python3
"""Vorschläge an den früher einzeln zugeordneten Seiten (../interlinear) messen."""
import json, collections, difflib, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'interlinear', ''); V = json.load(open('vorschlag/Berakhot.json')); c = collections.Counter()
for f in ('alignment-2-4.json', 'alignment-5-7.json', 'alignment-8-10.json'):
    for p, x in json.load(open(D + f))['pages'].items():
        i = 2 * int(p[:-1]) - (2 if p[-1] == 'a' else 1)
        g = [(w, {tuple(map(int, h.split(':')[1].split('/'))) for h in q['he']}, q['status']) for q in x['goldschmidt'] for w in q['de'].split()]
        m = [(w, {(int(j) + 1, k) for k in a}) for j, s in sorted(V[str(i)].items(), key=lambda y: int(y[0])) for w, a in zip(s['de'], s['a'])]
        c['wörter'] += len(m); c['gold'] += len(g)
        for a, b, l in difflib.SequenceMatcher(None, [q[0] for q in m], [q[0] for q in g], autojunk=False).get_matching_blocks():
            for q in range(l):
                w, h, st = g[b+q]
                if st == 'reviewed' and h: c['n'] += 1; c['ja'] += bool(m[a+q][1]); c['ok'] += bool(m[a+q][1] & h)
print(dict(c), 'Genauigkeit %.3f, Abdeckung %.3f' % (c['ok'] / c['ja'], c['ok'] / c['n']))
