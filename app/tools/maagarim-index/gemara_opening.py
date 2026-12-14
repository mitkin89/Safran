"""Position-specific readings of the opening pages, after the general Mishnah filter."""

import re

from build_lexicon import reference
from gemara_analysis import reading
from gemara_evidence import table

LABELS = {'Shabbat': 'Schabbat · KI-Einzelprüfung im Satz', 'Eruvin': 'Eruvin · KI-Einzellesung im Satz'}
ERUVIN_PAGES = {f'{daf}{side}' for daf in range(2, 6) for side in 'ab'}


def review(rows, title, pages):
    """Check every retained position, including explicitly masked short quotations."""
    roles = {r['code']: r['role'] for r in table('roles')}
    pending = {}
    for entry in table(title.lower()):
        key = entry['ref']
        if key in pending:
            raise ValueError(f'Duplicate {title} review at {key}')
        pending[key] = entry
    filtered = rows.copy()
    analyses = {}
    for addr, (raw, stops, scripture) in rows.items():
        segment = reference('bavli', addr)
        if segment.split(':')[0] not in pages:
            continue
        words = list(raw)
        for i, word in enumerate(raw):
            if not word:
                continue
            key = f'{segment}.{i+1}'
            row = pending.pop(key, None)
            if not row or row['word'] != word:
                raise ValueError(f'{title} text changed at {key}')
            lemma, morph, sub, role, gloss, note = (
                row[k] for k in ('lemma', 'morph', 'subject', 'role', 'gloss', 'note')
            )
            if note == 'Mischna-Zitat' and lemma == morph == sub == role == gloss == '-':
                words[i] = ''
                continue
            if (
                not re.fullmatch('[HA][a-zA-Z0-9/]+', morph)
                or role not in roles
                or sub not in ('-', '1cs', '1cp', '2ms')
                or not lemma
                or not gloss
                or '-' in (lemma, gloss)
            ):
                raise ValueError(f'Invalid {title} analysis at {key}')
            analyses[addr, i] = reading(
                lemma,
                morph,
                LABELS[title],
                gloss,
                roles[role],
                '' if note == '-' else note,
                '' if sub == '-' else sub,
            )
        filtered[addr] = words, stops, scripture
    if pending:
        raise ValueError(f'Unused {title} review at {next(iter(pending))}')
    return filtered, analyses
