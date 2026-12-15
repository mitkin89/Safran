"""Align Sefaria's Jerusalem Talmud to the Leiden witness of Ma'agarim.

python build_jerusalem.py CACHE_DIR [--xlsx FILE]
Requires Python 3.10+, lxml and (for Excel export) XlsxWriter.
"""
import argparse
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys
import time
from urllib.request import urlopen

from lxml import html

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'midrash-rabbah'))
from build_maagarim import (TOKEN, align, compact, expanded_form, fingerprint, key,
                            nearby_matches, passage_matches, spelling_matches, units, words)

CATALOG = 'https://raw.githubusercontent.com/Sefaria/Sefaria-Export/master/books.json'
BASE = 'https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?mishibbur='
LEIDEN = 'Leiden, Bibliotheek der Rijksuniversiteit, Scaliger, 3'
PREFIX = 'Jerusalem Talmud '
TRACTATES = dict(enumerate((
    'Berakhot|Peah|Demai|Kilayim|Sheviit|Terumot|Maasrot|Maaser Sheni|Challah|Orlah|Bikkurim|'
    'Shabbat|Eruvin|Pesachim|Shekalim|Yoma|Sukkah|Beitzah|Rosh Hashanah|Taanit|Megillah|Moed Katan|'
    'Chagigah|Yevamot|Ketubot|Nedarim|Nazir|Sotah|Gittin|Kiddushin|Bava Kamma|Bava Metzia|Bava Batra|'
    'Sanhedrin|Makkot|Shevuot'
).split('|'), 90001))
TRACTATES.update({90038: 'Avodah Zarah', 90040: 'Horayot', 90058: 'Niddah'})


def download(url):
    for attempt in range(4):
        try:
            with urlopen(url, timeout=40) as response:
                return response.read()
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)


def fetch_texts(cache):
    missing = {PREFIX + name: cache / f'merged-{name}.json' for name in TRACTATES.values()
               if not (cache / f'merged-{name}.json').exists()}
    fetch_missing(missing)


def fetch_missing(missing):
    if not missing:
        return
    for entry in json.loads(download(CATALOG))['books']:
        if entry['title'] in missing and entry['language'] == 'Hebrew' and entry['versionTitle'] == 'merged':
            doc = json.loads(download(entry['json_url']))
            missing.pop(entry['title']).write_text(compact(doc), encoding='utf-8')
    if missing:
        raise ValueError(f'Missing Sefaria works: {list(missing)}')


def read_page(cache, work, page):
    path = cache / f'{work}-{page}.gz'
    saved = path.exists()
    raw = gzip.decompress(path.read_bytes()) if saved else download(f'{BASE}{work}&page={page}')
    tree = html.fromstring(raw.decode('utf-8-sig'))
    essay, = tree.xpath(f'//div[@id="divFullEssay1" and @misyzira="{work}"]')
    total = int(tree.xpath('string(//*[@id="yziramaxpage1"]/@value)'))
    blocks = essay.xpath('.//div[@class="esBlock"]')
    if not blocks:
        raise ValueError(f'No paragraphs on {work}/{page}')
    if not saved:
        tmp = path.with_suffix('.tmp')
        tmp.write_bytes(gzip.compress(raw, compresslevel=2))
        tmp.replace(path)
    return total, blocks


def academy_rows(cache, work, required_witness=None, *, on_marker=None):
    # Alternate witnesses are interleaved paragraph by paragraph. Only compare
    # the requested witness, preserving source positions before filtering.
    seen = set()
    first = read_page(cache, work, 1)
    for page in range(1, first[0] + 1):
        total, blocks = first if page == 1 else read_page(cache, work, page)
        if total != first[0]:
            raise ValueError(f'Pagination changed in {work}')
        for block in blocks:
            witnesses = block.xpath('./div[@class="esBlockTitle"]//span[@mismsira]')
            witness = ' / '.join(w.text_content().strip() for w in witnesses)
            if required_witness and witness != required_witness:
                continue
            for para in block.xpath('.//div[@class="esBlockPar"]'):
                mm = para.get('mm15')
                for span in para.xpath('.//span[@mismila]'):
                    pos = int(span.get('mismila'))
                    if (mm, pos) in seen:
                        raise ValueError(f'Repeated occurrence: {work}, {mm}, {pos}')
                    seen.add((mm, pos))
                    items = [(span.get(f'zura{i}', ''), span.get(f'erec{i}', '').strip(),
                              span.get(f'kode{i}', '0')) for i in range(int(span.get('cnt')))]
                    if on_marker and span.get('kode0') == '0' and not span.get('zura0', '').strip():
                        for marker in span.iterfind('.//span[@class="mareMakomNosaf"]'):
                            on_marker(mm, marker.text_content())
                    forms = {key(a[0]) for a in items}
                    if len(forms) != 1 or not TOKEN.fullmatch(next(iter(forms))):
                        continue
                    roots = tuple(span.get(f'srs{i}', '') for i in range(len(items)))
                    ids = tuple(span.get(f'kodm{i}') for i in range(len(items)))
                    yield witness, (mm, pos, ids, items, roots)


def source_words(cache, work):
    rows = [row for _, row in academy_rows(cache, work, LEIDEN)]
    if not rows:
        raise ValueError(f'Leiden witness missing in {work}')
    return rows


def match(local, rows, *, compare_passages=False, anchor_size=6):
    # Keep quotations and Aramaic passages as context even without lexical analysis.
    source = [r[:4] for r in rows]
    surfaces = [key(items[0][0]) for _, _, _, items in source]
    keys = [expanded_form(form, row[3]) for form, row in zip(surfaces, source)]
    matches = align([t[3] for t in local], keys, anchor_size=anchor_size)
    matches.update(spelling_matches(local, source, keys, matches))
    matches.update((i, j) for i, j, _ in nearby_matches(local, source, keys, matches))
    if compare_passages:
        matches.update(passage_matches(local, source, keys, matches))
    ordered = [matches[i] for i in sorted(matches)]
    if any(a >= b for a, b in zip(ordered, ordered[1:])):
        raise ValueError('Non-monotone or reused Academy occurrence')
    return matches


EXACT = 'Wortbeleg'
VARIANT = 'Schreibvariante'
SHORT = 'Abkürzung'
ARAM = 'Sprachhinweis'
QUOTE = 'Zitat'
OPEN = 'Offen'
MISHNAH = 'Mischna-Vorspann'
STATUSES = [EXACT, VARIANT, SHORT, ARAM, QUOTE, OPEN, MISHNAH]
NOTES = {'ארמית, ערבית וכדומה': ARAM, 'ציטוט': QUOTE}


def classify(token, row):
    items = row[3]
    form = key(items[0][0])
    if len(items) == 1 and items[0][2] == '0' and form == token:
        return NOTES.get(items[0][1], OPEN)
    if any(not label or label == '?' or not code.isdigit() or int(code) <= 0 for _, label, code in items):
        return OPEN
    if form == token:
        return EXACT
    return SHORT if expanded_form(form, items) == token else VARIANT


def build(cache, work, name, export):
    doc = json.loads((cache / f'merged-{name}.json').read_text(encoding='utf-8'))
    title = PREFIX + name
    if doc['title'] != title or doc['language'] != 'he' or doc['versionTitle'] != 'merged':
        raise ValueError(f'Unexpected edition for {title}')
    return build_edition(doc, work, source_words(cache, work), export, separate_mishnah=True)


def build_edition(doc, work, rows, export, *, separate_mishnah=False, witnesses=None,
                  compare_passages=False, comparison_key=key, matcher=None, classifier=classify, exclude=None,
                  passage_works=None, select=None, tokenize=words, row_sources=None):
    title = doc['title']
    text_hash = hashlib.sha256(compact(doc['text']).encode()).hexdigest()
    book = dict(title=title, textHash=text_hash, units={}, passages=[], readings=[])
    target, local = [], []
    for path, text in units(doc['text']):
        if select and not select(path, text):
            continue
        forms = tokenize(text)
        if not forms:
            continue
        tokens = [key(w) for w in forms]
        address = compact(path)
        # Separate full prefixed Mishnah sections from the often identical
        # opening quotation of the discussion in the Leiden manuscript.
        heading = separate_mishnah and re.match(r'^\s*<strong><big>(משנה|הלכה):</big></strong>', text)
        # Niddah 4:2–7 uses a plain bold heading, sometimes after a page marker.
        if separate_mishnah and not heading:
            heading = re.match(r'^\s*(?:<i data-overlay="[^"]+"[^>]*></i>\s*)*<b>(משנה)</b>', text)
        preface = heading and heading[1] == 'משנה'
        start = 1 if heading else 0
        if not preface:
            book['units'][address] = [len(tokens), fingerprint(tokens), [], start]
        ref = ':'.join(str(p + 1) if isinstance(p, int) else p for p in path if p != '')
        excluded = exclude(text) if exclude else ()
        for n in range(start, len(tokens)):
            target.append((ref, n - start + 1, forms[n], None if preface else len(local)))
            if not preface:
                comparison = '' if n in excluded else comparison_key(forms[n])
                local.append((address, n, path[0], comparison, forms[n]))
    matches = matcher(local, rows) if matcher else match(local, rows, compare_passages=compare_passages)
    readings, passages, counts = {}, {}, Counter()
    for ref, number, word, i in target:
        row = rows[matches[i]] if i in matches else None
        source_work = passage_works[row[0]] if row and passage_works else work
        if row and row_sources:
            source_work, witness = row_sources[matches[i]]
        status = MISHNAH if i is None else OPEN
        if row:
            address, n, _, token, _ = local[i]
            status = classifier(token, row)
            if status != OPEN:
                mm, pos, ids, items, roots = row
                rule = {ARAM: 'language', QUOTE: 'quote', SHORT: 'abbreviation'}.get(status)
                variant = items[0][0] if status in (SHORT, VARIANT) else None
                reading = (key(word), tuple((label, code, root) for (_, label, code), root in zip(items, roots)),
                           variant, rule)
                r = readings.setdefault(reading, len(readings))
                if row_sources:
                    passage = (source_work, mm, witness)
                else:
                    passage = (source_work, mm) if witnesses is None else (source_work, mm, witnesses[mm])
                p = passages.setdefault(passage, len(passages))
                book['units'][address][2].append([n, r, p, pos, int(ids[0])])
        counts[status] += 1
        if export:
            export.word(ref, number, word, status, source_work, row if status != OPEN else None)
    book['passages'] = list(passages)
    book['readings'] = list(readings)
    if not counts[EXACT]:
        raise ValueError(f'No lexical matches for {title}')
    return book, counts


class Spreadsheet:
    def __init__(self, path, *, notes=None, section='Traktat', statuses=STATUSES):
        self.statuses = statuses
        import xlsxwriter
        self.file = xlsxwriter.Workbook(path, {'constant_memory': True, 'strings_to_formulas': False})
        self.header = self.file.add_format({'bold': True, 'bg_color': '#254852', 'font_color': 'white'})
        self.rtl = self.file.add_format({'reading_order': 2, 'align': 'right', 'text_wrap': True})
        self.overview = self.file.add_worksheet('Übersicht')
        self.overview.set_column(0, 0, 23)
        self.overview.set_column(1, 8, 19)
        notes = notes or [
            'Talmud Jeruschalmi · Sefaria (Hebrew, merged) und Maʾagarim · Automatischer Wortvergleich',
            'Textzeuge bei Maʾagarim · ' + LEIDEN + '. Die Stellen zählen Kapitel, Halacha und Segment nach Sefaria.',
            'Die Wortnummer zählt die hebräisch geschriebenen Wörter im Segment ab 1. Überschriften bleiben ungezählt.',
            'Wortbeleg · Übereinstimmende Konsonanten und Wortfolge. Schreibvariante und Abkürzung sind gesonderte Zuordnungsvorschläge.',
            'Sprachhinweis · Die Akademie markiert hier Aramäisch, Arabisch oder Ähnliches. Zitat und Sprachhinweis enthalten keine Lemmabestimmung.',
            'Offen · Kein eindeutiger Beleg. Die gesonderten Mischna-Vorspänne der Ausgabe sind vom Vergleich mit der Gemara ausgenommen.',
            'Mehrere Analysen und Belegnummern stehen zeilenweise in der Reihenfolge der Quelle. Der Link öffnet die konkrete Wortstelle.',
        ]
        for n, note in enumerate(notes):
            self.overview.merge_range(n, 0, n, 8, note, self.header if not n else None)
        self.start = len(notes) + 1
        self.overview.write_row(self.start, 0, [section, 'Wörter', *statuses], self.header)
        self.overview.freeze_panes(self.start + 1, 1)
        self.index = self.start

    def begin(self, name):
        self.sheet = self.file.add_worksheet(name)
        self.sheet.freeze_panes(1, 3)
        self.row = 0
        for n, width in enumerate([17, 12, 21, 21, 20, 42, 42, 18, 19, 20, 15, 15, 16]):
            self.sheet.set_column(n, n, width, self.rtl if n in (2, 4, 5, 6) else None)
        self.sheet.write_row(0, 0, ['Sefaria-Stelle', 'Wort Nr.', 'Sefaria', 'Status', 'Maʾagarim',
                                    'Eintrag / Bestimmung', 'Wurzeleintrag', 'Eintrags-ID', 'Beleg-ID',
                                    'Absatz (mm15)', 'Wort im Absatz', 'Werknummer', 'Maʾagarim-Link'], self.header)

    def word(self, ref, number, word, status, work, row):
        self.row += 1
        self.sheet.write_row(self.row, 0, [ref, number, word, status])
        if row is None:
            return
        mm, pos, ids, items, roots = row
        labels = '\n'.join(item[1] for item in items) if status not in (ARAM, QUOTE) else ''
        codes = '\n'.join(item[2] for item in items) if labels else ''
        self.sheet.write_row(self.row, 4, [items[0][0], labels, '\n'.join(roots), codes, '\n'.join(ids),
                                           mm, pos, work])
        url = f'{BASE}{work}&mm15={mm.replace(" ", "%20")}&mismilla={pos}'
        self.sheet.write_formula(self.row, 12, f'=HYPERLINK("{url}","Beleg")', None, 'Beleg')

    def summarize(self, name, counts):
        self.index += 1
        self.overview.write_row(self.index, 0, [name, counts.total(), *(counts[s] for s in self.statuses)])
        self.sheet.autofilter(0, 0, self.row, self.sheet.dim_colmax)

    def finish(self, total):
        self.overview.write_row(self.index + 1, 0, ['Gesamt', total.total(), *(total[s] for s in self.statuses)],
                                self.header)
        self.file.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    parser.add_argument('--output', type=Path, default=HERE.parents[1] / 'yerushalmi-maagarim')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    fetch_texts(args.cache)
    args.output.mkdir(parents=True, exist_ok=True)
    export = Spreadsheet(args.xlsx) if args.xlsx else None
    total = Counter()
    for work, name in TRACTATES.items():
        if export:
            export.begin(name)
        book, counts = build(args.cache, work, name, export)
        if export:
            export.summarize(name, counts)
        slug = name.lower().replace(' ', '-')
        target = args.output / (slug + '.js')
        target.write_text('window.YERUSHALMI_BOOKS ??= {};\nwindow.YERUSHALMI_BOOKS['
                          + compact(book['title']) + '] = ' + compact(book) + ';\n', encoding='utf-8')
        total.update(counts)
        print(name, counts.total(), dict(counts), flush=True)
    if export:
        export.finish(total)
    print('Total', total.total(), dict(total))


if __name__ == '__main__':
    main()
