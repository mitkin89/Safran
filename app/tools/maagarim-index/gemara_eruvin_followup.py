"""Form suggestions and separately addressed readings after the Eruvin context pass."""
from collections import Counter
import json
import re

from gemara_analysis import reading
from gemara_evidence import clean, table
from gemara_shabbat_context import ROLES, main

UNCERTAIN = ('eruvin-tentative', 'eruvin-extra')


def forms(name):
    result = {}
    for row in table(name):
        w = clean(row['word'])
        if (not w or w in result or not row['gloss'].strip() or int(row['count']) < 1
                or (row['lemma'] == '-') != (row['morph'] == '-')
                or not re.fullmatch(r'-|[HA][a-zA-Z0-9/]+', row['morph'])
                or not re.fullmatch(r'-|[123][mfcb][sp]', row['subject'])):
            raise ValueError(row)
        result[w] = row
    return result


def function(morph):
    part = main(morph)
    if part == 'Np':
        return 'n'
    if part.startswith('V'):
        return 'I' if part[2] in 'ca' else 'P' if part[2] in 'rs' else 'p'
    if part.startswith('Ac'):
        return 'z'
    return {'R': 'r', 'C': 'k', 'D': 'd', 'Tn': 'm', 'Pi': 'f'}.get(part, 'U')


class Followup:
    def __init__(self):
        self.glosses = forms('eruvin-glosses')
        self.plurals = forms('eruvin-plurals')
        self.pending = {}
        for r in table('eruvin-revisions'):
            if r['ref'] in self.pending or r['role'] not in ROLES or not r['note']:
                raise ValueError(r)
            self.pending[r['ref']] = r
        self.remaining = Counter({w: int(r['count']) for w, r in self.glosses.items()})
        self.plural_counts = Counter({w: int(r['count']) for w, r in self.plurals.items()})
        self.audit = []

    def apply(self, key, word, status, options, previous_match):
        ref = f'{key[0]}:{key[1]}.{key[2]}'
        prior = options[0]
        lemma, morph, source, gloss, role, note, subject = prior
        kind = ''
        revision = self.pending.pop(ref, None)
        form = None
        if not gloss:
            form = self.glosses[word]
            self.remaining[word] -= 1
            kind = 'Formglosse'
        elif status in UNCERTAIN and word in self.plurals:
            form = self.plurals[word]
            self.plural_counts[word] -= 1
            kind = 'Plural'
        updated = status
        if revision:
            if word != clean(revision['word']) or status in ('eruvin-context', 'eruvin-terminal'):
                raise ValueError((ref, word, status))
            kind = 'Einzellesung'
            updated = 'eruvin-terminal'
            new = reading(revision['lemma'], revision['morph'], 'Eruvin · KI-Einzellesung',
                          revision['gloss'], ROLES[revision['role']], revision['note'])
        elif form:
            if form['lemma'] != '-' and (form['lemma'], form['morph'], form['subject'].strip('-')) != (
                    lemma, morph, subject):
                lemma, morph, subject = form['lemma'], form['morph'], form['subject'].strip('-')
                role = ROLES[function(morph)]
                note = 'Formanalyse und Satzfunktion bleiben vorläufig.'
                source = 'Eruvin · erneuter Formvorschlag'
                kind += ' und Analyse'
            new = reading(lemma, morph, source, form['gloss'], role,
                          (note + ' Deutsche Formglosse als Vorschlag.').strip(), subject)
        else:
            new = prior
        self.audit.append((*key, status, json.dumps(options, ensure_ascii=False), int(previous_match), kind))
        return updated, (new, *options[1:])

    def save(self, db):
        if self.pending or any(self.remaining.values()) or any(self.plural_counts.values()):
            raise ValueError((list(self.pending), [(w,n) for c in (self.remaining,self.plural_counts)
                                                   for w,n in c.items() if n]))
        db.execute("""CREATE TABLE eruvin_nachpruefung(
            blatt TEXT, segment INTEGER, wort_nr INTEGER, status TEXT, vorher TEXT,
            bisheriger_treffer INTEGER, aenderung TEXT, PRIMARY KEY(blatt,segment,wort_nr))""")
        db.executemany('INSERT INTO eruvin_nachpruefung VALUES(?,?,?,?,?,?,?)', self.audit)
