"""Replay two independent selections on the same frozen set of Berakhot proposals."""
import hashlib
import json
import re

from gemara_analysis import reading
from gemara_comparison import skeleton
from gemara_evidence import clean, table
from gemara_sources import Sources
from gemara_blind import BlindReview, SCHEMA as BLIND_SCHEMA
from gemara_followup import FollowUp, SCHEMA as FOLLOWUP_SCHEMA

LABELS = {
    'pair-same':'KI-Gegenprüfung · gleiche Formanalyse',
    'pair-judged':'KI-Gegenprüfung · mit Entscheidung',
    'pair-multiple':'KI-Gegenprüfung · mehrere Lesarten',
    'pair-check':'KI-Gegenprüfung · unsichere Lesart',
}

SCHEMA = FOLLOWUP_SCHEMA + BLIND_SCHEMA + """
CREATE TABLE satzpruefung(blatt TEXT, segment INTEGER, wort_nr INTEGER, prioritaet INTEGER,
    vorschlaege INTEGER, wahl_a INTEGER, wahl_b INTEGER, funktion_a TEXT, funktion_b TEXT,
    aenderung_a TEXT, aenderung_b TEXT, unsicher_a INTEGER, unsicher_b INTEGER,
    gleiche_form INTEGER, gleiche_funktion INTEGER, auswahl TEXT, begruendung TEXT,
    PRIMARY KEY (blatt,segment,wort_nr));
CREATE TABLE quellenabgleich(blatt TEXT, segment INTEGER, wort_nr INTEGER,
    akademie_abgleich TEXT, akademie_beleg TEXT, paradigma TEXT, formbeleg TEXT, parallelstelle TEXT,
    PRIMARY KEY (blatt,segment,wort_nr));
"""


def fingerprint(options):
    # The proposal numbers refer to the displayed lemma, code, gloss and clitic.
    data = [[o[0],o[1],o[3],o[6]] for o in options]
    return hashlib.sha256(json.dumps(data,ensure_ascii=False).encode()).hexdigest()[:16]


def priority(n, first, second):
    return (1 if n>1 else 2) if first!=second else (3 if n>1 else 4)


def form(opt):
    return skeleton(opt[0]),opt[1],opt[6]


def edit(option, change):
    if not change:
        return option
    lm,code,src,gloss,role,note,sub = option
    lemma,morph,translation,hint,subject = change
    if (lemma and lemma!=lm) or (morph and morph!=code):
        src, role, note = 'Berakhot · Analyse im Satz','', ''
        if morph and not re.search('V.[rs]',morph):
            sub = ''
    elif translation and translation!=gloss:
        src += ' · Glosse im Satz'
    return reading(lemma or lm,morph or code,src,translation or gloss,role,hint or note,
                   '' if subject=='0' else subject or sub)


def view(option, role, unsure):
    return ' · '.join(filter(None,[option[3], role, 'Subjektklitikon '+option[6] if option[6] else '',
                                   'unsicher' if unsure else '']))


class SentenceReview:
    def __init__(self):
        self.roles = {r['code']:r['role'] for r in table('roles')}
        self.reasons = {r['code']:r['reason'] for r in table('reasons')}
        self.votes = {}
        self.edits = {}
        self.sources = Sources()
        self.followup = FollowUp(self.roles)
        self.blind = BlindReview(self.roles)
        self.pairs = []
        self.rows = []
        for r in table('ballots'):
            ref = r['ref']
            if ref in self.votes or r['status'] not in LABELS or r['reason'] not in self.reasons:
                raise ValueError(r)
            self.votes[ref] = r
        for r in table('amendments'):
            key = r['ref'],r['reader']
            if key in self.edits or key[0] not in self.votes or key[1] not in ('A','B','E'):
                raise ValueError(r)
            self.edits[key] = tuple('' if r[k]=='-' else r[k]
                                    for k in ('lemma','morph','gloss','note','subject'))

    def apply(self, position, word, record, status, options, context):
        daf, segment, i = position
        ref = f'{daf}:{segment}.{i}'
        if status not in ('agree','resolved','ambiguous','partial'):
            row = self.votes.pop(ref)
            if row['word']!=word or row['hash']!=fingerprint(options):
                raise ValueError(f'Proposals differ at {ref}')
            readings, roles, choices, marks, corrections = {},[],[],[],[]
            for tag in ('A','B'):
                value = row[tag]
                if not re.fullmatch(r'[1-9][a-zA-Z]\??',value):
                    raise ValueError((ref,value))
                idx = int(value[0])
                choices.append(idx)
                roles.append(self.roles[value[1]])
                marks.append(int(value.endswith('?')))
                change = self.edits.pop((ref,tag),None)
                corrections.append(' · '.join(filter(None,change)) if change else '')
                readings[tag] = edit(options[idx-1],change)
            a,b = readings.values()
            same = form(a)==form(b)
            kind = row['status']
            if kind=='pair-same' and (not same or any(marks)):
                raise ValueError(ref)
            selected = row['pick']
            def chosen(key):
                return readings[key] if key in readings else options[int(key)-1]
            role = self.roles[row['role']]
            best = edit(chosen(selected),self.edits.pop((ref,'E'),None))
            if kind=='pair-same' and form(best)!=form(a):
                raise ValueError(ref)
            why = self.reasons[row['reason']]
            lm,code,src,gloss,oldrole,note,sub = best
            if not (lm and gloss and code.startswith(('A','H'))):
                raise ValueError((ref,best))
            if status.startswith('pilot-') and 'Pilot' not in src:
                src += ' · Pilot 2a–10b'
            if oldrole and oldrole!=role and row['role']!='U' and not oldrole.startswith(('Pronominalsuffix','Suffixkonjugation')):
                role = oldrole if role.lower() in oldrole.lower() else role+' · '+oldrole
            if why and row['reason'] not in ('same','role','gloss','manual'):
                note = ' · '.join(filter(None,(note,why)))
            picked = [reading(lm,code,src,gloss,role,note,sub)]
            if row['alt']!='-':
                for key in row['alt'].split(','):
                    alt = chosen(key)
                    if form(alt) not in [form(o) for o in picked]:
                        picked.append(alt)
            if (len(picked)>1)!=(kind=='pair-multiple'):
                raise ValueError((ref,kind,picked))
            self.pairs.append((*position,word,*a[:2],view(a,roles[0],marks[0]),
                               *b[:2],view(b,roles[1],marks[1]),kind))
            self.rows.append((*position,priority(len(options),*context),len(options),*choices,*roles,
                              *corrections,*marks,int(same),int(roles[0]==roles[1]),selected,why))
            status,options = kind,tuple(picked)
        status,options = self.followup.apply(position,word,status,options)
        status,options = self.blind.apply(position,word,status,options)
        pages,book,links = self.sources.add(*position,clean(word),record,options[0])
        if status in LABELS and (book or links):
            lm,code,src,gloss,role,note,sub = options[0]
            if book and book not in src:
                src += ' · Formbeleg '+book
            if links:
                src += ' · Textvergleich '+links
            options = (reading(lm,code,src,gloss,role,note,sub),*options[1:])
        return status,options,pages

    def save(self, db):
        if self.votes or self.edits:
            raise ValueError((list(self.votes)[:3],list(self.edits)[:3]))
        db.executemany('INSERT INTO satzpruefung VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',self.rows)
        db.executemany('INSERT INTO gegenpruefung VALUES(?,?,?,?,?,?,?,?,?,?,?)',self.pairs)
        self.followup.save(db)
        self.blind.save(db)
        self.sources.save(db)
