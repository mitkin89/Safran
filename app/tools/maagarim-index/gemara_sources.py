"""Concordances for the chosen reading. No reference changes the choice by itself."""
from collections import defaultdict
from functools import lru_cache
import re

from build_lexicon import shared
from gemara_analysis import academy, sublemma
from gemara_comparison import skeleton, verbal_code
from gemara_evidence import clean, table


def academy_check(record, lemma, morph):
    if not record:
        return '', ''
    _, items, variant, rule = record
    analyses = list(academy(items))
    if not analyses:
        return '', ''
    evidence = ' | '.join(dict.fromkeys(a[5] for a in analyses))
    if variant or rule:
        return 'Abweichende Textform', evidence
    head = sublemma(lemma)
    close = False
    for base, code, *_ in analyses:
        key = sublemma(base)
        if key != head and not (code and key.endswith('י') and key[:-1]+'ה'==head):
            if not code and len(head)>=3 and re.sub('[יו]','',key)==re.sub('[יו]','',head):
                close = True
            continue
        if not code:
            return 'Grundform vergleichbar', evidence
        verb = verbal_code(morph)
        if verb.startswith(code[1:]):
            return 'Grundform und Verbmerkmale vergleichbar', evidence
        if len(verb)>=3 and len(code)>=4 and verb[:2]==code[1:3] and (
            (verb[2],code[3]) in {('j','i'),('w','i'),('q','p'),('s','r')}):
            return 'Abweichende Feingliederung der Verbform', evidence
        return 'Verbmerkmale abweichend', evidence
    if close:
        return 'Ähnliche Konsonantenschreibung', evidence
    return 'Anderer Lemmaansatz', evidence


STEMS = {'Pe':'q','Pa':'p','Af':'a','Itpe':'i','Itpa':'P','Itpe/Itpa':'iP','Ittaf':'w'}
FORMS = {'prefix':'i','suffix':'p','active':'r','participial':'r','passive':'s',
         'imperative':'v','infinitive':'c'}


def matches_pattern(row, lemma, code, clitic):
    """Match only the same stem, conjugation, and specified pronoun features."""
    if not code.startswith('A'):
        return False
    if row['root']!='-' and sublemma(lemma)!=row['root']:
        return False
    parts = code[1:].split('/')
    person = row['subject']
    if row['class'] == 'personal':
        return len(parts)==1 and parts[0]=='Pp'+person
    if row['class'] == 'demonstrative':
        return len(parts)==1 and parts[0].startswith('Pd') and parts[0].endswith(person)
    if row['class'] == 'prepositional':
        return parts == ['R','Sp'+row['object']]
    if row['stem'] not in STEMS or row['form'] not in FORMS:
        return False
    verb = verbal_code(code)
    if len(verb)<3 or verb[1] not in STEMS[row['stem']] or verb[2]!=FORMS[row['form']]:
        return False
    if len(parts)!=1 or row['object']!='-':
        return False
    if person=='-':
        return True
    if verb[2] in 'rs':
        if clitic:
            return person == clitic
        return (len(person)==2 or person.startswith('3')) and person[-2:]==verb[3:5]
    return person==verb[3:]


class Sources:
    def __init__(self):
        self.paradigms = defaultdict(list)
        self.book = defaultdict(list)
        self.quotes = defaultdict(list)
        self.rows = []
        for name in ('strong','weak','suffix'):
            for r in table(name):
                if not re.search('unsicher|Zauber|GBA|Anan|HPS',r['note']):
                    self.paradigms[r['pattern']].append(r)
        for r in table('frequent'):
            if 'Sokoloff' in r['ref'] or 'Siegal' in r['ref']:
                key = (clean(r['word']),skeleton(r['lemma']),r['morph'])
                self.book[key].append(r['ref'])
        for r in table('parallels'):
            author = r['source']
            if author not in ('Sokoloff','Siegal'):
                raise ValueError(r)
            volume = ' '+r['volume'] if author=='Sokoloff' else ''
            cite = author+' · PDF'+volume+' · Blatt '+r['pdf']
            for i,word in enumerate(r['phrase'].split(),int(r['start'])):
                self.quotes[r['segment']+'.'+str(i)].append((word,cite))
            if int(r['end'])-int(r['start'])+1!=len(r['phrase'].split()):
                raise ValueError(r)

    @lru_cache(maxsize=50000)
    def lookup(self, word, lemma, code, subject):
        pages = {int(r['page']) for r in self.paradigms.get(shared.key(word),())
                 if matches_pattern(r,lemma,code,subject)}
        refs = self.book.get((word,skeleton(lemma),code),())
        return ', '.join(map(str,sorted(pages))), ' · '.join(dict.fromkeys(refs))

    def add(self, daf, number, i, word, record, first):
        ref = f'{daf}:{number}.{i}'
        lemma, morph, *_, subject = first
        academy_status, evidence = academy_check(record,lemma,morph)
        pages, printed = self.lookup(word,lemma,morph,subject)
        quotes = self.quotes.pop(ref,[])
        if any(shared.key(w)!=shared.key(word) for w,_ in quotes):
            raise ValueError((ref,word,quotes))
        parallel = ' | '.join(dict.fromkeys(cite for _,cite in quotes))
        self.rows.append((daf,number,i,academy_status,evidence,pages,printed,parallel))
        return pages, printed, parallel

    def save(self, db):
        if self.quotes:
            raise ValueError(list(self.quotes)[:3])
        db.executemany('INSERT INTO quellenabgleich VALUES(?,?,?,?,?,?,?,?)',self.rows)
