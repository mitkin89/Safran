#!/usr/bin/env python3
"""Erzeugt anet-reads.js aus reading-editions.json (frei lesbare Ausgaben je COS-Nummer bzw. TUAT-ID, nur Links)."""
import json
from pathlib import Path
HERE = Path(__file__).parent
ROOT = HERE.parent.parent
d = json.loads((HERE / 'reading-editions.json').read_text())
out = {c: [[e['short'], e['edition'], e['where'], e['lang'], e['url']] for e in xs] for c, xs in {**d['cos'], **d.get('tuat', {})}.items()}
(ROOT / 'anet-reads.js').write_text('// Frei lesbare Ausgaben zu COS-Texten (Schlüssel „2.23“) und TUAT-Texten (Schlüssel „T0223“) (Übersetzung bzw. Umschrift): [Kurzname, Ausgabe, Fundstelle, Sprache, URL].\n// Nur Verweise. Erzeugt von tools/anet/build-reads.py aus reading-editions.json.\nwindow.ANET_READS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(out), 'Texte (COS und TUAT),', sum(map(len, out.values())), 'Links')
