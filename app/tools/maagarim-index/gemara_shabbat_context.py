"""Contextual suggestions after 5b in Shabbat and Eruvin. These are never review decisions.

Fit local frequency tables to the first readings in the frozen Berakhot cards
and the individually annotated opening of the target tractate. No predictions are fed back.
"""

from collections import Counter, defaultdict
from functools import lru_cache
from itertools import combinations
import re

from build_lexicon import APP, reference
from gemara_analysis import reading
from gemara_berakhot import incomplete, specific
from gemara_comparison import skeleton, verbal_code
from gemara_evidence import book_slug, clean, js_value, table
from gemara_shabbat import PAGES

LABELS = {
    'shabbat-rule': 'Schabbat · Kontextregel',
    'shabbat-match': 'Schabbat · Kontextvergleich',
    'shabbat-form': 'Schabbat · Formvorschlag',
    'shabbat-tentative': 'Schabbat · unsichere Analyse',
    'shabbat-extra': 'Schabbat · ergänzender Formvorschlag',
    'shabbat-terminal': 'Schabbat · KI-Einzellesung am Beleg',
}
ROLES = {r['code']: r['role'] for r in table('roles')}
PERSONS = set('''יהודה נחמני רבא דוד חנינא ישראל יעקב לוי משה עזריה אבין אבא שמואל בבל שמעון לקיש זוטרא
חייא שלמה רבה רבינא פפי בתירא מרים פזי מנשה יוסף עוקבא יאיר טבריה חנניה אברהם יצחק ישמעאל ירמיה אביי
פפא נחמן יוחנן זירא הונא אלעזר יוסי חסדא עקיבא אשי ששת מאיר אליעזר יהושע אהרן אדא עולא רבין'''.split())
LETTERS = {
    'אלף': 'Alef',
    'בית': 'Bet',
    'גימל': 'Gimel',
    'דלת': 'Dalet',
    'הא': 'He',
    'יוד': 'Jod',
    'מם': 'Mem',
    'נון': 'Nun',
    'סמך': 'Samech',
    'צדי': 'Zade',
    'קוף': 'Qof',
    'ריש': 'Resch',
    'שין': 'Schin',
    'תיו': 'Taw',
}


def alphabet(w):
    if '״' not in w:
        return None
    t = plain(w)
    pre, base = ('', t) if t in LETTERS else (t[:1], t[1:])
    if base in LETTERS and pre in ('', 'ו', 'ד', 'מ'):
        l, m = prefix_analysis(base, 'HNcmsa', pre)
        return 'rule', l, m, '', 'Buchstabe ' + LETTERS[base], 'Schabbat 104a · Buchstabenauslegung', ''
    return (
        'rule',
        t,
        'HT',
        '',
        'Buchstabenfolge',
        'Schabbat 104a · Buchstabenauslegung',
        'Als Zeichenfolge gelesen.',
    )


TITLES = {'רבי', 'רב', 'רבן', 'מר'}
PREFIX = {'ו': 'C', 'ב': 'R', 'ל': 'R', 'מ': 'R', 'כ': 'R', 'ש': 'Tr', 'ד': 'Tr', 'ה': 'Td'}
ENDINGS = str.maketrans('כמנפצ', 'ךםןףץ')


def outside_quotes(rows, title='Shabbat', pages=PAGES):
    pending = defaultdict(list)
    for r in table(book_slug(title) + '-quotes'):
        pending[r['ref']].append((int(r['start']) - 1, r['words'].split()))
    units = rows.copy()
    for addr, (raw, stops, bible) in rows.items():
        ref = reference('bavli', addr)
        if ref not in pending:
            continue
        words = list(raw)
        for i, quote in pending.pop(ref):
            if i < 0 or not quote or words[i : i + len(quote)] != quote or ref.split(':')[0] in pages:
                raise ValueError(f'{title} citation changed at {ref}.{i+1}')
            words[i : i + len(quote)] = [''] * len(quote)
        units[addr] = words, stops, bible
    if pending:
        raise ValueError(f'Unused {title} citation at {next(iter(pending))}')
    return units


@lru_cache(maxsize=75000)
def plain(w):
    return re.sub('[^א-ת]', '', w)


@lru_cache(maxsize=75000)
def letters(word):
    return tuple(re.findall('[א-ת][\u05b0-\u05c7]*', word))


def main(m):
    return next((p for p in reversed(m[1:].split('/')) if not p.startswith('S')), '')


def prefix_analysis(lemma, morph, pre):
    if not pre:
        return lemma, morph
    tags = [PREFIX[c] for c in pre]
    # As in Pesachim 35b:15.2, Aramaic ד־ can introduce a Hebrew Nifal.
    # A tag has only one language slot. Preserve the language of that stem.
    language = 'A' if 'ד' in pre else 'H' if 'ש' in pre else morph[0]
    if morph.startswith('HVN'):
        language = 'H'
    return (
        '/'.join(['מן' if c == 'מ' else c for c in pre] + [lemma]),
        language + '/'.join(tags + [morph[1:]]),
    )


def initial(word):
    return re.sub('^([בגדכפת][\u05b0-\u05bb]*)\u05bc', r'\1', word)


def candidate_prefixes(w):
    parts = letters(w)
    for n in range(1, min(4, len(parts) - 1)):
        p = ''.join(v[0] for v in parts[:n])
        if not re.fullmatch('ו?[דש]?[בכלמ]?ה?', p):
            continue
        if p[-1] == 'ה' and not parts[n - 1][1:].startswith(('ַ', 'ָ', 'ֶ')):
            continue
        if p[-1] == 'מ' and not parts[n - 1][1:].startswith(('ִ', 'ֵ')):
            continue
        yield p, ''.join(parts[n:])


def common(counts):
    return counts.most_common(1)[0][0] if counts else ''


def role_key(role):
    for k, v in ROLES.items():
        if role.startswith(v):
            return k
    return {'Titel': 't', 'Genitivattribut': 'g', 'Ortsangabe': 'R', 'Verneinung': 'm'}.get(role, '')


def neighbors(seq, i):
    return (seq[i - 1] if i else '', seq[i + 1] if i + 1 < len(seq) else '')


def role_features(w, m, prev, nxt):
    pos = main(m)[:2]
    pm, nm = main(prev), main(nxt)
    yield 4, ('word', w, m)
    yield 2, ('form', m)
    yield 3, ('left', m, pm[:2])
    yield 3, ('right', m, nm[:2])
    yield 5, ('both', pos, pm[:2], nm[:2])
    yield 2, ('pos', pos)


def contextual_role(index, w, m, prev, nxt):
    scores = Counter()
    for weight, key in role_features(w, m, prev, nxt):
        counts = index.get(key)
        if counts:
            den = counts.total() + 2
            for role, n in counts.items():
                scores[role] += weight * n / den
    if plain(w) not in TITLES:
        scores.pop('t', None)
    if main(m).startswith('Nc') and main(m).endswith('c') and '/Sp' not in m:
        return 'c'
    if m[1:].startswith('R/') and main(m).startswith('N'):
        return 'b'
    if main(prev).startswith(('N', 'A')) and prev.endswith('c') and main(m).startswith(('N', 'A')):
        return 'g'
    if main(prev) == 'To' and main(m).startswith('N'):
        return 'o'
    if main(m) == 'Np' and main(prev) == 'Ncmsc':
        return 'N'
    return common(scores) or 'U'


def frames(w, left, right):
    yield 2, (w,)
    if left:
        yield 4, (w, 'l', left)
    if right:
        yield 4, (w, 'r', right)
    if left and right:
        yield 9, (w, left, right)


def patterns(word):
    # Abstract three root slots. Require identical vowels on each slot and
    # identical consonants AND vowels in every remaining position.
    chars = letters(word)
    if len(chars) < 3 or len(chars) > 8:
        return
    for a, b, c in combinations(range(len(chars)), 3):
        radical = ending(chars[a][0] + chars[b][0] + chars[c][0])
        frame = tuple(
            x[1:].replace('ּ', '') if i in (a, b, c) and x[0] in 'בגדכפת' else x[1:] if i in (a, b, c) else x
            for i, x in enumerate(chars)
        )
        yield frame, radical


def training(early):
    source = js_value(APP / 'gemara/berakhot.js', '{"title":')
    # Reproduce the training sample used before the seven Berakhot revisions.
    # These inputs are never used as readings on the corrected Berakhot cards.
    frozen = {r['ref']: r for r in table('training-berakhot')}
    for addr, ids in source['units'].items():
        seq = [(source['readings'][i][0], source['readings'][i][2][0]) if i else ('', None) for i in ids]
        if frozen:
            prefix = reference('bavli', addr) + '.'
            for i, (word, _) in enumerate(seq):
                row = frozen.pop(prefix + str(i+1), None)
                if row:
                    if word != row['word']:
                        raise ValueError(f'Changed Berakhot training word at {row["ref"]}')
                    seq[i] = word, reading(row['lemma'], row['morph'], '', row['gloss'],
                                           row['role'], '', row['subject'].strip('-'))
        yield seq
    if frozen:
        raise ValueError(f'Missing Berakhot training position {next(iter(frozen))}')
    for segment in early.values():
        yield segment


# Generalize attested changes (including inflection and prefixed particles)
# only over the consonants copied from the surface form into its lemma.
def signature(w):
    return tuple(re.sub('[ּׁׂ]', '', x[1:]) for x in letters(w))


def learn_edit(w, l, m):
    src = plain(w)
    head = plain(l.split('/')[-1])
    if not 2 <= len(head) <= 7 or not 2 <= len(src) <= 12:
        return
    template = []
    copied = set()
    start = 0
    for ch in head:
        idx = src.find(ch, start)
        if idx < 0 and ch in 'אהוי':
            template.append(ch)
            continue
        if idx < 0:
            return
        copied.add(idx)
        template.append(idx)
        start = idx + 1
    if len(copied) < 2 or len(copied) < len(head) - 2:
        return
    literal = tuple((j, c) for j, c in enumerate(src) if j not in copied or c in 'וי')
    return literal, tuple(template), l.rpartition('/')[0], m


class Inflections:
    """Back off to a less specific vowel pattern only for the same affixes."""

    def __init__(self):
        self.by_vowel = defaultdict(Counter)
        self.seen = set()

    def add(self, w, l, m):
        if (w, l, m) in self.seen or not main(m).startswith(('V', 'Nc', 'Aa')) or incomplete(m):
            return
        self.seen.add((w, l, m))
        edit = learn_edit(w, l, m)
        if edit:
            self.by_vowel[m[0], signature(w)][edit] += 1

    @lru_cache(maxsize=40000)
    def predict(self, w, head, lang):
        src = plain(w)
        rules = self.by_vowel.get((lang, signature(w)), {})
        scores = Counter()
        for (fixed, template, pre, m), count in rules.items():
            if any(src[i] != c for i, c in fixed):
                continue
            l = ending(''.join(src[t] if isinstance(t, int) else t for t in template))
            if head and not equivalent(head, l):
                continue
            if len(l) < 2 or ('/' in m and not pre and '/Sp' not in m):
                continue
            if not head and count < 2 and not fixed:
                continue
            scores[(pre + '/' if pre else '') + l, m] += count * (1 + len(fixed)) ** 2
        return common(scores)


class Model:
    local = None

    def finalize(self, category, w, l, m, key, g, note):
        return key, g, note

    def __init__(self, early, title='Shabbat'):
        self.title = title
        self.label = 'Schabbat' if title == 'Shabbat' else title
        self.forms = defaultdict(Counter)
        self.roles = defaultdict(Counter)
        self.gloss = defaultdict(Counter)
        self.heads = defaultdict(Counter)
        self.inflections = Inflections()
        self.patterns = defaultdict(set)
        self.occurrences = Counter()
        self.extra = {}
        for r in table('shabbat-extra') if title == 'Shabbat' else ():
            if r['word'] in self.extra or not r['lemma'] or not re.fullmatch('[HA][a-zA-Z0-9/]+', r['morph']):
                raise ValueError(r)
            self.extra[r['word']] = r
        self.passages = {}
        for r in table(book_slug(title) + '-passages'):
            if r['ref'] in self.passages:
                raise ValueError(r)
            self.passages[r['ref']] = r
        self.simple = defaultdict(Counter)
        self.manual = {}
        self.definitions = {}
        for seq in training(early):
            ws = [w for w, _ in seq]
            ms = [a[1] if a else '' for _, a in seq]
            for i, (w, a) in enumerate(seq):
                if not a or not a[1]:
                    continue
                lemma, m, _, gloss, role, _, sub = a
                lemma = skeleton(lemma)
                pair = lemma, m, sub
                self.occurrences[w] += 1
                for _, key in frames(w, *neighbors(ws, i)):
                    self.forms[key][pair] += 1
                self.gloss[w, pair][gloss] += 1
                self.simple[initial(w)][pair] += 1
                r = role_key(role)
                if r:
                    for _, key in role_features(w, m, *neighbors(ms, i)):
                        self.roles[key][r] += 1
                if '/' not in lemma and '/' not in m and not sub and gloss:
                    self.heads[lemma, main(m)[:2]][gloss] += 1
                if not incomplete(m) and not sub and main(m).startswith(('Nc', 'Aa', 'V')):
                    self.inflections.add(w, lemma, m)
                    if main(m).startswith('V') and len(plain(lemma.split('/')[-1])) == 3:
                        for frame, radical in patterns(w):
                            if plain(lemma.split('/')[-1]) == radical:
                                pre = lemma.rpartition('/')[0]
                                self.patterns[frame, m[0]].add((radical, pre, m))
        self.bible = defaultdict(set)
        if title == 'Shabbat':
            for lemma, _, de in js_value(APP / 'oshb-lemmas.js', '{').values():
                if de:
                    self.bible[plain(lemma)].add(de)
        for r in table('shabbat-forms'):
            w = clean(r['word'])
            if w in self.manual or r['role'] not in ROLES:
                raise ValueError(r)
            self.manual[w] = (r['lemma'], r['morph'], r['gloss'], r['role'], r['subject'].strip('-'))
        for r in table('shabbat-glosses'):
            self.definitions[r['lemma']] = r['gloss']

    def rank(self, w, left, right, lang):
        scores = Counter()
        for weight, key in frames(w, left, right):
            counts = self.forms.get(key)
            if counts:
                den = counts.total() + 1
                for pair, n in counts.items():
                    scores[pair] += weight * n / den
        if not scores:
            return
        for pair in scores:
            if lang == pair[1][0]:
                scores[pair] += 0.6
        pair = common(scores)
        return (*pair, common(self.gloss[w, pair]))

    def meaning(self, l, m):
        head = l.split('/')[-1]
        if main(m) == 'Np':
            if head == 'יהוה':
                return 'der Ewige'
            return self.definitions.get(head, '') if head in PERSONS else ''
        if not head:
            return ''
        if head in self.definitions:
            if head == 'שכח' and m.startswith('A') and main(m).startswith('Va'):
                return 'finden'
            if head == 'יתב' and main(m).startswith('Va'):
                return 'setzen, einwenden'
            return self.definitions[head]
        g = common(self.heads.get((head, main(m)[:2])))
        if g and ('Teil ' in g or '„' in g or len(g) > 38):
            g = ''
        if g:
            return g
        if m.startswith('H') and main(m) != 'Np' and len(head) >= 3 and len(self.bible.get(head, ())) == 1:
            return next(iter(self.bible[head]))
        return ''

    def split(self, w, head, lang):
        for pre, rest in candidate_prefixes(w):
            choices = self.simple.get(initial(rest))
            if rest in self.manual:
                l, m, g, _, sub = self.manual[rest]
            elif choices:
                l, m, sub = common(choices)
                g = common(self.gloss.get((rest, (l, m, sub))))
            else:
                continue
            if head and plain(l.split('/')[-1]) != head:
                continue
            if (
                '/' in l
                or main(m).startswith(('C', 'R', 'T', 'D', 'P'))
                or (len(plain(rest)) == 2 and not head)
            ):
                continue
            if pre[-1] == 'ה' and main(m).startswith('V') and main(m)[2:3] not in ('r', 's'):
                continue
            if pre[-1] in 'בכלמ' and main(m).startswith('V') and main(m)[2:3] not in ('r', 's', 'c'):
                continue
            if lang == 'A' and m[0] == 'H' and not head and pre not in ('ד', 'וד'):
                continue
            return (*prefix_analysis(l, m, pre), sub, g)

    def choose(self, w, left, right, lang, status, options):
        old = options[0] if options else None
        l, m, src, g, _, hint, sub = old or ('',) * 7
        root = plain(l.split('/')[-1])
        if status == 'verse':
            return 'form', l, m, sub, g, src, 'Biblische Vergleichsstelle'
        if w == clean('פִּי'):
            if left and plain(left[-1]) == 'על':
                return (
                    'rule',
                    'פה',
                    'HNcmsc',
                    '',
                    'nach, gemäß',
                    f'{self.label} · על פי',
                    'In אף על פי hat die Verbindung konzessive Bedeutung.',
                )
            return 'rule', 'פה', 'HNcmsc', '', 'Öffnung, Mund von', f'{self.label} · Status constructus', ''
        if w == clean('מָנָא') and left and plain(left[-1]) == 'רב':
            return 'rule', 'מנא', 'ANp', '', 'Mana', f'{self.label} · Name nach Rav', ''
        if (
            w == clean('רַבִּי')
            and right
            and plain(right[0]) in ('אומר', 'סבר', 'היא', 'מחייב', 'פוטר', 'מתיר', 'אוסר')
        ):
            return (
                'rule',
                'רבי',
                'HNp',
                '',
                'Rabbi',
                f'{self.label} · Titel als Name',
                'Gemeint ist Rabbi Jehuda ha-Nasi.',
            )
        if (
            w == clean('עַל')
            and left
            and right
            and plain(left[-1]) == plain(right[0])
            and plain(right[0]) in ('ארבעה', 'שלשה', 'שלש', 'ארבע', 'ששה', 'חמשה')
        ):
            return 'rule', 'על', 'HR', '', 'mal', f'{self.label} · Maßangabe', ''
        if w == clean('מִשּׁוּם') and right and plain(right[0]) in TITLES:
            return 'rule', 'משום', 'HR', '', 'im Namen von', f'{self.label} · Überlieferungsformel', ''
        if w in self.manual:
            l, m, g, r, sub = self.manual[w]
            return 'rule', l, m, sub, g, 'Schabbat · Formenliste', ''
        rule = specific('', w, left, right, lang)
        if rule and not (plain(w) == 'רבי' and right and plain(right[0]) == 'אומר'):
            return 'rule', rule[0], rule[1], rule[6], rule[3], f'{self.label} · Wortfolge', rule[4]
        if status in ('syntax', 'formula', 'phrase') and not incomplete(m) and len(options) == 1:
            return 'rule', l, m, sub, g, src, hint
        pick = self.rank(w, left[-1] if left else '', right[0] if right else '', lang)
        if pick:
            pl, pm, ps, pg = pick
            clash = (
                status in ('academy', 'corroborated')
                and root
                and (m.startswith('HV') or self.occurrences[w] < 3)
                and not equivalent(root, plain(pl.split('/')[-1]))
            )
            if not clash and not (
                m.startswith('HV') and verbal_code(pm) and not verbal_code(pm).startswith(m[1:4])
            ):
                return 'match', pl, pm, ps, pg, f'{self.label} · Vergleich mit Berakhot und {self.label} 2a–5b', ''
        if not incomplete(m):
            return 'form', l, m, sub, g, src, hint
        if status == 'variant':
            root = ''
        split = self.split(w, root, lang)
        if split:
            return 'form', *split, f'{self.label} · Vergleich nach Abtrennung der Vorsilbe', ''
        if m.startswith('HV') and root:
            lemma, code = hebrew_verb(w, root, m, hint)
            return 'form', lemma, code, sub, g, src, 'Flexion aus der Wortform ergänzt.'
        pattern = self.verbal_pattern(w, root, lang)
        if pattern:
            return (
                'tentative',
                *pattern,
                sub,
                g,
                f'{self.label} · Vergleich vokalisierter Verbalmuster',
                'Analogie mit mindestens zwei anderen Verbalwurzeln.',
            )
        learned = self.inflections.predict(w, root, lang)
        if learned:
            return (
                'tentative',
                *learned,
                sub,
                g,
                f'{self.label} · Flexionsvergleich',
                'Gleiches Vokalmuster und gleiche formbildende Konsonanten.',
            )
        if root and (lang == 'H' or status in ('academy', 'compare')):
            l, m = nominal(w, root, 'H', hint)
            return 'tentative', l, m, sub, g, src, 'Wortart und Flexion sind vorläufig.'
        if root:
            lemma, code = nominal(w, root, lang, hint)
            return (
                'tentative',
                lemma,
                code,
                sub,
                g,
                src,
                'Grundform aus dem Lexikon. Nominale Lesart unsicher.',
            )
        return self.unseen(w, lang)

    def unseen(self, w, lang):
        # A partial proposal is preferable to assigning an unattested noun
        # and a gender solely on the strength of the final letter.
        for pre, rest in candidate_prefixes(w):
            if len(plain(rest)) < 3:
                continue
            lang2 = 'A' if 'ד' in pre else 'H' if 'ש' in pre else lang
            other = self.inflections.predict(rest, '', lang2)
            if other and '/' not in other[0]:
                l, m = prefix_analysis(*other, pre)
                return (
                    'tentative',
                    l,
                    m,
                    '',
                    '',
                    f'{self.label} · Flexionsvergleich',
                    'Vorsilbe und Vokalmuster sind vorläufig bestimmt.',
                )
        t = plain(w)
        if lang == 'A' and t.endswith('א') and len(t) > 2:
            return (
                'tentative',
                t,
                'ANcxs' + 'd',
                '',
                '',
                f'{self.label} · Endung auf Alef',
                'Mögliche aramäische Nominalform. Genus unbestimmt.',
            )
        if t.endswith(('ין', 'ים', 'ות')) and len(t) > 4:
            return (
                'tentative',
                ending(t[:-2]),
                lang + 'Ncxpa',
                '',
                '',
                f'{self.label} · Pluralendung',
                'Möglicher Plural. Wortart und Grundform unsicher.',
            )
        row = self.extra.get(w)
        if not row:
            if self.title == 'Shabbat':
                raise ValueError(f'Shabbat form missing for {w}')
            return None
        src = row['source']
        if src == 'form':
            source = 'Schabbat · ergänzende Formenliste'
        elif src == 'vergleich':
            source = 'Schabbat · Konsonantenvergleich'
        else:
            source = src + ' · Formvergleich'
        return (
            'extra',
            row['lemma'],
            row['morph'],
            row['subject'].strip('-'),
            row['gloss'].strip('-'),
            source,
            'Vorläufige Lesart. Die Form allein sichert die Satzbedeutung nicht.',
        )

    @lru_cache(maxsize=40000)
    def verbal_pattern(self, w, root, lang):
        counts = Counter()
        for frame, radical in patterns(w):
            if root and not equivalent(root, radical):
                continue
            for other, pre, code in sorted(self.patterns.get((frame, lang), ())):
                if other != radical:
                    counts[((pre + '/' if pre else '') + radical, code)] += 1
        if counts and counts.most_common(1)[0][1] >= 2:
            return common(counts)


def equivalent(a, b):
    if not a or not b:
        return False
    return a == b or (a[:-1] == b[:-1] and {a[-1], b[-1]} == {'י', 'ה'})


def ending(base):
    return base[:-1] + base[-1:].translate(ENDINGS)


def hebrew_verb(w, root, code, label):
    # The Academy supplies the stem and conjugation, not the complete tag.
    ps = letters(w)
    stem = code[2]
    tense = code[3:] or 'r'
    if 'בינוני' in label and 'פעול' in plain(label.split('בינוני')[-1]):
        tense = 's'
    pre = ''
    for a in ps:
        c = a[0]
        if len(ps) - len(pre) <= 2 or c == root[0]:
            break
        if (
            c in 'וש'
            or (c == 'ה' and tense in 'rs' and 'ַ' in a)
            or (c in 'בכל' and tense in 'rsc')
            or (c == 'מ' and 'ִ' in a and tense == 'c')
        ):
            pre += c
        else:
            break
    t = plain(w)[len(pre) :]
    suffix = ''
    if tense in 'rs':
        if t.endswith(('ין', 'ים')):
            tag = 'mpa'
        elif t.endswith('ות'):
            tag = 'fpa'
        elif t.endswith(('ה', 'ת')) and t[-1] != root[-1] and not w.endswith('ֶה'):
            tag = 'fsa'
        else:
            tag = 'msa'
        if not t.endswith(('ין', 'ים', 'ות')):
            for tail, person in (('הּ', '3fs'), ('וֹ', '3ms')):
                if w.endswith(tail) and len(t) > len(root) + 1:
                    suffix = '/Sp' + person
                    break
    elif tense == 'c':
        tag = ''
        for tail, person in (('ָם', '3mp'), ('ָן', '3fp'), ('וֹ', '3ms'), ('הּ', '3fs')):
            if w.endswith(tail) and len(t) > len(root):
                suffix = '/Sp' + person
                break
    elif tense == 'p':
        tag = '3ms'
        for tail, person in (
            ('תֶּם', '2mp'),
            ('תִּי', '1cs'),
            ('נוּ', '1cp'),
            ('וּ', '3cp'),
            ('תָּ', '2ms'),
            ('תְּ', '2fs'),
            ('ָה', '3fs'),
        ):
            if w.endswith(tail):
                tag = person
                break
    elif tense == 'v':
        tag = '2mp' if w.endswith('וּ') else '2fs' if w.endswith('ִי') else '2ms'
    else:
        tag = {'א': '1cs', 'נ': '1cp', 'ת': '3fs'}.get(t[:1], '3ms')
        if w.endswith('וּ'):
            tag = '2mp' if t.startswith('ת') else '3mp'
    if tense == 'c' and plain(w).startswith('ל') and not pre and len(plain(w)) > 3:
        pre = 'ל'
    return prefix_analysis(root, 'HV' + stem + tense + tag + suffix, pre)


def nominal(w, root, lang, label):
    t = plain(w)
    pre = ''
    for p, tail in candidate_prefixes(w):
        if root and (
            equivalent(plain(tail), root) or (len(root) >= 3 and plain(tail).startswith(root.rstrip('ה')[:3]))
        ):
            pre = p
    t = t[len(pre) :]
    if 'שם פרטי' in label:
        return prefix_analysis(root, lang + 'Np', pre)
    stem = t
    state = 'd' if lang == 'A' and t.endswith('א') else 'a'
    gender = 'f' if (root or t).endswith(('ה', 'ית', 'ות')) else 'm'
    number = 's'
    suf = ''
    if t.endswith(('ים', 'ין', 'ות')) and len(t) > 3 and t != root:
        number = 'p'
        if t.endswith('ות'):
            gender = 'f'
        stem = ending(t[:-2])
    elif root and t.endswith('י') and t[:-1] == root:
        number, state = 'p', 'c'
    elif root and t.endswith('ת') and root.endswith('ה'):
        state = 'c'
    elif root and t != root:
        for suff, tag in (
            ('יהם', '3mp'),
            ('יהן', '3fp'),
            ('ינו', '1cp'),
            ('יו', '3ms'),
            ('יה', '3fs'),
            ('ו', '3ms'),
            ('ם', '3mp'),
            ('ן', '3fp'),
            ('ה', '3fs'),
        ):
            if t.endswith(suff) and t[: -len(suff)] in (
                root,
                root[:-1] + 'ת' if root.endswith('ה') else root,
            ):
                suf = '/Sp' + tag
                state = 'c'
                if suff.startswith('י'):
                    number = 'p'
                break
    return prefix_analysis(root or stem, lang + 'Nc' + gender + number + state + suf, pre)


def local_lang(record, verse):
    if verse:
        return 'H'
    if record:
        if record[3] == 'language':
            return 'A'
        if not record[3] and any(int(item[1]) for item in record[1]):
            return 'H'
    return ''


def make_model(rows, reviewed):
    early = {}
    for addr, (raw, _, _) in rows.items():
        if reference('bavli', addr).split(':')[0] in PAGES:
            early[addr] = [(clean(w), reviewed.get((addr, i))) for i, w in enumerate(raw)]
    return Model(early)


def analyze_segment(model, ref, raw, words, stops, initial_data):
    from gemara_evidence import neighborhoods

    languages = [local_lang(e[0], e[1] == 'verse') if e else '' for e in initial_data]
    selected = {}
    individual = {}
    morphs = [''] * len(words)
    for i, w in enumerate(words):
        if not w:
            continue
        left, right = neighborhoods(words, stops, i)
        lang = (
            languages[i]
            or common(Counter(t for t in languages[i - len(left) : i + 1 + len(right)] if t))
            or 'A'
        )
        _, status, opts = initial_data[i]
        key = ref + '.' + str(i + 1)
        if key in model.passages:
            case = model.passages.pop(key)
            if raw[i] != case['word']:
                raise ValueError(f'{model.title} text changed at {key}')
            individual[i] = case['role']
            chosen = (
                'terminal',
                case['lemma'],
                case['morph'],
                case.get('subject', '-').strip('-'),
                case['gloss'],
                f'{model.label} · KI-Einzellesung am Beleg',
                case['note'].strip('-'),
            )
        elif model.title == 'Shabbat' and ref.startswith('104a:') and '״' in w:
            chosen = alphabet(w)
            individual[i] = 'q'
        else:
            chosen = model.choose(w, left, right, lang, status, opts)
        if chosen is None:
            continue
        selected[i] = chosen
        morphs[i] = chosen[2]
    answers = {}
    for i, (category, l, m, sub, g, source, note) in selected.items():
        w = words[i]
        prev, nxt = neighbors(morphs, i)
        key = contextual_role(model.roles, w, m, '' if i in stops else prev, '' if i + 1 in stops else nxt)
        if i in individual:
            key = individual[i]
        elif category == 'extra' and model.local is not None and model.local[w]['role'] != 'e':
            key = model.local[w]['role']
        elif w in model.manual and category == 'rule' and model.manual[w][3] != 'e':
            key = model.manual[w][3]
        elif (
            main(m).startswith('V')
            and main(m)[2:3] in ('p', 'i', 'v')
            and key not in ('p', 'v', 'H', 'q', 'F')
        ):
            key = 'p'
        elif main(m)[2:3] == 'c' and main(m).startswith('V'):
            key = 'I'
        elif main(m) == 'Np' and key not in ('n', 'g', 'N', 'S', 's', 'A', 'i', 'B', 'o', 't'):
            key = 'n'
        if (
            main(m).startswith('Nc')
            and key in ('v', 'p', 'H', 'j', 'k', 'f', 't', 'm', 'x', 'O', 'l', 'u')
            and plain(w) not in TITLES
            and (category == 'tentative' or (model.local is not None and category == 'extra'))
        ):
            key = 'U'
        if category == 'rule' and plain(w) == 'מנא' and m == 'ANp':
            key = 'n'
        if category == 'extra' and m in ('HT', 'AT'):
            key = 'x'
            if not g:
                note = 'Buchstabenfolge oder Bestandteil einer Formel. Keine sichere Flexionsbestimmung.'
        if category == 'extra' and m.endswith('Np') and not g:
            note = 'Lesung als Eigenname. Die genaue Identifizierung bleibt offen.'
        if not g and category != 'terminal' and m not in ('HT', 'AT'):
            g = (
                {
                    'AR/Sp3ms': {'ל': 'ihm', 'ב': 'in ihm', 'מן': 'von ihm', 'על': 'über ihn'},
                    'AR/Sp3fs': {'ל': 'ihr', 'ב': 'in ihr', 'מן': 'von ihr'},
                    'HR/Sp1cs': {'ל': 'mir'},
                    'HR/Sp2ms': {'ל': 'dir'},
                    'HR/Sp3ms': {'ל': 'ihm'},
                    'HR/Sp2mp': {'ל': 'euch'},
                }
                .get(m, {})
                .get(l, '')
            )
        if not g and category != 'terminal' and m not in ('HT', 'AT'):
            meaning = model.meaning(plain(l.split('/')[-1]), m)
            if meaning:
                g = meaning
                note = (note + ' ' if note else '') + 'Glosse zur Grundform.'
        key, g, note = model.finalize(category, w, l, m, key, g, note)
        if not plain(l):
            raise ValueError((ref, i, w, l))
        answers[i] = (book_slug(model.title) + '-' + category, (reading(l, m, source, g, ROLES[key], note, sub),))
    return answers
