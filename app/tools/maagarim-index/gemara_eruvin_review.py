"""Position-bound readings after the form and gloss passes in Eruvin and Yoma."""
import hashlib
import json
import re

from gemara_eruvin_followup import UNCERTAIN
from gemara_evidence import table
from gemara_shabbat_context import ROLES

REVIEWED = 'eruvin-reviewed'
UNRESOLVED = 'eruvin-review-uncertain'


def fingerprint(status, options):
    payload = json.dumps([status, options], ensure_ascii=False, separators=(',', ':'))
    return hashlib.sha256(payload.encode()).hexdigest()


class Review:
    slug = 'eruvin'
    eligible = UNCERTAIN
    reviewed = REVIEWED
    unresolved = UNRESOLVED

    def __init__(self, rows=None):
        self.pending = {}
        self.audit = []
        for r in table(self.slug + '-review') if rows is None else rows:
            ref = r['ref']
            if (None in r or None in r.values() or not r['word']
                    or not re.fullmatch('[0-9a-f]{64}', r['sha256'])
                    or ref in self.pending or not re.fullmatch(r'[1-9]\d*[ab]:[1-9]\d*\.[1-9]\d*', ref)
                    or r['certainty'] not in ('klar', 'unsicher')
                    or r['role'] != '-' and r['role'] not in ROLES
                    or not re.fullmatch(r'-|[HA][a-zA-Z0-9]+(?:/[a-zA-Z0-9]+)*', r['morph'])
                    or not re.fullmatch(r'-|0|[123][fmcb][sp]', r['subject'])
                    or not re.fullmatch(r'-|(?:direkt|Vergleich): \S.*', r['source'])
                    or not r['note'].strip() or not r['gloss'].strip() or not r['lemma'].strip()):
                raise ValueError(r)
            self.pending[ref] = r

    def apply(self, key, word, status, options):
        ref = f'{key[0]}:{key[1]}.{key[2]}'
        r = self.pending.pop(ref, None)
        if r is None:
            return status, options
        if (status not in self.eligible or word != r['word']
                or fingerprint(status, options) != r['sha256']):
            raise ValueError(f'Changed {self.slug.title()} reading at {ref}')
        self.audit.append((*key, word, status, json.dumps(options, ensure_ascii=False),
                           r['certainty'], r['source'], r['note']))
        first = list(options[0])
        for column, i in [('lemma', 0), ('morph', 1), ('gloss', 3), ('subject', 6)]:
            if r[column] != '-':
                first[i] = '' if column == 'subject' and r[column] == '0' else r[column]
        if r['role'] != '-':
            first[4] = ROLES[r['role']]
        first[2] = 'Satzkontext' if r['source'] == '-' else r['source']
        first[5] = r['note']
        result = self.unresolved if r['certainty'] == 'unsicher' else self.reviewed
        return result, (tuple(first), *options[1:])

    def save(self, db):
        if self.pending:
            raise ValueError(f'Unused {self.slug.title()} review at {next(iter(self.pending))}')
        db.execute(f"""CREATE TABLE {self.slug}_einzelpruefung(
          blatt TEXT, segment INTEGER, wort_nr INTEGER, wort TEXT, status TEXT, vorher TEXT,
          sicherheit TEXT, quelle TEXT, begruendung TEXT, PRIMARY KEY(blatt,segment,wort_nr))""")
        db.executemany(f'INSERT INTO {self.slug}_einzelpruefung VALUES(?,?,?,?,?,?,?,?,?)', self.audit)


class YomaReview(Review):
    slug = 'yoma'
    eligible = ('yoma-tentative', 'yoma-extra')
    reviewed = 'yoma-reviewed'
    unresolved = 'yoma-review-uncertain'
