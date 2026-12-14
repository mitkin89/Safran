"""Reproduce the sample and replay corrections against the pre-audit Berakhot readings."""
import hashlib
import re

from gemara_analysis import reading
from gemara_evidence import table
from gemara_followup import signature

SEED = '806227ec51d1e89819939e4912a2375fa305da34'
VERDICTS = {'E':'Fehler korrigiert','P':'Präzisiert','U':'Offene Abweichung',
            'V':'Vertretbar','M':'Übereinstimmung'}
SCHEMA = """
CREATE TABLE blindprobe(nr INTEGER PRIMARY KEY, blatt TEXT, segment INTEGER, wort_nr INTEGER,
    lemma TEXT, morph TEXT, funktion TEXT, bedeutung TEXT, urteil TEXT, begruendung TEXT,
    UNIQUE(blatt,segment,wort_nr));
CREATE TABLE vor_blindprobe(blatt TEXT, segment INTEGER, wort_nr INTEGER,
    lemma TEXT, morph TEXT, funktion TEXT, bedeutung TEXT, subjekt TEXT, status TEXT,
    PRIMARY KEY(blatt,segment,wort_nr));
CREATE TABLE abgleich(nr INTEGER PRIMARY KEY REFERENCES blindprobe(nr), ergebnis TEXT, begruendung TEXT);
CREATE TABLE korrektur(blatt TEXT, segment INTEGER, wort_nr INTEGER, urteil TEXT, begruendung TEXT,
    PRIMARY KEY(blatt,segment,wort_nr));
"""


def sample(refs):
    def rank(ref):
        return hashlib.sha256((SEED+'|'+ref).encode('utf-8')).digest()
    return sorted(refs,key=rank)[:1000]


def keyed(name):
    rows = {}
    for row in table(name):
        if row['ref'] in rows:
            raise ValueError(row)
        rows[row['ref']] = row
    return rows


class BlindReview:
    def __init__(self,roles):
        self.roles = roles
        self.votes = keyed('blind')
        self.patches = keyed('corrections')
        self.decisions = keyed('decisions')
        if set(self.decisions)!={k for k,v in self.votes.items() if v['verdict']=='U'}:
            raise ValueError('Decisions must match the unresolved blind sample')
        self.results = []
        self.seen = []
        self.before = []
        self.audit = []
        self.edits = []
        self.updates = []

    def apply(self, position, word, status, options):
        ref = f'{position[0]}:{position[1]}.{position[2]}'
        self.seen.append(ref)
        vote = self.votes.get(ref)
        change = self.patches.pop(ref,None)
        if not (vote or change):
            return status,options
        best = options[0]
        for row in (vote,change):
            if row and (row['word']!=word or row['hash']!=signature([best]) or not row['reason']):
                raise ValueError(f'Blind review input changed at {ref}')
        self.before.append((*position,best[0],best[1],best[4],best[3],best[6],status))
        if vote:
            if (vote['verdict'] in ('E','P'))!=bool(change) or (change and change['verdict']!=vote['verdict']):
                raise ValueError(ref)
            self.audit.append((int(vote['id']),*position,vote['lemma'],vote['morph'],
                               self.roles[vote['role']],vote['gloss'],VERDICTS[vote['verdict']],vote['reason']))
        if ref in self.decisions:
            row = self.decisions.pop(ref)
            if row['id']!=vote['id'] or row['word']!=word or not row['reason']:
                raise ValueError(ref)
            role = self.roles[row['role']]
            source = 'Berakhot · KI-Abgleich nach Blindprüfung'
            result = []
            for prefix in ('','alt_'):
                lemma,code,gloss = (row[prefix+k] for k in ('lemma','morph','gloss'))
                if prefix and lemma==code==gloss=='-':
                    continue
                if not re.fullmatch('[HA][a-zA-Z0-9/]+',code) or not lemma or not gloss:
                    raise ValueError(ref)
                result.append(reading(lemma,code,source,gloss,role,row['reason']))
            paired = status.startswith('pair-')
            if len(result)==2:
                outcome = 'Mehrdeutig'
                label = 'pair-multiple' if paired else 'ambiguous'
            else:
                outcome = 'Entschieden'
                label = 'pair-judged' if paired else 'resolved'
            if outcome!=row['outcome'] or len(set(result))!=len(result):
                raise ValueError(ref)
            self.results.append((int(row['id']),outcome,row['reason']))
            self.updates.append((label,*position,status))
            return label,tuple(result)
        if not change:
            return status,options
        if change['verdict'] not in ('E','P') or len(options)!=1:
            raise ValueError(ref)
        lemma,code,gloss,role,subject = (change[k] for k in ('lemma','morph','gloss','role','subject'))
        if not re.fullmatch('[HA][a-zA-Z0-9/]+',code) or '-' in (lemma,gloss,role):
            raise ValueError(ref)
        source = 'Berakhot · '+('KI-Blindprüfung' if vote else 'Parallelprüfung nach KI-Blindprobe')
        updated = reading(lemma,code,source,gloss,role,change['reason'],'' if subject=='-' else subject)
        if signature([updated])==signature([best]):
            raise ValueError(f'Empty correction at {ref}')
        label = 'pair-judged' if status.startswith('pair-') else 'resolved'
        self.edits.append((*position,VERDICTS[change['verdict']],change['reason']))
        self.updates.append((label,*position,status))
        return label,(updated,)

    def save(self, db):
        ordered = sorted(self.votes,key=lambda ref:int(self.votes[ref]['id']))
        if self.decisions or self.patches or len(self.seen)!=66587 or len(self.audit)!=1000 or ordered!=sample(self.seen):
            raise ValueError('Blind sample or correction set does not match the retained text')
        if sorted(row[0] for row in self.audit)!=list(range(1,1001)):
            raise ValueError('Missing blind review IDs')
        result = db.executemany("""UPDATE gegenpruefung SET entscheidung=?
             WHERE blatt=? AND segment=? AND wort_nr=? AND entscheidung=?""",self.updates)
        if result.rowcount!=len(self.edits)+len(self.results):
            raise ValueError('Prior decision does not match the blind audit')
        db.executemany('INSERT INTO vor_blindprobe VALUES(?,?,?,?,?,?,?,?,?)',self.before)
        db.executemany('INSERT INTO blindprobe VALUES(?,?,?,?,?,?,?,?,?,?)',self.audit)
        db.executemany('INSERT INTO korrektur VALUES(?,?,?,?,?)',self.edits)
        db.executemany('INSERT INTO abgleich VALUES(?,?,?)',self.results)
