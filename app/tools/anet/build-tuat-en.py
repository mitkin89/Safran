#!/usr/bin/env python3
"""tuat-titles-en.json (deutscher TUAT-Titel -> eigene englische Wiedergabe) -> ../../tuat-en.js (window.TUAT_EN).
Die englischen Titel sind eigene, beschreibende Übertragungen der Kapitelüberschriften; geladen nur in der englischen Oberfläche."""
import json, pathlib
here = pathlib.Path(__file__).resolve().parent
m = json.loads((here / 'tuat-titles-en.json').read_text(encoding='utf-8'))
js = '// erzeugt von tools/anet/build-tuat-en.py – nicht von Hand ändern\nwindow.TUAT_EN = ' + json.dumps(m, ensure_ascii=False, separators=(',', ':'), sort_keys=True) + ';\n'
(here.parent.parent / 'tuat-en.js').write_text(js, encoding='utf-8')
print(len(m), 'Titel')
