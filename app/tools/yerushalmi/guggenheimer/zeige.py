#!/usr/bin/env python3
"""zeige.py <Traktat> <Kap:Hal:Abschn> …: gelesene Zuordnung aus fertig/ zum Nachlesen (hebräisch=englisch)."""
import json, re, sys
T = sys.argv[1]; V = json.load(open(f'vorschlag/{T}.json'))
for l in open(f'fertig/{T}.txt'):
    k, r = l.rstrip('\n').split('\t')
    if k in sys.argv[2:]:
        h = [re.sub('[\u0591-\u05c7]', '', w) for w in V[k]['he']]
        print(k, ' '.join(h)); print('  ', ' | '.join('+'.join(h[int(z)-1] if z.isdigit() else z for z in g.split(':', 1)[0].split(',')) + '=' + g.split(':', 1)[1] for g in r.split(' | ')))
