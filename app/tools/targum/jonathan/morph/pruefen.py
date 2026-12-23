#!/usr/bin/env python3
"""pruefen.py <Datei> – Name „<Buch>….txt“ oder „Onkelos-<Buch>-<Kapitel>….txt“."""
from gemein import *; f = sys.argv[1]; m = re.match(r'(Onkelos-)?([A-Za-z_]+)(?:-(\d+))?(?:\.(\d+)-(\d+))?', os.path.basename(f)); a, e = (int(m[4]), int(m[5])) if m[4] else (int(m[3]),) * 2 if m[3] else (1, 999); W = woerter(m[2].replace('_', ' '), 'Targum Onkelos' if m[1] else 'Targum Jonathan')
o, F = lesen(f, W); print(*F, sep='\n'); fehlt = [f'{c}:{v}.{n}' for c, ch in enumerate(W, 1) if a <= c <= e for v, ws in enumerate(ch, 1) for n in range(1, len(ws) + 1) if (c, v, n) not in o]
if not m[1]: DE = deutsch([f]); F2 = sorted({l for t, _ in o.values() for _, l, _ in t if l[0] != '=' and l not in DE}); print('Bedeutung fehlt (% DE …):', *[f'{l} {LEX[l][0]} „{LEX[l][2][:60]}“' for l in F2], sep='\n  ') if F2 else None
print(len(o), 'Wörter,', len(F), 'Fehler, fehlen', len(fehlt), ' '.join(fehlt[:12]))
