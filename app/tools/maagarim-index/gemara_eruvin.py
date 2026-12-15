"""Eruvin proposals and comparison with local grammar tables, never a book lookup."""
from functools import lru_cache
import json
import re

from build_lexicon import reference, GRAMMAR
from gemara_analysis import sublemma
from gemara_comparison import skeleton
from gemara_evidence import clean, table
from gemara_eruvin_review import Review, REVIEWED, UNRESOLVED
from gemara_opening import ERUVIN_PAGES
import gemara_shabbat_context as sc
from gemara_sources import Sources, academy_check

# Other tractates reuse the suggestion labels only.
LABELS = {
    'eruvin-rule': 'Eruvin · Kontextregel',
    'eruvin-match': 'Eruvin · Kontextvergleich',
    'eruvin-form': 'Eruvin · Formvorschlag',
    'eruvin-tentative': 'Eruvin · unsichere Analyse',
    'eruvin-extra': 'Eruvin · vorläufige Formanalyse',
    'eruvin-terminal': 'Eruvin · KI-Einzellesung am Beleg',
}

CARD_LABELS = {
    **LABELS,
    REVIEWED: 'Eruvin · KI-Einzelprüfung im Satz',
    UNRESOLVED: 'Eruvin · KI-Einzelprüfung · weiterhin unsicher',
}


class Model(sc.Model):
    def __init__(self, early):
        super().__init__(early, 'Eruvin')
        self.local = {}
        for r in table('eruvin-forms'):
            w = clean(r['word'])
            if (w in self.local or not r['lemma'] or not re.fullmatch('[HA][a-zA-Z0-9/]+', r['morph'])
                    or r['role'] not in sc.ROLES or r['subject'] not in ('-', '1cp', '1cs', '2ms', '2mp', '2fs')):
                raise ValueError(r)
            self.local[w] = r

    def choose(self, w, left, right, lang, status, options):
        if w in self.local and status != 'verse':
            r = self.local[w]
            return ('extra', r['lemma'], r['morph'], r['subject'].strip('-'), r['gloss'],
                    'Eruvin · Formenliste', 'Formvorschlag. Die Satzfunktion bleibt vorläufig.')
        return super().choose(w, left, right, lang, status, options)


def model(rows, reviewed):
    early = {addr: [(clean(w), reviewed.get((addr, i))) for i, w in enumerate(raw)]
             for addr, (raw, _, _) in rows.items() if reference('bavli', addr).split(':')[0] in ERUVIN_PAGES}
    return Model(early)


SCHEMA = """
CREATE TABLE eruvin_abgleich(
    blatt TEXT, segment INTEGER, wort_nr INTEGER, ausgangsstatus TEXT, vorher TEXT,
    maagarim TEXT, beleg TEXT, formvergleich TEXT, formquelle TEXT, paradigma TEXT,
    PRIMARY KEY(blatt,segment,wort_nr));
"""

# The older frequent-form table expresses these subjects only in the gloss.
CLITICS = {clean(w): '1cp' for w in ('עָסְקִינַן', 'בָּעֵינַן', 'אָמְרִינַן', 'קָאָמְרִינַן')}
CLITICS.update({clean(w): '1cs' for w in ('אָמֵינָא', 'יָדַעְנָא')})


class Comparison:
    def __init__(self, followup=None):
        self.followup = followup
        self.review = Review() if followup else None
        self.rows = []
        self.sources = Sources()
        self.grammar = {}
        for row in table('eruvin-grammar'):
            w = clean(row['word'])
            head, _, _, djba, siegal, _ = GRAMMAR[w]
            if w in self.grammar or sublemma(head) != sublemma(row['lemma']):
                raise ValueError(row)
            refs = [src + page for src, page in (('Sokoloff ', djba), ('Siegal ', siegal)) if page]
            self.grammar[w] = (row['lemma'], row['codes'].split(','), row['subject'].strip('-'), refs)

    @lru_cache(maxsize=30000)
    def compare_form(self, w, lemma, morph, subject):
        if not lemma or not morph:
            return 'Analyse offen', '', ''
        base = skeleton(lemma)
        pages, frequent = self.sources.lookup(w, lemma, morph, subject)
        refs = []
        result = 'Kein Formbeleg'
        if w in self.grammar:
            expected, codes, clitic, refs0 = self.grammar[w]
            if not morph.startswith('A'):
                result = 'Andere Sprachzuordnung'
            elif base != expected:
                result = 'Abweichender Lemmaansatz'
            elif morph not in codes or subject != clitic:
                result = 'Abweichende Merkmale'
            else:
                refs.extend(refs0)
        if frequent and CLITICS.get(w, '') == subject:
            refs.extend(frequent.split(' · '))
        if refs:
            result = 'Form vergleichbar'
        sources = {}
        for ref in refs:
            author, _, places = ref.partition(' ')
            if author in ('Siegal', 'Sokoloff'):
                sources.setdefault(author, {}).update(dict.fromkeys(places.split(', ')))
        citations = ' · '.join(author + ' ' + ', '.join(locations) for author, locations in sources.items())
        return result, citations, pages

    def check(self, daf, n, i, word, record, status, options, original):
        lemma, morph, _, _, _, note, subject = options[0] if options else ('',) * 7
        ma, evidence = academy_check(record, lemma, morph)
        if ma and not lemma:
            ma = 'Analyse offen'
        result, refs, pages = self.compare_form(word, lemma, morph, subject)
        if self.followup:
            old_match = bool(refs or pages or ma.startswith('Grundform'))
            status, options = self.followup.apply((daf, n, i), word, status, options, old_match)
            lemma, morph, _, _, _, note, subject = options[0]
            ma, evidence = academy_check(record, lemma, morph)
            result, refs, pages = self.compare_form(word, lemma, morph, subject)
        if options:
            first = self.with_hints(options[0], ma, result, refs, pages)
            rest = list(options[1:])
            if original[0] in ('multiple', 'formula', 'academy', 'variant') and len(original[1]) > 1:
                for a in original[1]:
                    if not any((skeleton(a[0]), a[1], a[6]) == (skeleton(b[0]), b[1], b[6])
                               for b in (first, *rest)):
                        rest.append(a)
            options = (first, *rest)
            if self.review:
                updated, options = self.review.apply((daf, n, i), word, status, options)
                if updated != status:
                    status = updated
                    lemma, morph, _, _, _, _, subject = options[0]
                    ma, evidence = academy_check(record, lemma, morph)
                    result, refs, pages = self.compare_form(word, lemma, morph, subject)
                    options = (self.with_hints(options[0], ma, result, refs, pages), *options[1:])
        self.rows.append((daf, n, i, original[0], json.dumps(original[1], ensure_ascii=False),
                          ma, evidence, result, refs, pages))
        return status, options, ''

    @staticmethod
    def with_hints(first, ma, result, refs, pages):
        hints = [first[5]]
        if refs:
            hints.append('Formvergleich · ' + refs)
        if pages:
            hints.append('Paradigma · Siegal S. ' + pages)
        if result == 'Abweichende Merkmale':
            hints.append('Abweichende Merkmale in der aramäischen Formentabelle.')
        if ma in ('Anderer Lemmaansatz', 'Verbmerkmale abweichend'):
            hints.append('Maʾagarim · ' + ma)
        return (*first[:5], ' '.join(filter(None, hints)), first[6])

    def save(self, db):
        if self.followup:
            self.followup.save(db)
            self.review.save(db)
        db.execute(SCHEMA)
        db.executemany('INSERT INTO eruvin_abgleich VALUES(?,?,?,?,?,?,?,?,?,?)', self.rows)
