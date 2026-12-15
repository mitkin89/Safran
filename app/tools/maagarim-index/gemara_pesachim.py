"""Shared proposals for Bavli tractates from Pesachim through Niddah. Keep source readings distinct from morphological suggestions."""
from collections import defaultdict
import re

from gemara_berakhot import incomplete
import gemara_eruvin as er
from gemara_eruvin_review import YomaReview
import gemara_shabbat_context as sc
from gemara_evidence import book_slug, clean, table
from gemara_analysis import reading

NESIKIN = {
    'Bava Kamma': 'Bava Kamma', 'Bava Metzia': 'Bava Metzia', 'Bava Batra': 'Bava Batra',
    'Sanhedrin': 'Sanhedrin', 'Makkot': 'Makkot', 'Shevuot': 'Schewuot',
    'Avodah Zarah': 'Avoda Sara', 'Horayot': 'Horajot',
}
KODASCHIM = {
    'Zevachim': 'Sewachim', 'Menachot': 'Menachot', 'Chullin': 'Chullin',
    'Bekhorot': 'Bechorot', 'Arakhin': 'Arachin', 'Temurah': 'Temura',
    'Keritot': 'Keritot', 'Meilah': 'Meila', 'Tamid': 'Tamid',
}
WITH_PENDING = {**NESIKIN, **KODASCHIM, 'Niddah': 'Niddah'}
TITLES = {
    'Pesachim': 'Pessachim', 'Yoma': 'Joma', 'Sukkah': 'Sukka',
    'Beitzah': 'Beitza', 'Rosh Hashanah': 'Rosch Haschana', 'Taanit': 'Taanit',
    'Megillah': 'Megilla', 'Moed Katan': 'Moed Katan', 'Chagigah': 'Chagiga',
    'Yevamot': 'Jevamot', 'Ketubot': 'Ketubot', 'Nedarim': 'Nedarim', 'Nazir': 'Nazir', 'Sotah': 'Sota', 'Gittin': 'Gittin',
    'Kiddushin': 'Kidduschin',
    **WITH_PENDING,
}
CARD_LABELS = {
    title: {k.replace('eruvin-', book_slug(title) + '-'): v.replace('Eruvin', label)
            for k, v in (er.CARD_LABELS if title == 'Yoma' else er.LABELS).items()}
    for title, label in TITLES.items()
}
for title, label in WITH_PENDING.items():
    CARD_LABELS[title].update({
        book_slug(title) + '-open': label + ' · Analyse offen',
        book_slug(title) + '-partial': label + ' · unvollständiger Vorschlag',
    })


def comparison_table(title):
    if title not in ('Eruvin', *TITLES):
        raise ValueError(title)
    return book_slug(title).replace('-', '_') + '_abgleich'


def training_segments():
    # Only the address-bound Eruvin opening. Never join context across a masked position.
    segments = defaultdict(list)
    for r in table('eruvin'):
        ref, i = r['ref'].split('.')
        seq = segments[ref]
        if len(seq) >= int(i):
            raise ValueError(f'Unordered Eruvin training row {r["ref"]}')
        while len(seq) < int(i) - 1:
            seq.append(('', None))
        if r['lemma'] == '-':
            seq.append(('', None))
        else:
            seq.append((clean(r['word']), reading(r['lemma'], r['morph'], 'Eruvin', r['gloss'],
                        sc.ROLES[r['role']], '', r['subject'].strip('-'))))
    return segments


# The shared role model sees many reported sayings. Outside speech formulas,
# keep the broader predicate label instead of calling any frequent verb a speech verb.
SPEECH = {'אמר', 'תני', 'שאל', 'דרש', 'קרא', 'קרי', 'ענה', 'עני', 'תוב', 'הגיד'}


def proposal_role(lemma, morph, key):
    base = sc.plain(lemma.split('/')[-1])
    if key == 'v' and base not in SPEECH:
        return 'p'
    if key == 'H' and sc.main(morph).startswith('Pp'):
        return 'K'
    if key == 'H' and base not in ('הוי', 'היה', 'יכול', 'יכל', 'בעי', 'צריך'):
        return 'p'
    return key


class Model(sc.Model):
    def __init__(self, title='Pesachim'):
        super().__init__(training_segments(), title)
        self.label = TITLES[title]
        for ref, r in self.passages.items():
            if (not r['lemma'] or not r['gloss'] or r['role'] not in sc.ROLES
                    or not re.fullmatch(r'[HA][a-zA-Z0-9/]+', r['morph']) or incomplete(r['morph'])):
                raise ValueError(f'Invalid individual reading at {ref}')
        self.local = {}
        for r in table(book_slug(title) + '-forms'):
            w = clean(r['word'])
            if (r.get('usage', '-') not in ('-', 'term') or
                    (r.get('usage') == 'term' and (r['lemma'] == '-' or incomplete(r['morph']))) or
                    not w or w in self.local or not r['gloss'] or r['role'] not in sc.ROLES
                    or (r['lemma'] == '-') != (r['morph'] == '-')
                    or not re.fullmatch(r'-|[HA][a-zA-Z0-9/]+', r['morph'])
                    or not re.fullmatch(r'-|[123][mfc][sp]', r['subject'])):
                raise ValueError(r)
            self.local[w] = r

    def finalize(self, category, w, l, m, key, g, note):
        if category != 'terminal':
            key = proposal_role(l, m, key)
            if not g and w in self.local:
                g = self.local[w]['gloss']
                note = (note + f' Vorschlag zur Wortform aus der {self.label}-Liste.').strip()
        return key, g, note

    def choose(self, w, left, right, lang, status, options):
        r = self.local.get(w)
        # Exact pointed terminology only. Address-bound readings are applied upstream.
        if r and r.get('usage') == 'term' and status != 'verse':
            return ('extra', r['lemma'], r['morph'], r['subject'].strip('-'), r['gloss'],
                    f'{self.label} · Fachwortschatz', 'Vorschlag zur Wortform. Die Bedeutung kann im Satz abweichen.')
        result = super().choose(w, left, right, lang, status, options)
        if r and r['lemma'] != '-' and status != 'verse' and (
                not result or incomplete(result[2]) or result[0] in ('tentative', 'form')):
            return ('extra', r['lemma'], r['morph'], r['subject'].strip('-'), r['gloss'],
                    f'{self.label} · Formenliste', 'Vorläufige Formanalyse. Satzfunktion und Bedeutung können abweichen.')
        if result and result[0] == 'match':
            return (*result[:5], 'Vergleich mit Berakhot und Eruvin 2a–5b', result[6])
        return result


class Comparison(er.Comparison):
    def __init__(self, title='Pesachim'):
        super().__init__()
        self.title = title
        if title not in TITLES:
            raise ValueError(title)
        if title == 'Yoma':
            self.review = YomaReview()
        self.table = comparison_table(title)
        self.pending = {}
        self.proposals = {}
        if title in WITH_PENDING:
            for row in table(book_slug(title) + '-pending'):
                ref = row['ref']
                if ref in self.pending or row['status'] not in ('open', 'partial'):
                    raise ValueError(row)
                self.pending[ref] = (row['word'], row['status'])
            for row in table('gap-proposals'):
                if row['title'] not in WITH_PENDING:
                    raise ValueError(row)
                if row['title'] != title:
                    continue
                morph = row['morph']
                if (not all(row.values()) or row['role'] not in sc.ROLES
                        or not re.fullmatch(r'[HA][a-zA-Z0-9/]+', morph) or incomplete(morph)
                        or not re.fullmatch(r'[א-ת]+(?:/[א-ת]+)*', row['lemma'])
                        or not re.fullmatch(r'-|[123][mfc][sp]', row['subject'])
                        or len(row['lemma'].split('/')) != sum(
                            not part.startswith('S') for part in morph[1:].split('/'))):
                    raise ValueError(row)
                for ref in row['refs'].split():
                    if ref in self.proposals or ref in self.pending:
                        raise ValueError(f'Duplicate {title} proposal at {ref}')
                    self.proposals[ref] = row

    def fill_gap(self, ref, word, status, options):
        # Apply after contextual analysis so proposals cannot influence their neighbours.
        row = self.proposals.pop(ref)
        prior = options[0] if options else ('',) * 7
        if (row['word'] != word or status.endswith('-terminal') or prior[3] or prior[6]
                or (row['prior_lemma'], row['prior_morph']) != (prior[0] or '-', prior[1] or '-')):
            raise ValueError(f'Changed {self.title} gap at {ref} {word}')
        lemma, morph = row['lemma'], row['morph']
        role = sc.ROLES[row['role']]
        note = 'Vorschlag nach der punktierten Wortform. Bedeutung und Satzfunktion bleiben vorläufig.'
        if prior[0]:
            if (lemma, morph) != prior[:2]:
                note += f' Früherer Ansatz {prior[0]} {prior[1]} ({prior[2]}).'
            elif row['role'] == 'e' and prior[4]:
                role = prior[4]
        first = reading(lemma, morph, WITH_PENDING[self.title] + ' · ergänzender Formvorschlag',
                        row['gloss'], role, note, row['subject'].strip('-'))
        return book_slug(self.title) + '-tentative', (first, *options[1:])

    def check(self, daf, n, i, word, record, status, options, original):
        required = (0, 1, 3, 4)
        # A missing reading is a real Gemara position. Never treat it as a
        # quotation or silently allow a formerly complete position to regress.
        ref = f'{daf}:{n}.{i}'
        if ref in self.proposals:
            status, options = self.fill_gap(ref, word, status, options)
        pending = self.pending.pop(ref, None)
        if not options or not all(options[0][j] for j in required) or incomplete(options[0][1]):
            kind = 'partial' if options else 'open'
            if pending != (word, kind) or status.endswith('-terminal'):
                raise ValueError(f'Incomplete {self.title} proposal at {ref} {word}')
            status = book_slug(self.title) + '-' + kind
        elif pending:
            raise ValueError(f'Remove resolved {self.title} entry at {ref}')
        return super().check(daf, n, i, word, record, status, options, original)

    def save(self, db):
        if self.pending:
            raise ValueError(f'Unused {self.title} pending entry at {next(iter(self.pending))}')
        if self.proposals:
            raise ValueError(f'Unused {self.title} proposal at {next(iter(self.proposals))}')
        if self.review:
            self.review.save(db)
        db.execute(er.SCHEMA.replace('eruvin_abgleich', self.table))
        db.executemany(f'INSERT INTO {self.table} VALUES(?,?,?,?,?,?,?,?,?,?)', self.rows)
