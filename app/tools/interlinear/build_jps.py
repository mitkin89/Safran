#!/usr/bin/env python3
"""Build the offline JPS interlinear from the reviewed workbook (Python 3.10+)."""
import argparse
from collections import defaultdict
from difflib import SequenceMatcher
from hashlib import sha256
from itertools import groupby
import json
from pathlib import Path
import re
from xml.etree import ElementTree as ET
from zipfile import ZipFile

APP = Path(__file__).resolve().parents[2]
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
WORDS = re.compile(r'<span class="w"[^>]*>(.*?)</span>')


def compact(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))


def rows(workbook, sheet):
    """The published workbook stores text in inline strings and omits empty cells."""
    with workbook.open(f'xl/worksheets/sheet{sheet}.xml') as stream:
        for event, elem in ET.iterparse(stream, events=('start', 'end')):
            if event == 'start' and elem.tag == NS + 'sheetData':
                sheet_data = elem
            if event == 'end' and elem.tag == NS + 'row':
                if elem.get('r') != '1':
                    fields = {cell.get('r').rstrip('0123456789'): ''.join(cell.itertext())
                              for cell in elem}
                    yield (fields['A'], int(fields['B']), int(fields['C']),
                           int(fields['D']), fields['E'], fields.get('F', ''))
                sheet_data.clear()


def consonants(word):
    return re.sub('[^א-ת]', '', word)


def positions(book, ref, words, html):
    """Resolve workbook positions against the actual word spans in the reader."""
    source = [consonants(word) for word, variant in words]
    target = [consonants(word) for word in WORDS.findall(html)]
    if source == target:
        return [[i] for i in range(1, len(source) + 1)]
    mapping = [[] for _ in source]
    for op, a, b, x, y in SequenceMatcher(None, source, target, autojunk=False).get_opcodes():
        if op == 'equal':
            mapping[a:b] = [[i] for i in range(x + 1, y + 1)]
        elif b == a + 1 and source[a] == ''.join(target[x:y]):
            mapping[a] = list(range(x + 1, y + 1))
        elif book == 'Ezekiel' and ref == (4, 6) and source[a:b] == ['הימוני'] and target[x:y] == ['הימיני']:
            mapping[a] = [x + 1]
        elif op == 'delete' and all(v == 'Wiederholung' for _, v in words[a:b]):
            continue  # The liturgical reprise has no Westminster word spans.
        elif book == 'Daniel' and ref == (2, 39) and op == 'insert' and target[x:y] == ['ארע']:
            continue
        else:
            raise ValueError(f'{book} {ref}: unexpected reading {source[a:b]} / {target[x:y]}')
    return mapping


def build_book(book, hebrew, english):
    doc, = (APP / 'bundled' / 'own' / book / 'he').glob('Westminster*.json')
    text = json.loads(doc.read_text())['text']
    mapping = {}
    for ref, group in groupby(hebrew, key=lambda row: row[1:3]):
        chapter, verse = ref
        words = [(row[4], row[5]) for row in group]
        mapping[ref] = positions(book, ref, words, text[chapter - 1][verse - 1])
    verses = defaultdict(list)
    for origin, group in groupby(english, key=lambda row: row[1:3]):
        tokens = []
        targets = set()
        for _, _, _, _, word, references in group:
            by_verse = defaultdict(set)
            for entry in references.split(', ') if references else []:
                ref = origin
                if ' / ' in entry:
                    address, entry = entry.split(' / ')
                    ref = tuple(map(int, address.split(',')))
                indices = mapping[ref][int(entry) - 1]
                if indices:
                    by_verse[ref].update(indices)
            targets.update(by_verse)
            tokens.append((word, by_verse))
        # Where Sefaria transposes whole verses, keep unaligned words with their verse.
        fallback = next(iter(targets)) if len(targets) == 1 else origin
        for word, groups in tokens:
            for ref, indices in (groups or {fallback: []}).items():
                segment = [sorted(indices), word]
                if not indices:
                    segment.extend([None, {'kind': 'addition'}])
                verses[f'{ref[0]}:{ref[1]}'].append(segment)
    return sha256(compact(text).encode()).hexdigest(), verses


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('workbook', nargs='?', type=Path,
                        default=APP.parent / 'docs' / 'Tanach-JPS-1985-Pruefstand.xlsx')
    args = parser.parse_args()
    output = APP / 'jps-il'
    output.mkdir(exist_ok=True)
    hashes = {}
    verse_count = 0
    with ZipFile(args.workbook) as workbook:
        hebrew = groupby(rows(workbook, 4), key=lambda row: row[0])
        english = groupby(rows(workbook, 5), key=lambda row: row[0])
        for (book, words), (en_book, tokens) in zip(hebrew, english, strict=True):
            if book != en_book:
                raise ValueError(f'Worksheet book mismatch: {book} / {en_book}')
            hashes[book], verses = build_book(book, words, tokens)
            data = 'window.JPS_INTERLINEAR ??= {};\n'
            data += f'window.JPS_INTERLINEAR[{compact(book)}]={compact(verses)};\n'
            (output / (book.replace(' ', '_') + '.js')).write_text(data, encoding='utf-8')
            verse_count += len(verses)
    (output / 'index.js').write_text('window.JPS_HEBREW_HASHES=' + compact(hashes) + ';\n', encoding='utf-8')
    print(f'{len(hashes)} books, {verse_count} verses')


if __name__ == '__main__':
    main()
