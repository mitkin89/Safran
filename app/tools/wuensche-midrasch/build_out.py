#!/usr/bin/env python3
"""Wünsche-Midrasch nach Sefaria-Segmenten -> Safran-Text (bundled/own, Manifest) und Sefaria-CSV.
Eingabe: ORDNER/seg/all_blocks.json (alle Blöcke; Blöcke mit einem Segment gehen ganz an dieses)
         ORDNER/seg/out/job*.json  (Aufteilung der Blöcke mit mehreren Segmenten)
Aufruf: build_out.py mischle|tehillim ORDNER CSV-ORDNER"""
import json, re, os, csv, hashlib, sys, glob
WHICH, D, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SAF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CFG = {
    'mischle': dict(
        title='Midrash Mishlei', he='מדרש משלי', prefix='Midrash Mishlei ',
        vt='Der Midrasch Mischle, deutsch von A. Wünsche, Leipzig 1885 (Transkription mit Claude)',
        src='https://archive.org/details/11538111bsb',
        notes=('August Wünsche, Der Midrasch Mischle, das ist die allegorische Auslegung der Sprüche Salomonis (Bibliotheca rabbinica, Leipzig 1885); '
               'gemeinfrei. Eigene Transkription (Texterkennung mit Claude Opus nach dem Digitalisat der Bayerischen Staatsbibliothek auf archive.org) '
               'und Zuordnung zu den Sefaria-Segmenten (Bubers Ausgabe). Wünsche übersetzte den älteren Druck; wo Reihenfolge oder Umfang abweichen, '
               'steht sein Text beim nächstliegenden Segment. Gesperrte Lemmata fett, Wünsches Anmerkungen als Fußnoten; die Einleitung ist nicht enthalten. '
               'Nicht korrekturgelesen; Druckfehler sind wie gedruckt belassen.'),
        cats=['Midrash', 'Aggadah'], sections=['Chapter', 'Verse']),
    'tehillim': dict(
        title='Midrash Tehillim', he='מדרש תהילים', prefix='Midrash Tehillim ',
        vt='Midrasch Tehillim, deutsch von A. Wünsche, Trier 1892–1893 (Transkription mit Claude)',
        src='https://archive.org/details/MidraschTehillim',
        notes=('August Wünsche, Midrasch Tehillim oder haggadische Erklärung der Psalmen. Nach der Textausgabe von Salomon Buber zum ersten Male ins Deutsche '
               'übersetzt und mit Noten und Quellenangaben versehen, 2 Bände, Trier 1892–1893; gemeinfrei. Eigene Transkription (Texterkennung mit Claude Opus '
               'nach dem Digitalisat auf archive.org) und Zuordnung zu den Sefaria-Segmenten. Gesperrte Lemmata fett, Wünsches Anmerkungen als Fußnoten; '
               'die Einleitung ist nicht enthalten. Nicht korrekturgelesen; Druckfehler sind wie gedruckt belassen.'),
        cats=['Midrash', 'Aggadah'], sections=['Psalm', 'Comment']),
    'kusari': dict(
        title='Sefer Kuzari', he='ספר הכוזרי', prefix='Sefer Kuzari ',
        vt='Das Buch Kusari, übersetzt von D. Cassel, 2. Aufl. Leipzig 1869 (Transkription mit Claude)',
        src='https://archive.org/details/DasBuchKusari',
        notes=('Jehuda ha-Levi, Das Buch Kusari, nach dem hebräischen Texte des Jehuda Ibn-Tibbon herausgegeben, übersetzt und mit einem Commentar '
               'versehen von David Cassel, zweite verbesserte Auflage, Leipzig 1869; gemeinfrei. Eigene Transkription der deutschen Übersetzung '
               '(Texterkennung mit Claude Opus nach dem Digitalisat auf archive.org) und Zuordnung zu den Sefaria-Segmenten nach Cassels Paragraphen. '
               'Cassels erläuternde Anmerkungen stehen als Fußnoten; seine Zeichen stehen im Druck meist im hebräischen Text und sind hier an die '
               'entsprechende Stelle der Übersetzung gesetzt. Reine Lesartenangaben zum hebräischen Text, die Einleitung und das Register sind nicht '
               'enthalten. Gesperrtes fett. Nicht korrekturgelesen; Druckfehler sind wie gedruckt belassen.'),
        cats=['Jewish Thought', 'Rishonim'], sections=['Essay', 'Statement']),
}[WHICH]

BOOKS = (r'(?:[1-5I]{1,3}\.?\s?)?(?:Gen|Ex|Exod|Lev|Num|Deut|Deuter|Dt|Jos|Jud|Richt|Sam|Reg|Kön|Jes|Jesaj|Jerem|Jer|Ezech|Ez|Hos|Joel|Am|Amos|Ob|Obad|Jon|'
         r'Mich|Micha|Nah|Hab|Zeph|Hagg|Sach|Zach|Mal|Ps|Prov|Spr|Hi|Hiob|Cant|Hohel|Ruth|Thren|Klagel|Koh|Kohel|Esth|Dan|Esra|Neh|Nehem|Chron|Chr|das)\.?')
REF = re.compile(r'\b(' + BOOKS + r')\s(\d{1,3}),\s?(\d{1,3})(?![\d,])')


def fix(t):
    t = t.strip()
    t = re.sub(r'^[—–]\s*', '', t); t = re.sub(r'\s*[—–]$', '', t)
    t = re.sub(r'\s*##\s*(?:Erster|Zweiter|Dritter|Vierter|Fünfter) Abschnitt\.\s*', ' ', t)  # Teilüberschriften (Kusari)
    t = re.sub(r'\s*##\s*([^.<]{1,60}\.)\s*', r'<br><b>\1</b><br>', t)
    t = re.sub(r'<g>(.*?)</g>', r'<b>\1</b>', t)
    t = REF.sub(lambda m: m.group(1) + ' ' + m.group(2) + ':' + m.group(3), t)
    t = re.sub(r'\s+', ' ', t).replace(' </b>', '</b> ').replace('<b> ', ' <b>')
    return t


blocks = json.load(open(D + '/seg/all_blocks.json'))
split = {}
for f in glob.glob(D + '/seg/out/job*.json'):
    split.update(json.load(open(f)))
seg = {}
for b in blocks:
    ids = [s['id'] for s in b['segs']]
    if len(ids) == 1:
        seg[ids[0]] = b['de']
    else:
        miss = [i for i in ids if i not in split]
        if miss: sys.exit('fehlt: ' + ', '.join(miss))
        for i in ids: seg[i] = split[i]
chs = {}
for k, v in seg.items():
    c, s = map(int, k[len(CFG['prefix']):].split(':'))
    chs.setdefault(c, {})[s] = fix(v)
last = max(chs)
text = [[chs.get(c, {}).get(s, '') for s in range(1, max(chs[c]) + 1)] if c in chs else [] for c in range(1, last + 1)]
for ch in text:  # Zwischenüberschrift am Segmentende an den Anfang des nächsten Segments
    for i in range(len(ch) - 1):
        m = re.search(r'<br><b>[^<]{1,60}</b><br>$', ch[i])
        if m and ch[i + 1]:
            ch[i] = ch[i][:m.start()].rstrip(); ch[i + 1] = '<b>' + m.group(0)[7:-8] + '</b><br>' + ch[i + 1]
n = sum(1 for c in text for s in c if s)
print('Segmente mit Text', n, 'von', len(seg))
rel = f"own/{CFG['title']}/de/{CFG['vt']}.json"
p = os.path.join(SAF, 'bundled', rel); os.makedirs(os.path.dirname(p), exist_ok=True)
doc = {'title': CFG['title'], 'heTitle': CFG['he'], 'language': 'English', 'versionTitle': CFG['vt'], 'versionSource': CFG['src'],
       'versionNotes': CFG['notes'], 'license': 'Public Domain', 'sectionNames': CFG['sections'], 'text': text}
buf = json.dumps(doc, ensure_ascii=False).encode()
open(p, 'wb').write(buf)
mp = os.path.join(SAF, 'bundled', 'manifest.json'); man = json.load(open(mp, encoding='utf-8'))
man['items'] = [e for e in man['items'] if e['rel'] != rel]
man['items'].append({'rel': rel, 'title': CFG['title'], 'heTitle': CFG['he'], 'language': 'English', 'versionTitle': CFG['vt'],
                     'categories': CFG['cats'], 'kind': 'de', 'hash': hashlib.sha1(buf).hexdigest()})
open(mp, 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=1))
os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, f"{CFG['title']} - Wünsche.csv"), 'w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['Index Title', CFG['title']]); w.writerow(['Version Title', CFG['vt']]); w.writerow(['Language', 'de'])
    w.writerow(['Version Source', CFG['src']]); w.writerow(['Version Notes', CFG['notes']])
    for ci, ch in enumerate(text, 1):
        for si, s in enumerate(ch, 1): w.writerow([f"{CFG['title']} {ci}:{si}", s])
print('fertig', rel)
