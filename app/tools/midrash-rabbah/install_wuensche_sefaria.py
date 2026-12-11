#!/usr/bin/env python3
"""Wünsches Bereschit, Schemot und Wajikra Rabba (Bibliotheca rabbinica) aus Sefaria mitliefern,
wie Bemidbar Rabba: bundled/own/<Titel>/de/<versionTitle>.json und Eintrag mit Hash in bundled/manifest.json.
Eingabe: je Buch eine JSON-Datei {meta, heTitle, title, categories, sectionNames, text} (von der Sefaria-API geholt).
Aufruf: python3 tools/midrash-rabbah/install_wuensche_sefaria.py ORDNER"""
import json, hashlib, os, sys
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/rabba'
mp = os.path.join(ROOT, 'bundled', 'manifest.json')
m = json.load(open(mp, encoding='utf-8'))
items = m['items']
for book in ['Bereshit_Rabbah', 'Shemot_Rabbah', 'Vayikra_Rabbah']:
    d = json.load(open(os.path.join(SRC, book + '.json'), encoding='utf-8'))
    meta, title = d['meta'], d['title']
    vt = meta['versionTitle']
    out = {'title': title, 'heTitle': d['heTitle'], 'language': 'English', 'versionTitle': vt,
           'versionSource': meta.get('versionSource') or 'Sefaria', 'license': meta.get('license') or 'Public Domain',
           'sectionNames': d['sectionNames'], 'text': d['text']}
    if meta.get('versionNotes'):
        out['versionNotes'] = meta['versionNotes']
    rel = f'own/{title}/de/{vt}.json'
    os.makedirs(os.path.join(ROOT, 'bundled', os.path.dirname(rel)), exist_ok=True)
    buf = json.dumps(out, ensure_ascii=False).encode()
    open(os.path.join(ROOT, 'bundled', rel), 'wb').write(buf)
    items = [x for x in items if x['rel'] != rel]
    i = [k for k, x in enumerate(items) if x['title'] == 'Bamidbar Rabbah'][0]
    items.insert(i, {'rel': rel, 'title': title, 'heTitle': d['heTitle'], 'language': 'English', 'versionTitle': vt,
                     'categories': d['categories'], 'kind': 'de', 'hash': hashlib.sha1(buf).hexdigest()})
    print(rel, sum(1 for c in d['text'] for s in c if s and str(s).strip()), 'Segmente')
m['items'] = items
open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, indent=1))
