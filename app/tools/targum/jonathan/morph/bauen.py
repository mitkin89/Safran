#!/usr/bin/env python3
"""lesung/<Buch>.txt → app/targum-jonathan-morph/<Buch>.js. Je Vers Wörter durch Leerzeichen, Teile durch „+“: Länge/Lexem/Bestimmung (Stellen in L und T); N = Anmerkungen zu Zweifeln. Englisch: fünfte Stelle in L (englisch.txt, sonst gilt targum-lex.js) und E (anmerkungen.en.txt)."""
from gemein import *; F = str.maketrans('כמנפצ', 'ךםןףץ'); R = str.maketrans('ךםןףץ', 'כמנפצ'); os.makedirs(f'{A}/targum-jonathan-morph', exist_ok=True)
X = B.collections.OrderedDict()
for n, f in fertig(): X.setdefault(n, []).append(f)
DE = deutsch([f for fs in X.values() for f in fs])
EN, NE = (dict(z.rstrip('\n').split('\t') for z in open(f'{D}/{x}', encoding='utf8')) if os.path.exists(f'{D}/{x}') else {} for x in ('englisch.txt', 'anmerkungen.en.txt'))
end = lambda s: s[:-1] + s[-1].translate(F) if len(s) > 1 else s
for b, dateien in X.items():
    t = b.replace('_', ' '); W = woerter(t); L, T, N, V, o = [], [], {}, [], {}
    for f in dateien: teil, fehler = lesen(f, W); assert not fehler, (f, fehler); assert not set(o) & set(teil), f; o.update(teil)
    if any((c, v, n) not in o for c, ch in enumerate(W, 1) for v, ws in enumerate(ch, 1) for n in range(1, len(ws) + 1)): print(t, 'unvollständig, ausgelassen'); continue
    def nr(l, x):
        if x not in l: l.append(x)
        return l.index(x)
    for c, ch in enumerate(W, 1):
        V.append([])
        for v, ws in enumerate(ch, 1):
            z = []
            for n in range(1, len(ws) + 1):
                teile, note = o[c, v, n]; q = []
                for p, l, m in teile:
                    e = [*l[1:].replace('_', ' ').split('/'), ''] if l[0] == '=' else [end(LEX[l][0]), end(LEX[l][1]), DE[l], l]
                    it = iter(e[0].translate(R)); e[1] = e[1] if m.startswith('verb') or len(e[1]) > 2 and m.startswith(('subs', 'adjv')) and all(x in it for x in e[1].translate(R)) else ''  # unpassende Wurzeln des Lexikons weglassen
                    if l in EN: e.append(EN[l])
                    q.append(f'{len(p)}/{nr(L, e)}/{nr(T, m)}')
                if note: N[f'{c}:{v}.{n}'] = note
                z.append('+'.join(q))
            V[-1].append(' '.join(z))
    open(f'{A}/targum-jonathan-morph/{b}.js', 'w', encoding='utf8').write('// Targum Jonathan: Teile, Lexeme und Formen, von Claude (2026) Wort für Wort gelesen (tools/targum/jonathan/morph/); Lexemnummern nach dem ETCBC Targum Corpus (CC BY-NC 4.0)\n(window.TARGUM_JONATHAN_MORPH=window.TARGUM_JONATHAN_MORPH||{})[' + json.dumps(t) + ']=' + json.dumps({'L': L, 'T': T, 'N': N, 'E': {k: NE[x] for k, x in N.items() if x in NE}, 'V': V}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(t, len(o), 'Wörter', len(L), 'Lexeme', len(T), 'Bestimmungen', len(N), 'Anmerkungen')
