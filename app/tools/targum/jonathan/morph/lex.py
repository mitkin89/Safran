#!/usr/bin/env python3
"""lex.py <Konsonanten> | en:<englisch> | w:<Wurzel> – Lexikonsuche mit Häufigkeit im ETCBC Targum Corpus."""
from gemein import *; F = str.maketrans('ךםןףץ', 'כמנפצ'); n = B.collections.Counter()
for b in glob.glob(A + '/targum-forms.js'):
    L = B.js('targum-forms.js')['L']; [n.update({k: sum(len(r[2].split('.')) for r in v[1])}) for k, v in L.items()]
for q in sys.argv[1:]:
    print('==', q); f = (lambda v: q[3:].lower() in v[2].lower()) if q.startswith('en:') else (lambda v: v[1].translate(F) == q[2:].translate(F)) if q.startswith('w:') else (lambda v: B.cons(q).translate(F) in v[0].translate(F))
    for k, v in sorted(((k, v) for k, v in LEX.items() if f(v)), key=lambda x: -n[x[0]])[:25]: print(' ', k, v[0], f'({v[1]})', v[2], n[k])
