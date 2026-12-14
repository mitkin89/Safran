"""Combine independent form evidence with the local Academy lemma.

All comparisons retain their source. A match here never becomes a second
reading or a judgement about the token's syntactic function.
"""
from collections import defaultdict
from functools import lru_cache

from build_lexicon import shared
from gemara_bible import pointed_forms
from gemara_evidence import clean, table


@lru_cache(maxsize=100000)
def skeleton(lemma):
    return '/'.join(shared.key(x) for x in lemma.split('/'))


def verbal_code(morph):
    return next((part for part in morph[1:].split('/') if part.startswith('V')), '')


def compatible(original, lemma, morph):
    """Match the lexical head, language and all specified stem/tense tags."""
    base, partial, _, _, _, label, _ = original
    if not morph.startswith('H'):
        return False
    verb = verbal_code(morph)
    expected, candidate = skeleton(base), skeleton(lemma).split('/')[-1]
    if partial:
        if not verb.startswith(partial[1:]):
            return False
        # The Academy uses final yod for roots conventionally written with he.
        if expected.endswith('י') and candidate == expected[:-1]+'ה':
            return True
    elif verb:
        return False
    if expected != candidate:
        return False
    last = next((p for p in reversed(morph[1:].split('/')) if not p.startswith('S')), '')
    if '[שם פרטי]' in label or last == 'Np':
        return '[שם פרטי]' in label and last == 'Np'
    for name, pos in (('מילת יחס','R'), ('מילת שלילה','Tn'), ('כינוי גוף','Pp'),
                      ('כינוי רמז','Pd'), ('תואר פועל','D')):
        if name in label and not last.startswith(pos):
            return False
    return True


class Comparisons:
    def __init__(self, pilot, reviewed):
        forms = defaultdict(dict)
        # Keep distinct vocalisations distinct, also in the biblical index.
        for word, choices in pilot.items():
            for (lemma, morph), ref in choices.items():
                if morph.startswith('H'):
                    forms[word].setdefault((skeleton(lemma),morph),ref)
        self.reviewed = defaultdict(dict)
        for word, status, choices in reviewed.values():
            if status == 'partial':
                continue
            key = clean(word)
            for lemma, morph, source, gloss, _, _, sub in choices:
                pair = (skeleton(lemma),morph)
                ref = source.split(' · ')[0]
                if morph.startswith('H'):
                    forms[key].setdefault(pair,ref)
                # No transfer of the sentence function, gloss or note.
                if status in ('agree','resolved'):
                    self.reviewed[key].setdefault(pair,(lemma,morph,ref,'','','',sub))
                else:
                    self.reviewed[key][pair] = None
        self.forms = dict(forms)
        self.hebrew = {clean(r['word']):(r['lemma'],r['morph'],r['gloss'])
                       for r in table('hebrew')}
        self.extra = defaultdict(dict)
        for row in table('additional'):
            key = clean(row['word'])
            lemma, morph = row['lemma'], row['morph']
            self.extra[key][lemma,morph] = (lemma,morph,row['ref'],row['gloss'],'',
                                         'Mögliche Lesart nach einer Vergleichsstelle',row['subject'].strip('-'))
        # OSHB's phrase matcher folds initial dagesh. Recover exact pointing
        # from the verse source for isolated word comparisons instead.
        self.bible = pointed_forms()

    @lru_cache(maxsize=100000)
    def enrich(self, word, original):
        if len(original) != 1:
            return None
        local = original[0]
        fixed = self.hebrew.get(word)
        if fixed and compatible(local,*fixed[:2]):
            lemma, code, gloss = fixed
            return (lemma, code, local[2]+' · Safran', gloss, '', local[5], '')
        choices = {pair:ref for pair,ref in self.forms.get(word,{}).items() if compatible(local,*pair)}
        for pair, ref in self.bible.get(word,{}).items():
            if compatible(local,*pair):
                choices.setdefault(pair, ref)
        if len(choices) != 1:
            return None
        (lemma,morph), ref = next(iter(choices.items()))
        if morph == local[1] or not lemma:
            return None
        return (lemma, morph, local[2]+' · Formvergleich '+ref, '', '', local[5], '')

    def supplement(self, word, aramaic, location):
        extra = self.extra.get(word)
        if extra:
            # The German sense belongs to its source sentence.
            return tuple(o if o[2].endswith(' · '+location) else
                         (*o[:3], '', '', 'Am Vergleichsort „'+o[3]+'“', o[6])
                         for o in extra.values() if not aramaic or o[1].startswith('A'))
        choices = self.reviewed.get(word)
        if choices and len(choices)==1:
            candidate = next(iter(choices.values()))
            if candidate and (not aramaic or candidate[1].startswith('A')):
                return (candidate,)
        return ()
