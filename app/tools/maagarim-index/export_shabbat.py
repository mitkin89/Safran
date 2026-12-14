"""Export the Shabbat word cards with segment context and a linked page index."""

import argparse
from collections import Counter, defaultdict
from contextlib import closing
from pathlib import Path
import sqlite3

from export_berakhot_check import context
from export_gemara import QUERY, descriptions, details


def export(db, directory):
    import xlsxwriter

    file = directory / "Schabbat-2a-157b.xlsx"
    tractate = db.execute(
        "SELECT id,woerter-ausgeschlossen FROM traktat WHERE titel='Shabbat'"
    ).fetchone()
    if not tractate:
        raise ValueError('No Shabbat data in database')
    tid, expected = tractate
    data = list(db.execute(QUERY, (tid,)))
    if len(data) != expected or any(not row[6] or not row[7] for row in data):
        raise ValueError('Expected one analysis per retained Shabbat word')
    codes = descriptions(db)
    sections = defaultdict(dict)
    pages = defaultdict(Counter)
    out = []
    for d in data:
        sections[d[:2]][d[2]] = d[3]
    for i, r in enumerate(data):
        d = details(r, codes)
        a = pages[r[0]]
        if not a:
            a['first'] = i + 2
        a['count'] += 1
        if r[4] in ['shabbat-context', 'shabbat-terminal']:
            a['individual'] += 1
        if r[4] in ['shabbat-tentative', 'shabbat-extra']:
            a['check'] += 1
        if not r[9]:
            a['missing'] += 1
        if r[10] == 'Satzfunktion unsicher':
            a['unsure'] += 1
        if d[6] == 'קא':
            d[9] = 'Aspektpartikel (קא)'
        out.append(
            [d[k] for k in (0, 1, 2, 3, 6, 11, 7, 9, 10, 12)]
            + [context(sections[r[:2]], r[2])]
            + [d[k] for k in (4, 13, 8, 14, 15, 16)]
        )
    if len(pages) != 312 or out[-1][0] != '157b' or out[-1][3] != 'אֲנָא':
        raise ValueError('Incomplete Shabbat text')
    tot = sum(pages.values(), Counter())
    fmt = lambda n: f'{n:,}'.replace(',', '.')
    intro = [
        (
            'Schabbat 2a–157b',
            f"{fmt(tot['count'])} Wortstellen der Gemara auf 312 Blattseiten. Unter „Blätter“ führt ein Klick auf die Blattnummer zum ersten Eintrag. In „Wortkarten“ lässt sich nach Prüfstand, Grundform und Wortart filtern.",
        ),
        (
            'Prüfstand',
            f"{fmt(tot['individual'])} Wortstellen wurden einzeln durch KI gelesen. Das betrifft 2a–5b sowie die Übergänge 6a, Absätze 1–3 und 157a, Absatz 13 ab Wort 9 bis zum Schluss. Die regelgestützte Zweitbewertung mit verdeckter Herkunft der Vorschläge ersetzt keine vollständige Einzelprüfung.",
        ),
        (
            'Vorschläge',
            f"{fmt(tot['count']-tot['individual'])} Wortstellen beruhen auf Regeln, Formvergleichen und ergänzenden KI-Vorschlägen. Die erste Lesart ist ein Arbeitsvorschlag. Auch häufige Formen können im Satz eine andere Bedeutung haben.",
        ),
        (
            'Zur Nachprüfung',
            f"{fmt(tot['check'])} Stellen tragen die Kennzeichnung „unsichere Analyse“ oder „ergänzender Formvorschlag“. Bei {fmt(tot['unsure'])} ist die Satzfunktion ausdrücklich offen. Beide Gruppen können sich überschneiden.",
        ),
        (
            'Deutsche Bedeutungen',
            f"{fmt(tot['count']-tot['missing'])} Einträge enthalten eine Glosse. {fmt(tot['missing'])} Einträge haben keine Glosse. Die Glossen sind Vorschläge. Bei Namen, Buchstaben und unklaren Formeln wird teils nur die Funktion oder Lautung angegeben.",
        ),
        (
            'Ergänzungen',
            'Nach 6.452 ergänzten Glossen folgten 2.446 Änderungen im Kontext. Filtere „Quelle oder Vergleich“ nach „Schabbat · erneuter Kontextvorschlag“. Die Begründung steht im Hinweis. Der ursprüngliche Prüfstand bleibt sichtbar.',
        ),
        (
            'Textgrenzen',
            'Mischna-Abschnitte, erkannte Mischna-Zitate, Abschnittszeichen und Schlussformeln sind ausgespart. Kurze und abweichend zitierte Stellen können unerkannt geblieben sein. Baraitot gehören zum erfassten Text.',
        ),
        (
            'Fundstellen',
            'Segment und Wortnummer zählen ab 1 und behalten die Position im Text von Safran. ⟦…⟧ markiert das Wort im Umfeld, … eine Lücke. Die Nummerierung überspringt ausgeschlossene Wörter.',
        ),
        (
            'Grammatik',
            'H bezeichnet Hebräisch und A Aramäisch. Ein Schrägstrich trennt Wortbestandteile. Sp kennzeichnet ein Pronominalsuffix. Subjektklitika stehen in einer eigenen Spalte.',
        ),
        (
            'Text und Belege',
            'Sefaria, Bavli Shabbat, hebräisch-aramäische Ausgabe merged in Safran. Die Maʾagarim-ID verweist auf eine vorhandene Zuordnung. Sie bestätigt nicht automatisch die vorgeschlagene Flexion oder Satzfunktion.',
        ),
        (
            'Vergleichsmaterial',
            'E. Bar-Asher Siegal, Introduction to the Grammar of Jewish Babylonian Aramaic (2013). M. Sokoloff, A Dictionary of Jewish Babylonian Aramaic (2002). Der Siegal-Vergleich bezieht sich auf das Konsonantenmuster.',
        ),
        (
            'Biblische Formen',
            'Open Scriptures Hebrew Bible und HebrewLexicon, CC BY 4.0. Der Beleg einer biblischen Form sichert die Lesart im Talmud nicht.',
        ),
    ]
    with xlsxwriter.Workbook(
        file, {'constant_memory': True, 'strings_to_formulas': False, 'strings_to_urls': False}
    ) as wb:
        head = wb.add_format(
            dict(bold=True, bg_color='#13374B', font_color='white', valign='vcenter', text_wrap=True)
        )

        def style(bg, rtl=False, bold=False):
            return wb.add_format(
                dict(
                    text_wrap=True,
                    reading_order=2 if rtl else 1,
                    align='right' if rtl else 'left',
                    valign='vcenter',
                    font_size=13 if rtl else 11,
                    font_color='#163449',
                    bold=bold,
                    bg_color=bg,
                )
            )

        body = [
            [style(bg), style(bg, True), style('#D7F2EB', True, True)] for bg in ('#FFFFFF', '#EFF5F8')
        ]
        accent = style('#D6F1E9', bold=True)
        warning = style('#FDEBD3', bold=True)

        def tab(name, header, widths, k, h):
            t = wb.add_worksheet(name)
            t.freeze_panes(1, k)
            t.set_zoom(85)
            t.hide_gridlines(2)
            t.set_default_row(h)
            t.set_row(0, 39)
            t.set_tab_color('#199481')
            for j, w in enumerate(widths):
                t.set_column(j, j, w)
            t.write_row(0, 0, header, head)
            return t

        a = tab('Lesehilfe', ['Gemara in Safran', 'Schabbat 2a–157b'], [30, 104], 0, 70)
        for i, (l, v) in enumerate(intro, 1):
            a.write(i, 0, l, accent)
            a.write(i, 1, v, body[i % 2][0])
        b = tab(
            'Blätter',
            [
                'Blatt',
                'Wortstellen',
                'KI-Einzellesung',
                'Vorschläge',
                'Davon zur Nachprüfung',
                'Ohne deutsche Glosse',
                'Satzfunktion unsicher',
            ],
            [12, 17, 20, 21, 21, 20, 20],
            1,
            25,
        )
        for i, (daf, c) in enumerate(pages.items(), 1):
            b.write_url(i, 0, 'internal:Wortkarten!A' + str(c['first']), string=daf)
            b.write_row(
                i,
                1,
                [
                    c['count'],
                    c['individual'],
                    c['count'] - c['individual'],
                    c['check'],
                    c['missing'],
                    c['unsure'],
                ],
                body[i % 2][0],
            )
        b.autofilter(0, 0, len(pages), 6)
        t = tab(
            'Wortkarten',
            [
                'Blatt',
                'Segment',
                'Wort Nr.',
                'Wort',
                'Grundform',
                'Bedeutung',
                'Sprache',
                'Grammatik',
                'Subjektklitikon',
                'Satzfunktion',
                'Satzumfeld',
                'Prüfstand',
                'Hinweis',
                'Code',
                'Quelle oder Vergleich',
                'Siegal S. · Formvergleich',
                'Maʾagarim-ID',
            ],
            [9, 11, 10, 21, 22, 32, 15, 52, 17, 30, 57, 38, 64, 26, 47, 19, 18],
            4,
            82,
        )
        for i, r in enumerate(out, 1):
            for j, v in enumerate(r):
                st = body[i % 2][2 if j == 3 else int(j in (4, 10))]
                if j == 11 and ('unsichere' in v or 'ergänzender' in v):
                    st = warning
                if j == 11 and 'KI-' in v:
                    st = accent
                t.write(i, j, v, st)
        t.autofilter(0, 0, len(out), 16)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('database', type=Path)
    parser.add_argument('directory', type=Path)
    args = parser.parse_args()
    with closing(sqlite3.connect(args.database.resolve().as_uri() + '?mode=ro', uri=True)) as db:
        export(db, args.directory)
