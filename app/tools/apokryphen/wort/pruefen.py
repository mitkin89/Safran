#!/usr/bin/env python3
"""pruefen.py <Buch> [Kapitel …] – prüft lesung/<Buch>/<Kapitel>.txt; zeigt griechische Wörter ohne Deutsch."""
import os, sys; from daten import *
def lesen(buch, c, verse):
    f = f'{HIER}/lesung/{buch}/{c}.txt'; fehler, out = [], {}
    if not os.path.exists(f): return [f'{c}: Datei fehlt'], out
    for l in open(f, encoding='utf8'):
        l = l.strip()
        if not l or l[0] == '%': continue
        v, _, r = l.partition(' ')
        if not v.isdigit() or not 1 <= int(v) <= len(verse) or int(v) in out: fehler.append(f'{c}: Versnummer {v}'); continue
        g, d = verse[int(v) - 1]; gr = []
        for x in r.split('|') if r else []:
            n, p, t = x.strip().partition(':'); t = t.split()
            if not p or not t: fehler.append(f'{c}:{v} unlesbar „{x}“'); continue
            a = []
            if n != '-':
                for z in n.split(','):
                    s, _, w = z.rpartition('/'); q = verse[int(s) - 1][0] if s.isdigit() and 1 <= int(s) <= len(verse) else g if not s else []
                    if not w.isdigit() or not 1 <= int(w) <= len(q): fehler.append(f'{c}:{v} Nummer {z} in „{x}“')
                    a.append(z)
            gr.append((a, t))
        ist = [w for _, t in gr for w in t]
        if d is not None and ist != d:
            k = next((i for i, (p, q) in enumerate(zip(ist, d)) if p != q), min(len(ist), len(d))); fehler.append(f'{c}:{v} Wortlaut ab Wort {k + 1}: „{" ".join(ist[k:k+4])}“ statt „{" ".join(d[k:k+4])}“')
        out[int(v)] = gr
    if buch in STROM:  # Wortlaut des ganzen Kapitels in der Reihenfolge der griechischen Verse
        ist = [(v, w) for v in sorted(out) for _, t in out[v] for w in t]; d = [w for v in strom(buch)[c - 1] for w in v]
        if [w for _, w in ist] != d:
            k = next((i for i, (p, q) in enumerate(zip(ist, d)) if p[1] != q), min(len(ist), len(d))); fehler.append(f'{c}:{ist[k][0] if k < len(ist) else "Ende"} Wortlaut des Kapitels: „{" ".join(w for _, w in ist[k:k+5])}“ statt „{" ".join(d[k:k+5])}“')
        return fehler, out
    fehler += [f'{c}:{i} fehlt' for i in range(1, len(verse) + 1) if i not in out and (verse[i - 1][1])]
    return fehler, out
if __name__ == '__main__':
    B = sys.argv[1]; K = laden(B); F = 0
    for c in map(int, sys.argv[2:] or range(1, len(K) + 1)):
        fehler, out = lesen(B, c, K[c - 1]); F += len(fehler); print(*fehler, sep='\n', end='\n' if fehler else '')
        belegt = {(int(z.split('/')[0]), int(z.split('/')[1])) if '/' in z else (v, int(z)) for v, gr in out.items() for a, _ in gr for z in a}
        for i, (g, d) in enumerate(K[c - 1], 1):
            o = [f'{n}{w}' for n, w in enumerate(g, 1) if (i, n) not in belegt]
            if o and i in out: print(f'  {c}:{i} ohne Deutsch:', *o)
        n = sum(len(t) for gr in out.values() for _, t in gr); fr = sum(len(t) for gr in out.values() for a, t in gr if not a); print(f'{B} {c}: {len(out)} Verse, {n} deutsche Wörter, {fr} ohne Gegenstück, {len(fehler)} Fehler')
    sys.exit(bool(F))
