#!/usr/bin/env python3
"""Sefaria-Texte mitliefern, die im Sefaria-Export (books.json, aus dem Safran die Bibliothek lädt) noch fehlen.
Nur frei lizenzierte Fassungen (Public Domain, CC-BY, CC-BY-SA, CC-BY-NC); urheberrechtlich geschützte (z. B. Kehati, „Copyright“) nicht.
Die Fassung wird über https://www.sefaria.org/download/version/<Titel> - he - <Fassung>.json geladen (Datei als Argument übergeben),
als eigener Text eingebaut und für Kommentare zur Mischna mit dem Grundtext verknüpft (Kapitel:Mischna:Erklärung -> Kapitel:Mischna).
Aufruf: python3 tools/sefaria-extra/install.py VERSION.json INDEX.json"""
import hashlib, json, os, re, sys
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
FREE = {'Public Domain', 'CC0', 'CC-BY', 'CC-BY-SA', 'CC-BY-NC', 'CC-BY-NC-SA'}
v = json.load(open(sys.argv[1], encoding='utf-8'))
ix = json.load(open(sys.argv[2], encoding='utf-8'))
if v.get('license') not in FREE: sys.exit(f"Lizenz {v.get('license')!r}: nicht frei, wird nicht mitgeliefert")
title, vt, text = v['title'], v['versionTitle'], v['text']
safe = lambda s: re.sub(r'[. ]+$', '', re.sub(r'^\.+$', '_', re.sub(r'[\\:*?"<>|\x00-\x1f/]', '_', s or '_')))[:150] or '_'
default = next(n for n in ix['schema']['nodes'] if n.get('default')) if 'nodes' in ix['schema'] else ix['schema']
book = {'title': title, 'heTitle': v.get('heTitle', ''), 'language': 'Hebrew', 'versionTitle': vt,
        'versionSource': v.get('versionSource', ''), 'license': v['license'],
        'versionNotes': f"Von Sefaria ({v['license']}); im Sefaria-Export noch nicht enthalten, deshalb mit Safran mitgeliefert.",
        'sectionNames': default['sectionNames'], 'text': text}
rel = f'own/{safe(title)}/he/{safe(vt)}.json'
os.makedirs(os.path.dirname(os.path.join(ROOT, 'bundled', rel)), exist_ok=True)
buf = json.dumps(book, ensure_ascii=False).encode()
open(os.path.join(ROOT, 'bundled', rel), 'wb').write(buf)
mp = os.path.join(ROOT, 'bundled', 'manifest.json')
man = json.load(open(mp, encoding='utf-8'))
man['items'] = [x for x in man['items'] if not (x['title'] == title and x['versionTitle'] == vt)]
man['items'].append({'rel': rel, 'title': title, 'heTitle': book['heTitle'], 'language': 'Hebrew', 'versionTitle': vt,
                     'categories': ix['categories'], 'kind': 'he', 'hash': hashlib.sha1(buf).hexdigest()})
open(mp, 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=1) + '\n')

# Verknüpfungen Kommentar <-> Grundtext (wie in Sefarias Links: Typ „commentary“, Kategorie des Gegenübers)
base = (ix.get('base_text_titles') or [None])[0]
body = text[''] if isinstance(text, dict) else text
n = 0
if base and ix.get('dependence') == 'Commentary' and len(default['sectionNames']) == 3:
    cat = ix['categories'][0]
    A, B = [], []
    for c, ch in enumerate(body, 1):
        for m, cm in enumerate(ch or [], 1):
            k = len([x for x in cm or [] if x])
            if not k: continue
            last = max(i for i, x in enumerate(cm, 1) if x)
            A.append(f'{c}:{m}\t{title} {c}:{m}:1' + (f'-{last}' if last > 1 else '') + f'\tcommentary\t{cat}')
            B.append(f'{c}:{m}:1' + (f'-{last}' if last > 1 else '') + f'\t{base} {c}:{m}\tcommentary\t{cat}')
            n += 1
    for book_, lines in ((base, A), (title, B)):
        p = os.path.join(ROOT, 'bundled', 'links', safe(book_) + '.tsv')
        have = open(p, encoding='utf-8').read().split('\n') if os.path.exists(p) else []
        have = [l for l in have if l and not (l.split('\t')[2:3] == ['commentary'] and (title in l.split('\t')[1] or book_ == title))]
        open(p, 'w', encoding='utf-8').write('\n'.join(have + lines) + '\n')
print(f'{title} ({vt}, {v["license"]}): eingebaut, {n} Mischnajot verknüpft')
