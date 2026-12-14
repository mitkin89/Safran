"""Align Sefaria's 37 Bavli tractates by Vilna daf. Run with CACHE_DIR [--xlsx FILE], then node build.cjs."""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from contextlib import nullcontext
from functools import partial
import gzip
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory

from build_midrashim import HERE, h, references

shared = h.shared
TRACTATES = {
    80001: 'Berakhot', 80012: 'Shabbat', 80013: 'Eruvin', 80014: 'Pesachim', 80016: 'Yoma',
    80017: 'Sukkah', 80018: 'Beitzah', 80019: 'Rosh Hashanah', 80020: 'Taanit', 80021: 'Megillah',
    80022: 'Moed Katan', 80023: 'Chagigah', 80024: 'Yevamot', 80025: 'Ketubot', 80026: 'Nedarim',
    80027: 'Nazir', 80028: 'Sotah', 80029: 'Gittin', 80030: 'Kiddushin', 80031: 'Bava Kamma',
    80032: 'Bava Metzia', 80033: 'Bava Batra', 80034: 'Sanhedrin', 80035: 'Makkot', 80036: 'Shevuot',
    80038: 'Avodah Zarah', 80040: 'Horayot', 80041: 'Zevachim', 80042: 'Menachot', 80043: 'Chullin',
    80044: 'Bekhorot', 80045: 'Arakhin', 80046: 'Temurah', 80047: 'Keritot', 80048: 'Meilah',
    80049: 'Tamid', 80058: 'Niddah',
}
NOTES = [
    'Babylonischer Talmud · 37 Traktate · Automatischer Wortvergleich zwischen Sefaria (Hebrew, merged) und Maʾagarim',
    'Stelle · Blattseite und Segment in Sefaria, z. B. 2a:1. Die Wortnummer beginnt in jedem Segment bei 1.',
    'Wortbeleg · Gleiche Konsonanten im Kontext der Blattseite. Schreibvarianten und Abkürzungen sind eigene Vorschläge.',
    'Sprachhinweis · Maʾagarim markiert u. a. aramäischen Text ohne Grundform. Ein Zitat hat ebenfalls keine Lemmabestimmung.',
    'Offen · Keine eindeutige Entsprechung. Der Mischna-Text ist in den Textzeugen häufig nur in Auszügen enthalten.',
    'Die Spalte Textzeuge nennt die jeweilige Überlieferung. Der Link öffnet die konkrete Wortstelle bei Maʾagarim.',
    'Mehrere Analysen und Belegnummern stehen zeilenweise in der Reihenfolge der Quelle. Tamid beginnt auf Blatt 25b.',
]
VALUES = dict(zip('אבגדהוזחטיכלמנסעפצקרשת', [*range(1, 10), *range(10, 100, 10), 100, 200, 300, 400]))
VALUES.update({'ך': 20, 'ם': 40, 'ן': 50, 'ף': 80, 'ץ': 90})


def daf_index(text):
    m = re.search(r"דף ([א-ת]+), עמ' ([אב])", text)
    if not m:
        return None
    return 2 * (sum(VALUES[c] for c in m[1]) - 1) + (m[2] == 'ב')


def daf_label(index):
    return str(index // 2 + 1) + 'ab'[index % 2]


def source(cache, work):
    # A daf can change in the middle of a paragraph. The word position in
    # its URL must still include the non-lexical publication marker.
    current = None
    rows, witnesses, pages = [], {}, defaultdict(list)

    def marker(mm, text):
        nonlocal current
        if mm[12] == ' ':
            current = daf_index(text)

    for witness, row in shared.academy_rows(cache, work, on_marker=marker):
        mm = row[0]
        if not witness or not re.fullmatch(r'\d{12}[ ‚]\d{2}', mm):
            raise ValueError(f'Unexpected witness or address at {work}/{mm}')
        if mm[12] != ' ' or current is None:
            continue
        if witnesses.setdefault(mm, witness) != witness:
            raise ValueError(f'Conflicting witnesses at {work}/{mm}')
        pages[current].append(len(rows))
        rows.append(row)
    return rows, witnesses, pages


def match_pages(local, rows, *, pages):
    left = defaultdict(list)
    for i, t in enumerate(local):
        if t[3] and t[3] not in ("מתני'", "גמ'"):
            left[t[2]].append(i)
    result = {}
    for page, indices in left.items():
        positions = pages.get(page)
        if not positions:
            continue
        a = [local[i] for i in indices]
        b = [rows[j] for j in positions]
        result.update((indices[i], positions[j]) for i, j in h.contextual_matches(a, b, 4))
    return result


class Tab:
    """Spool one sheet at a time so parallel alignment does not buffer the whole Talmud."""
    def __init__(self, stream):
        self.stream = stream

    def word(self, ref, number, word, status, work, row):
        page, segment = ref.split(':')
        label = f'{daf_label(int(page)-1)}:{segment}'
        self.stream.write(shared.compact([label, number, word, status, work, row]) + '\n')


def build(cache, output, sheets, work):
    title = TRACTATES[work]
    doc = json.loads((cache / (title + '.json')).read_text(encoding='utf-8'))
    if (doc['title'] != title or doc['language'] != 'he' or doc['versionTitle'] != 'merged'
            or doc['sectionNames'][0] != 'Daf' or 'Bavli' not in doc['categories']):
        raise ValueError(f'Unexpected edition for {title}')
    rows, witnesses, pages = source(cache, work)
    missing = {p for p, segments in enumerate(doc['text']) if segments} - pages.keys()
    if missing:
        print(title, 'no source words:', [daf_label(p) for p in sorted(missing)], flush=True)
    stream = gzip.open(sheets / f'{work}.gz', 'wt', encoding='utf-8', compresslevel=1) if sheets else nullcontext()
    with stream as f:
        book, counts = shared.build_edition(
            doc, work, rows, Tab(f) if f else None, witnesses=witnesses, comparison_key=h.comparison_key,
            matcher=partial(match_pages, pages=pages), classifier=h.classify, exclude=references)
    target = output / (title.lower().replace(' ', '-') + '.js')
    target.write_text('window.BAVLI_BOOKS ??= {};\nwindow.BAVLI_BOOKS[' + shared.compact(title)
                      + '] = ' + shared.compact(book) + ';\n', encoding='utf-8')
    print(title, counts.total(), dict(counts), flush=True)
    return counts, witnesses


def workbook(path, sheets, results):
    export = h.Spreadsheet(path, notes=NOTES)
    total = Counter()
    for work, (counts, witnesses) in zip(TRACTATES, results, strict=True):
        title = TRACTATES[work]
        export.begin_section(title, witnesses)
        export.sheet.set_column(0, 0, 19)
        with gzip.open(sheets / f'{work}.gz', 'rt', encoding='utf-8') as f:
            for line in f:
                export.word(*json.loads(line))
        export.summarize(title, counts)
        total.update(counts)
        print('Sheet', title, flush=True)
    export.finish(total)
    print('Total', total.total(), dict(total))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    parser.add_argument('--output', type=Path, default=HERE.parents[1] / 'bavli-maagarim')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    args.output.mkdir(parents=True, exist_ok=True)
    files = {title: args.cache / (title + '.json') for title in TRACTATES.values()}
    shared.fetch_missing({k: p for k, p in files.items() if not p.exists()})
    with TemporaryDirectory() as tmp, ProcessPoolExecutor(2) as pool:
        sheets = Path(tmp) if args.xlsx else None
        results = pool.map(partial(build, args.cache, args.output, sheets), TRACTATES)
        if args.xlsx:
            workbook(args.xlsx, sheets, results)
        else:
            print('Total', sum((counts for counts, _ in results), Counter()))


if __name__ == '__main__':
    main()
