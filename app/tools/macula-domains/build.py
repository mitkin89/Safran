#!/usr/bin/env python3
"""Bedeutungskategorien (lexikalische Domänen des Semantic Dictionary of Biblical Hebrew, SDBH) je Wort aus MACULA Hebrew.

Quelle der Codes ist sources/MARBLE/SDBH/macula-marble-domains.xml (LexDomain je MACULA-Wortsegment, z. B. 001001002001005 =
Objects › Beings › Creatures › Animals › Birds). Nicht das Attribut @lexdomain der lowfat-Dateien: dort sind die Codes an diesem Stand
teilweise verschoben (Lev 11,2 בְּנֵי als „Prostitutes“ statt „Kinship“), die MARBLE-Datei stimmt mit den Bedeutungen in sdbh-senses.xml überein.
Übernommen werden Nomen aus dem Zweig „Objects“ (Lebewesen, Pflanzen, Erzeugnisse, Landschaft, Stoffe) und Eigennamen aus
„Referents › Object Referents“ (Orte, Landformen, Gewässer, Wege, Bauten, Völker …; ohne Personen und Gottheiten),
über die geprüfte OSHB-Ausrichtung der Syntaxsuche (tanakh-syntax/projection.py) auf Safrans Westminster-Wörter abgebildet.
Die Bezeichnungen der Domänen stammen aus sources/MARBLE/SDBH/domain-label-mapping-1.json (englisch).

SDBH und MARBLE-Index: © United Bible Societies, CC BY-SA 4.0. Die Ausgabedateien stehen deshalb unter CC BY-SA 4.0.
Ausgabe: app/domains/<Buch>.js: window.SDBH_DOM[<Buch>] = {codes:[…], ch:{c:{"v:i":[codeIndex, …, "Strong"]}}}
         app/domains/labels.js: window.SDBH_LABELS = {code: englische Bezeichnung}
Aufruf: python3 build.py <macula-hebrew>
"""
import json, re, sys
from collections import defaultdict
from pathlib import Path
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'tanakh-syntax'))
from build import BOOKS, SOURCE, SPAN, VERSION, ROOT, XML_ID, word_ref, letters  # noqa: E402
from projection import load as load_projection, project as project_words  # noqa: E402

HEAD = '// SDBH-Domänen aus MACULA Hebrew (Semantic Dictionary of Biblical Hebrew, © United Bible Societies, CC BY-SA 4.0; MARBLE-Index). Diese Datei steht unter CC BY-SA 4.0.\n'


MARBLE = {}
# Namen (Referents › Object Referents): Orte, Landformen, Gewässer, Wege, Bauten, Völker, Bäume, Zeiten, Sternbilder, Bücher, Dokumente, Sprachen.
# Nicht: Namen von Personen, Gottheiten und übernatürlichen Wesen (Fach „Personen“), „Self“ und Titel.
NAMES_SKIP = {'003001004', '003001007', '003001012', '003001016', '003001017'}
keep = lambda x: x.startswith('001') or (x.startswith('003001') and len(x) >= 9 and x[:9] not in NAMES_SKIP)


def load_marble(src):
    import xml.etree.ElementTree as ET2
    for _, el in ET2.iterparse(src / 'sources' / 'MARBLE' / 'SDBH' / 'macula-marble-domains.xml'):
        if el.tag == 'morph':
            codes = [x for part in (el.get('LexDomain') or '').split() for x in part.split('>') if keep(x)]
            if codes: MARBLE[el.get('maculaId')] = codes
            el.clear()


def build(book, code, chapters, number, src):
    verses = defaultdict(lambda: defaultdict(dict)); ambiguous = set(); dom = {}
    for chapter in range(1, chapters + 1):
        root = ET.parse(src / 'WLC' / 'lowfat' / f'{number:02}-{code}-{chapter:03}-lowfat.xml').getroot()
        for w in root.iter('w'):
            c, v, n = word_ref(w); form = letters(w.text or '')
            if form:
                s = int(w.attrib[XML_ID][-1])
                if verses[c, v][n].setdefault(s, form) != form: ambiguous.add((c, v))
            codes = MARBLE.get(w.attrib[XML_ID][1:], [])
            if codes and w.get('class') == 'noun':
                d = dom.setdefault((c, v, n), [[], w.get('strongnumberx') or ''])
                for x in codes:
                    if x not in d[0]: d[0].append(x)
    doc = json.loads((ROOT / 'bundled' / 'own' / book / 'he' / f'{VERSION}.json').read_text(encoding='utf-8'))
    _, proof, tokens, _ = load_projection(book, doc, SPAN)
    rows = [(f'{c}:{v}', [((c, v, n), ''.join(x for _, x in sorted(ws[n].items()))) for n in sorted(ws)])
            for (c, v), ws in sorted(verses.items()) if (c, v) not in ambiguous]
    projected, verified = project_words(rows, tokens, proof, 'qere')
    wlem = {f'{c}:{v}': re.findall(r'<span class="w" data-l="([^"]*)" data-m="[^"]*">', h) for c, chv in enumerate(doc['text'], 1) for v, h in enumerate(chv, 1)}
    codes, cidx, ch = [], {}, defaultdict(dict)
    def index(x):
        if x not in cidx: cidx[x] = len(codes); codes.append(x)
        return cidx[x]
    for (c, v, n), (cs, strong) in sorted(dom.items()):
        if f'{c}:{v}' not in verified: continue
        locs = projected.get((c, v, n))
        if not locs or len(locs) != 1 or len(locs[0][1]) != 1: continue
        ref, i = locs[0][0], locs[0][1][0]
        cc, vv = ref.split(':')
        # Homonyme: MACULA nennt oft nur die Nummer („899“), das Westminster-Wort trägt das genaue OSHB-Lemma („899 b“ Gewand, nicht „899 a“ Treulosigkeit)
        ol = (wlem.get(ref) or [])[i:i + 1]
        if ol and strong.isdigit():
            m = re.match(r'^(\d+)(?: ([a-z]))?$', ol[0].split('/')[-1].strip())
            if m and m.group(2) and int(m.group(1)) == int(strong): strong = strong + m.group(2)
        elif ol and not strong:  # MACULA ohne Nummer (oft zweiter Teil mehrteiliger Namen): Lemma des Westminster-Worts (siehe fill_strong.py)
            m = re.match(r'^(\d+)(?: ([a-z]))?$', ol[0].split('/')[-1].strip())
            if m: strong = m.group(1) + (m.group(2) or '')
        ch[cc][f'{vv}:{i}'] = [index(x) for x in cs] + [strong]
    payload = dict(source=SOURCE, codes=codes, ch=ch)
    text = HEAD + 'window.SDBH_DOM=window.SDBH_DOM||{};window.SDBH_DOM[' + json.dumps(book) + ']=' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (ROOT / 'domains' / f'{book}.js').write_text(text, encoding='utf-8')
    print(f'{book}: {sum(len(x) for x in ch.values())} Wörter mit Kategorie, {len(codes)} Kategorien, {len(text)//1024} KB', flush=True)


def main():
    src = Path(sys.argv[1]); only = set(sys.argv[2:])
    load_marble(src)
    labels = json.loads((src / 'sources' / 'MARBLE' / 'SDBH' / 'domain-label-mapping-1.json').read_text(encoding='utf-8'))
    (ROOT / 'domains' / 'labels.js').write_text(HEAD + 'window.SDBH_LABELS=' + json.dumps({k: v for k, v in labels.items() if k.startswith('001') or k in ('003', '003001') or keep(k)}, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    assert len(BOOKS) == 39 and (src / 'WLC' / 'lowfat').is_dir(), 'nur die 39 Bücher des Tanach aus MACULA Hebrew (WLC/lowfat), nichts aus dem NT'
    for number, (book, code, chapters) in enumerate(BOOKS, start=1):
        if not only or book in only: build(book, code, chapters, number, src)


if __name__ == '__main__':
    main()
