#!/usr/bin/env python3
"""Eingabe für eflomal. vorlauf.py <Arbeitsordner>: <Traktat>_he.json/_en.json (Sefaria), lemma.json (aus yerushalmi-context), bavli.tsv (Zusatz: William Davidson, nur die wörtlichen Teile)
→ ein.txt („Hebräisch ||| Englisch“), meta.jsonl (je Zeile Traktat, Kapitel, Halacha, Abschnitt, hebräische und englische Wortnummern)"""
import sys, collections
from texte import *
W = sys.argv[1]; L = json.load(open(f'{W}/lemma.json')); haupt = collections.defaultdict(collections.Counter)
paare = []
for t in ALLE:
    H, E = (json.load(open(f'{W}/{t}_{k}.json')) for k in ('he', 'en'))
    for i, (a, b) in enumerate(zip(H, E)):
        for j, (x, y) in enumerate(zip(a, b)):
            for k, (p, q) in enumerate(zip(x, y)):
                h, e = hebr(p), lesetext(q); l = L.get(t, {}).get(f'[{i},{j},{k}]')
                if l and len(l) == len(h):
                    for w, z in zip(h, l):
                        if z and z[0]: haupt[kons(w)][re.sub('[^א-ת ]', '', z[0]).replace(' ', '_') or kons(w)] += 1
                else: l = None
                paare.append((t, i, j, k, h, e, l))
haupt = {w: c.most_common(1)[0][0] for w, c in haupt.items()}
def he_norm(h, l):
    o = []
    for n, w in enumerate(h):
        c = kons(w)
        if not c: continue
        z = l[n] if l else None; s = re.sub('[^א-ת ]', '', z[0]).replace(' ', '_') if z and z[0] else haupt.get(c)
        o.append((n, s or (c[1:] if len(c) > 4 and c[0] in 'ודשהבלמכ' else c)))
    return o
with open(f'{W}/ein.txt', 'w') as f, open(f'{W}/meta.jsonl', 'w') as g:
    for t, i, j, k, h, e, l in paare:
        a = he_norm(h, l); b = [(n, stamm(wort(w))) for n, w in enumerate(e) if wort(w)]
        if not a or not b: print('leer', t, i, j, k); continue
        f.write(' '.join(s for _, s in a) + ' ||| ' + ' '.join(s for _, s in b) + '\n'); g.write(json.dumps([t, i, j, k, [n for n, _ in a], [n for n, _ in b]]) + '\n')
    for z in open(f'{W}/bavli.tsv'):
        h, e = z.rstrip('\n').split('\t'); a = he_norm(h.split(), None); b = [stamm(wort(w)) for w in e.split() if wort(w)]
        if a and b and len(a) < 200: f.write(' '.join(s for _, s in a) + ' ||| ' + ' '.join(b) + '\n')
