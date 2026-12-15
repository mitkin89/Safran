"""Compile individual readings against the Hebrew merged text and the reader's index."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re

from build_maagarim import compact, fingerprint, key, words

HERE = Path(__file__).resolve().parent
APP = HERE.parents[1]
TITLE = 'Bereshit Rabbah'
OUTPUT = APP / 'midrash-rabbah-context' / 'bereshit.js'
SOURCE = HERE / 'bereshit-01.tsv'
with (HERE.parent / 'maagarim-index/gemara/roles.tsv').open(encoding='utf-8') as f:
    ROLES = dict(csv.reader(f, delimiter='\t'))
    del ROLES['code']


def academy():
    script = (APP / 'midrash-rabbah-maagarim/bereshit.js').read_text(encoding='utf-8')
    return json.loads(script.split(']=', 1)[1].strip().removesuffix(';'))


def build(rows, book, text=None):
    if book['title'] != TITLE or (text is not None and
            hashlib.sha256(compact(text).encode()).hexdigest() != book['textHash']):
        raise ValueError('Wrong Bereshit Rabbah edition')
    units = {}
    pending = iter(rows)
    # Complete chapters only. The existing index supplies positions even without a lemma.
    for paragraph, address in enumerate(sorted(
            (a for a in book['units'] if json.loads(a)[0] == 0), key=json.loads), 1):
        if address != compact([0, paragraph - 1]):
            raise ValueError(f'Unexpected paragraph {address}')
        count, checksum, evidence = book['units'][address][:3]
        readings = []
        for i in range(1, count + 1):
            ref = f'1:{paragraph}.{i}'
            row = next(pending, None)
            if (not row or row.get('ref') != ref or None in row
                    or any(not v or not v.strip() for v in row.values())):
                raise ValueError(f'Missing or misplaced reading at {ref}')
            lemma, code = row['lemma'], row['morph']
            if (row['role'] not in ROLES or row['certainty'] not in ('klar', 'unsicher')
                    or not re.fullmatch(r'[HA][a-zA-Z0-9]+(?:/[a-zA-Z0-9]+)*', code)
                    or len(lemma.split('/')) != sum(p[0] != 'S' for p in code[1:].split('/'))
                    or not re.fullmatch(r'-|[123][mfc][sp]', row['subject'])
                    or not re.fullmatch(r'-|(?:Vergleich|direkt): \S.*', row['source'])):
                raise ValueError(f'Invalid reading at {ref}')
            readings.append([row['word'], lemma, code, ROLES[row['role']], row['gloss'],
                             row['certainty'], row['note'], row['source'], row['subject']])
        forms = [r[0] for r in readings]
        if (fingerprint(list(map(key, forms))) != checksum
                or any(key(forms[j]) != book['readings'][r][0] for j, r, *_ in evidence)
                or text is not None and forms != words(text[0][paragraph - 1])):
            raise ValueError(f'Text mismatch at {address}')
        units[address] = readings
    if not units or next(pending, None) is not None:
        raise ValueError('Unexpected review coverage')
    return {'title': TITLE, 'textHash': book['textHash'], 'units': units}


def render(data):
    return f'(window.MIDRASH_RABBAH_CONTEXT ||= {{}})[{compact(TITLE)}]={compact(data)};\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('edition', type=Path, help='Sefaria Hebrew merged JSON')
    args = parser.parse_args()
    edition = json.loads(args.edition.read_text(encoding='utf-8'))
    if edition['title'] != TITLE or edition['language'] != 'he':
        parser.error('Expected Bereshit Rabbah in Hebrew')
    with SOURCE.open(encoding='utf-8', newline='') as f:
        data = build(csv.DictReader(f, delimiter='\t'), academy(), edition['text'])
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(render(data), encoding='utf-8')
    print(TITLE, len(data['units']), sum(map(len, data['units'].values())))
