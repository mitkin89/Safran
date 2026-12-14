"""Position-specific Shabbat readings and provisional amendments after the Mishnah filter."""

import re

import gemara_opening
from gemara_analysis import reading
from gemara_evidence import table

STATUS = 'shabbat-context'
PAGES = {'2a', '2b', '3a', '3b', '4a', '4b', '5a', '5b'}


def review(rows):
    return gemara_opening.review(rows, 'Shabbat', PAGES)


class Followup:
    """Apply only after the first pass, without changing its confidence label or training data."""

    def __init__(self):
        self.roles = {r['code']: r['role'] for r in table('roles')}
        self.pending = {}
        for row in table('shabbat-followup'):
            key = row['ref']
            parts = row['lemma'], row['morph'], row['role']
            if (
                not row['gloss']
                or row['gloss'] == '-'
                or key in self.pending
                or row['subject'] not in ('-', '1cs')
                or (row['subject'] != '-' and row['morph'] == '-')
                or (
                    parts != ('-', '-', '-')
                    and (
                        '-' in parts
                        or not re.fullmatch('[HA][a-zA-Z0-9/]+', row['morph'])
                        or row['role'] not in self.roles
                    )
                )
            ):
                raise ValueError(f'Invalid Shabbat follow-up at {key}')
            self.pending[key] = row

    def apply(self, key, word, status, options):
        row = self.pending.pop(key, None)
        if row is None:
            return options
        if word != row['word'] or status in (STATUS, 'shabbat-terminal') or len(options) != 1:
            raise ValueError(f'Shabbat follow-up mismatch at {key}')
        lemma, morph, source, gloss, role, note, subject = options[0]
        if row['lemma'] == '-':
            if gloss:
                raise ValueError(f'Shabbat gloss already present at {key}')
            note = (
                note + ' ' if note else ''
            ) + 'Ergänzte Wortbedeutung als Vorschlag. Die Grammatik bleibt vorläufig.'
        else:
            if subject:
                raise ValueError(f'Check subject clitic at {key}')
            lemma, morph, role = row['lemma'], row['morph'], self.roles[row['role']]
            subject = row['subject'].strip('-')
            source = 'Schabbat · erneuter Formvorschlag'
            note = 'Vorläufige Zuordnung nach erneuter Durchsicht.'
        if row['note'] != '-':
            note += ' ' + row['note']
        return (reading(lemma, morph, source, row['gloss'], role, note, subject),)

    def finish(self):
        if self.pending:
            raise ValueError(f'Unused Shabbat amendment at {next(iter(self.pending))}')


class Revisions:
    """Corrections keyed to a specific reading, never reused for model training."""

    def __init__(self):
        self.roles = {r['code']: r['role'] for r in table('roles')}
        self.pending = {}
        for row in table('shabbat-revisions'):
            key = row['ref']
            tags = row['morph'][1:].split('/')
            if (
                key in self.pending
                or not all(row.values())
                or row['role'] not in self.roles
                or row['subject'] not in ('-', '1cp')
                or not re.fullmatch('[HA][a-zA-Z0-9/]+', row['morph'])
                or sum(not tag.startswith('S') for tag in tags) != len(row['lemma'].split('/'))
                or (row['subject'] == '1cp' and not any(re.fullmatch('V.rmpa', t) for t in tags))
            ):
                raise ValueError(f'Invalid Shabbat revision at {key}')
            self.pending[key] = row

    def apply(self, key, word, status, options):
        row = self.pending.pop(key, None)
        if row is None:
            return options
        if (
            word != row['word']
            or status in (STATUS, 'shabbat-terminal')
            or len(options) != 1
            or options[0][:2] != (row['prior_lemma'], row['prior_morph'])
            or (options[0][6] and options[0][6] != row['subject'])
        ):
            raise ValueError(f'Shabbat revision mismatch at {key}')
        return (reading(
            row['lemma'], row['morph'], 'Schabbat · erneuter Kontextvorschlag',
            row['gloss'], self.roles[row['role']], row['note'], row['subject'].strip('-')
        ),)

    def finish(self):
        if self.pending:
            raise ValueError(f'Unused Shabbat revision at {next(iter(self.pending))}')
