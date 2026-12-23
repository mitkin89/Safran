#!/usr/bin/env python3
"""wb.py <Konsonanten> … | st:<Buch>:<Kapitel>[:<Vers>] – Jastrow und Levy (Targumim) nach Stichwort oder nach angeführter Stelle, z. B. st:Jeremiah:4."""
import sys, re, json, gzip, os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../bundled/dict'); F = str.maketrans('ךםןףץ', 'כמנפצ')
c = lambda s: re.sub('[^א-ת]', '', s).translate(F); t = lambda s: ' '.join(re.sub('<[^>]+>', '', s).replace('&amp;', '&').split())
W = [(n, json.load(gzip.open(f'{D}/{f}.json.gz'))) for n, f in (('Jastrow', 'd895bc1c727b'), ('Levy', '9ce7ea6c00f1'))]
for q in sys.argv[1:]:
    print('==', q)
    for n, d in W:
        for h, x in zip(d['heads'], d['html']):
            if q.startswith('st:'):
                _, b, k, v = (q.split(':') + [''])[:4]
                for m in re.finditer(rf'data-sref="(?:Targum Jonathan(?: on)? )?{b},? {k}:{v or "[0-9]+"}(?![0-9])[^"]*"', x):
                    a = x.rfind('>', 0, max(0, m.start() - 160)) + 1; e = x.find('<', m.end() + 260); print(f'{n} {h[0]} | {m[0][11:-1]} | {t(x[a:e if e > 0 else None])}')
            elif any(c(y) == c(q) for y in h): print(f'{n} {" / ".join(h[:3])} | {t(x)[:1500]}')
