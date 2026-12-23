#!/usr/bin/env python3
"""Wortkarte: wie gibt der Targum Jonathan ein hebräisches Lemma wieder? -> targum-jonathan-ren.js
Zählt je hebräischem Lemma (Strong-Schlüssel der OSHB) die zugeordneten aramäischen Wörter; Gruppen nach erschlossener Grundform (bestimmen.py),
ohne sichere Grundform nach der Wortform ohne Vorsilben. Aufruf nach build.py: python3 -I tools/targum/jonathan/wiedergaben.py"""
import sys, os, re, json, glob, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bestimmen import A, LEX, cons, west, heb, corpus, Modell, main
FINAL = str.maketrans('כמנפצ', 'ךםןףץ'); fin = lambda s: s[:-1] + s[-1].translate(FINAL) if s else s
BOOKS = json.loads(re.search(r'"books":(\[[^\]]+\])', open(os.path.join(A, 'interlin-ren.js'), encoding='utf8').read()).group(1))
M = Modell(corpus()); REN = {}; st = collections.Counter()
D36 = '0123456789abcdefghijklmnopqrstuvwxyz'
def b36(refs):
    o, p = [], 0
    for r in refs:
        n, s, p = r - p, '', r
        while True:
            n, x = divmod(n, 36); s = D36[x] + s
            if not n: break
        o.append(s)
    return '.'.join(o)
for f in sorted(glob.glob(os.path.join(A, 'targum-jonathan', '*.js'))):
    b, il = re.search(r'\{\}\)\[(".*?")\]=(.*);\s*$', open(f, encoding='utf8').read(), re.S).groups(); b, il = json.loads(b), json.loads(il); he = west(b)
    ar = json.load(open(glob.glob(os.path.join(A, 'bundled/own', b, 'other', 'Targum Jonathan*'))[0], encoding='utf8'))['text']
    for c, ch in enumerate(ar):
        for v, t in enumerate(ch):
            H = heb(he[c][v]); num = BOOKS.index(b) * 1000000 + (c + 1) * 1000 + v + 1
            for pos, (w, k) in enumerate(zip(t.split(), il[c][v].split()), 1):
                if k == '-': continue
                w = w.rstrip(':'); hs = [H[int(i) - 1] for i in k.split(',') if H[int(i) - 1][0]]
                if not hs: continue
                a, art = M.best(w, [h[0] for h in hs]); s = cons(w); st['wörter'] += 1
                if a and not art.endswith('?') and LEX.get(main(a)[0], [''])[0]: L = main(a)[0]; g = ('l', L); lab = [fin(LEX[L][0]), re.sub(r'^[A-Z][a-z]?\s+', '', LEX[L][2].split(',')[0].split('|')[0].strip()), L]; st['grundform'] += 1
                else:
                    x = s
                    while len(x) > 3 and x[0] in 'ודלבכ': x = x[1:]
                    g = ('f', x); lab = [x if x[-1:] in 'ךםןףץ' else fin(x), '', '']
                if lab[0] in ('ייי', 'יהוה', 'יי', 'יוי', 'ייָ'): g, lab = ('l', 'jj'), ['יי', '', '']
                # mehrere hebräische Wörter: das mit der häufigsten Wiedergabe dieses Lexems bei Onkelos, sonst das letzte
                h = hs[0] if len(hs) == 1 else max(reversed(hs), key=lambda h: M.R[h[0]][g[1]] / (1 + sum(M.R[h[0]].values())) if h[0] in M.R else 0)
                e = REN.setdefault(h[0], {}).setdefault(g, [lab, collections.defaultdict(list)]); e[1][h[1]].append((num, pos, w))
out = {}
for h, d in REN.items():
    it = sorted(d.values(), key=lambda e: -sum(map(len, e[1].values()))); labels, cells = [], []
    for i, (lab, cs) in enumerate(it):
        g = min(i, 30)
        if i <= 30: labels.append(lab if i < 30 else ['*', '', ''])
        for code, r in sorted(cs.items()): r.sort(); cells.append([g, code, len(r), b36([x[0] for x in r]), [[x[1], x[2]] for x in r]])
    out[h] = [labels, cells]
p = os.path.join(A, 'targum-jonathan-ren.js')
open(p, 'w', encoding='utf8').write('// Wortkarte: Wiedergabe eines hebräischen Lemmas im Targum Jonathan -> [[[Grundform, Bedeutung, Lexem-Nummer in targum-lex.js oder leer] …], [[Gruppe, Bestimmung des hebräischen Worts, Anzahl, Stellen wie interlin-ren.js, [[Wortstelle, Wortform] …]] …]] (Gruppe 30 = weitere); erzeugt von tools/targum/jonathan/wiedergaben.py; Grundformen nach dem ETCBC Targum Corpus (CC BY-NC 4.0) erschlossen\nwindow.TARGUM_JONATHAN_REN=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(dict(st), len(out), 'Lemmata', os.path.getsize(p) // 1024, 'kB')
