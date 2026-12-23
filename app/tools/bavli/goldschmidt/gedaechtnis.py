#!/usr/bin/env python3
"""Gelesene Seiten als Gedächtnis: wiederkehrende Wendungen (hebräische Wortfolge = deutsche Wortfolge samt innerer Zuordnung) auf Vorschläge übertragen.
gedaechtnis.py            misst: gelernt aus allen gelesenen Seiten außer den letzten zwei, geprüft an diesen
gedaechtnis.py <Traktat> …  vorschlag/<Traktat>.json → verbessert an Ort und Stelle (Feld m: 1 = aus dem Gedächtnis)"""
import json, re, sys, os, glob, collections
NIK = re.compile('[\u0591-\u05c7]'); H = lambda w: re.sub('[^א-ת]', '', NIK.sub('', w)); D = lambda w: re.sub(r'[.,;:?!–"“”„‘’«»()\[\]]', '', w).lower()
def gelesen():
    """[(Traktat, Seite, Segment, he, de, a)] mit Zuordnungen innerhalb des Segments; Verweise in andere Segmente = None"""
    out = []
    for f in sorted(glob.glob('fertig/*.txt')):
        t = os.path.basename(f)[:-4]; V = json.load(open(f'vorschlag/{t}.json')); 
        for l in open(f):
            k, r = l.rstrip('\n').split('\t'); p, j = k.split(':'); i = 2*int(p[:-1]) - (2 if p[-1] == 'a' else 1); de, a = [], []
            for g in r.split(' | '):
                if not g: continue
                n, w = g.split(':', 1); x = None if '/' in n else [] if n == '-' else [int(z) for z in n.split(',')]
                for q in w.split(' '): de.append(q); a.append(x)
            out.append((t, p, j, V[str(i)][str(int(j)-1)]['he'], de, a))
    return out
def lernen(R, HM=6, DM=9):
    P = collections.defaultdict(collections.Counter); alle = collections.Counter()
    for *_, he, de, a in R:
        hx = [k for k, w in enumerate(he) if H(w)]; idx = {k: n for n, k in enumerate(hx)}; h = [H(he[k]) for k in hx]; d = [D(w) for w in de]
        L = [None if x is None else tuple(idx[k-1] for k in x if k-1 in idx) for x in a]
        for n in range(len(d)):
            for m in range(n+1, min(len(d), n+DM)+1):
                if any(x is None for x in L[n:m]): break
                z = {k for x in L[n:m] for k in x}
                if not z: continue
                lo, hi = min(z), max(z)
                if hi - lo >= HM: break
                if any(x is None or any(lo <= k <= hi for k in x) for q, x in enumerate(L) if q < n or q >= m): continue
                P[tuple(h[lo:hi+1]), tuple(d[n:m])][tuple(tuple(k-lo for k in x) for x in L[n:m])] += 1
    return {k: v.most_common(1)[0][0] for k, v in P.items() if v.most_common(1)[0][1] * 2 > sum(v.values()) and (len(k[1]) > 1 or v.total() > 2)}
def anwenden(s, P, nach):
    he, de, a = s['he'], s['de'], [list(x) for x in s['a']]; hx = [k for k, w in enumerate(he) if H(w)]; h = [H(he[k]) for k in hx]; d = [D(w) for w in de]
    inv = {k+1: n for n, k in enumerate(hx)}; K = []; dpos = collections.defaultdict(list)
    for n in range(len(d)):
        for m in range(n+1, min(len(d), n+9)+1): dpos[tuple(d[n:m])].append(n)
    for lo in range(len(h)):
        for hi in range(lo+1, min(len(h), lo+6)+1):
            for dt in nach.get(tuple(h[lo:hi]), ()):
                for n in dpos.get(dt, ()):
                    alt = [inv[k] for x in a[n:n+len(dt)] for k in x if k in inv]; ein = sum(lo <= k < hi for k in alt)
                    fern = abs((lo+hi)/2/len(h) - (n+len(dt)/2)/len(d)) * len(h)
                    if ein * 2 < len(alt) or (not ein and fern > 4): continue
                    K.append((-(len(dt) + hi - lo), fern, lo, hi, n, dt))
    bh, bd, neu = set(), set(), {}
    for _, _, lo, hi, n, dt in sorted(K):
        if bh & set(range(lo, hi)) or bd & set(range(n, n+len(dt))): continue
        bh |= set(range(lo, hi)); bd |= set(range(n, n+len(dt)))
        for q, x in enumerate(P[tuple(h[lo:hi]), dt]): neu[n+q] = [hx[lo+k]+1 for k in x]
    for q, x in neu.items(): a[q] = x
    return a, set(neu)
def nachschlag(P):
    n = collections.defaultdict(list)
    for hh, dd in P: n[hh].append(dd)
    return n
if __name__ == '__main__':
    R = gelesen()
    if len(sys.argv) < 2:
        S = list(dict.fromkeys((t, p) for t, p, *_ in R))[-2:]
        P = lernen([r for r in R if (r[0], r[1]) not in S]); N = nachschlag(P); c = collections.Counter()
        for t, p, j, he, de, a in R:
            if (t, p) not in S: continue
            s = json.load(open(f'vorschlag/{t}.json'))[str(2*int(p[:-1]) - (2 if p[-1] == 'a' else 1))][str(int(j)-1)]
            b, m = anwenden(s, P, N)
            for q, (g, v, w) in enumerate(zip(a, s['a'], b)):
                c['n'] += 1; c['vor'] += g == v; c['nach'] += g == w
                if q in m: c['gedächtnis'] += 1; c['davon richtig'] += g == w
        print(S, len(P), 'Wendungen', dict(c), 'genau gleich: vorher %.3f, nachher %.3f' % (c['vor']/c['n'], c['nach']/c['n']))
    else:
        P = lernen(R); N = nachschlag(P)
        for T in sys.argv[1:]:
            fn = re.sub('[^A-Za-z]', '_', T); V = json.load(open(f'vorschlag/{fn}.json')); n = m = 0; fest = {str(2*int(p[:-1]) - (2 if p[-1] == 'a' else 1)) for t, p, *_ in R if t == fn}
            for i, x in V.items():
                if i in fest: continue  # gelesene Seiten bleiben
                for s in x.values(): s['a'], z = anwenden(s, P, N); s['m'] = [int(q in z) for q in range(len(s['de']))]; n += len(s['de']); m += len(z)
            json.dump(V, open(f'vorschlag/{fn}.json', 'w'), ensure_ascii=False); print(fn, n, 'Wörter,', m, 'aus dem Gedächtnis')
