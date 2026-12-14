"""Align Vienna TEI words with the Academy's Tosefta. See README for inputs and formats."""

import argparse
from bisect import bisect_left
from collections import Counter, defaultdict
from dataclasses import dataclass
import gzip
import hashlib
import json
from pathlib import Path
import re
import unicodedata
from lxml import html

from build_vienna import parse, ROOT, HERE, VERSION, COMMIT

BASE = 'https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?mishibbur=28000'
VIENNA = 'Wien, Oesterreichische Nationalbibliothek, 46'
# Tractate selector mm_1_2 in Ma'agarim's work 28000, in the Academy's order.
NAMES = (
    'Berakhot|Peah|Demai|Terumot|Sheviit|Kilayim|Maasrot|Maaser Sheni|Challah|Orlah|Bikkurim|'
    'Shabbat|Eruvin|Pesachim|Shekalim|Yoma|Sukkah|Beitzah|Rosh Hashanah|Taanit|Megillah|Moed Katan|Chagigah|'
    'Yevamot|Ketubot|Nedarim|Nazir|Sotah|Gittin|Kiddushin|Bava Kamma|Bava Metzia|Bava Batra|'
    'Sanhedrin|Makkot|Shevuot|Eduyot|Avodah Zarah|Horayot|Zevachim|Chullin|Menachot|Bekhorot|Arakhin|'
    'Temurah|Meilah|Keritot|Kelim Kamma|Kelim Metzia|Kelim Batra|Oholot|Negaim|Parah|Niddah|Mikvaot|'
    'Tahorot|Makhshirin|Zavim|Yadayim|Tevul Yom|Oktsin'
).split('|')
OPEN, SUPPLIED, EDITORIAL = 0, -1, -2
FIELDS = ('erec', 'srs', 'kode', 'kods', 'rciv', 'yhd', 'hera', 'zura', 'kodm')


def compact(x):
    return json.dumps(x, ensure_ascii=False, separators=(',', ':'))


def word_key(word):
    # Keep mater lectionis, final forms and abbreviation marks. Never stem a word to align it.
    word = unicodedata.normalize('NFD', word).translate(str.maketrans({'׳': "'", '’': "'", '״': '"'}))
    return re.sub(r"""[^א-ת'"]""", '', word) if re.search('[א-ת]', word) else ''


@dataclass
class SourceWord:
    surface: str
    block: tuple
    position: int
    analyses: list


def sources(folder):
    books = defaultdict(list)
    witnesses = Counter()
    seen = set()
    page = 1
    while True:
        path = folder / f'{page}.html.gz'
        with gzip.open(path, 'rt', encoding='utf-8') as fp:
            tree = html.fromstring(fp.read())
        (essay,) = tree.xpath('//div[@id="divFullEssay1" and @misyzira="28000"]')
        blocks = essay.xpath('.//div[@class="esBlock"]')
        if not blocks:
            raise ValueError(f'No Tosefta passages on page {page}')
        for block in blocks:
            mm = block.get('mm15')
            tract = NAMES[int(mm[3:6]) - 1]
            (header,) = block.xpath('./div[@class="esBlockTitle"]')
            (witness,) = header.xpath('.//span[@mismsira]')
            name = witness.text_content().strip()
            address = header.text_content().split('|')[0].strip()
            spans = block.xpath('.//span[@mismila]')
            witnesses[name] += len(spans)
            if name != VIENNA:
                if books[tract] and books[tract][-1] is not None:
                    books[tract].append(None)
                continue
            for span in spans:
                mm = span.xpath('ancestor::div[@class="esBlockPar"][1]/@mm15')[0]
                pos = int(span.get('mismila'))
                word = span.get('zura0') or ''.join(span.xpath('./nobr//text()'))
                key = (mm, pos)
                if key in seen:
                    raise ValueError(f'Duplicate Academy occurrence {key}')
                seen.add(key)
                items = [
                    tuple(span.get(f + i, '') for f in FIELDS)
                    for i in map(str, range(int(span.get('cnt', '0'))))
                ]
                books[tract].append(SourceWord(word, (mm, address, page), pos, items))
        next_page = tree.xpath('//a[contains(@class,"next") and @href]/@href')
        pages = [int(x) for u in next_page for x in re.findall(r'mishibbur=28000&page=(\d+)', u)]
        if page + 1 not in pages:
            if set(next_page) != {'#'}:
                raise ValueError(f'Unexpected pagination on page {page}')
            break
        page += 1
    if set(books) != set(NAMES):
        raise ValueError('Incomplete tractate coverage in the Academy pages')
    return books, witnesses, page


def unique_windows(seq, size):
    found = {}
    for i in range(len(seq) - size + 1):
        key = tuple(seq[i : i + size])
        if all(key):
            found[key] = i if key not in found else -1
    return found


def anchors(a, b, size=6):
    local, source = unique_windows(a, size), unique_windows(b, size)
    pairs = sorted((i, source[k]) for k, i in local.items() if i >= 0 and source.get(k, -1) >= 0)
    # Longest monotone chain of unique shared phrases (the tractates can reorder passages).
    ends, last, prev = [], [], []
    for idx, (_, j) in enumerate(pairs):
        rank = bisect_left(ends, j)
        prev.append(last[rank - 1] if rank else -1)
        if rank == len(ends):
            ends.append(j)
            last.append(idx)
        else:
            ends[rank] = j
            last[rank] = idx
    chain = []
    idx = last[-1] if last else -1
    while idx >= 0:
        chain.append(pairs[idx])
        idx = prev[idx]
    matches = []
    for i, j in reversed(chain):
        if matches:
            x, y = matches[-1]
            if (i <= x or j <= y) and x - i != y - j:
                continue
        for offset in range(size):
            if not matches or i + offset > matches[-1][0]:
                matches.append((i + offset, j + offset))
    return matches


def lcs_lengths(a, b):
    rows = [[0] * (len(b) + 1)]
    for x in a:
        prior = rows[-1]
        row = [0]
        for j, y in enumerate(b):
            row.append(prior[j] + 1 if x and x == y else max(row[-1], prior[j + 1]))
        rows.append(row)
    return rows


def forced_pairs(a, b):
    """Emit a pair only if it occurs in every optimal order-preserving exact match."""
    prefix = lcs_lengths(a, b)
    suffix = lcs_lengths(a[::-1], b[::-1])
    length = prefix[-1][-1]
    by_rank = defaultdict(list)
    for i, x in enumerate(a):
        if not x:
            continue
        for j, y in enumerate(b):
            if x == y and prefix[i][j] + 1 + suffix[len(a) - i - 1][len(b) - j - 1] == length:
                by_rank[prefix[i][j]].append((i, j))
    return [pairs[0] for _, pairs in sorted(by_rank.items()) if len(pairs) == 1]


def align(a, b, *, anchor_size=6):
    chain = anchors(a, b, anchor_size)
    result = dict(chain)
    for (i, j), (x, y) in zip([(-1, -1)] + chain, chain + [(len(a), len(b))]):
        na, nb = x - i - 1, y - j - 1
        if not na or not nb:
            continue
        if max(na, nb) > 100 or max(na, nb) > 4 * min(na, nb) + 12:
            continue
        if '' in b[j + 1 : y]:
            continue
        pairs = forced_pairs(a[i + 1 : x], b[j + 1 : y])
        for u, v in pairs:
            # Isolated short function words amid replacements do not establish an occurrence.
            adjacent = (u - 1, v - 1) in pairs or (u + 1, v + 1) in pairs
            boundary = (i >= 0 and u == v == 0) or (x < len(a) and u == na - 1 and v == nb - 1)
            if adjacent or boundary:
                result[i + 1 + u] = j + 1 + v
    ordered = sorted(result.items())
    assert all(a[i] and a[i] == b[j] for i, j in ordered)
    assert all(p[1] < q[1] for p, q in zip(ordered, ordered[1:]))
    return result


def source_status(word, supplied):
    if supplied:
        return SUPPLIED
    if re.search(r'[⟦⟧⸂⸃⸢⸣\[\]…/{}A-Z0-9]', word):
        return EDITORIAL
    return OPEN


STATUS = {OPEN: 'Offen', SUPPLIED: 'Lückenergänzung', EDITORIAL: 'Editorisch markiert'}
MATCH = 'Zugeordnet'
HEAD = [
    'Safran-Stelle',
    'Wort Nr.',
    'Wiener Transkription',
    'Status',
    'Maʾagarim-Wortform',
    'Lexikoneintrag / Bestimmung',
    'Wurzeleintrag',
    'Maʾagarim-Stelle',
    'Absatz-ID (mm15)',
    'Wort im Absatz',
    'Beleg-ID (kodm)',
    'Eintrags-ID (kode)',
    'Wurzel-ID (kods)',
    'Komponente (rciv)',
    'yhd',
    'hera',
    'Form je Analyse (zura)',
    'TEI-Wort-ID',
    'TEI-Stelle',
    'Maʾagarim-Link',
]


def verify_text(words, refs, text):
    """Reconstruct Safran's angle brackets, including transitions between halakhot."""
    groups = defaultdict(list)
    for (_, _, word, _, supplied), ref in zip(words, refs, strict=True):
        groups[ref].append((word, supplied))
    for ci, chapter in enumerate(text, 1):
        for hi, line in enumerate(chapter, 1):
            parts = []
            run = False
            for word, supplied in groups.pop(f'{ci}:{hi}', []):
                if supplied and not run:
                    word = '⟨' + word
                if run and not supplied:
                    parts[-1] += '⟩'
                parts.append(word)
                run = supplied
            if run:
                parts[-1] += '⟩'
            if ' '.join(parts) != line:
                raise ValueError(f'TEI and Safran differ at {ci}:{hi}')
    if groups:
        raise ValueError('Segmentation references outside the edition')


def write_book(title, name, words, refs, source, sheet, output):
    doc = json.loads((ROOT / 'bundled' / 'own' / title / 'he' / (VERSION + '.json')).read_text())
    verify_text(words, refs, doc['text'])
    flags = [source_status(word, supplied) for _, _, word, _, supplied in words]
    matches = align(
        [word_key(w[2]) if flag == OPEN else '' for w, flag in zip(words, flags)],
        [word_key(s.surface) if s else '' for s in source],
    )
    entries, passages, units, counts = {}, {}, defaultdict(list), Counter()
    for i, ((wid, native, word, _, _), ref) in enumerate(zip(words, refs)):
        n = len(units[ref]) + 1
        status = STATUS[flags[i]]
        occurrence = flags[i]
        columns = [''] * 13
        url = ''
        if i in matches:
            sw = source[matches[i]]
            status = MATCH
            passage = passages.setdefault(sw.block, len(passages))
            analyses = []
            for item in sw.analyses:
                entry = entries.setdefault(item[:7], len(entries))
                analyses.append([entry, item[8]] + ([item[7]] if item[7] != sw.surface else []))
            occurrence = [passage, sw.position, sw.surface, analyses]
            mm, address, _ = sw.block
            url = BASE + '&mm15=' + mm.replace(' ', '%20') + '&mismilla=' + str(sw.position)

            def field(index):
                return '\n'.join(item[index] for item in sw.analyses)

            columns = [
                sw.surface,
                field(0),
                field(1),
                address,
                mm,
                sw.position,
                field(8),
                field(2),
                field(3),
                field(4),
                field(5),
                field(6),
                field(7),
            ]
        counts[status] += 1
        units[ref].append(occurrence)
        if sheet:
            sheet.write_row(i + 1, 0, [ref, n, word, status, *columns, wid, native])
            if url:
                sheet.write_formula(i + 1, len(HEAD) - 1, f'=HYPERLINK("{url}")', None, url)
    if sheet:
        sheet.autofilter(0, 0, len(words), len(HEAD) - 1)
    data = dict(
        title=title,
        versionTitle=VERSION,
        textHash=hashlib.sha256(compact(doc['text']).encode()).hexdigest(),
        passages=list(passages),
        entries=list(entries),
        units=units,
    )
    slug = name.lower().replace(' ', '-')
    (output / (slug + '.js')).write_text(
        'window.TOSEFTA_MAAGARIM_BOOKS ??= {};\nwindow.TOSEFTA_MAAGARIM_BOOKS['
        + compact(title)
        + '] = '
        + compact(data)
        + ';\n'
    )
    return counts


def build(folder, xml, xlsx, output):
    import xlsxwriter

    academy, witnesses, pages = sources(folder)
    tei = parse(xml.read_text())
    segments = json.loads((HERE / 'vienna-segmentation.json').read_text())
    targets = json.loads((HERE / 'vienna-targets.json').read_text())
    output.mkdir(exist_ok=True, parents=True)
    total = Counter()
    workbook = (
        xlsxwriter.Workbook(
            xlsx, {'constant_memory': True, 'strings_to_urls': False, 'strings_to_formulas': False}
        )
        if xlsx
        else None
    )
    if workbook:
        summary = workbook.add_worksheet('Übersicht')
        bold = workbook.add_format({'bold': True, 'bg_color': '#254852', 'font_color': '#ffffff'})
        hebrew = workbook.add_format({'reading_order': 2, 'align': 'right', 'text_wrap': True})
        summary.set_column(0, 0, 25)
        summary.set_column(1, 5, 20)
        notes = [
            'Wiener Tosefta · Wortzuordnung zu Maʾagarim',
            'Jede Zeile eines Traktatblatts steht für ein Wort der Wiener Transkription von Digital Mishnah.',
            '„Zugeordnet“ bedeutet automatische Übereinstimmung von Wortform und Wortfolge im Wiener Zeugen.',
            '„Offen“ bezeichnet fehlende oder mehrdeutige Entsprechungen. Bei Lückenergänzungen stammt der Text aus P120724.',
            'Editorisch markierte Wörter umfassen Streichungen, Zusätze, Schäden und unsichere Lesungen.',
            'Die Wortnummer folgt Safrans Halacha. TEI und Maʾagarim führen eigene, separat ausgewiesene Stellen.',
            'Mehrere Einträge oder Wortbestandteile stehen in derselben Zelle in der Reihenfolge der Quelle, einer pro Zeile.',
            f'Maʾagarim · Werk 28000 · {pages} Seiten · Textzeuge „{VIENNA}“',
            BASE,
            f'https://github.com/umd-mith/mishnah-data/blob/{COMMIT}/tosefta/ref-t.xml',
        ]
        for row, note in enumerate(notes):
            summary.merge_range(row, 0, row, 5, note, bold if row == 0 else None)
        first = len(notes) + 1
        summary.write_row(first, 0, ['Traktat', 'Wörter', MATCH, *STATUS.values()], bold)
        summary.freeze_panes(first + 1, 1)
    for idx, (coord, segment) in enumerate(segments.items(), 1):
        title = targets[segment['title']].get('title', segment['title'])
        name = title.removeprefix('Tosefta ').removesuffix(' (Lieberman)')
        sheet = None
        if workbook:
            sheet = workbook.add_worksheet(name)
            sheet.freeze_panes(1, 3)
            for col, width in enumerate(
                [15, 10, 23, 23, 22, 44, 43, 33, 23, 16, 16, 16, 16, 18, 18, 26, 22, 28, 14, 68]
            ):
                sheet.set_column(col, col, width, hebrew if col in (2, 4, 5, 6, 7, 14, 15, 16) else None)
            sheet.write_row(0, 0, HEAD, bold)
        stats = write_book(title, name, tei[coord], segment['refs'], academy.pop(name), sheet, output)
        total.update(stats)
        print(name, dict(stats), flush=True)
        if workbook:
            summary.write_row(
                first + idx, 0, [name, stats.total(), stats[MATCH], *(stats[v] for v in STATUS.values())]
            )
    if academy or set(segments) != set(tei):
        raise ValueError('Tractate coverage differs')
    if workbook:
        summary.write_row(
            first + len(segments) + 1,
            0,
            ['Gesamt', total.total(), total[MATCH], *(total[v] for v in STATUS.values())],
            bold,
        )
        workbook.close()
    print('Total', dict(total), 'Academy', witnesses, flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('pages', type=Path, help='Directory with numbered PAGE.html.gz files for work 28000')
    cli.add_argument('tei', type=Path, help='Digital Mishnah tosefta/ref-t.xml')
    cli.add_argument('--xlsx', type=Path)
    cli.add_argument('--output', type=Path, default=ROOT / 'tosefta-maagarim')
    args = cli.parse_args()
    build(args.pages, args.tei, args.xlsx, args.output)
