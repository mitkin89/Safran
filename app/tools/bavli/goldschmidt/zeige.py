#!/usr/bin/env python3
"""zeige.py <Traktat> <Blatt> [von] [bis]: gelesene Zuordnung aus fertig/ zum Nachlesen (hebräisch=deutsch)."""
import json, re, sys
T, p = sys.argv[1:3]; lo, hi = (int(x) for x in (sys.argv[3:] + ['1', '999'][len(sys.argv) - 3:]))
fn = re.sub('[^A-Za-z]', '_', T); V = json.load(open(f'vorschlag/{fn}.json'))[str(2*int(p[:-1]) - (2 if p[-1] == 'a' else 1))]
for l in open(f'fertig/{fn}.txt'):
    k, r = l.rstrip('\n').split('\t'); q, j = k.split(':')
    if q == p and lo <= int(j) <= hi:
        h = [re.sub('[\u0591-\u05c7]', '', w) for w in V[str(int(j)-1)]['he']]
        print(k, ' | '.join('+'.join(h[int(z)-1] if z.isdigit() else z for z in g.split(':', 1)[0].split(',')) + '=' + g.split(':', 1)[1] for g in r.split(' | ') if g))
