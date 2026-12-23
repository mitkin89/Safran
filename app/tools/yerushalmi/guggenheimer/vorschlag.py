#!/usr/bin/env python3
"""vorschlag.py <Arbeitsordner> [Traktat …]: aus fwd.txt/rev.txt (eflomal) → vorschlag/<Traktat>.json
{"Kap:Hal:Abschn": {"he": […], "en": […], "a": [je englischem Wort hebräische Wortnummern ab 1], "s": [1 sicher]}}"""
import sys, os, collections
from texte import *
W = sys.argv[1] if len(sys.argv) > 1 else '.'; T = sys.argv[2:] or ZERAIM
P = lambda l: {tuple(map(int, x.split('-'))) for x in l.split()}
def gdfa(f, r):
    a = f & r; u = f | r; N = [(-1,0),(0,-1),(1,0),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]; ch = True
    while ch:
        ch = False; hs = {x for x, _ in a}; es = {y for _, y in a}
        for s, t in sorted(a):
            for x, y in N:
                q = (s+x, t+y)
                if q in u and q not in a and (q[0] not in hs or q[1] not in es): a.add(q); hs.add(q[0]); es.add(q[1]); ch = True
    hs = {x for x, _ in a}; es = {y for _, y in a}
    for q in sorted(u):
        if q[0] not in hs and q[1] not in es: a.add(q); hs.add(q[0]); es.add(q[1])
    return a
DET = set('the a an'.split())
FUNK = DET | set("""of to in on at by for from with into upon as be is are was were been being am do does did has have had having will would shall should may might must can could he she it they we you i one his her its their our your my him them us me
 that which who whom whose this these those there then not and or but if so also only even than when while because about under over out up off through before after until between any all some no nor such own himself itself themselves oneself what how""".split())
ende = lambda w: re.search(r'[.,;:?!–—][”’"\')\]]*$', w) is not None
def fuellen(en, a):
    """Funktionswörter ohne Gegenstück gehen an das nächste zugeordnete Wort desselben Satzteils, zuerst nach rechts."""
    low = [wort(w) for w in en]; start = [bool(x) and x != [0] for x in a]; n = len(en)
    for x in range(n):
        if a[x]: continue
        if not low[x]:
            if x: a[x] = list(a[x-1])
            continue
        if low[x] not in FUNK: continue
        y = x
        while y + 1 < n and not ende(en[y]) and not start[y] and (low[y] in FUNK): y += 1
        z = x
        while z > 0 and not start[z] and not ende(en[z-1]) and low[z] in FUNK: z -= 1
        if start[y]: a[x] = list(a[y])
        elif start[z]: a[x] = list(a[z])
def bauen():
    out = collections.defaultdict(dict); hat = {t: [json.load(open(f'{W}/{t}_{k}.json')) for k in ('he', 'en')] for t in T}
    for m, f, r in zip(open(f'{W}/meta.jsonl'), open(f'{W}/fwd.txt'), open(f'{W}/rev.txt')):
        t, i, j, k, hx, ex = json.loads(m)
        if t not in hat: continue
        he, en = hebr(hat[t][0][i][j][k]), lesetext(hat[t][1][i][j][k]); f, r = P(f), P(r); I = f & r
        L, LI = collections.defaultdict(set), collections.defaultdict(set)
        for s, x in gdfa(f, r): L[ex[x]].add(hx[s] + 1)
        for s, x in I: LI[ex[x]].add(hx[s] + 1)
        a = [None] * len(en)
        for x in range(len(en) - 1, -1, -1):
            c = LI.get(x) or L.get(x)
            if wort(en[x]) in DET and x + 1 < len(en) and a[x+1] and not ende(en[x]): c = a[x+1]  # Artikel beim folgenden Wort
            a[x] = sorted(c or [])
        fuellen(en, a)
        out[t][f'{i+1}:{j+1}:{k+1}'] = {'he': he, 'en': en, 'a': a, 's': [int(x in LI) for x in range(len(en))]}
    return out
if __name__ == '__main__':
    os.makedirs('vorschlag', exist_ok=True)
    for t, V in bauen().items():
        json.dump(V, open(f'vorschlag/{t}.json', 'w'), ensure_ascii=False); n = sum(len(s['en']) for s in V.values()); print(t, len(V), 'Abschnitte', n, 'Wörter,', f"{sum(bool(x) for s in V.values() for x in s['a'])/n:.0%} zugeordnet")
