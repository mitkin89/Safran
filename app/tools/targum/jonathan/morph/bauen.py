#!/usr/bin/env python3
"""lesung/<Buch>.txt → app/targum-jonathan-morph/<Buch>.js. Je Vers Wörter durch Leerzeichen, Teile durch „+“: Länge/Lexem/Bestimmung (Stellen in L und T); N = Anmerkungen zu Zweifeln."""
from gemein import *; F = str.maketrans('כמנפצ', 'ךםןףץ'); R = str.maketrans('ךםןףץ', 'כמנפצ'); os.makedirs(f'{A}/targum-jonathan-morph', exist_ok=True)
raw = open(f'{D}/bedeutungen.txt', encoding='utf8').read().split('\n', 1)[1]; DE = {m[1]: m[2].strip() for m in re.finditer(r'(?:^|; )([0-9a-z]+)=(.*?)(?=; [0-9a-z]+=|\s*$)', raw, re.S)}
end = lambda s: s[:-1] + s[-1].translate(F) if len(s) > 1 else s
for f in sorted(glob.glob(f'{D}/lesung/*.txt')):
    b = os.path.basename(f)[:-4]
    if '.' in b or b.startswith('Onkelos'): continue
    t = b.replace('_', ' '); W = woerter(t); o, fehler = lesen(f, W); L, T, N, V = [], [], {}, []; assert not fehler, fehler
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
                    q.append(f'{len(p)}/{nr(L, e)}/{nr(T, m)}')
                if note: N[f'{c}:{v}.{n}'] = note
                z.append('+'.join(q))
            V[-1].append(' '.join(z))
    open(f'{A}/targum-jonathan-morph/{b}.js', 'w', encoding='utf8').write('// Targum Jonathan: Teile, Lexeme und Formen, von Claude (2026) Wort für Wort gelesen (tools/targum/jonathan/morph/); Lexemnummern nach dem ETCBC Targum Corpus (CC BY-NC 4.0)\n(window.TARGUM_JONATHAN_MORPH=window.TARGUM_JONATHAN_MORPH||{})[' + json.dumps(t) + ']=' + json.dumps({'L': L, 'T': T, 'N': N, 'V': V}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(t, len(o), 'Wörter', len(L), 'Lexeme', len(T), 'Bestimmungen', len(N), 'Anmerkungen')
