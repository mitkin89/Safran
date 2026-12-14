"""Align selected Sefaria passages and Safran's nonbiblical ETCBC scrolls.
Run with CACHE_DIR [--xlsx FILE], then node build.cjs.
"""
import argparse
from collections import Counter, defaultdict
from functools import partial
from html import unescape
import json
from pathlib import Path
import re

from build_midrashim import HERE, h, references
from align_maagarim import unique_windows

shared = h.shared
APP = HERE.parents[1]
EDITION = 'Qumran-Rollen, nichtbiblisch (ETCBC DSS)'
SCROLLS = (4000, 7000, 8000, 9000, 10000, 11000, 39169, 39394, 39504, 39602, 48000, 86000)
SEFARIA = {'Halakhot Gedolot': (510001, 510003), 'Pesach Haggadah': tuple(range(572001, 572007)),
           "Megillat Ta'anit": (535000,)}
MONTHS = 'Nisan Iyar Sivan Tammuz Av Elul Tishrei Cheshvan Kislev Tevet Shevat Adar'.split()
MAGID = {
    'Four Questions': 572001, 'We Were Slaves in Egypt': 572001, 'Story of the Five Rabbis': 572001,
    'The Four Sons': 572001, "Yechol Me'rosh Chodesh": 572001,
    'In the Beginning Our Fathers Were Idol Worshipers': 572002, 'First Fruits Declaration': 572002,
    'Dayenu': 572004, "Rabban Gamliel's Three Things": 572005, 'Second Cup of Wine': 572006,
}


def section(title, path):
    if title == 'Halakhot Gedolot':
        return 510001 if path[1] == 1 else 510003 if path[1] >= 2 else None
    if title == 'Pesach Haggadah':
        if path[0] != 'Magid':
            return None
        if path[1] == 'The Ten Plagues':
            return 572002 if path[2] < 17 else 572003
        return MAGID.get(path[1])
    return MONTHS.index(path[0]) + 1


def signature(witness):
    if witness.startswith('Cambridge, University Library, T-S Collection, '):
        return 'CD'
    match = re.match(r'Qumran, ([0-9]+Q), ([a-zA-Z0-9-]+)', witness)
    if not match:
        return None
    sig = ''.join(match.groups())
    return {'1Q28': '1QS', '1Q28a': '1QSa', '1Q28b': '1QSb', '1QH': '1QHa',
            '1Q33': '1QM', '11QT': '11Q19'}.get(sig, sig)


def siglum(title, text):
    if title.startswith('Qumran, further'):
        m = re.match(r'<b>([^ <:]+)', text)
        return m[1] if m else None
    if title.startswith('Qumran '):
        return title.split()[1]
    return title.split('(')[-1].rstrip(')').replace('–', '-')


def scroll_text(text):
    return unescape(re.sub('<[^>]+>', '', re.sub('^<b>.*?</b>', '', text)))


def scroll_words(text):
    return [s for s in re.split(r'[\s־]+', scroll_text(text)) if re.search('[א-ת]', s)]


def excluded(text):
    # Reconstructed or partial forms may be visible, but cannot establish
    # a lexical reading. A line may begin inside an open restoration.
    line = scroll_text(text)
    inside = ']' in line.split('[', 1)[0]
    skip = set()
    index = 0
    for part in re.split(r'[\s־]+', line):
        if re.search('[א-ת]', part):
            if inside or not re.fullmatch('[א-ת]+', part):
                skip.add(index)
            index += 1
        for sign in re.findall(r'[\[\]]', part):
            inside = sign == '['
    return skip


def scroll_matches(local, rows):
    # Fragment numbers can appear in different orders in the editions.
    # Require a unique four-word sequence in the very same manuscript.
    left = unique_windows([t[3] for t in local], 4)
    right = unique_windows([shared.key(r[3][0][0]) for r in rows], 4)
    targets, sources = defaultdict(set), defaultdict(set)
    for phrase, i in left.items():
        j = right.get(phrase, -1)
        if i < 0 or j < 0:
            continue
        paths = [json.loads(t[0]) for t in local[i:i+4]]
        if any(a[0] != b[0] or b[1] - a[1] > 1 for a, b in zip(paths, paths[1:])):
            continue
        for n in range(4):
            targets[i+n].add(j+n)
            sources[j+n].add(i+n)
    return [(i, j) for i, js in targets.items() if len(js) == 1 for j in js if len(sources[j]) == 1]


def match(local, rows, *, sections, positions, scroll):
    groups = defaultdict(list)
    for i, t in enumerate(local):
        group = sections[t[0]]
        if group is not None and (scroll or t[3]):
            groups[group].append(i)
    result = {}
    for group, indices in groups.items():
        src = positions.get(group)
        if not src:
            continue
        a = [local[i] for i in indices]
        b = [rows[j] for j in src]
        hits = scroll_matches(a, b) if scroll else h.contextual_matches(a, b, 4)
        result.update((indices[i], src[j]) for i, j in hits)
    return result


def build(doc, groups, scroll, export):
    title = doc['title']
    sections = {}
    labels = {}
    for path, text in shared.units(doc['text']):
        if scroll:
            key = siglum(title, text)
            if key not in groups:
                continue
            label = re.match(r'<b>(.*?)</b>', text)
            labels[':'.join(str(i+1) for i in path)] = label[1] if label else ''
        else:
            if title == 'Halakhot Gedolot' and path[0] != 'Introduction':
                continue
            key = section(title, path)
        sections[shared.compact(path)] = key
    rows, sources, positions = [], [], defaultdict(list)
    for group in dict.fromkeys(sections.values()):
        for work, row, witness in groups.get(group, ()):
            positions[group].append(len(rows))
            rows.append(row)
            sources.append((work, witness))
    if not rows:
        return
    if export:
        export.begin_work(title, labels, {(k, r[0]): w for r, (k, w) in zip(rows, sources)})
    book, counts = shared.build_edition(
        doc, None, rows, export, row_sources=sources,
        select=lambda path, text: shared.compact(path) in sections,
        tokenize=scroll_words if scroll else shared.words,
        comparison_key=shared.key if scroll else h.comparison_key,
        exclude=excluded if scroll else references, classifier=h.classify,
        matcher=partial(match, sections=sections, positions=positions, scroll=scroll))
    if scroll:
        book['scroll'] = True
    if export:
        export.summarize(title, counts)
    return book, counts


def generate(cache, app, export):
    groups = defaultdict(list)
    for work in SCROLLS:
        rows, witnesses = h.academy(cache, work)
        for row in rows:
            witness = witnesses[row[0]]
            sig = signature(witness)
            if sig:
                groups[sig].append((work, row, witness))
    for title, works in SEFARIA.items():
        doc = json.loads((cache / (title + '.json')).read_text(encoding='utf-8'))
        if doc['title'] != title or doc['language'] != 'he' or doc['versionTitle'] != 'merged':
            raise ValueError(title)
        parts = defaultdict(list)
        for work in works:
            rows, witnesses = h.academy(cache, work)
            for row in rows:
                group = int(row[0][3:6]) if work == 535000 else work
                parts[group].append((work, row, witnesses[row[0]]))
        yield 'supplement', build(doc, parts, False, export)
    paths = sorted((app / 'bundled' / 'own').glob('*/he/' + EDITION + '.json'))
    if not paths:
        raise ValueError('Missing bundled nonbiblical scrolls')
    for path in paths:
        title = path.parents[1].name
        # 4Q269 and the cave 2 fragments have no secure anchors in this edition.
        if title in ('Damascus Document (4Q269)', 'Qumran, further non-biblical scrolls, Cave 2'):
            continue
        if not title.startswith('Qumran, further') and siglum(title, '') not in groups:
            continue
        doc = json.loads(path.read_text(encoding='utf-8'))
        if doc['title'] != title or doc['versionTitle'] != EDITION:
            raise ValueError(title)
        result = build(doc, groups, True, export)
        if result:
            yield 'qumran', result


NOTES = [
    'Maʾagarim · Pessach-Haggada, Halachot Gedolot, Megillat Taʾanit und Schriftrollen · Automatischer Wortvergleich',
    'Sefaria (Hebrew, merged) · Halachot Gedolot nur Einleitung, Haggada mit Teilbelegen, Megillat Taʾanit mit langem Kommentar.',
    'Schriftrollen · Safran (ETCBC DSS). Fragment und Zeile zählen ab 1. Die letzte Spalte enthält die ursprüngliche Zeilenangabe.',
    'ETCBC · Zusammenhängende Wortteile zählen als ein Wort. Nur eindeutige Vierwortfolgen derselben Handschrift liefern Belege.',
    'Wortbeleg · Konsonanten stimmen im Kontext überein. Schreibvarianten und aufgelöste Abkürzungen sind eigene Vorschläge.',
    'Sprachhinweis und Zitat · Keine Grundform. Offen · Kein sicherer Beleg, Textlücke oder fehlende Parallelstelle.',
    'Die Übersicht zählt nur die verglichenen Abschnitte. Das Blatt Quellen dokumentiert auch die zurückgestellten Kandidaten.',
]
# Maʾagarim records without a secure, independent parallel edition in the reader.
DEFERRED = {
    510002: 'Halachot Gedolot · Zusatz mit Parallelen zum Gebotsverzeichnis',
    729000: 'Inschrift von Rechov', 529000: 'Soferim · andere Fassung',
    604000: 'Semachot de-Rabbi Chijja', 836000: 'Soferim · Anhang',
    572007: 'Korech · abweichende Kurzform ohne sichere Wortfolge',
    535001: 'Megillat Taʾanit · kurzer Kommentar', 641000: 'Pirke de-Rabbi Elieser · Variante 39–41',
    642000: 'Pirke de-Rabbi Elieser · Zusatzkapitel', 798000: 'Midrasch Mischle · Zusätze',
    15000: 'Baraita zum Bau des Mischkan', 22000: 'Baraita der 32 Regeln',
    341000: 'Baraita des Schmuel V · erster Teil', 601000: 'Baraita der 32 Regeln · Kommentar',
    646000: 'Baraita der Sternbilder', 686000: 'Massechet Hechalot',
    888000: 'Alphabet des Ben Sira', 888001: 'Erzählungen über Ben Sira A',
    888002: 'Erzählungen über Ben Sira B', 888003: 'Erzählungen über Ben Sira · Zusatzfragen',
    892000: 'Baraita des Schmuel I–IV',
}


class Spreadsheet(shared.Spreadsheet):
    def __init__(self, path):
        super().__init__(path, section='Werk / Ausgabe', statuses=shared.STATUSES[:-1], notes=NOTES)
        self.overview.set_column(0, 0, 54)
        self.sources = defaultdict(Counter)

    def begin_work(self, title, labels, witnesses):
        self.labels, self.witnesses, self.title = labels, witnesses, title
        short = title.replace('Qumran, further non-biblical scrolls, Cave ', 'Qumran · Höhle ')
        short = short.replace('Songs of the Sabbath Sacrifice', 'Sabbatopferlieder')
        self.begin(short)
        self.sheet.set_column(0, 0, 58 if not labels else 19)
        self.sheet.set_column(13, 13, 65)
        self.sheet.write(0, 13, 'Textzeuge', self.header)
        if labels:
            self.sheet.write(0, 0, 'Fragment / Zeile', self.header)
            self.sheet.write(0, 2, 'ETCBC DSS', self.header)
            self.sheet.write(0, 14, 'Zeilenangabe', self.header)
            self.sheet.set_column(14, 14, 32)

    def word(self, ref, number, word, status, work, row):
        super().word(ref, number, word, status, work, row)
        if row:
            self.sheet.write(self.row, 13, self.witnesses[work, row[0]])
            self.sources[work][self.title] += 1
        if self.labels:
            self.sheet.write(self.row, 14, self.labels[ref])

    def finish(self, total):
        sheet = self.file.add_worksheet('Quellen')
        sheet.freeze_panes(1, 1)
        for i, width in enumerate([16, 23, 80, 20, 20]):
            sheet.set_column(i, i, width)
        sheet.write_row(0, 0, ['Werknummer', 'Stand', 'Safran-Ausgabe oder Kandidat', 'Zuordnungen', 'Quelle'], self.header)
        for i, work in enumerate(sorted(set(self.sources) | DEFERRED.keys()), 1):
            hits = self.sources[work]
            title = '\n'.join(hits) if hits else DEFERRED[work]
            sheet.write_row(i, 0, [work, 'Belege vorhanden' if hits else 'Zurückgestellt', title, hits.total()])
            sheet.set_row(i, 17 * max(1, len(hits)))
            sheet.write_url(i, 4, shared.BASE + str(work), string='Maʾagarim')
        sheet.autofilter(0, 0, i, 4)
        super().finish(total)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    parser.add_argument('--app', type=Path, default=APP)
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    files = {t: args.cache / (t + '.json') for t in SEFARIA}
    shared.fetch_missing({k: p for k, p in files.items() if not p.exists()})
    export = Spreadsheet(args.xlsx) if args.xlsx else None
    total = Counter()
    for corpus, (book, counts) in generate(args.cache, args.app, export):
        title = book['title']
        output = args.app / (corpus + '-maagarim')
        output.mkdir(parents=True, exist_ok=True)
        registry = corpus.upper() + '_BOOKS'
        slug = re.sub('[^a-z0-9]+', '-', title.lower()).strip('-')
        target = output / (slug + '.js')
        target.write_text(f'window.{registry} ??= {{}};\nwindow.{registry}[' + shared.compact(title)
                          + '] = ' + shared.compact(book) + ';\n', encoding='utf-8')
        total.update(counts)
        print(title, counts.total(), dict(counts), flush=True)
    if export:
        export.finish(total)
    print('Total', total.total(), dict(total))


if __name__ == '__main__':
    main()
