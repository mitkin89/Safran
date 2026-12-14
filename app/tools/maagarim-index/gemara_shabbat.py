"""Position-specific review of Shabbat 2a–5b, after the general Mishnah filter."""
import re

from build_lexicon import reference
from gemara_analysis import reading
from gemara_evidence import table

STATUS = 'shabbat-context'
PAGES = {'2a','2b','3a','3b','4a','4b','5a','5b'}


def review(rows):
    roles = {r['code']:r['role'] for r in table('roles')}
    pending = {}
    for entry in table('shabbat'):
        key = entry['ref']
        if key in pending:
            raise ValueError(f'Duplicate Shabbat review at {key}')
        pending[key] = entry
    filtered = rows.copy()
    analyses = {}
    for addr,(raw,stops,scripture) in rows.items():
        segment = reference('bavli',addr)
        if segment.split(':')[0] not in PAGES:
            continue
        words = list(raw)
        for i,word in enumerate(raw):
            if not word:
                continue
            key = f'{segment}.{i+1}'
            row = pending.pop(key,None)
            if not row or row['word']!=word:
                raise ValueError(f'Shabbat text changed at {key}')
            lemma,morph,sub,role,gloss,note = (row[k] for k in ('lemma','morph','subject','role','gloss','note'))
            if note=='Mischna-Zitat' and lemma==morph==sub==role==gloss=='-':
                words[i] = ''
                continue
            if (not re.fullmatch('[HA][a-zA-Z0-9/]+',morph) or role not in roles
                    or sub not in ('-','1cs','1cp') or not lemma or not gloss or '-' in (lemma,gloss)):
                raise ValueError(f'Invalid Shabbat analysis at {key}')
            analyses[addr,i] = reading(lemma,morph,'Schabbat · KI-Einzelprüfung im Satz',gloss,
                                       roles[role],'' if note=='-' else note,'' if sub=='-' else sub)
        filtered[addr] = words,stops,scripture
    if pending:
        raise ValueError(f'Unused Shabbat review at {next(iter(pending))}')
    return filtered,analyses
