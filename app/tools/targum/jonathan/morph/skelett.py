#!/usr/bin/env python3
"""skelett.py <Buch> … – neue Lexeme dieser Bücher neben ähnlich geschriebenen (ohne Vokalbuchstaben) aller Bücher und Lexikoneinträgen gleicher Schreibung."""
from gemein import *; F = str.maketrans('ךםןףץ', 'כמנפצ'); sk = lambda s: re.sub('[אויה_]', '', s.translate(F)); neu, alle = B.collections.defaultdict(lambda: [0, set(), set()]), {}
K = B.collections.defaultdict(list); [K[sk(v[0])].append(i) for i, v in LEX.items()]
for b, f in fertig():
    for m in re.finditer(r'(?:^|[ +])[^=\s]+=(=[^:]+):(\w+)', open(f, encoding='utf8').read(), re.M):
        alle[m[1]] = alle.get(m[1], 0) + 1
        if b in sys.argv[1:]: e = neu[m[1]]; e[0] += 1; e[1].add(re.sub('[a-z_]+', '', os.path.basename(f)[:-4])); e[2].add(m[2])
G = B.collections.defaultdict(list); [G[sk(l[1:].split('/')[0])].append(l) for l in alle]
fremd = lambda l: alle[l] > neu[l][0] if l in neu else True
print('ÄHNLICHE ANSÄTZE'); [print(' | '.join(f'{x[1:]} ×{alle[x]} {" ".join(sorted(neu[x][1])) if x in neu else "früher"}' for x in v)) for k, v in sorted(G.items()) if len(v) > 1 and any(x in neu and not fremd(x) for x in v)]
print('\nIM LEXIKON GLEICH GESCHRIEBEN'); D_ = deutsch()
for l, e in sorted(neu.items()):
    if fremd(l): continue
    a = l[1:].split('/')[0].translate(F).replace('_', ''); c = [f'{i} „{D_.get(i) or LEX[i][2][:35] or "–"}“' for i in K[sk(a)] if LEX[i][0] == a or abs(len(LEX[i][0]) - len(a)) == 1]
    if c: print(l[1:], f'×{e[0]}', '/'.join(e[2]), '<-', '; '.join(c[:6]))
