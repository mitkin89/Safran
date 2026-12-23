#!/usr/bin/env python3
"""verbessern.py <Arbeitsordner> [Traktat …]: Wortpaare aus dem ganzen Lauf als Wörterbuch; damit je Abschnitt der beste zusammenhängende Weg
(wiederholte Wörter springen sonst an die falsche Stelle). Schreibt vorschlag/<Traktat>.json."""
import sys, math, os, collections, pickle
from texte import *
import vorschlag as VS
W = sys.argv[1]; T = sys.argv[2:] or ZERAIM
P = lambda l: [tuple(map(int, x.split('-'))) for x in l.split()]
PAR = dict(null=float(os.environ.get('NUL', 4.2)), link=float(os.environ.get('LNK', 1.6)), einer=float(os.environ.get('EIN', .6)), sprung=float(os.environ.get('SPR', .8)))
def lexikon():
    f = f'{W}/lex.pkl'
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    c = collections.Counter(); H = collections.Counter(); E = collections.Counter(); n = sum(1 for _ in open(f'{W}/meta.jsonl'))
    for z, (l, f1, r1) in enumerate(zip(open(f'{W}/ein.txt'), open(f'{W}/fwd.txt'), open(f'{W}/rev.txt'))):
        h, e = (x.split() for x in l.rstrip('\n').split(' ||| ')); g = 3 if z < n else 1; a, b = set(P(f1)), set(P(r1))
        for x in h: H[x] += g
        for y in e: E[y] += g
        for s, t in a | b: c[h[s], e[t]] += g * (1 if (s, t) in a and (s, t) in b else .3)
    lex = {}
    for (h, e), v in c.items():
        if v < 1: continue
        p = max((v - .5) / (H[h] + 2), (v - .5) / (E[e] + 2)); 
        if p > .01: lex.setdefault(e, {})[h] = math.log(p)
    pickle.dump(lex, open(f, 'wb')); return lex
def weg(h, e, f, r, lex):
    """h: [(Nummer, Grundform)], e: [Stamm]; Ergebnis je englischem Wort Index in h oder None"""
    f, r = set(f), set(r); I = f & r; U = f | r; n = len(h); ort = collections.defaultdict(list)
    for k, w in enumerate(h): ort[w].append(k)
    link = collections.defaultdict(set)
    for s, t in U: link[t].add(s)
    Z = [(0.0, -1, None)]  # (Kosten, letzte Stelle, Vorgänger)
    ketten = [Z]
    for t, w in enumerate(e):
        kand = {}
        for g, p in lex.get(w, {}).items():
            for k in ort.get(g, ()): kand[k] = -p
        for s in link[t]:
            for k in ort[h[s]]: kand[k] = min(kand.get(k, 9), 3.2)
        neu = {}
        funk = w in FU
        for i, (c, q, _) in enumerate(ketten[-1]):
            v = c + (1.6 if funk else PAR['null'])
            if q not in neu or neu[q][0] > v: neu[q] = (v, (i, None))
            for k, m in kand.items():
                d = k - (q + 1); sp = 0 if d in (0, -1) else PAR['sprung'] * math.log2(1 + abs(d if d > 0 else d + 1)) + (.25 if d < 0 else 0)
                v = c + m + sp - (PAR['link'] if (k, t) in I else PAR['einer'] if (k, t) in U else 0)
                if k not in neu or neu[k][0] > v: neu[k] = (v, (i, k))
        ketten.append(sorted(((v, q, b) for q, (v, b) in neu.items()))[:60])
    i = 0; out = [None] * len(e)
    for t in range(len(e), 0, -1): _, _, (j, k) = ketten[t][i]; out[t-1] = k; i = j
    return out
FU = {stamm(w) for w in VS.FUNK}
def lauf():
    lex = lexikon(); hat = {t: [json.load(open(f'{W}/{t}_{k}.json')) for k in ('he', 'en')] for t in T}; out = collections.defaultdict(dict)
    nur = set(os.environ.get('NUR', '').split()); 
    for m, l, f, r in zip(open(f'{W}/meta.jsonl'), open(f'{W}/ein.txt'), open(f'{W}/fwd.txt'), open(f'{W}/rev.txt')):
        t, i, j, k, hx, ex = json.loads(m); ref = f'{i+1}:{j+1}:{k+1}'
        if t not in hat or nur and f'{t}|{ref}' not in nur: continue
        h, e = (x.split() for x in l.rstrip('\n').split(' ||| ')); en = lesetext(hat[t][1][i][j][k]); he = hebr(hat[t][0][i][j][k])
        w = weg(h, e, P(f), P(r), lex); a = [[] for _ in en]; fest = [0] * len(en); I = set(P(f)) & set(P(r))
        for x, y in zip(ex, w):
            if y is not None: a[x] = [hx[y] + 1]
        for y, x in I: fest[ex[x]] = 1
        nachbereiten(he, en, a, h, hx, e, ex, lex, {ex[x] for y, x in I if w[x] == y})
        out[t][ref] = {'he': he, 'en': en, 'a': a, 's': fest}
    return out
LEER = set('one ones period people person someone somebody kind kinds status work case thing things place matter stead'.split())  # englische Stützwörter
def nachbereiten(he, en, a, h, hx, e, ex, lex, sicher):
    n = len(en); low = [wort(w) for w in en]; C = lambda z: kons(he[z-1])
    NEG = set('לא לאו אין אינו אינה אינן לית'.split())
    inhalt = {z for x in range(n) if low[x] not in VS.FUNK for z in a[x]}
    for x in range(n):  # unsichere Funktionswörter lösen; sie folgen unten ihrem Satzteil
        if a[x] and x not in sicher and set(a[x]) <= inhalt and low[x] in VS.FUNK - {'not', 'no', 'if', 'and', 'or', 'also', 'but', 'even', 'all', 'any', 'what', 'who', 'when', 'this', 'that', 'because', 'between'}: a[x] = []
        if low[x] in ('be', 'been') and x + 1 < n and a[x+1] and not VS.ende(en[x]): a[x] = []
        if low[x] in ('and', 'or', 'but', 'if') and a[x]:  # Bindewort: nur bei passendem hebräischem Wort
            c = [C(z) for z in a[x]]
            if low[x] == 'and' and not any(y[:1] == 'ו' for y in c): a[x] = []
    for x in range(n - 2, -1, -1):  # Artikel beim folgenden Wort
        if wort(en[x]) in VS.DET and a[x+1] and not VS.ende(en[x]): a[x] = a[x+1]
    # hebräische Wörter ohne Englisch: freies Inhaltswort daneben bekommt sie
    used = {z for y in a for z in y}; echt = [k + 1 for k in hx]; pos = {z: i for i, z in enumerate(echt)}
    for z in echt:
        if z in used: continue
        i = pos[z]; l = next((echt[q] for q in range(i-1, -1, -1) if echt[q] in used), None); r = next((echt[q] for q in range(i+1, len(echt)) if echt[q] in used), None)
        for x in range(n):  # Lücke im Englischen genau zwischen den Nachbarn
            if a[x] or not wort(en[x]) or wort(en[x]) in VS.FUNK: continue
            y = x - 1
            while y >= 0 and not a[y]: y -= 1
            u = x + 1
            while u < n and not a[u]: u += 1
            if (l is None or y >= 0 and l in a[y]) and (r is None or u < n and r in a[u]):
                for q in range(y + 1, u): a[q] = [z]
                used.add(z); break
    for x in range(n):
        if not a[x] and low[x] in LEER:
            if x and a[x-1] and not VS.ende(en[x-1]) and low[x-1] not in VS.FUNK | {'if'}: a[x] = a[x-1]
    # „be guilty“, „would be guilty“: Hilfsverben vor dem Inhaltswort zu diesem
    for x in range(n - 2, -1, -1):
        if low[x] in ('be', 'been') and not a[x] and a[x+1] and not VS.ende(en[x]): a[x] = a[x+1]
    i = 0
    while i < n:  # „(Deut. 6:7):“ ist Zusatz des Übersetzers
        if en[i].startswith('(') and re.match(r'\(([1-3I]+ )?[A-Z][A-Za-z.]*( of Songs| [A-Z][a-z]+)? \d+:\d+[^ ]*\)[:;,.]*$', ' '.join(en[i:i+5]).split(')')[0] + ')' ) and any(')' in w for w in en[i:i+5]):
            j = next(j for j in range(i, i + 5) if ')' in en[j])
            for q in range(i, j + 1): a[q] = [0]
            i = j
        i += 1
    VS.fuellen(en, a)
    # verbleibende hebräische Partikeln: an das Wort daneben anhängen, das unmittelbar folgt
    used = {z for y in a for z in y}; ANH = set('לא של את על פי גב ידי מנת מה הוא היא הן אף כן'.split())
    for z in echt:
        if z in used: continue
        i = pos[z]; c = kons(he[z-1])
        for nb in ([echt[i-1]] if c in ('לא', 'פי', 'גב', 'ידי', 'הוא', 'היא') and i else []) + ([echt[i+1]] if i + 1 < len(echt) else []):
            if nb in used and c in ANH:
                for y in {id(y): y for y in a}.values():
                    if nb in y: y.append(z); y.sort()
                used.add(z); break
if __name__ == '__main__':
    os.makedirs('vorschlag', exist_ok=True)
    for t, V in lauf().items():
        json.dump(V, open(f'vorschlag/{t}.json', 'w'), ensure_ascii=False); n = sum(len(s['en']) for s in V.values()); print(t, n, f"{sum(bool(x) for s in V.values() for x in s['a'])/n:.0%} zugeordnet")
