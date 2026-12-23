#!/usr/bin/env python3
"""vergleich.py <Buch> – Leser A gegen B (Übereinstimmung, Unterschiede); vergleich.py --onkelos <Kapitel> <bis Vers> – Blindprobe gegen die ETCBC-Bestimmung."""
from gemein import *; C = B.collections.Counter; F = str.maketrans('ךםןףץ', 'כמנפצ'); lm = lambda l: (l[1:].split('/')[0] if l[0] == '=' else LEX[l][0]).translate(F)
if sys.argv[1] == '--onkelos':
    k, e = int(sys.argv[2]), int(sys.argv[3]); W = woerter('Genesis', 'Targum Onkelos'); o, f = lesen(f'{D}/lesung/Onkelos-Genesis-{k}.txt', W); assert not f, f
    t = json.load(open(glob.glob(f'{A}/bundled/own/Genesis/other/Targum Onkelos*')[0], encoding='utf8'))['text'][k - 1]; n = C(); U = []
    for v, z in enumerate(t[:e], 1):
        for i, w in enumerate([w for w in re.split(r'\s+(?![^<]*>)', z) if B.cons(re.sub('<[^>]+>', '', w))], 1):
            p = [(l, m.split('.'), x) for l, m, x in re.findall(r'data-l="([^"]*)" data-m="([^"]*)">(.*?)</span>', w)]; q = o[k, v, i][0]; n['wort'] += 1
            a, b = p[-1], q[-1]; g = b[2].split('~')[0].split('.'); n['teilung'] += len(p) == len(q)
            if LEX[a[0]][0] == '' : n['ohne Lexem'] += 1; continue
            x = LEX[a[0]][0] == lm(b[1]); n['L'] += 1; n['lexem'] += x; e_ = []
            if not x: e_.append(f'Lexem {LEX[a[0]][0]} „{LEX[a[0]][2][:25]}“ / {lm(b[1])} „{(LEX.get(b[1]) or ["","",b[1]])[2][:25]}“')
            kl = lambda s: {'rela': 'conj', 'nega': 'advb', 'prde': 'pron', 'prps': 'pron', 'prin': 'pron', 'numr': 'unknown', 'nmpr': 'subs'}.get(s, s)
            y = kl(a[1][0]) == kl(g[0]); n['wortart'] += y
            if not y: e_.append(f'Wortart {a[1][0]} / {g[0]}')
            if a[1][0] == g[0] == 'verb': n['V'] += 1; n['stamm'] += a[1][1] == g[1]; e_ += [] if a[1][1] == g[1] else [f'Stamm {a[1][1]} / {g[1]}']
            if a[1][0] == g[0] and g[0] in ('subs', 'adjv') and a[1][2] != '-':
                n['S'] += 1; s = a[1][3][0] == g[1][1] and (a[1][2] == g[2] or a[1][2] == 'x' and g[2] in 'ac' or a[1][2] == 'e' and g[2] == 's' or a[1][2] == 'c' and g[2] == 's'); n['status'] += s; e_ += [] if s else [f'Status {".".join(a[1][2:4])} / {".".join(g[1:])}']
            if e_: U.append(f'{k}:{v}.{i} {re.sub("<[^>]+>", "", w)}: ' + '; '.join(e_))
    P = lambda a, b: f'{n[a]}/{n[b]} = {100 * n[a] / n[b]:.1f} %'
    print('Wörter', n['wort'], '| Teilung', P('teilung', 'wort'), '| Lexem', P('lexem', 'L'), '| Wortart', P('wortart', 'L'), '| Stamm', P('stamm', 'V'), '| Numerus+Status', P('status', 'S')); print(*U, sep='\n'); sys.exit()
b = sys.argv[1]; W = woerter(b.replace('_', ' ')); a, f1 = lesen(f'{D}/lesung/{b}.A.txt', W); c, f2 = lesen(f'{D}/lesung/{b}.B.txt', W); assert not f1 + f2; n = C()
for k in a:
    x, y = a[k][0], c[k][0]; n['n'] += 1; T = [t[0] for t in x] == [t[0] for t in y]; n['teilung'] += T; l = lm(x[-1][1]) == lm(y[-1][1]); g = [t[2] for t in x] == [t[2] for t in y]; n['lexem'] += l; n['form'] += g; n['wa'] += x[-1][2].split('.')[0] == y[-1][2].split('.')[0]; n['alles'] += T and l and g
    s = lambda t: ' + '.join(f'{p}={i if i[0] == "=" else i + "/" + LEX[i][0]}:{m}' for p, i, m in t)
    if not (T and l and g) or [t[1] for t in x] != [t[1] for t in y] and '-v' in sys.argv: print('{}:{}.{}'.format(*k), W[k[0]-1][k[1]-1][k[2]-1], '\n   A', s(x), a[k][1], '\n   B', s(y), c[k][1])
print({z: f'{n[z]} ({100 * n[z] / n["n"]:.1f} %)' for z in ('n', 'teilung', 'lexem', 'wa', 'form', 'alles')})
