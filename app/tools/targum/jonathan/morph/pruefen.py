#!/usr/bin/env python3
"""pruefen.py <Datei> – Name „<Buch>….txt“ oder „Onkelos-<Buch>-<Kapitel>….txt“."""
from gemein import *; f = sys.argv[1]; m = re.match(r'(Onkelos-)?([A-Za-z_]+)(?:-(\d+))?', os.path.basename(f)); W = woerter(m[2].replace('_', ' '), 'Targum Onkelos' if m[1] else 'Targum Jonathan')
o, F = lesen(f, W); print(*F, sep='\n'); fehlt = [f'{c}:{v}.{n}' for c, ch in enumerate(W, 1) if not m[3] or c == int(m[3]) for v, ws in enumerate(ch, 1) for n in range(1, len(ws) + 1) if (c, v, n) not in o]
print(len(o), 'Wörter,', len(F), 'Fehler, fehlen', len(fehlt), ' '.join(fehlt[:12]))
