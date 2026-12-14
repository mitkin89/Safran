"""Align halakhic midrashim. Run with CACHE_DIR [--xlsx FILE] (lxml, XlsxWriter).
Then run node app/tools/maagarim-index/build.cjs to refresh the concordance.
"""
import argparse
from collections import Counter, defaultdict
from functools import partial
import json
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'yerushalmi'))
import build_jerusalem as shared

WORKS = {
    6000: 'Mekhilta DeRabbi Yishmael',
    18000: 'Sifra',
    21001: 'Sifrei Bamidbar',
    21002: 'Sifrei Devarim',
    32000: 'Mekhilta DeRabbi Shimon Ben Yochai',
    47001: 'Sifrei Zuta',
}
# The Academy splits Amalek and Shabbata. In Sifra the opening baraita
# belongs to Nedavah, and the Miluim passages straddle Tzav and Shemini.
PARTS = {
    6000: {
        'Tractate Pischa': 1, 'Tractate Vayehi Beshalach': 2, 'Tractate Shirah': 3,
        'Tractate Vayassa': 4, 'Tractate Amalek': 5, 'Tractate Bachodesh': 7,
        'Tractate Nezikin': 8, 'Tractate Kaspa': 9, 'Tractate Shabbata': 10,
    },
    18000: {
        'Baraita DeRabbi Yishmael': 1, 'Vayikra Dibbura DeNedavah': 1,
        'Vayikra Dibbura DeChovah': 2, 'Tzav': 3, 'Shemini': 3, 'Tazria Parashat Yoledet': 3,
        'Tazria Parashat Negaim': 6, 'Metzora': 7, 'Metzora Parashat Zavim': 8,
        'Acharei Mot': 9, 'Kedoshim': 10, 'Emor': 11, 'Behar': 12, 'Bechukotai': 13,
    },
}
CITATION = re.compile(r'\((?:בראשית|שמות|ויקרא|במדבר|דברים|יהושע|שופטים|שמואל|מלכים|דברי הימים|ישעיהו?|ירמיהו?|'
                      r'יחזקאל|הושע|יואל|עמוס|עובדיה|יונה|מיכה|נחום|חבקוק|צפניה|חגי|זכריה|מלאכי|תהלים|תהילים|משלי|'
                      r'איוב|קהלת|רות|אסתר|עזרא|נחמיה|דניאל|איכה|שיר השירים|שם)\s+[^()<>]{1,20}\)')


def references(text):
    # Keep the original display positions but never use inline verse numbers as evidence.
    excluded = set()
    # Parenthesized item markers, e.g. the thirteen rules, are editorial.
    for m in re.finditer(CITATION.pattern + r'|\([א-ת]{1,2}\)', text):
        start = len(shared.words(text[:m.start()]))
        excluded.update(range(start, start + len(shared.words(m[0]))))
    return excluded


def comparison_key(word):
    return shared.key(word).removesuffix('"')


def academy(cache, work):
    rows, witnesses = [], {}
    for witness, row in shared.academy_rows(cache, work):
        mm = row[0]
        if not witness or not re.fullmatch(r'\d{12}[ ‚]\d{2}', mm):
            raise ValueError(f'Unexpected witness or address at {work}/{mm}')
        # The interleaved גרסה blocks are alternate readings of the same passage.
        if mm[12] == '‚':
            continue
        if witnesses.setdefault(mm, witness) != witness:
            raise ValueError(f'Conflicting witnesses at {work}/{mm}')
        rows.append(row)
    return rows, witnesses


def source_group(work, mm):
    if work == 6000:
        n = int(mm[3:6])
        return {6: 5, 11: 10}.get(n, n)
    if work == 18000:
        if mm[:9] == '001001001' and mm[:12] < '001001001030':
            return 'thirteen-rules'
        if mm[:6] == '001001':
            return 'baraita'
        n = int(mm[:3])
        return 3 if n in (4, 5) else n
    if work in (21001, 21002):
        return int(mm[6:9])
    return int(mm[3:6])


def target_group(work, path):
    if work == 18000 and path[0] == 'Baraita DeRabbi Yishmael':
        return 'thirteen-rules' if path[1] < 2 else 'baraita'
    if work in PARTS:
        return PARTS[work][path[0]]
    if work == 32000:
        return path[1] + 1 if path[0] == '' else None  # Additions lack a continuous witness
    return path[0] + 1


# Abbreviations in Sefaria also occur where the Academy spells out the
# corresponding form. A shortened verb needs the right lexical code and tense.
TARGET_SHORT = {"אומ'": ('אומר', '1921', 'בינוני'), "אמ'": ('אמר', '1921', 'עבר'),
                "שנ'": ('שנאמר', '1923', 'נפעל'), "שנא'": ('שנאמר', '1923', 'נפעל')}


def target_short(token, row):
    rule = TARGET_SHORT.get(token)
    if not rule or len(row[3]) != 1:
        return False
    form, label, code = row[3][0]
    return rule[0] == source_key(row) and rule[1] == code and rule[2] in label


# Expand only single-word abbreviations supported by the Academy entry.
SHORT_FORMS = {
    '17935': ({"מנ'"}, 'מנין'),
    '1923': ({"נא'"}, 'נאמר'),
    '15390': ({"הכת'"}, 'הכתוב'),
    '36059': ({"ת'ל", "תל'לו'", "תל'ל'", "תל'לו", "תל'ל"}, 'ת"ל'),
    '5422': ({"וג'", "וגומ'"}, "וגו'"),
}


def source_key(row):
    items = row[3]
    form = shared.key(items[0][0])
    if len(items) == 1:
        short = SHORT_FORMS.get(items[0][2])
        if short and form in short[0]:
            return short[1]
    return shared.expanded_form(form, items)


def classify(token, row):
    status = shared.classify(token, row)
    if status == shared.VARIANT and (token == source_key(row) or target_short(token, row)):
        return shared.SHORT
    return status


def context_key(word):
    # These correspondences may support the surrounding sequence but are
    # ambiguous and cannot establish a lexical identification themselves.
    if word in ("ה'", 'יי', 'ייי', "י'י"):
        return 'ייי'
    if word in ("ר'", 'רבי'):
        return 'רבי'
    return word


def contextual_matches(local, rows, size):
    from build_maagarim import same_spelling_or_variant
    left, indices, compounds = [], [], set()
    for i, t in enumerate(local):
        if i and i-1 in compounds:
            continue
        word = TARGET_SHORT[t[3]][0] if t[3] in TARGET_SHORT else context_key(t[3])
        if (word in ('תלמוד', 'תלמד') and i+1 < len(local) and local[i+1][3] == 'לומר'
                and local[i+1][:2] == (t[0], t[1]+1)):
            # One source abbreviation vs two tokens. Use for alignment only.
            word = 'ת"ל'
            compounds.add(i)
        left.append((*t[:3], word, t[4]))
        indices.append(i)
    keys = [source_key(r) for r in rows]
    right = []
    for row, key in zip(rows, keys):
        items = [(context_key(key), label, code) for _, label, code in row[3]]
        right.append((*row[:3], items, row[4]))
    for x, j in shared.match(left, right, compare_passages=True, anchor_size=size).items():
        i = indices[x]
        if i in compounds:
            continue
        token = local[i][3]
        if token == shared.key(rows[j][3][0][0]) or token == keys[j] or target_short(token, rows[j]):
            yield i, j
        elif keys[j] == shared.key(rows[j][3][0][0]) and same_spelling_or_variant(token, keys[j]):
            yield i, j


def match_sections(local, rows, *, work, source=source_group, target=target_group):
    left, right = defaultdict(list), defaultdict(list)
    for i, t in enumerate(local):
        if t[3]:
            left[target(work, json.loads(t[0]))].append(i)
    for j, row in enumerate(rows):
        right[source(work, row[0])].append(j)
    matches = {}
    for section, indices in left.items():
        positions = right.get(section)
        if not positions:
            continue
        # The two Sifrei share numbered piskaot. Zuta and Mekhilta de-Rashbi
        # differ in verse divisions, so compare inside the biblical chapter.
        a = [local[i] for i in indices]
        b = [rows[j] for j in positions]
        size = 4 if max(len(a), len(b)) <= 1000 else 5
        if section == 'thirteen-rules':
            size = 3
        matches.update((indices[i], positions[j]) for i, j in contextual_matches(a, b, size))
    return matches


class Spreadsheet(shared.Spreadsheet):
    def __init__(self, path, notes=None):
        super().__init__(path, section='Werk', statuses=shared.STATUSES[:-1], notes=notes or [
            'Halachische Midraschim · Sefaria (Hebrew, merged) und Maʾagarim · Automatischer Wortvergleich',
            'Sefaria-Stelle und Wortnummer folgen dem Haupttext der Sefaria-Ausgabe. Fußnoten sind ausgeschlossen.',
            'Wortbeleg · Gleiche Konsonanten im Kontext. Schreibvarianten und aufgelöste Abkürzungen sind gesonderte Vorschläge.',
            'Sprachhinweis und Zitat · Maʾagarim gibt keine Grundform an. Offen · Keine eindeutige Zuordnung oder keine Parallelstelle.',
            'Eine offene Stelle kann auch ein redaktioneller Bibelverweis oder ein Abschnitt außerhalb der überlieferten Fragmente sein.',
            'Mehrere Analysen und Belegnummern stehen in der Reihenfolge der Quelle. Der Link öffnet den Beleg bei Maʾagarim.',
            'Die letzte Spalte nennt den Textzeugen des jeweiligen Absatzes. Die zwei Devarim-Vergleiche im Anhang zählen separat.',
        ])
        self.overview.set_column(0, 0, 46)

    def begin_section(self, title, witnesses):
        super().begin(title.replace('DeRabbi Shimon Ben Yochai', 'de-Raschbi'))
        self.witnesses = witnesses
        self.sheet.set_column(0, 0, 52)
        self.sheet.set_column(13, 13, 72)
        self.sheet.write(0, 13, 'Textzeuge', self.header)

    def word(self, ref, number, word, status, work, row):
        super().word(ref, number, word, status, work, row)
        if row:
            self.sheet.write(self.row, 13, self.witnesses[row[0]])


def parallels(cache, work, doc):
    # Midrash Tannaim is a distinct compilation. Only show verbatim parallels
    # at the same biblical verse, never transfer their lexical analyses.
    verses = defaultdict(list)
    for path, text in shared.units(doc['text']):
        forms = shared.words(text)
        verses[path[0]+1, path[1]+1].append((path[2]+1, forms))
    rows, witnesses = academy(cache, work)
    by_verse = defaultdict(list)
    for row in rows:
        mm = row[0]
        by_verse[int(mm[3:6]), int(mm[6:9])].append(row)
    for verse, source in by_verse.items():
        keys = [shared.key(row[3][0][0]) for row in source]
        for n, forms in verses[verse]:
            local = [comparison_key(w) for w in forms]
            hits = shared.align(local, keys)
            for i, j in hits.items():
                if hits.get(i-1) == j-1 and source[j-1][0] == source[j][0]:
                    continue
                length = 1
                while (hits.get(i+length) == j+length and source[j+length][0] == source[j][0]
                       and source[j+length][1] == source[j][1]+length):
                    length += 1
                phrase = local[i:i+length]
                if length < 6 or len(set(phrase)) < 4:
                    continue
                if any(sum(seq[ix:ix+length] == phrase for ix in range(len(seq)-length+1)) != 1
                       for seq in (local, keys)):
                    continue
                if sum(shared.classify(local[i+t], source[j+t]) == shared.EXACT for t in range(length)) < 3:
                    continue
                mm, pos = source[j][:2]
                yield [':'.join(map(str, (*verse, n))), i+1, length, ' '.join(forms[i:i+length]),
                       ' '.join(r[3][0][0] for r in source[j:j+length]), work, mm, pos, witnesses[mm]]


def appendix(cache, export):
    title = 'Midrash Tannaim on Deuteronomy'
    path = cache / (title + '.json')
    if not path.exists():
        shared.fetch_missing({title: path})
    doc = json.loads(path.read_text(encoding='utf-8'))
    if doc['title'] != title or doc['language'] != 'he' or doc['versionTitle'] != 'merged':
        raise ValueError(f'Unexpected edition for {title}')
    for work, name in [(30000, 'Mechilta Devarim'), (47002, 'Sifre Suta Devarim')]:
        sheet = export.file.add_worksheet('Vergleich ' + name)
        sheet.merge_range(0, 0, 0, 9, title + ' · Wortlautparallelen zu ' + name, export.header)
        sheet.merge_range(1, 0, 1, 9, 'Eigenständige Werke. Die Parallelen sind keine Lemmabestimmungen und zählen nicht zur Übersicht.')
        sheet.merge_range(2, 0, 2, 9, 'Mindestens sechs aufeinanderfolgende Wörter mit gleichen Konsonanten zum selben Vers. Reine Bibelzitate sind ausgenommen.')
        sheet.write_row(3, 0, ['Sefaria-Stelle', 'Ab Wort', 'Länge', 'Midrash Tannaim', name,
                              'Werknummer', 'Absatz (mm15)', 'Ab Wort', 'Textzeuge', 'Link'], export.header)
        for col, width in enumerate([20, 12, 12, 65, 65, 16, 20, 12, 65, 15]):
            sheet.set_column(col, col, width, export.rtl if col in (3, 4) else None)
        sheet.freeze_panes(4, 1)
        n = 0
        for n, values in enumerate(parallels(cache, work, doc), 1):
            sheet.write_row(n+3, 0, values)
            sheet.set_row(n+3, 22 * (1 + len(values[3]) // 50))
            url = f'{shared.BASE}{work}&mm15={values[6].replace(" ", "%20")}&mismilla={values[7]}'
            sheet.write_formula(n+3, 9, f'=HYPERLINK("{url}","Beleg")', None, 'Beleg')
        print(name, n, 'parallels')
        if not n:
            sheet.write(4, 0, 'Keine hinreichend lange Übereinstimmung im selben Absatz.')


def build_works(cache, output, works, export, corpus, matcher=match_sections, *,
                extra_sources=None, exclude=references):
    registry = corpus.upper().replace('-', '_') + '_BOOKS'
    files = {title: cache / (title + '.json') for title in works.values()}
    shared.fetch_missing({k: p for k, p in files.items() if not p.exists()})
    output.mkdir(parents=True, exist_ok=True)
    total = Counter()
    for work, title in works.items():
        doc = json.loads(files[title].read_text(encoding='utf-8'))
        if doc['title'] != title or doc['language'] != 'he' or doc['versionTitle'] != 'merged':
            raise ValueError(f'Unexpected edition for {title}')
        rows, witnesses = academy(cache, work)
        passage_works = None
        if extra_sources and work in extra_sources:
            passage_works = dict.fromkeys(witnesses, work)
            for additional in extra_sources[work]:
                more, sources = academy(cache, additional)
                if witnesses.keys() & sources.keys():
                    raise ValueError(f'Overlapping paragraph numbers in {title}')
                rows.extend(more)
                witnesses.update(sources)
                passage_works.update(dict.fromkeys(sources, additional))
        if export:
            export.begin_section(title, witnesses)
        book, counts = shared.build_edition(
            doc, work, rows, export, witnesses=witnesses, comparison_key=comparison_key,
            matcher=partial(matcher, work=work), classifier=classify, exclude=exclude,
            passage_works=passage_works)
        if export:
            export.summarize(title, counts)
        slug = re.sub('[^a-z]+', '-', title.lower())
        target = output / (slug + '.js')
        target.write_text(f'window.{registry} ??= {{}};\nwindow.{registry}['
                          + shared.compact(title) + '] = ' + shared.compact(book) + ';\n', encoding='utf-8')
        total.update(counts)
        print(title, counts.total(), dict(counts), flush=True)
    return total


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    parser.add_argument('--output', type=Path, default=HERE.parents[1] / 'halakhic-midrash-maagarim')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    export = Spreadsheet(args.xlsx) if args.xlsx else None
    total = build_works(args.cache, args.output, WORKS, export, 'halakhic-midrash')
    if export:
        appendix(args.cache, export)
        export.finish(total)
    print('Total', total.total(), dict(total))


if __name__ == '__main__':
    main()
