"""Position-bound adjudications of Bavli / Maʾagarim verb comparisons.

Apply only after the ordinary analyses are complete. In particular these readings
must not change the Berakhot training sample or another token's inferred role.
"""
from collections import defaultdict
from functools import lru_cache
import hashlib
import json
import re

from build_bavli import TRACTATES
from gemara_analysis import reading
from gemara_berakhot import incomplete
from gemara_evidence import table
from gemara_shabbat_context import ROLES
from gemara_sources import Sources, academy_check

LABELS = {
    'verb-fix': 'KI-Einzellesung · Quellenvergleich',
    'verb-open': 'KI-Quellenvergleich · Deutung offen',
}


def fingerprint(title, text_hash, ref, entry, record):
    payload = (title, text_hash, ref, entry, record)
    return hashlib.sha256(json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()


def index(rows):
    by_title = defaultdict(dict)
    for row in rows:
        title, ref = row['title'], row['ref']
        if (title not in TRACTATES.values() or ref in by_title[title]
                or not re.fullmatch(r'[1-9]\d*[ab]:[1-9]\d*\.[1-9]\d*', ref)
                or row['decision'] not in ('keep', 'open', 'fix')
                or not row['reason'].strip() or row['reason'] == '-'
                or not re.fullmatch('[a-f0-9]{64}', row['sha256'])):
            raise ValueError(f'Invalid verb review at {title} {ref}')
        values = [row[k] for k in ('lemma', 'morph', 'subject', 'role', 'gloss')]
        lemma, morph, subject, role, gloss = values
        if row['decision'] != 'fix':
            if any(v != '-' for v in values):
                raise ValueError(f'Unrequested replacement at {title} {ref}')
        elif (role not in ROLES or not gloss.strip() or gloss == '-'
              or not re.fullmatch(r'[א-ת]+(?:/[א-ת]+)*', lemma)
              or not re.fullmatch(r'[HA][a-zA-Z0-9]+(?:/[a-zA-Z0-9]+)*', morph)
              or incomplete(morph) or not re.fullmatch(r'-|[123][mfcb][sp]', subject)
              or len(lemma.split('/')) != sum(not p.startswith('S') for p in morph[1:].split('/'))):
            raise ValueError(f'Invalid correction at {title} {ref}')
        by_title[title][ref] = row
    return by_title


@lru_cache(maxsize=1)
def reviews():
    return index(table('verb-review'))


def apply(cards, book, rows):
    """Return replacements by unit and zero-based index, retaining all alternatives."""
    title = cards['title']
    if book['title'] != title or cards['textHash'] != book['textHash']:
        raise ValueError(f'Changed source for {title}')
    result = {}
    sources = Sources()
    for ref, row in rows.items():
        page, number, n = re.split('[:.]', ref)
        addr = f'[{2 * int(page[:-1]) - 2 + int(page[-1] == "b")},{int(number) - 1}]'
        i = int(n) - 1
        ids = cards['units'].get(addr, ())
        if i >= len(ids) or not ids[i]:
            raise ValueError(f'Excluded or missing position at {title} {ref}')
        entry = cards['readings'][ids[i]]
        word, status, options, pages = entry
        record = next((book['readings'][r[1]] for r in book['units'][addr][2] if r[0] == i), None)
        if (word != row['word'] or not options
                or fingerprint(title, cards['textHash'], ref, entry, record) != row['sha256']
                or academy_check(record, *options[0][:2])[0] != 'Verbmerkmale abweichend'):
            raise ValueError(f'Changed verb comparison at {title} {ref}')
        lemma, morph, source, gloss, role, note, subject = options[0]
        decision, reason = row['decision'], row['reason']
        if decision == 'fix':
            lemma, morph, gloss = row['lemma'], row['morph'], row['gloss']
            role, subject = ROLES[row['role']], row['subject'].strip('-')
            source = 'KI-Einzellesung im Satz'
            status = 'verb-fix'
            pages, _ = sources.lookup(word, lemma, morph, subject)
            if note:
                note = 'Frühere Anmerkung · ' + note
        elif decision == 'open':
            status = 'verb-open'
        note = ' · '.join(filter(None, (reason, note)))
        first = reading(lemma, morph, source, gloss, role, note, subject)
        result.setdefault(addr, {})[str(i)] = (word, status, (first, *options[1:]), pages)
    return result
