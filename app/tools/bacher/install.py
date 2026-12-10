#!/usr/bin/env python3
"""Bacher, Agada der Tannaiten: text.json/outline.json aus tools/bacher/build.py in die Bibliothek übernehmen
(bundled/own/…, Eintrag mit Hash in bundled/manifest.json, outlines/Agada der Tannaiten.json).
Aufruf: python3 tools/bacher/install.py AUSGABEORDNER"""
import json, hashlib, os, sys
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bacher/out'
d = json.load(open(os.path.join(OUT, 'text.json'), encoding='utf-8'))
TITLE = 'Agada der Tannaiten'
VT = 'Wilhelm Bacher, Die Agada der Tannaiten, Band I (2. Aufl., Straßburg 1903) – Transkription mit Claude'
unc = json.dumps(d, ensure_ascii=False).count('[?]')
notes = ('Wilhelm Bacher, Die Agada der Tannaiten. Erster Band: Von Hillel bis Akiba. Von 30 vor bis 135 nach der gewöhnlichen Zeitrechnung. '
         'Zweite verbesserte und vermehrte Auflage, Straßburg (Karl J. Trübner) 1903; gemeinfrei. Vorlage: Digitalisat des unveränderten Nachdrucks '
         '(Berlin 1965) auf archive.org (dieagadadertanna0000bach, Bibliothek der Claremont School of Theology). '
         'Abschnitt 1 = Vorwort, 2 = Inhalt, dann je Abschnitt ein Kapitel des Inhaltsverzeichnisses; die Tannaiten in Kapitel IV und XIII stehen je in einem eigenen Abschnitt '
         '(„IV. 1. Zadok“ usw.), danach Anhang I und II, Berichtigungen und Nachträge und das Register (Seitenzahlen verlinkt). '
         'Die Druckseiten stehen als [S. …] im Text, die Seitenzahlen der ersten Auflage (1884), die Bacher am Rand angibt, als [¹…]; die Fußnoten stehen bei ihrem Zeichen. '
         'Gesperrter Druck ist kursiv wiedergegeben. Mit Claude (Opus) aus den Seitenbildern transkribiert und nicht korrekturgelesen: unsichere Lesungen tragen ein [?] '
         f'({unc} Stellen); Druckfehler sind in der Regel wie gedruckt belassen, die „Berichtigungen und Nachträge“ sind nicht in den Text eingearbeitet. '
         'Stellenangaben (Bibel, Mischna, Tosefta, Bavli, Jeruschalmi nach Blatt und Spalte, Midrasch rabba, Sifrê nach §, Aboth di R. Nathan) sind verlinkt, '
         'Verweise innerhalb des Buches („oben S. 24“) führen an die Stelle; einige Kurztitel werden beim Überfahren aufgelöst.')
book = {'title': TITLE, 'heTitle': 'אגדת התנאים', 'language': 'English', 'versionTitle': VT,
        'versionSource': 'eigener Text (Digitalisat archive.org: dieagadadertanna0000bach)', 'versionNotes': notes, 'license': 'Public Domain',
        'sectionNames': ['Abschnitt', 'Absatz'], 'text': d['text']}
rel = f'own/{TITLE}/de/{VT}.json'
os.makedirs(os.path.join(ROOT, 'bundled', os.path.dirname(rel)), exist_ok=True)
buf = json.dumps(book, ensure_ascii=False).encode()
open(os.path.join(ROOT, 'bundled', rel), 'wb').write(buf)
mp = os.path.join(ROOT, 'bundled', 'manifest.json')
m = json.load(open(mp, encoding='utf-8'))
items = [x for x in m['items'] if x['title'] != TITLE]
i = [k for k, x in enumerate(items) if x['title'] == 'Flora der Juden'][-1]
items.insert(i + 1, {'rel': rel, 'title': TITLE, 'heTitle': 'אגדת התנאים', 'language': 'English', 'versionTitle': VT,
                     'categories': ['Eigene Texte', 'Nachschlagewerke'], 'kind': 'de', 'hash': hashlib.sha1(buf).hexdigest()})
m['items'] = items
open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
ol = json.load(open(os.path.join(OUT, 'outline.json'), encoding='utf-8'))
json.dump({'book': TITLE, 'title': 'אגדת התנאים', 'note': 'Gliederung nach dem Inhaltsverzeichnis und den Zwischenüberschriften von W. Bacher, Die Agada der Tannaiten I (2. Aufl. 1903); Seitenzahlen = Druckseiten dieser Auflage.', 'sections': ol},
          open(os.path.join(ROOT, 'outlines', TITLE + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('geschrieben:', rel, len(d['text']), 'Abschnitte,', unc, '[?]')
