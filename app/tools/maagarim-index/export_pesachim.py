"""Filterable first readings with position-bound evidence for Bavli tractates from Pesachim through Niddah."""
import argparse
from collections import Counter, defaultdict
from contextlib import closing
import json
from pathlib import Path
import sqlite3

import xlsxwriter

from compare_gemara import Comparison, segments
from eruvin_lexica import (Lexica, PESACHIM, SUKKAH, YOMA, BEITZAH, ROSH_HASHANAH,
                           TAANIT, MEGILLAH, MOED_KATAN, CHAGIGAH, YEVAMOT, KETUBOT, NEDARIM, NAZIR, SOTAH, GITTIN,
                           KIDDUSHIN, BAVA_KAMMA, BAVA_METZIA, BAVA_BATRA, SANHEDRIN,
                           MAKKOT, SHEVUOT, AVODAH_ZARAH, HORAYOT,
                           ZEVACHIM, MENACHOT, CHULLIN, BEKHOROT, ARAKHIN, TEMURAH, KERITOT, MEILAH, TAMID, NIDDAH)
from gemara_pesachim import WITH_PENDING, TITLES, comparison_table
from export_berakhot_check import context
from export_gemara import QUERY, descriptions, details
from gemara_comparison import skeleton
from gemara_evidence import book_slug, clean
from gemara_eruvin_review import YomaReview


def export(db, path, title='Pesachim'):
    heading, pattern, page_count = {
        'Pesachim': ('Pessachim 2a–121b', PESACHIM, 240),
        'Yoma': ('Joma 2a–88a', YOMA, 172),
        'Sukkah': ('Sukka 2a–56b', SUKKAH, 110),
        'Beitzah': ('Beitza 2a–40b', BEITZAH, 78),
        'Rosh Hashanah': ('Rosch Haschana 2a–35a', ROSH_HASHANAH, 67),
        'Taanit': ('Taanit 2a–31a', TAANIT, 59),
        'Megillah': ('Megilla 2a–32a', MEGILLAH, 61),
        'Moed Katan': ('Moed Katan 2a–29a', MOED_KATAN, 55),
        'Chagigah': ('Chagiga 2a–27a', CHAGIGAH, 51),
        'Yevamot': ('Jevamot 2b–122b', YEVAMOT, 241),
        'Ketubot': ('Ketubot 2a–112b', KETUBOT, 222),
        'Nedarim': ('Nedarim 2b–91b', NEDARIM, 176),
        'Nazir': ('Nazir 2a–66b', NAZIR, 129),
        'Sotah': ('Sota 2a–49b', SOTAH, 96),
        'Gittin': ('Gittin 2a–90b', GITTIN, 178),
        'Kiddushin': ('Kidduschin 2a–82b', KIDDUSHIN, 162),
        'Bava Kamma': ('Bava Kamma 2a–119b', BAVA_KAMMA, 236),
        'Bava Metzia': ('Bava Metzia 2a–119a', BAVA_METZIA, 235),
        'Bava Batra': ('Bava Batra 2a–176b', BAVA_BATRA, 349),
        'Sanhedrin': ('Sanhedrin 2b–113b', SANHEDRIN, 223),
        'Makkot': ('Makkot 2a–24b', MAKKOT, 46),
        'Shevuot': ('Schewuot 2b–49b', SHEVUOT, 95),
        'Avodah Zarah': ('Avoda Sara 2a–76b', AVODAH_ZARAH, 150),
        'Horayot': ('Horajot 2a–14a', HORAYOT, 25),
        'Zevachim': ('Sewachim 2a–120b', ZEVACHIM, 236),
        'Menachot': ('Menachot 2a–110a', MENACHOT, 217),
        'Chullin': ('Chullin 2a–142a', CHULLIN, 281),
        'Bekhorot': ('Bechorot 2a–61a', BEKHOROT, 119),
        'Arakhin': ('Arachin 2a–34a', ARAKHIN, 65),
        'Temurah': ('Temura 2a–34a', TEMURAH, 65),
        'Keritot': ('Keritot 2b–28b', KERITOT, 53),
        'Meilah': ('Meila 2a–22a', MEILAH, 41),
        'Tamid': ('Tamid 26a–32b', TAMID, 12),
        'Niddah': ('Niddah 2a–73a', NIDDAH, 143),
    }[title]
    slug = book_slug(title)
    tid, expected = db.execute("SELECT id,woerter-ausgeschlossen FROM traktat WHERE titel=?", (title,)).fetchone()
    model = Comparison()
    model.train(title)
    predictions = {}
    sections = defaultdict(dict)
    for span in segments(db, title):
        result = model.predict([clean(r[3]) for r in span])
        for (daf, seg, i, word), prediction in zip(span, result, strict=True):
            sections[daf, seg][i] = word
            predictions[daf, seg, i] = prediction
    audit = {r[:3]: r[3:] for r in db.execute(
        'SELECT blatt,segment,wort_nr,maagarim,beleg,formvergleich,formquelle,paradigma,'
        f'ausgangsstatus,vorher FROM {comparison_table(title)}'
    )}
    if len(audit) != expected or predictions.keys() != audit.keys():
        raise ValueError(f'Missing {title} comparisons')
    review = {}
    additional = []
    if title == 'Yoma':
        review = {r[:3]: r[3:] for r in db.execute(
            'SELECT blatt,segment,wort_nr,status,vorher,sicherheit,quelle,begruendung FROM yoma_einzelpruefung'
        )}
        additional = ['Status vor Einzelprüfung', 'Grundform zuvor', 'Code zuvor', 'Subjektklitikon zuvor',
                      'Bedeutung zuvor', 'Funktion zuvor', 'Sicherheit', 'Einzelbeleg', 'Begründung']
    lexica = Lexica(pattern)
    codes = descriptions(db)
    pages = defaultdict(Counter)
    with xlsxwriter.Workbook(path, {'constant_memory': True, 'strings_to_urls': False,
                                    'strings_to_formulas': False}) as wb:
        header = wb.add_format(dict(bold=True, bg_color='#143A4D', font_color='white',
                                    valign='vcenter', text_wrap=True))
        wrap = wb.add_format(dict(text_wrap=True, valign='vcenter'))
        rtl = wb.add_format(dict(font_size=13, reading_order=2, align='right', valign='vcenter', text_wrap=True))
        intro = wb.add_worksheet('Prüfung')
        index = wb.add_worksheet('Blätter')
        ws = wb.add_worksheet('Wortstellen')
        ws.set_default_row(56)
        ws.freeze_panes(1, 4)
        ws.write_row(0, 0, ['Blatt', 'Segment', 'Wort Nr.', 'Wort', 'Grundform', 'Bedeutung', 'Grammatik',
                            'Subjektklitikon', 'Funktion', 'Kontext', 'Prüfstand', 'Hinweis', 'Quelle',
                            'Sprache', 'Code', 'Formvergleich', 'Formquelle', 'Siegal S. · Paradigma',
                            'Maʾagarim', 'Akademiebeleg', 'Maʾagarim-ID', 'Vergleichstreffer',
                            'Zweiter Vergleich', 'Vergleichslemma', 'Vergleichscode', 'Vergleichsbasis',
                            'Punktiertes Stichwort', 'Lemma und Blatt', 'Wortfolge auf dem Blatt',
                            'Ausgangsstatus', 'Erste Ausgangslesart', 'Ausgangscode', *additional], header)
        widths = [10, 11, 11, 19, 22, 30, 43, 15, 23, 54, 28, 67, 38, 16, 24, 30, 35, 17, 32,
                  35, 17, 18, 24, 19, 22, 18, 33, 34, 47, 20, 22, 22]
        if additional:
            widths.extend([23, 22, 20, 17, 29, 24, 16, 40, 64])
        for j, width in enumerate(widths):
            ws.set_column(j, j, width, rtl if j in (3, 4, 9, 19, 23, 30) else wrap)
        count = 0
        for row in db.execute(QUERY, (tid,)):
            if row[5] not in (1, None):
                continue
            key = row[:3]
            d = details(row, codes)
            ma, evidence, status, refs, paradigm, previous, old = audit.pop(key)
            prior = json.loads(old)
            lemma, code, mode = predictions.pop(key)
            match = ('offen' if not code or not row[7] else 'Code weicht ab' if code != row[7] else
                     'nur Code gleich' if not lemma or not row[6] else 'Lemma weicht ab' if lemma != skeleton(row[6])
                     else 'Lemma und Code gleich')
            segment = sections[row[:2]]
            hints = lexica.lookup(row[0], segment, row[2], row[6] or '')
            found = bool(refs or paradigm or ma.startswith('Grundform'))
            page = pages[row[0]]
            page['count'] += 1
            extra = []
            if row[4] in (YomaReview.reviewed, YomaReview.unresolved):
                state, history, certainty, source, why = review.pop(key)
                first = json.loads(history)[0]
                extra = [state, first[0], first[1], first[6], first[3], first[4], certainty, source, why]
            page['single'] += row[4] == f'{slug}-terminal' or bool(extra)
            page['uncertain'] += row[4] in (f'{slug}-extra', f'{slug}-tentative', YomaReview.unresolved)
            page['open'] += row[4] == f'{slug}-open'
            page['partial'] += row[4] == f'{slug}-partial'
            page['table'] += bool(refs or paradigm)
            page['academy'] += ma.startswith('Grundform')
            page['none'] += not found
            page['hint'] += not found and any(hints)
            page['same'] += match == 'Lemma und Code gleich'
            page['different'] += match == 'Code weicht ab'
            count += 1
            ws.write_row(count, 0, [*d[:4], d[6], d[11], d[9], d[10], d[12], context(segment, row[2]),
                                    d[4], d[13], d[14], d[7], d[8], status, refs, paradigm,
                                    ma or 'Kein Stellenbeleg', evidence, d[16], 'ja' if found else 'nein',
                                    match, lemma, code, mode, *hints, previous, *(prior[0][:2] if prior else ('', '')), *extra])
        if count != expected or predictions or audit or review or len(pages) != page_count:
            raise ValueError(f'Incomplete {title} export')
        ws.autofilter(0, 0, count, len(widths) - 1)
        fields = ['count', 'single', 'uncertain', 'table', 'academy', 'none', 'hint', 'same', 'different']
        if title in WITH_PENDING:
            fields.extend(['open', 'partial'])
        index.freeze_panes(1, 1)
        index.set_column(0, len(fields), 19)
        index.set_row(0, 54)
        index.write_row(0, 0, ['Blatt', 'Wortstellen', 'KI-Einzellesung', 'Unsicher oder vorläufig',
                               'Form oder Paradigma', 'Maʾagarim vergleichbar', 'Kein Vergleichstreffer',
                               'Davon mit Wörterbuchhinweis', 'Zweiter Vergleich · Lemma und Code gleich',
                               'Zweiter Vergleich · Code weicht ab'], header)
        if title in WITH_PENDING:
            index.write_row(0, len(fields) - 1, ['Analyse offen', 'Unvollständiger Vorschlag'], header)
        line = 2
        for i, (daf, page) in enumerate(pages.items(), 1):
            index.write_url(i, 0, f'internal:Wortstellen!A{line}', string=daf)
            index.write_row(i, 1, [page[k] for k in fields])
            line += page['count']
        totals = sum(pages.values(), Counter())
        intro.set_column(0, 0, 30)
        intro.set_column(1, 1, 95, wrap)
        intro.set_default_row(64)
        intro.write_row(0, 0, [heading, f'Gemara · {page_count} Blattseiten mit Belegen'], header)
        pending = (f"{totals['open']} Stellen ohne Analyse, {totals['partial']} unvollständige Vorschläge. "
                   if title in WITH_PENDING else '')
        notes = [
            ('Lesen', f"{count} Wortstellen. Unter „Blätter“ führt ein Klick zur ersten Zeile der Seite. "
             "Das Blatt „Wortstellen“ zeigt die erste Lesart je Position. Alternativen stehen in Safran."),
            ('Prüfstand', f"{totals['single']} KI-Einzellesungen im Satz. {pending}Alle weiteren Einträge sind Vorschläge. "
             f"Besonders prüfbedürftig sind {totals['uncertain']} unsichere oder vorläufige Formanalysen. "
             "Die menschliche Prüfung steht aus."),
            ('Vergleichstreffer', f"{totals['table']} Treffer in lokalen Formtabellen oder Paradigmen und "
             f"{totals['academy']} vergleichbare Grundformen am Ort in Maʾagarim. Die Gruppen überschneiden sich. "
             f"{totals['none']} Stellen haben in keinem der beiden Vergleiche einen Treffer."),
            ('Grammatik', 'Die Seitenangaben stammen aus lokalen Tabellen zu Bar-Asher Siegal (2013) und '
             'Sokoloff, DJBA (2002). Die Bücher wurden nicht erneut durchgesehen. Ein übereinstimmendes '
             'Konsonantenmuster allein sichert die Analyse im Satz nicht.'),
            ('Zweiter Vergleich', f"Ein Algorithmus vergleicht mit {model.training_description()} anhand der punktierten "
             f"Wörter und Positionslücken. Bei {totals['same']} Stellen stimmen Lemma und Code überein. "
             f"Bei {totals['different']} weicht der Code ab. Die Quellen überschneiden sich."),
            ('Wörterbücher', f"Für {totals['hint']} Stellen ohne Vergleichstreffer gibt es Suchhinweise in "
             "Jastrow, Levy oder Krauss. Punktierung, Blattverweis beim Lemma und Dreierfolge im Zitat "
             "werden getrennt ausgewiesen. Die Hinweise bestätigen die Lesart nicht."),
            ('Quellen', f'Sefaria, {title} (merged), Safran, Maʾagarim, Berakhot, Eruvin 2a–5b und die '
             'gemeinsamen Schabbat-Regeln. Bibelvergleiche mit Open Scriptures Hebrew Bible und '
             'HebrewLexicon (CC BY 4.0).'),
            ('Nummerierung', 'Das Segment und die Wortnummer zählen ab 1. Mischna und erkannte Zitate '
             'sind ausgespart. Lücken bleiben erhalten. ⟦…⟧ markiert das Wort im Kontext.'),
        ]
        if title == 'Yoma':
            notes.append(('56a', 'Das einzige Segment setzt das Zitat von 55b fort. Es enthält keine gesonderten Gemara-Wortstellen.'))
        for n, (heading, text) in enumerate(notes, 1):
            intro.write(n, 0, heading, header)
            intro.write(n, 1, text)
    return totals


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('database', type=Path)
    parser.add_argument('output', type=Path)
    target = parser.add_mutually_exclusive_group()
    for title in TITLES:
        target.add_argument('--' + book_slug(title), dest='title', action='store_const', const=title)
    args = parser.parse_args()
    with closing(sqlite3.connect(args.database.resolve().as_uri() + '?mode=ro', uri=True)) as db:
        print(export(db, args.output, args.title or 'Pesachim'))
