"""Write the Eruvin source comparison and a separate blind tagger comparison."""
import argparse
import json
from collections import Counter, defaultdict
from contextlib import closing
from pathlib import Path
import sqlite3

import xlsxwriter

from compare_gemara import Comparison, segments
from export_berakhot_check import context
from export_gemara import APP, LABELS, QUERY, descriptions, details
from eruvin_lexica import Lexica
from gemara_eruvin_followup import UNCERTAIN
from gemara_eruvin_review import REVIEWED, UNRESOLVED
from gemara_comparison import skeleton
from gemara_evidence import clean


def export(db, path):
    tid, expected = db.execute("SELECT id,woerter-ausgeschlossen FROM traktat WHERE titel='Eruvin'").fetchone()
    model = Comparison()
    model.train(APP / 'gemara')
    predictions = {}
    sections = defaultdict(dict)
    for span in segments(db, 'Eruvin'):
        result = model.predict([clean(r[3]) for r in span])
        for (daf, seg, i, word), prediction in zip(span, result, strict=True):
            sections[daf, seg][i] = word
            predictions[daf, seg, i] = prediction
    audit = {r[:3]: r[3:] for r in db.execute(
        'SELECT blatt,segment,wort_nr,maagarim,beleg,formvergleich,formquelle,paradigma FROM eruvin_abgleich'
    )}
    before = {r[:3]: r[3:] for r in db.execute(
        'SELECT blatt,segment,wort_nr,status,vorher,bisheriger_treffer,aenderung FROM eruvin_nachpruefung'
    )}
    review = {r[:3]: r[3:] for r in db.execute(
        'SELECT blatt,segment,wort_nr,status,vorher,sicherheit,quelle,begruendung FROM eruvin_einzelpruefung'
    )}
    dictionaries = Lexica()
    codes = descriptions(db)
    if len(predictions) != expected or not predictions.keys() == audit.keys() == before.keys():
        raise ValueError('Missing Eruvin comparisons')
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
        ws.set_default_row(52)
        ws.freeze_panes(1, 4)
        ws.write_row(0, 0, ['Blatt', 'Segment', 'Wort Nr.', 'Wort', 'Grundform', 'Bedeutung', 'Grammatik',
                            'Subjektklitikon', 'Funktion', 'Kontext', 'Prüfstand', 'Formvergleich',
                            'Formquelle', 'Siegal S. · Paradigma', 'Maʾagarim', 'Akademiebeleg',
                            'Code', 'Zweiter Vergleich', 'Vergleichslemma', 'Vergleichscode', 'Vergleichsbasis',
                            'Hinweis', 'Quelle des Vorschlags', 'Maʾagarim-ID', 'Bisheriger Status',
                            'Bisheriges Lemma', 'Bisheriger Code', 'Bisherige Glosse', 'Bisheriger Treffer',
                            'Nachprüfung', 'Punktiertes Stichwort', 'Lemma und Blatt', 'Wortfolge auf dem Blatt',
                            'Vor Einzelprüfung · Status', 'Lemma vorher', 'Code vorher', 'Subjektklitikon vorher',
                            'Bedeutung vorher', 'Funktion vorher', 'Hinweis vorher', 'Einzelprüfung',
                            'Einzelbeleg', 'Begründung'], header)
        widths = [9, 10, 9, 17, 18, 30, 42, 13, 23, 53, 26, 27, 38, 17, 32, 38, 22, 23, 18, 22, 18, 65, 36, 16,
                  30, 18, 19, 28, 17, 26, 34, 36, 45, 30, 18, 19, 15, 28, 23, 50, 15, 44, 65]
        for j, width in enumerate(widths):
            ws.set_column(j, j, width, rtl if j in (3, 4, 9, 15, 18, 25, 34) else wrap)
        count = 0
        for row in db.execute(QUERY, (tid,)):
            if row[5] != 1:
                continue
            key = row[:3]
            d = details(row, codes)
            ma, evidence, status, refs, pages_ref = audit.pop(key)
            lemma, code, mode = predictions.pop(key)
            match = ('offen' if not code else 'Code weicht ab' if code != row[7] else
                     'nur Code gleich' if not lemma else 'Lemma weicht ab' if lemma != skeleton(row[6])
                     else 'Lemma und Code gleich')
            page = pages[row[0]]
            previous, old, found, change = before.pop(key)
            prior = json.loads(old)[0]
            hints = dictionaries.lookup(row[0], sections[row[:2]], row[2], row[6])
            page['count'] += 1
            page['old_none'] += not found
            page['hint'] += not found and any(hints)
            page['old_uncertain'] += previous in UNCERTAIN
            page['old_changed'] += previous in UNCERTAIN and bool(change)
            page['old_match'] += previous in UNCERTAIN and match == 'Lemma und Code gleich'
            page['old_diff'] += previous in UNCERTAIN and match == 'Code weicht ab'
            page['filled'] += not prior[3] and bool(row[9])
            page['single'] += row[4] in ('eruvin-context', 'eruvin-terminal', REVIEWED, UNRESOLVED)
            page['table'] += bool(refs or pages_ref)
            page['academy'] += ma.startswith('Grundform')
            page['none'] += not (refs or pages_ref or ma.startswith('Grundform'))
            page['uncertain'] += row[4] in (*UNCERTAIN, UNRESOLVED)
            page['missing'] += not row[9]
            count += 1
            extra = []
            if row[4] in (REVIEWED, UNRESOLVED):
                state, history, certainty, source, why = review.pop(key)
                first = json.loads(history)[0]
                extra = [LABELS[state], first[0], first[1], first[6], first[3], first[4],
                         first[5], certainty, source if source != '-' else 'Satzkontext', why]
            ws.write_row(count, 0, [*d[:4], d[6], d[11], d[9], d[10], d[12],
                                    context(sections[row[:2]], row[2]), d[4], status, refs, pages_ref,
                                    ma or 'Kein Stellenbeleg', evidence, d[8], match, lemma, code, mode,
                                    d[13], d[14], d[16], LABELS[previous], prior[0], prior[1], prior[3],
                                    'ja' if found else 'nein', change, *hints, *extra])
        if count != expected or predictions or audit or review or len(pages) != 207:
            raise ValueError('Incomplete Eruvin export')
        ws.autofilter(0, 0, count, len(widths) - 1)
        fields = ['count', 'single', 'table', 'academy', 'none', 'uncertain', 'missing']
        index.freeze_panes(1, 1)
        index.set_column(0, 7, 18)
        index.set_row(0, 45)
        index.write_row(0, 0, ['Blatt', 'Wortstellen', 'KI-Einzellesung', 'Form oder Paradigma',
                               'Maʾagarim vergleichbar', 'Kein passender Beleg', 'Unsicher oder vorläufig',
                               'Ohne Glosse'], header)
        line = 2
        for i, (daf, p) in enumerate(pages.items(), 1):
            index.write_url(i, 0, f'internal:Wortstellen!A{line}', string=daf)
            index.write_row(i, 1, [p[k] for k in fields])
            line += p['count']
        totals = sum(pages.values(), Counter())
        intro.set_column(0, 0, 29)
        intro.set_column(1, 1, 90, wrap)
        intro.set_default_row(58)
        intro.write_row(0, 0, ['Eruvin 2a–105a', 'Gemara · 207 Blattseiten'], header)
        notes = [
            ('Umfang', f"{count} Wortstellen. Die Blätter verlinken auf die erste Zeile je Seite. "
             "Die Tabelle zeigt jeweils den ersten Vorschlag. Alternativen stehen in Safran."),
            ('Status', f"{totals['single']} KI-Einzellesungen. Die übrigen Einträge sind Form- oder Kontextvorschläge. "
             "Direkte Belege sind in der Einzelprüfung ausdrücklich gekennzeichnet. Die menschliche Prüfung steht aus."),
            ('Einzelprüfung', 'Ab Spalte AH stehen Erstlesart und Hinweis unmittelbar vor der Einzelprüfung '
             'sowie das Ergebnis mit Begründung. Die früheren Vergleichsspalten ab Y beziehen sich auf den Stand '
             'vor der Glossenprüfung.'),
            ('Formvergleich', f"{totals['table']} Treffer in den erfassten Formentabellen oder Paradigmen. "
             "Seitenangaben stammen aus lokalen Auszügen zu Bar-Asher Siegal (2013) und Sokoloff, DJBA (2002). "
             "Ein passendes Konsonantenmuster sichert keine Satzbedeutung."),
            ('Maʾagarim', f"{totals['academy']} vergleichbare Grundformen am Ort. Eine abweichende Lemmaform "
             "kann auch auf eine andere Konvention zurückgehen. Angaben können sich mit dem Formvergleich überschneiden."),
            ('Ohne passenden Beleg', f"{totals['none']} Stellen ohne Übereinstimmung in beiden Vergleichen. "
             "Dazu zählen hebräische Formen außerhalb der aramäischen Tabellen sowie abweichende Lesarten."),
            ('Zweiter Vergleich', 'Der zweite Algorithmus erhält nur Wortformen und Positionslücken. '
             f'Er vergleicht mit {model.training_description()}. Gemeinsame Quellen begrenzen die Aussagekraft einer Übereinstimmung.'),
            ('Nachprüfung', f"{totals['filled']} fehlende Glossen ergänzt. Von ursprünglich "
             f"{totals['old_uncertain']} unsicheren oder vorläufigen Vorschlägen wurden "
             f"{totals['old_changed']} geändert. Der zweite Algorithmus stimmt bei {totals['old_match']} "
             f"in Lemma und Code überein, bei {totals['old_diff']} weicht der Code ab."),
            ('Wörterbuchhinweise', f"Bei {totals['hint']} der vorher {totals['old_none']} Stellen ohne Vergleichstreffer "
             "gibt es Suchhinweise in Jastrow, Levy oder Krauss. Stichwort mit gleicher Punktierung, "
             "Lemma mit Blattangabe und drei aufeinanderfolgende Wörter im Zitat werden getrennt ausgewiesen. "
             "Keiner dieser Hinweise bestätigt die Analyse."),
            ('Text', 'Sefaria, Eruvin, hebräisch-aramäische Ausgabe (merged). Mischna und erkannte Zitate '
             'sind ausgespart. Die Nummerierung ab 1 behält Lücken bei. ⟦…⟧ markiert das Wort im Segment.'),
            ('Belege', 'Grundlagen sind die Daten in Safran, Maʾagarim, der Berakhot-Pilot sowie bei '
             'biblischen Vergleichen Open Scriptures Hebrew Bible und HebrewLexicon (CC BY 4.0).'),
        ]
        for n, (heading, text) in enumerate(notes, 1):
            intro.write(n, 0, heading, header)
            intro.write(n, 1, text)
    return totals


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('database', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    with closing(sqlite3.connect(args.database.resolve().as_uri() + '?mode=ro', uri=True)) as db:
        print(export(db, args.output))
