"""Generate Safran's per-tractate Bavli context files and optional review workbook.

python build_bavli_context.py CACHE_DIR [--xlsx FILE]
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import re

from build_lexicon import APP, GRAMMAR, KINDS, books, normalize, reference, scope_for, shared
import build_maagarim as bm
from bavli_context import analyse


def segment(raw, unit, readings, gemara):
    line = ''.join(bm.visible_pieces(raw))
    matches = list(bm.TOKEN.finditer(line))
    words = [m.group() for m in matches]
    if len(words) != unit[0] or shared.fingerprint(map(shared.key, words)) != unit[1]:
        raise ValueError('Bavli segment fingerprint mismatch')
    if words:
        first = shared.key(words[0])
        if first in ("מתני'", 'הדרן', "גמ'"):
            gemara = first == "גמ'"
    kinds = ['open'] * len(words)
    for i, rid, *_ in unit[2]:
        rule = readings[rid][3]
        kinds[i] = rule if rule in ('language', 'quote') else 'known'
    forms = tuple(map(normalize, words))
    excluded = set()
    context = {}
    start = 0

    def close(end, following):
        gaps = {i-start for i in range(start, end) if kinds[i] in ('open', 'language')}
        if gaps:
            for i, result in analyse(forms[start:end], gaps, following).items():
                context[start+i] = result

    # Quotes can include a single word. The closing gershayim usually
    # belongs to the last token, while the opening one is in the separator.
    quoted = False
    for i, match in enumerate(matches):
        sep = line[matches[i-1].end() if i else 0:match.start()]
        if re.search('[״"]', sep):
            quoted = not quoted if len(re.findall('[״"]', sep)) % 2 else quoted
        closing = words[i].endswith(('״', '"'))
        if not gemara or kinds[i] == 'quote' or quoted or closing:
            close(i, sep)
            excluded.add(i)
            start = i+1
        elif sep.strip(' \t\r\n\u00a0־'):
            close(i, sep)
            start = i
        if closing:
            quoted = False
    close(len(words), line[matches[-1].end():] if matches else '')
    return gemara, words, forms, kinds, excluded, context


COLUMNS = ['Wörter im Text', 'Ausgenommen', 'Schon zugeordnet', 'Kontext präzisiert',
           'Kontext neu', 'Nur Wortform', 'Ohne Grammatik']


def build(book, text, report=None):
    index = {}
    units, suppress = {}, {}
    counts = Counter()
    gemara = False
    title = book['title']
    for address in sorted(book['units'], key=json.loads):
        page, line = json.loads(address)
        unit = book['units'][address]
        gemara, words, forms, kinds, excluded, context = segment(text[page][line], unit, book['readings'], gemara)
        counts['Wörter im Text'] += len(words)
        for i, (w, kind) in enumerate(zip(forms, kinds, strict=True)):
            old = scope_for('bavli', kind, w) == 'bavli'
            if old:
                counts['Alt'] += 1
            if i in excluded:
                counts['Ausgenommen'] += 1
                if old:
                    suppress.setdefault(address, []).append(i)
                    counts['Alt ausgenommen'] += 1
                continue
            if kind == 'known':
                counts['Schon zugeordnet'] += 1
                continue
            if i in context:
                detail = context[i]
                status = 'Kontext präzisiert' if old else 'Kontext neu'
                key = (w, kind, *detail)
                units.setdefault(address, []).append([i, index.setdefault(key, len(index))])
            elif old:
                detail = (*GRAMMAR[w][:5], 'Kein eindeutiges Satzmuster erkannt.')
                status = 'Nur Wortform'
            else:
                counts['Ohne Grammatik'] += 1
                continue
            counts[status] += 1
            if report:
                report.write(address, i, words, kind, detail, status)
    assert counts[COLUMNS[0]] == sum(counts[c] for c in COLUMNS[1:])
    assert counts['Alt'] == counts['Alt ausgenommen'] + counts['Kontext präzisiert'] + counts['Nur Wortform']
    data = dict(title=title, textHash=book['textHash'], readings=list(index), units=units, suppress=suppress)
    return data, counts


class Review:
    def __init__(self, wb):
        self.wb = wb
        self.header = wb.add_format(dict(bold=True, font_color='white', bg_color='#18465B', valign='vcenter'))
        self.he = wb.add_format(dict(font_size=13, reading_order=2, align='right', valign='vcenter'))
        self.wrap = wb.add_format(dict(text_wrap=True, valign='vcenter'))
        self.colors = {name: wb.add_format(dict(bg_color=color, valign='vcenter')) for name, color in zip(
            COLUMNS[3:6], ['#D7F0E8', '#DDEBF7', '#F6EACF'])}
        self.info = wb.add_worksheet('Übersicht')
        self.info.set_column(0, 0, 21)
        self.info.set_column(1, 8, 20)
        self.info.set_column(3, 4, 23)
        self.info.merge_range(0, 0, 0, 8, 'Bavli  /  Grammatische Vorschläge im Kontext', self.header)
        for row, note in enumerate([
            'Die Blätter zeigen alle Vorschläge. Blatt, Segment und Wortnummer ab 1 beziehen sich auf die hebräisch-aramäische Sefaria-Ausgabe in Safran.',
            'Kontext präzisiert und Kontext neu sind maschinelle Vorschläge aus benachbarten Wörtern im selben Satzteil. Eine philologische Einzelprüfung steht aus.',
            'Nur Wortform übernimmt den früheren Vorschlag. Ohne Grammatik zählt übrige offene Stellen einschließlich reiner Lexikontreffer.',
            'Ausgenommen sind erkannte Mischna- und Abschlussabschnitte sowie Zitate. Schon zugeordnet umfasst vorhandene Maʾagarim-Zuordnungen und Varianten.',
            'Die gedruckten Seiten stützen Wortformen und Konstruktionen. Die Deutung der jeweiligen Textstelle ist ein Vorschlag von Safran.',
            'M. Sokoloff, A Dictionary of Jewish Babylonian Aramaic of the Talmudic and Geonic Periods (2002).',
            'E. Bar-Asher Siegal, Introduction to the Grammar of Jewish Babylonian Aramaic (2013). Namen und Titel nach Safrans Gelehrtenverzeichnis.',
        ], 1):
            self.info.merge_range(row, 0, row, 8, note)
        self.info.write_row(9, 0, ['Traktat', *COLUMNS, 'Zum Blatt'], self.header)
        self.info.freeze_panes(10, 1)
        self.row = 10

    def begin(self, title):
        self.sheet = self.wb.add_worksheet(title)
        self.sheet.freeze_panes(1, 3)
        self.sheet.set_default_row(45)
        for col, width in enumerate([15, 11, 19, 21, 48, 19, 52, 31, 51, 17, 22, 21]):
            self.sheet.set_column(col, col, width, self.he if col in (2, 4, 5) else self.wrap)
        self.sheet.write_row(0, 0, ['Blatt:Segment', 'Wort Nr.', 'Textform', 'Prüfstand', 'Umfeld im Segment',
                                   'Grundform', 'Grammatischer Vorschlag', 'Mögliche Bedeutung', 'Begründung',
                                   'Sokoloff S.', 'Bar-Asher Siegal S.', 'Bisher'], self.header)
        self.sheet.set_row(0, 24)
        self.n = 0

    def write(self, address, i, words, kind, detail, status):
        self.n += 1
        base, grammar, gloss, djba, siegal, why = detail
        window = ' '.join([*words[max(0, i-3):i], '‹'+words[i]+'›', *words[i+1:i+4]])
        self.sheet.write_row(self.n, 0, [reference('bavli', address), i+1, words[i]])
        self.sheet.write(self.n, 3, status, self.colors[status])
        self.sheet.write_row(self.n, 4, [window, base, grammar, gloss, why, djba, siegal, KINDS[kind]])

    def finish(self, title, counts):
        if title:
            self.sheet.autofilter(0, 0, self.n, 11)
            self.info.write_row(self.row, 0, [title, *(counts[k] for k in COLUMNS)])
            self.info.write_url(self.row, 8, "internal:'"+title+"'!A1", string='Öffnen')
            self.row += 1
        else:
            self.info.write_row(self.row, 0, ['Gesamt', *(counts[k] for k in COLUMNS)], self.header)


def generate(cache, report=None):
    directory = APP / 'bavli-context'
    directory.mkdir(exist_ok=True)
    total = Counter()
    for _, book, text in books(cache, 'bavli'):
        title = book['title']
        if report:
            report.begin(title)
        data, counts = build(book, text, report)
        if report:
            report.finish(title, counts)
        slug = re.sub('[^a-z0-9]+', '-', title.lower()).strip('-')
        js = ('// Generated by tools/maagarim-index/build_bavli_context.py\n'
              '(window.BAVLI_CONTEXT ??= {})['+json.dumps(title)+'] = '+shared.compact(data)+';\n')
        (directory / (slug+'.js')).write_text(js, encoding='utf-8')
        print(title, counts, flush=True)
        total.update(counts)
    print(total)
    if report:
        report.finish(None, total)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    args = parser.parse_args()
    if args.xlsx:
        import xlsxwriter
        with xlsxwriter.Workbook(args.xlsx, {'constant_memory': True}) as workbook:
            generate(args.cache, Review(workbook))
    else:
        generate(args.cache)
