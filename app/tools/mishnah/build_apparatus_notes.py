"""Generate the German reader annotations from the Lesarten sheet (requires openpyxl)."""
import json
from pathlib import Path

from openpyxl import load_workbook

APP = Path(__file__).resolve().parents[2]
WORKBOOK = APP.parent / 'docs' / 'Mischna-Apparat-Kurzbefunde.xlsx'
OUTPUT = APP / 'mishnah-apparatus-notes'
HEADERS = ('Traktat', 'Stelle', 'Zeuge', 'Kaufmann', 'Lesart', 'Abweichung',
           'Kurzbefund', 'Position K', 'Quellstelle', 'Position Zeuge')


def build():
    catalog = (APP / 'mishnah-textcrit-catalog.js').read_text(encoding='utf-8')
    books = json.loads(catalog.split('=', 1)[1].strip().removesuffix(';'))
    titles = {title.removeprefix('Mishnah '): title for title in books}
    notes = {title: {} for title in books}
    workbook = load_workbook(WORKBOOK, read_only=True)
    try:
        rows = workbook['Lesarten'].iter_rows(min_row=3, values_only=True)
        if next(rows) != HEADERS:
            raise ValueError('Unexpected Lesarten columns')
        for n, row in enumerate(rows, 4):
            tractate, ref, sig, base, reading, category, note, anchor, refs, position = row
            if tractate not in titles or sig not in ('P', 'C') or not all(row):
                raise ValueError(f'Invalid Lesarten row {n}')
            # Bind to both word spans, including the original witness numbering and text.
            fields = (ref, sig, anchor, refs, position, base, reading)
            book = notes[titles[tractate]]
            key = '|'.join(fields)
            if any('|' in field for field in fields) or key in book:
                raise ValueError(f'Ambiguous Lesarten row {n}')
            book[key] = [category, note]
    finally:
        workbook.close()

    if not all(notes.values()):
        raise ValueError('Missing tractate in Lesarten')
    OUTPUT.mkdir(exist_ok=True)
    for title, entries in notes.items():
        path = OUTPUT / (books[title]['slug'] + '.js')
        data = json.dumps(entries, ensure_ascii=False, separators=(',', ':'))
        path.write_text(f'(window.MISHNAH_APPARATUS_NOTES ||= {{}})[{json.dumps(title)}]={data};\n',
                        encoding='utf-8')
    print(f'{len(notes)} tractates, {sum(map(len, notes.values()))} comparison notes')


if __name__ == '__main__':
    build()
