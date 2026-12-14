"""Build separate dictionary suggestions. Provide a directory of <title>.json Hebrew
merged editions used by the alignment builds. Vienna and ETCBC are bundled.
The Mishnah itself is outside this index. No Academy records are rewritten.
"""
import argparse
from collections import Counter, defaultdict
from functools import lru_cache
import gzip
import hashlib
import json
from pathlib import Path
import re
import unicodedata

from bavli_grammar import paradigms
from build_supplements import APP, EDITION, shared, scroll_words

GRAMMAR = paradigms()
DICTS = ('d895bc1c727b', 'e8d290b744f6', 'd701423861c6')
MARKS = re.compile('[\u0591-\u05af\u05bd\u05bf\u05c4\u05c5]')
VOWELS = re.compile('[\u05b0-\u05bc\u05c7]')


@lru_cache(maxsize=300000)
def normalize(word):
    return MARKS.sub('', unicodedata.normalize('NFD', word))


def books(cache, only=None):
    for corpus in ('aggadic-midrash', 'bavli', 'halakhic-midrash', 'midrash-rabbah',
                   'minor-tractates', 'mishneh-torah', 'other-hebrew', 'qumran',
                   'supplement', 'tosefta', 'yerushalmi'):
        if only and corpus != only:
            continue
        folder = APP / (corpus + '-maagarim')
        if not folder.is_dir():
            raise FileNotFoundError(folder)
        for f in sorted(folder.glob('*.js')):
            s = f.read_text(encoding='utf-8')
            book = json.loads(s[s.index('{"title":'):].strip()[:-1])
            title = book['title']
            if corpus in ('tosefta', 'qumran'):
                path = APP / 'bundled' / 'own' / title / 'he' / (book.get('versionTitle', EDITION) + '.json')
            else:
                path = cache / (title + '.json')
            doc = json.loads(path.read_text(encoding='utf-8'))
            if doc['title'] != title or hashlib.sha256(shared.compact(doc['text']).encode()).hexdigest() != book['textHash']:
                raise ValueError(f'Wrong edition of {title}')
            yield corpus, book, doc['text']


def scan_book(book, text, corpus):
    for address, unit in book['units'].items():
        node = text
        if corpus == 'tosefta':
            c, n = map(int, address.split(':'))
            words = text[c-1][n-1].split(' ')
            if len(words) != len(unit):
                raise ValueError(address)
            for i, (word, record) in enumerate(zip(words, unit)):
                if record == 0:
                    yield address, i, word, 'open', None
                elif isinstance(record, list):
                    items = [book['entries'][e] for e, *_ in record[3]]
                    if any(int(item[2]) for item in items):
                        yield address, i, word, 'known', [(item[0],item[2]) for item in items]
                    else:
                        yield address, i, word, 'quote' if 'ציטוט' in items[0][0] else 'language', None
            continue
        for part in json.loads(address):
            node = node[part]
        scroll = book.get('scroll')
        words = scroll_words(node) if scroll else shared.words(node)
        if len(words) != unit[0] or shared.fingerprint(map(shared.key, words)) != unit[1]:
            raise ValueError((book['title'], address))
        records = {r[0]: book['readings'][r[1]] for r in unit[2]}
        for i in range(unit[3] if len(unit) > 3 else 0, len(words)):
            word = words[i]
            if i in records:
                _, items, variant, rule = (records[i] + [None, None])[:4]
                if rule in ('language', 'quote'):
                    yield address, i, word, rule, None
                elif not variant and not rule:
                    yield address, i, word, 'known', items
            elif scroll:
                # The native ETCBC card supplies the analysis on unaligned words.
                continue
            elif word not in book.get('formExamples', {}) and word not in book.get('crossWorkExamples', {}):
                yield address, i, word, 'open', None


def collect(cache):
    gaps, observed, conflicts = {}, {}, set()
    for corpus, book, text in books(cache):
        title = book['title']
        print(title, flush=True)
        for address, i, word, kind, items in scan_book(book, text, corpus):
            word = normalize(word)
            if kind != 'known':
                key = (corpus, kind, word)
                row = gaps.setdefault(key, [0, title, address, i])
                row[0] += 1
                continue
            if len(items) != 1 or '[צירוף מילים]' in items[0][0]:
                observed[word] = None
                continue
            label, code = items[0][:2]
            lemma = re.match('[א-ת][א-ת\u0591-\u05c7]*', label.strip())
            if not lemma or not int(code):
                observed[word] = None
                continue
            head = normalize(lemma[0])
            # Keep conflicting base spellings even when the Academy IDs differ
            # and we discard the comparison. Final yod for final he is a
            # common difference between Academy and dictionary verb notation.
            x, y = shared.key(head), shared.key(word)
            if x != y and not (x.endswith('י') and x[:-1]+'ה' == y):
                conflicts.add(word)
            sample = observed.setdefault(word, [head, code, 0, (title, address), False])
            if not sample or sample[:2] != [head, code]:
                observed[word] = None
            else:
                sample[2] += 1
                sample[4] |= sample[3] != (title, address)
    return gaps, observed, conflicts


def lexica():
    """Only whole, primary headwords. Levy's searchable heads lack the vowels
    retained in his printed bold headings. Verify the consonants before use."""
    dictionaries, index = [], defaultdict(list)
    for d, key in enumerate(DICTS):
        path = APP / 'bundled' / 'dict' / (key + '.json.gz')
        with gzip.open(path) as stream:
            doc = json.load(stream)
        dictionaries.append([key, doc['name']])
        for entry, heads in enumerate(doc['heads']):
            if not heads:
                continue
            head = normalize(heads[0])
            head = re.sub(r'\s+(?:[IVX]+|[²³⁴])(?:\s+[²³⁴])?$', '', head)
            if d == 1:
                printed = re.search(r'<b>([א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7־]+)(?=[ ,<])', doc['html'][entry])
                if printed and shared.key(printed[1]) == shared.key(head):
                    head = normalize(printed[1])
            if not re.fullmatch('[א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7]+־?', head):
                continue
            index[shared.key(head.rstrip('־'))].append((d, entry, head))
            # The Academy spells the root of 'to be' היי. The similarly spelled
            # primary dictionary head is a demonstrative, not this verb.
            if head == 'הוי' and any(normalize(alias) == 'הָיָה' for alias in heads):
                index['היה'].append((d, entry, 'הָיָה'))
    return dictionaries, index


# Specific construct forms and headword variants verified in Jastrow and Levy.
VARIANTS = {normalize(w): normalize(h) for w,h in {
    'פִּי':'פֶּה', 'בֶּן':'בֵּן', 'אֶת':'אֵת', 'רִבִּי':'רַבִּי',
    'נָמֵי':'נָמִי', 'לוֹ':'לְ־', 'וְלֹא':'לֹא', 'וְרַבִּי':'רַבִּי',
    'יָמִים':'יוֹם', 'בְּנֵי':'בֵּן', 'בָּנִים':'בֵּן', 'נָשִׁים':'אִשָּׁה',
    'אֵשֶׁת':'אִשָּׁה', 'לְךָ':'לְ־', 'לָהֶם':'לְ־', 'לָהֶן':'לְ־',
    'אֵינִי':'אֵין', 'אֵינוֹ':'אֵין', 'אֵינָהּ':'אֵין', 'אֵינָן':'אֵין',
    'אֵינָם':'אֵין', 'שֶׁנֶּאֱמַר':'אָמַר', 'וְאוֹמֵר':'אָמַר',
    'קוֹרֵא':'קָרָא', 'בָּא':'בּוֹא', 'בָּאוּ':'בּוֹא', 'וּבָא':'בּוֹא',
    'בְּשֵׁם':'שֵׁם', 'בְשֵׁם':'שֵׁם', 'יְמֵי':'יוֹם', 'לְפִי':'פֶּה',
}.items()}
LANGUAGE_VARIANTS = {normalize(w) for w in 'רִבִּי וְרַבִּי נָמֵי בֶּן בְּשֵׁם בְשֵׁם'.split()}

def scope_for(corpus, kind, word):
    if corpus == 'bavli' and word in GRAMMAR:
        marked = GRAMMAR[word][-1]
        if kind == 'language' or (kind == 'open' and not marked):
            return 'bavli'
    return 'language' if kind == 'language' else 'general'


def suggestions(gaps, observed, index, conflicts):
    # A proposed lemma is not a particular sense or a reading at this place.
    # Do not transfer a Hebrew comparison to a foreign-language annotation.
    plain = defaultdict(set)
    for word, example in observed.items():
        plain[shared.key(word)].add(example[1] if example else None)

    def match(word, language, bavli):
        if not re.fullmatch('[א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7]+', word):
            return
        key = shared.key(word)
        if len(key) < 2:
            return
        pointed = bool(VOWELS.search(word))
        direct = index.get(key, [])
        same = [h for h in direct if h[2] == word] if pointed else []
        if bavli:
            head = GRAMMAR[word][0]
            hits = [h for h in index.get(shared.key(head), []) if h[2] == head
                    or not VOWELS.search(head) or not VOWELS.search(h[2])]
            return head, hits, 'grammar', 0
        if word in VARIANTS and (not language or word in LANGUAGE_VARIANTS):
            head, rule = VARIANTS[word], 'variant'
            hits = [h for h in index[shared.key(head.rstrip('־'))] if h[2] == head]
            if not hits:
                raise ValueError(f'No dictionary head for {head}')
            return head, hits, rule, 0
        sample = observed.get(word)
        if not language and sample and sample[2] >= 3 and sample[4] and (pointed or len(plain[key]) == 1):
            head, _, n, *_ = sample
            if head == 'היי' and str(sample[1]) == '8059':
                head = 'הָיָה'
            base = shared.key(head)
            hits = [h for h in index.get(base, []) if h[2] == head or not VOWELS.search(h[2])
                    or not VOWELS.search(head)]
            if hits and len(base) >= 2 and (base == key or not same and pointed):
                if base != key and not VOWELS.search(head) and base.endswith('י'):
                    return
                if same and VOWELS.search(head) and head != word:
                    return
                return head, hits, 'parallel', n
        if word in conflicts:
            return
        if same:
            return word, same, 'pointed', 0
        if not pointed and len(key) >= 3 and len(plain[key]) <= 1 and None not in plain[key]:
            if sample and shared.key(sample[0]) != key:
                return
            if len({h[0] for h in direct}) >= 2 and len({h[2] for h in direct if VOWELS.search(h[2])}) <= 1:
                return word, direct, 'plain', 0

    result = {}
    for corpus, kind, word in gaps:
        scope = scope_for(corpus, kind, word)
        key = scope, word
        if key not in result:
            result[key] = match(word, scope == 'language', scope == 'bavli')
    return {key: v for key, v in result.items() if v}


def write_data(path, dictionaries, proposals):
    forms = defaultdict(dict)
    for (scope, word), (head, hits, method, count) in sorted(proposals.items()):
        forms[scope][word] = [head, method, count, sorted({d for d, _, _ in hits})]
    grammar = {word: GRAMMAR[word][1:] for word in forms['bavli']}
    data = {'dictionaries': dictionaries, 'forms': forms, 'grammar': grammar}
    path.write_text('// Generated by tools/maagarim-index/build_lexicon.py. Suggestions only.\n'
                    'window.RABBINIC_LEMMAS = ' + shared.compact(data) + ';\n', encoding='utf-8')


METHODS = {'pointed': 'Vokalisiertes Stichwort', 'parallel': 'Vergleichsbelege und Lexikon',
           'plain': 'Stichwort in mehreren Lexika', 'variant': 'Form oder Schreibvariante',
           'grammar': 'Bavli · Grammatische Bestimmung'}
KINDS = {'quote':'Zitat', 'open':'Offen', 'language':'Sprachhinweis'}
CORPORA = {'bavli':'Bavli', 'yerushalmi':'Jeruschalmi', 'tosefta':'Wiener Tosefta',
           'qumran':'Schriftrollen', 'aggadic-midrash':'Aggadische Midraschim',
           'halakhic-midrash':'Halachische Midraschim', 'minor-tractates':'Kleine Traktate',
           'midrash-rabbah':'Midrasch Rabba', 'mishneh-torah':'Mischne Tora',
           'supplement':'Ergänzungen', 'other-hebrew':'Weitere hebräische Werke'}


def reference(corpus, address):
    if corpus == 'tosefta':
        return address
    parts = json.loads(address)
    if corpus == 'bavli':
        parts[0] = str(parts[0] // 2 + 1) + 'ab'[parts[0] % 2]
    return ':'.join(str(p + 1) if isinstance(p, int) else p for p in parts if p != '')


def report(path, gaps, proposals):
    import xlsxwriter
    with xlsxwriter.Workbook(path, {'constant_memory':True}) as wb:
        header = wb.add_format({'bold': True, 'font_color': 'white', 'bg_color': '#21475A'})
        he = wb.add_format({'font_size': 13, 'reading_order': 2, 'align': 'right'})
        overview = wb.add_worksheet('Übersicht')
        overview.set_column(0, 3, 29)
        grammar = wb.add_worksheet('Bavli · Grammatik')
        grammar.freeze_panes(1,2)
        for col,width in enumerate([20,20,12,100,44,22,25,24]):
            grammar.set_column(col,col,width,he if col < 2 else None)
        grammar.write_row(0,0,['Form','Grundform','Stellen','Grammatischer Vorschlag',
                               'Mögliche Bedeutung','Sokoloff S.','Bar-Asher Siegal S.','Anwendung'],header)
        grammatical = Counter()
        sheet = wb.add_worksheet('Grundformen')
        sheet.freeze_panes(1, 3)
        titles = ['Korpus', 'Wortform', 'Grundform · Vorschlag', 'Stellen', 'Bisher', 'Grundlage',
                  'Wörterbücher', 'Vergleichsstellen', 'Beispielwerk', 'Stelle', 'Wort Nr.']
        for i, width in enumerate([29,24,24,12,20,35,29,19,45,50,12]):
            sheet.set_column(i,i,width,he if i in (1,2) else None)
        sheet.write_row(0,0,titles,header)
        totals, matches, methods = Counter(), Counter(), Counter()
        nrow = 0
        for (c, kind, word), (n, title, addr, pos) in sorted(gaps.items(), key=lambda x:-x[1][0]):
            totals[c] += n
            proposal = proposals.get((scope_for(c, kind, word), word))
            if not proposal:
                continue
            head, hits, method, count = proposal
            matches[c] += n
            methods[method] += n
            sources = ', '.join(['Jastrow','Levy','Krauss'][d] for d in sorted({h[0] for h in hits}))
            if method == 'grammar':
                grammatical[word] += n
                sources = 'Sokoloff' + (', ' + sources if sources else '')
            nrow += 1
            sheet.write_row(nrow, 0, [CORPORA[c], word, head, n, KINDS[kind], METHODS[method],
                                      sources, count or None, title, reference(c, addr), pos + 1])
        for i, (word, n) in enumerate(grammatical.most_common(),1):
            head, analysis, gloss, djba, siegal, marked = GRAMMAR[word]
            grammar.write_row(i,0,[word,head,n,analysis,gloss,djba,siegal,
                                   'Nur Sprachhinweis' if marked else 'Offen, Sprachhinweis'])
        grammar.autofilter(0,0,len(grammatical),7)
        sheet.autofilter(0,0,nrow,len(titles)-1)
        overview.write_row(0,0,['Korpus','Ohne Grundform geprüft','Vorschläge','Weiter offen'],header)
        for i, c in enumerate(CORPORA,1):
            overview.write_row(i,0,[CORPORA[c],totals[c],matches[c],totals[c]-matches[c]])
        i += 1
        overview.write_row(i,0,['Gesamt',totals.total(),matches.total(),totals.total()-matches.total()],header)
        i += 2
        for j, line in enumerate([
            'Je Wortform, Korpus und bisherigem Status steht ein Beispiel für die gezählten Stellen.',
            'Maschinelle Formvorschläge. Bedeutung und Funktion im jeweiligen Satz sind noch zu prüfen.',
            'Vergleichsstellen zählen andere Maʾagarim-Zuordnungen derselben Form mit demselben Eintrag.',
            f'Bavli · Grammatischer Vorschlag für {len(grammatical)} Formen an {grammatical.total()} Stellen. Vokalisierung der Leseausgabe.',
            'M. Sokoloff, A Dictionary of Jewish Babylonian Aramaic of the Talmudic and Geonic Periods (2002).',
            'E. A. Bar-Asher Siegal, Introduction to the Grammar of Jewish Babylonian Aramaic (2013).',
            'Seitenzahlen beziehen sich auf die gedruckten Bücher. Ein leeres Seitenfeld bedeutet keine zusätzliche Quelle.',
            'Wiener Tosefta · Ergänzungen und unsichere Lesungen sind ausgenommen. Mischna ausgenommen.',
            'Schriftrollen · Nur Hinweise ohne Lemma auf den bestehenden Maʾagarim-Karten. ETCBC bleibt erhalten.',
            'Stellen und Wortnummern zählen ab 1 innerhalb der geprüften Ausgabe. Die Zahlen beziehen sich auf die Textdaten.',
        ]):
            overview.merge_range(i+j,0,i+j,3,line)
        print('Checked',totals.total(),'suggestions',matches.total(), 'distinct forms',
              len({word for _,word in proposals}), 'remaining',totals.total()-matches.total())
        print(matches,methods)


def bavli_report(path, cache, gaps):
    import xlsxwriter
    expected = Counter()
    for (corpus, kind, word), (n, *_) in gaps.items():
        if scope_for(corpus,kind,word) == 'bavli':
            expected[word] += n
    found = Counter()
    with xlsxwriter.Workbook(path, {'constant_memory':True}) as wb:
        header = wb.add_format({'bold': True, 'font_color': 'white', 'bg_color': '#21475A'})
        he = wb.add_format({'font_size': 13, 'reading_order': 2, 'align': 'right'})
        info = wb.add_worksheet('Übersicht')
        info.set_column(0,3,31)
        info.write_row(0,0,['Bavli','Blatt und Segment','Wort Nr.','Grammatische Vorschläge'],header)
        for j, line in enumerate([
            'Die Wortnummer zählt ab 1 im hebräisch-aramäischen Sefaria-Segment. Die Vorschläge beruhen auf der vokalisierten Form.',
            'Geprüft sind die Formmuster. Bedeutung, Zeitbezug und Satzfunktion hängen von der jeweiligen Textstelle ab.',
            'Sprachhinweis bedeutet einen Maʾagarim-Hinweis ohne Grundform. Zitate und vorhandene Analysen sind ausgenommen.',
            'Gedruckte Seitenzahlen · M. Sokoloff, A Dictionary of Jewish Babylonian Aramaic of the Talmudic and Geonic Periods (2002).',
            'E. A. Bar-Asher Siegal, Introduction to the Grammar of Jewish Babylonian Aramaic (2013).',
        ],1):
            info.merge_range(j,0,j,3,line)
        info.write_row(7,0,['Traktat','Stellen','Verschiedene Formen','Zum Blatt'],header)
        for j, (_, book, text) in enumerate(books(cache, 'bavli'),8):
            title = book['title']
            sheet = wb.add_worksheet(title)
            sheet.freeze_panes(1,4)
            for col,width in enumerate([14,12,21,21,99,44,19,23,19]):
                sheet.set_column(col,col,width,he if col in (2,3) else None)
            sheet.write_row(0,0,['Blatt:Segment','Wort Nr.','Textform','Grundform','Grammatischer Vorschlag',
                                 'Mögliche Bedeutung','Sokoloff S.','Bar-Asher Siegal S.','Bisher'],header)
            n, forms = 0, set()
            for addr,i,w,kind,_ in scan_book(book,text,'bavli'):
                word = normalize(w)
                if scope_for('bavli',kind,word) != 'bavli':
                    continue
                head,analysis,gloss,djba,siegal,_ = GRAMMAR[word]
                n += 1
                found[word] += 1
                forms.add(word)
                sheet.write_row(n,0,[reference('bavli',addr),i+1,w,head,analysis,gloss,djba,siegal,KINDS[kind]])
            sheet.autofilter(0,0,n,8)
            info.write_row(j,0,[title,n,len(forms)])
            info.write_url(j,3,"internal:'"+title+"'!A1",string='Öffnen')
        info.write_row(j+1,0,['Gesamt',found.total(),len(found)],header)
        if found != expected:
            raise ValueError('Bavli grammar counts differ from the lexical report')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    parser.add_argument('--bavli-xlsx', type=Path)
    args = parser.parse_args()
    gaps, observed, conflicts = collect(args.cache)
    dictionaries, index = lexica()
    proposals = suggestions(gaps, observed, index, conflicts)
    write_data(APP / 'rabbinic-lemmas.js', dictionaries, proposals)
    if args.xlsx:
        report(args.xlsx, gaps, proposals)
    if args.bavli_xlsx:
        bavli_report(args.bavli_xlsx, args.cache, gaps)
