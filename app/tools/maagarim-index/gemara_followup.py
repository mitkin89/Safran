"""Apply the final case-by-case pass to the fixed Berakhot review queue."""
import hashlib
import json
import re

from gemara_analysis import reading
from gemara_evidence import table

SCHEMA = """
CREATE TABLE nachpruefung(blatt TEXT, segment INTEGER, wort_nr INTEGER, vorher TEXT,
    vorher_funktion TEXT, vorher_lesarten TEXT, auswahl INTEGER, entscheidung TEXT,
    begruendung TEXT, PRIMARY KEY(blatt,segment,wort_nr));
"""

def signature(options):
    fields = [[v[0],v[1],v[3],v[4],v[6]] for v in options]
    return hashlib.sha256(json.dumps(fields,ensure_ascii=False).encode()).hexdigest()[:16]


def review_required(status, options):
    return len(options)>1 or status in ('pair-check','partial') or options[0][4].startswith('Satzfunktion unsicher')


class FollowUp:
    def __init__(self, roles):
        self.roles = roles
        self.pending = {}
        self.log = []
        self.updates = []
        for row in table('adjudication'):
            ref = row['ref']
            if ref in self.pending or not row['reason'].strip():
                raise ValueError(ref)
            self.pending[ref] = row

    def apply(self, position, word, status, options):
        ref = f'{position[0]}:{position[1]}.{position[2]}'
        if not review_required(status,options):
            return status,options
        row = self.pending.pop(ref)
        if row['word']!=word or row['hash']!=signature(options):
            raise ValueError(f'Original readings differ at {ref}')
        mode = row['decision']
        idx = int(row['choice'])
        if mode not in ('select','keep','unsure') or not 1<=idx<=len(options):
            raise ValueError(ref)
        if mode=='keep' and len(options)<2:
            raise ValueError(ref)
        original = options[idx-1]
        lemma, morph, source, gloss, _, note, subject = original
        if row['lemma']!='-':
            lemma = row['lemma']
        if row['morph']!='-':
            morph = row['morph']
        if row['gloss']!='-':
            gloss = row['gloss']
        if row['subject']!='-':
            subject = '' if row['subject']=='0' else row['subject']
        if not (lemma and gloss and re.fullmatch('[HA][a-zA-Z0-9/]+',morph)):
            raise ValueError((ref,lemma,morph,gloss))
        role = options[0][4] if row['role']=='-' else self.roles[row['role']]
        if not role:
            raise ValueError(ref)
        changed = (lemma,morph,subject)!=(original[0],original[1],original[6])
        if changed:
            source = 'Berakhot · KI-Einzelprüfung'
        elif idx==1 and original[3]!=gloss:
            source += ' · Glosse im Satz'
        # An alternative promoted to first place must not inherit comments on
        # the rejected reading. Keep specific earlier explanations where valid.
        preserve = idx==1 and not changed and mode=='keep' and row['gloss']=='-'
        note = note if preserve else ''
        note = ' · '.join(filter(None,[row['reason'],note]))
        best = reading(lemma,morph,source,gloss,role,note,subject)
        retained = []
        if mode=='keep':
            for j,opt in enumerate(options,1):
                if j==idx:
                    continue
                if (opt[0],opt[1],opt[6])==(lemma,morph,subject):
                    raise ValueError(f'Duplicate alternative at {ref}')
                retained.append(opt)
        earlier = '\n'.join(' · '.join(filter(None,[v[0],v[1],v[6],v[3]])) for v in options)
        decision = {'keep':'Mehrere Lesarten','unsure':'Form unsicher','select':'Eine Lesart'}[mode]
        self.log.append((*position,status,options[0][4],earlier,idx,decision,row['reason']))
        if status.startswith('pair-'):
            label = {'keep':'pair-multiple','unsure':'pair-check','select':'pair-judged'}[mode]
        else:
            label = {'keep':'ambiguous','unsure':'partial','select':'resolved'}[mode]
        self.updates.append((label,*position,status))
        return label,(best,*retained)

    def save(self, db):
        if self.pending:
            raise ValueError(f'Unused follow-up decisions: {list(self.pending)[:3]}')
        updates = db.executemany("""UPDATE gegenpruefung SET entscheidung=?
            WHERE blatt=? AND segment=? AND wort_nr=? AND entscheidung=?""",self.updates)
        if updates.rowcount!=len(self.log):
            raise ValueError('Mismatch in earlier audit decisions')
        db.executemany('INSERT INTO nachpruefung VALUES(?,?,?,?,?,?,?,?,?)',self.log)
