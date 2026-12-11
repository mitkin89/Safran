#!/usr/bin/env python3
"""Goldschmidts Mischna-Übersetzung zu Oholot (Ahiluth) und Negaim aus dem Druck.

Quelle: L. Goldschmidt, Der Babylonische Talmud, Bd. XII (Berlin 1936), S. 653–690 und 691–726,
Scan im Internet Archive (https://archive.org/details/band-12). Sefaria hat für beide Traktate
keine Goldschmidt-Fassung; die Seiten wurden deshalb vom Scan abgeschrieben (goldschmidt-band12/*.txt).

Abschrift-Format je Druckseite:
  === <PDF-Seite>        Seitenanfang
  # <n>                  neuer Abschnitt (Kapitel); die folgende Zeile ist Mischna 1
  @<n> Text              neue Mischna
  Text                   Fortsetzung (Trennstrich am Seitenende wird zusammengezogen)
  {n}                    Fußnotenzeichen
  <i>…</i>               Schriftzitat (kursiv, nicht in Kapitälchen)
  ---                    danach die Fußnoten der Seite: "n. Text"; "+ Text" setzt die letzte Note fort
Groß- und Kleinbuchstaben geben den Kapitälchensatz wieder: Kleinbuchstaben werden wie in Sefarias
Goldschmidt-Ausgabe zu <small>GROSSBUCHSTABEN</small>.

Aufruf: python3 build-goldschmidt-ohalot-negaim.py   (schreibt bundled/own/… und bundled/manifest.json)
"""
import hashlib, pathlib
import re, sys, json
MISSING_OK = set()  # (Kapitel, Nummer): im Druck fehlende Fußnote; je Traktat unten gesetzt
def parse(path):
    pages = re.split(r'^=== (\d+)\s*$', open(path, encoding='utf-8').read(), flags=re.M)[1:]
    chapters = []  # list of list of mishna texts
    notes = []     # stream of (num, text)
    errs = []
    def join(a, b):
        if a.endswith('-') and not a.endswith(' -'): return a[:-1] + b
        return a + ' ' + b if a else b
    for i in range(0, len(pages), 2):
        pg, body = pages[i], pages[i+1]
        main, _, nts = body.partition('\n---\n')
        for line in main.strip('\n').split('\n'):
            line = line.strip()
            if not line: continue
            m = re.match(r'^# (\d+)$', line)
            if m:
                if int(m.group(1)) != len(chapters) + 1: errs.append(f'p{pg}: Kapitel {m.group(1)} statt {len(chapters)+1}')
                chapters.append([]); first = True; continue
            m = re.match(r'^@(\d+) (.*)$', line)
            if m:
                if int(m.group(1)) != len(chapters[-1]) + 1: errs.append(f'p{pg}: Mischna {len(chapters)}:{m.group(1)} statt {len(chapters[-1])+1}')
                chapters[-1].append(m.group(2)); continue
            if chapters and (not chapters[-1] or first):
                if not chapters[-1]: chapters[-1].append(line); first = False; continue
            chapters[-1][-1] = join(chapters[-1][-1], line)
        for line in nts.strip('\n').split('\n'):
            line = line.strip()
            if not line: continue
            if line.startswith('+ '):
                n, t = notes[-1]; notes[-1] = (n, join(t, line[2:])); continue
            m = re.match(r'^(\d+)\.\s*(.*)$', line)
            if not m: errs.append(f'p{pg}: Fußnotenzeile? {line[:40]}'); continue
            notes.append((m.group(1), m.group(2)))
    # Fußnoten den Kapiteln zuordnen: Zählung beginnt mit jedem Kapitel neu
    byc, c, prev = [], -1, 10**9
    for k, t in notes:
        n = int(k)
        if k.startswith('0'): byc[c][k] = t.strip(); continue  # nachgetragene Note (05 zwischen 5 und 6)
        if n <= prev and n == 1: c += 1; byc.append({})
        elif n != prev + 1 and not all((str(c+1), str(x)) in MISSING_OK for x in range(prev+1, n)): errs.append(f'Fußnote {n} nach {prev} (Kap.-Index {c+1})')
        byc[c][k] = t.strip(); prev = n
    return chapters, byc, errs
def html(text, notes, first, errs, where):
    out, small, i = [], False, 0
    def close():
        nonlocal small
        if small: out.append('</small>'); small = False
    if first:
        m = re.match(r'^([A-ZÄÖÜ])([A-ZÄÖÜ]+)', text)
        if m: out.append(f'<b>{m.group(1)}</b>{m.group(2)}'); i = m.end()
    while i < len(text):
        ch = text[i]
        mi = re.match(r'<i>(.*?)</i>', text[i:])
        if mi:  # Schriftzitat kursiv, nicht in Kapitälchen; Fußnotenzeichen darin unterbrechen die Kursive
            close()
            for k, part in enumerate(re.split(r'(\{\d+\})', mi.group(1))):
                if k % 2: out.append(html(part, notes, False, errs, where))
                elif part: out.append(f'<i>{part}</i>')
            i += mi.end(); continue
        m = re.match(r'\{(\d+)\}', text[i:])
        if m:
            close(); n = m.group(1)
            if n not in notes:
                if (where.split(':')[0], n) not in MISSING_OK: errs.append(f'{where}: Fußnote {n} fehlt')
                out.append(f'<sup class="footnote-marker">{n}</sup>'); i += m.end(); continue
            out.append(f'<sup class="footnote-marker">{n}</sup><i class="footnote">{notes.get(n, "")}</i>'); i += m.end(); continue
        if ch.islower():
            if not small: out.append('<small>'); small = True
            out.append(ch.upper()); i += 1; continue
        if ch.isupper() or ch.isdigit(): close(); out.append(ch); i += 1; continue
        out.append(ch); i += 1
    close()
    s = ''.join(out)
    # Leer- und Satzzeichen am Rand einer <small>-Spanne nach außen ziehen
    s = re.sub(r'<small>(\s+)', r'\1<small>', s); s = re.sub(r'(\s+)</small>', r'</small>\1', s)
    return s.replace('<small></small>', '')

HEB = re.compile(r'([֐-׿][֐-׿\s"\'׳״]*[֐-׿]|[֐-׿])')
def rtl(t): return HEB.sub(lambda m: f'<span dir="rtl">{m.group(1)}</span>', t)

P = pathlib.Path(__file__).resolve().parent
ROOT = P.parent.parent
VT = 'Talmud Bavli. German. Lazarus Goldschmidt. 1929 [de]'
WORKS = [
    ('Mishnah Oholot', 'ahiluth.txt', [8, 7, 7, 3, 7, 7, 6, 6, 16, 7, 9, 8, 6, 7, 10, 5, 5, 10], set(), 'S. 653–690 (Traktat Ahiluth)'),
    ('Mishnah Negaim', 'negaim.txt', [6, 5, 8, 11, 5, 8, 5, 10, 3, 10, 12, 7, 12, 13], {('11', '12')}, 'S. 691–726 (Traktat Negaim)'),
]

def main():
    global MISSING_OK
    manifest_path = ROOT / 'bundled/manifest.json'
    manifest = json.loads(manifest_path.read_text())
    report = []
    for title, fn, expect, missing, pages in WORKS:
        MISSING_OK = missing
        chs, notes, errs = parse(P / 'goldschmidt-band12' / fn)
        if [len(c) for c in chs] != expect: errs.append(f'Abschnittszahlen {[len(c) for c in chs]} statt {expect}')
        notes = [{k: rtl(v) for k, v in n.items()} for n in notes]
        text = [[html(t, notes[ci], mi == 0, errs, f'{ci+1}:{mi+1}') for mi, t in enumerate(ch)] for ci, ch in enumerate(chs)]
        if errs: raise SystemExit(title + ':\n' + '\n'.join(errs))
        he = next(x for x in manifest['items'] if x['title'] == title and '/he/' in x['rel'])
        doc = dict(heTitle=he['heTitle'], versionSource='https://archive.org/details/band-12',
                   versionNotes=f'Aus dem Druck abgeschrieben: L. Goldschmidt, Der Babylonische Talmud, Bd. XII, Berlin 1936, {pages}. '
                                'Sefaria hat für diesen Traktat keine Goldschmidt-Fassung. Haupttext in Kapitälchen wie in Sefarias Goldschmidt-Ausgabe, Fußnoten vollständig.',
                   license='Public Domain', title=title, versionTitle=VT, language='de', sectionNames=['Chapter', 'Mishnah'], text=text)
        rel = f'own/{title}/de/{VT}.json'
        dest = ROOT / 'bundled' / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        raw = json.dumps(doc, ensure_ascii=False, separators=(',', ':')).encode()
        dest.write_bytes(raw)
        manifest['items'] = [x for x in manifest['items'] if x['rel'] != rel]
        manifest['items'].append(dict(rel=rel, title=title, heTitle=doc['heTitle'], language='English', kind='de', versionTitle=VT,
                                      categories=he['categories'], bytes=len(raw), hash=hashlib.sha1(raw).hexdigest()))
        report.append(dict(title=title, versionTitle=VT, source='https://archive.org/details/band-12',
                           print=f'Der Babylonische Talmud, Bd. XII, Berlin 1936, {pages.split(" (")[0]}',
                           transcription=f'tools/mishnah-german/goldschmidt-band12/{fn}', license=doc['license'], retrieved='2026-12-10',
                           textSha256=hashlib.sha256(json.dumps(text, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest(),
                           units=sum(bool(t.strip()) for c in text for t in c)))
        print(title, [len(c) for c in text], sum(len(n) for n in notes), 'Fußnoten')
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1))
    (P / 'goldschmidt-band12-import.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')

if __name__ == '__main__':
    main()
