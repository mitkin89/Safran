"""Position-bound adjudications of Bavli source comparisons.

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
from gemara_eruvin import Comparison

LABELS = {
    'verb-fix': 'KI-Einzellesung · Quellenvergleich',
    'source-fix': 'KI-Einzellesung · Quellenvergleich',
    'source-uncertain': 'KI-Quellenvergleich · korrigiert, weiterhin unsicher',
    'source-open': 'KI-Quellenvergleich · Deutung offen',
    'verb-open': 'KI-Quellenvergleich · Deutung offen',
}


def fingerprint(title, text_hash, ref, entry, record, *, grammar=None):
    payload = (title, text_hash, ref, entry, record)
    if grammar is not None:
        payload += (grammar,)
    return hashlib.sha256(json.dumps(payload, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()


def index(rows):
    by_title = defaultdict(dict)
    for row in rows:
        title, ref = row['title'], row['ref']
        if (title not in TRACTATES.values() or ref in by_title[title]
                or not re.fullmatch(r'[1-9]\d*[ab]:[1-9]\d*\.[1-9]\d*', ref)
                or row.get('kind', 'verb') not in ('verb', 'lemma', 'form')
                or row['decision'] not in ('keep', 'open', 'fix')
                or not row['reason'].strip() or row['reason'] == '-'
                or not re.fullmatch('[a-f0-9]{64}', row['sha256'])):
            raise ValueError(f'Invalid source review at {title} {ref}')
        values = [row[k] for k in ('lemma', 'morph', 'subject', 'role', 'gloss')]
        lemma, morph, subject, role, gloss = values
        if row['decision'] != 'fix':
            if any(v != '-' for v in values):
                raise ValueError(f'Unrequested replacement at {title} {ref}')
        elif (role not in ROLES or not gloss.strip() or gloss == '-'
              or not re.fullmatch(r'[א-ת]+(?:/[א-ת]+)*', lemma)
              or not re.fullmatch(r'[HA][a-zA-Z0-9]+(?:/[a-zA-Z0-9]+)*', morph)
              or (morph.startswith('A') and any(part.startswith('VN') for part in morph[1:].split('/')))
              or incomplete(morph) or not re.fullmatch(r'-|[123][mfcb][sp]', subject)
              or len(lemma.split('/')) != sum(not p.startswith('S') for p in morph[1:].split('/'))):
            raise ValueError(f'Invalid correction at {title} {ref}')
        by_title[title][ref] = row
    return by_title


@lru_cache(maxsize=1)
def reviews():
    return index(table('verb-review'))


@lru_cache(maxsize=1)
def source_reviews():
    reasons = {}
    for item in table('source-reasons'):
        if item['id'] in reasons or not item['reason'].strip():
            raise ValueError(f'Invalid source reason {item["id"]}')
        reasons[item['id']] = item['reason']
    rows = []
    used = set()
    for row in table('source-review'):
        key = row.pop('reason_id')
        if (row['kind'] not in ('lemma', 'form') or key not in reasons
                or row['ref'] in reviews().get(row['title'], {})):
            raise ValueError(f'Invalid source comparison at {row["title"]} {row["ref"]}')
        row['reason'] = reasons[key]
        rows.append(row)
        used.add(key)
    if used != reasons.keys():
        raise ValueError('Unused source reasons')
    return index(rows)


@lru_cache(maxsize=1)
def comparison():
    return Comparison()


def comparison_kind(record, word, first):
    lemma, morph, *_, subject = first
    academy = academy_check(record, lemma, morph)[0]
    if academy == 'Verbmerkmale abweichend':
        return 'verb'
    if academy == 'Anderer Lemmaansatz':
        return 'lemma'
    status = comparison().compare_form(word, lemma, morph, subject)[0]
    if status in ('Andere Sprachzuordnung', 'Abweichender Lemmaansatz', 'Abweichende Merkmale'):
        return 'form'
    return None


def pack(changes):
    # Repeated formulae often share the whole card, including the explanation.
    readings, units = {}, {}
    for addr, items in changes.items():
        units[addr] = {i: readings.setdefault(entry, len(readings)) for i, entry in items.items()}
    return dict(units=units, readings=list(readings))


def at_unit(cards, addr):
    result = dict(cards.get('verbReviews', {}).get(addr, {}))
    extra = cards.get('sourceReviews')
    if extra:
        for i, key in extra['units'].get(addr, {}).items():
            if i in result:
                raise ValueError(f'Duplicate review at {addr} {i}')
            result[i] = extra['readings'][key]
    return result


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
        kind = row.get('kind', 'verb')
        grammar = comparison().grammar.get(word) if kind != 'verb' else None
        if (word != row['word'] or not options
                or fingerprint(title, cards['textHash'], ref, entry, record, grammar=grammar) != row['sha256']
                or comparison_kind(record, word, options[0]) != kind):
            raise ValueError(f'Changed {kind} comparison at {title} {ref}')
        prefix = 'verb' if kind == 'verb' else 'source'
        alternatives = [tuple(a) for a in options[1:]]
        lemma, morph, source, gloss, role, note, subject = options[0]
        decision, reason = row['decision'], row['reason']
        if decision == 'fix':
            lemma, morph, gloss = row['lemma'], row['morph'], row['gloss']
            role, subject = ROLES[row['role']], row['subject'].strip('-')
            source = 'KI-Einzellesung im Satz'
            status = ('source-uncertain' if kind != 'verb' and status.endswith('-uncertain')
                      else prefix + '-fix')
            # A promoted alternative keeps its own evidence without appearing twice.
            if kind != 'verb':
                for alt in alternatives.copy():
                    if (alt[0], alt[1], alt[6]) == (lemma, morph, subject):
                        alternatives.remove(alt)
                        source = ' · '.join(filter(None, (source, alt[2], alt[5])))
            pages, _ = sources.lookup(word, lemma, morph, subject)
            if note:
                note = 'Frühere Anmerkung · ' + note
        elif decision == 'open':
            status = prefix + '-open'
        note = ' · '.join(filter(None, (reason, note)))
        first = reading(lemma, morph, source, gloss, role, note, subject)
        result.setdefault(addr, {})[str(i)] = (word, status, (first, *alternatives), pages)
    return result
