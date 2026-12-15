"""Pack the Vienna Tosefta workbook for one order. Each analysis belongs to one source position."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re

from openpyxl import load_workbook

APP = Path(__file__).resolve().parents[2]
SERAIM = ('Berakhot', 'Peah', 'Demai', 'Kilayim', 'Sheviit', 'Terumot',
          'Maasrot', 'Maaser Sheni', 'Challah', 'Orlah', 'Bikkurim')
MOED = ('Shabbat', 'Eruvin', 'Pesachim', 'Shekalim', 'Yoma', 'Sukkah',
        'Beitzah', 'Rosh Hashanah', 'Taanit', 'Megillah', 'Moed Katan', 'Chagigah')
NASHIM = ('Yevamot', 'Ketubot', 'Nedarim', 'Nazir', 'Sotah', 'Gittin', 'Kiddushin')
NEZIKIN = ('Bava Kamma', 'Bava Metzia', 'Bava Batra', 'Sanhedrin', 'Makkot', 'Shevuot',
           'Eduyot', 'Avodah Zarah', 'Horayot')
KODASHIM = ('Zevachim', 'Chullin', 'Menachot', 'Bekhorot', 'Arakhin', 'Temurah', 'Meilah', 'Keritot')
TAHOROT = ('Kelim Kamma', 'Kelim Metzia', 'Kelim Batra', 'Oholot', 'Negaim', 'Parah', 'Niddah',
           'Mikvaot', 'Tahorot', 'Makhshirin', 'Zavim', 'Yadayim', 'Tevul Yom', 'Oktsin')
ORDERS = (SERAIM, MOED, NASHIM, NEZIKIN, KODASHIM, TAHOROT)
LIEBERMAN = frozenset(SERAIM + MOED + NASHIM + NEZIKIN[:3])
FIELDS = ('Grundform', 'Code', 'Glossenvorschlag', 'Satzfunktion / Gebrauch', 'Prüfstand',
          'Analysegrundlage', 'Anmerkung', 'Segal', 'Pérez Fernández · S.', 'Textzeichen')


def compact(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))


def pack(sheet):
    slug = sheet.title.lower().replace(' ', '-')
    original = (APP / 'tosefta-maagarim' / (slug + '.js')).read_text(encoding='utf8')
    source = json.loads(original.splitlines()[1].split(' = ', 1)[1].rstrip(';'))
    title, version = source['title'], source['versionTitle']
    text = json.loads((APP / 'bundled' / 'own' / title / 'he' / (version + '.json'))
                      .read_text(encoding='utf8'))['text']
    expected = 'Tosefta ' + sheet.title + (' (Lieberman)' if sheet.title in LIEBERMAN else '')
    if title != expected or sha256(compact(text).encode()).hexdigest() != source['textHash']:
        raise ValueError(f'Wrong title or text hash for {title}')
    units = defaultdict(list)
    ids = {}
    rows = sheet.values
    headers = next(rows)
    for values in rows:
        row = dict(zip(headers, values, strict=True))
        ref = row['Stelle']
        index = len(units[ref])
        c, h = map(int, ref.split(':'))
        tokens = text[c - 1][h - 1].split(' ')
        origin = source['units'][ref][index]
        where = f'{title} {ref} #{index + 1}'
        if row['Nr.'] != index + 1 or tokens[index] != row['Wortlaut']:
            raise ValueError('Transcription mismatch at ' + where)
        if row['Textzeuge'] != ('P120724' if origin == -1 else 'Wien'):
            raise ValueError('Witness mismatch at ' + where)
        analysis = tuple(str(row[col] or '').strip() for col in FIELDS)
        lemma, morph = analysis[:2]
        if morph:
            if not re.fullmatch(r'[HA][A-Za-z0-9]+(?:/[A-Za-z0-9]+)*', morph):
                raise ValueError('Invalid morphology at ' + where)
            if not lemma or len(lemma.split('/')) != len(morph.split('/')) - morph.count('/S'):
                raise ValueError('Lemma and code segments disagree at ' + where)
        elif lemma or row['Prüfstand'] != 'Offen':
            raise ValueError('Unmarked gap at ' + where)
        units[ref].append(ids.setdefault(analysis, len(ids)))
    if {k: len(v) for k, v in units.items()} != {k: len(v) for k, v in source['units'].items()}:
        raise ValueError('Missing or extra tokens for ' + title)
    data = dict(title=title, versionTitle=version, textHash=source['textHash'], forms=list(ids), units=units)
    return slug, f'window.TOSEFTA_MORPH ??= {{}};\nwindow.TOSEFTA_MORPH[{compact(title)}] = {compact(data)};\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('workbook', type=Path)
    parser.add_argument('--out', type=Path, default=APP / 'tosefta-morph')
    args = parser.parse_args()
    book = load_workbook(args.workbook, read_only=True)
    try:
        orders = [order for order in ORDERS if set(order) <= set(book.sheetnames)]
        if len(orders) != 1:
            raise ValueError('Expected exactly one complete Tosefta order')
        files = [pack(book[t]) for t in orders[0]]
    finally:
        book.close()
    args.out.mkdir(exist_ok=True, parents=True)
    for slug, script in files:
        (args.out / (slug + '.js')).write_text(script, encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()
