"""Export Berakhot from a Safran Gemara database, with one primary row per token."""
import argparse
from collections import Counter, defaultdict
import csv
import io
from pathlib import Path
import sqlite3
from zipfile import ZipFile, ZIP_DEFLATED

import xlsxwriter

import export_blind

from export_berakhot_check import CASE_FIELDS, CASE_WIDTHS, case_rows, export_checks, segment_words
from export_gemara import QUERY, LABELS, descriptions, details
from gemara_berakhot import METHODS

HEADER = ['Blatt','Segment','Wort Nr.','Wort','Grundform','Bedeutung','Sprache','Grammatik',
          'Code','Subjektklitikon','Funktion','Herkunft des Ausgangsvorschlags','Lesart Nr.','Lesarten gesamt',
          'Kontext A','Kontext B','Sprachvergleich','Früher umsortiert','Frühere Vergleichsstelle',
          'Beleg','Hinweis','Verbalansatz','Siegal S.','Maʾagarim-ID','Prüfstand der Wortkarte','Vorheriger Stand','Prüfgruppe','Gleiche Form','Gleiche Funktion','Entscheidungsgrund']
WIDTHS = [9,10,9,19,21,29,14,54,23,13,34,32,10,11,11,11,20,13,17,42,52,15,12,16,34,32,12,13,13,42]
GUIDE = [
    ('Text','Bavli Berakhot, 2a bis 64a. Sefaria, hebräisch-aramäische Ausgabe in Safran. Die Zählung beginnt pro Segment bei 1.'),
    ('Abgrenzung','Erkannte Mischna-Abschnitte und Zitate, Markierungen und Abschlussformeln sind ausgespart. Kurze freie Wiedergaben können unerkannt bleiben.'),
    ('Wörter','Eine Zeile pro Wortstelle. Die erste Lesart ist ein Arbeitsvorschlag. Die Bedeutungen sind Wortglossen und ergeben keine fortlaufende Übersetzung.'),
    ('Weitere Lesarten','Gleiche Blatt-, Segment- und Wortnummer wie in „Wörter“. Alternative Analysen können unvollständig sein. Ein fehlender Eintrag bedeutet keine Sicherheit.'),
    ('Blindprüfung','Eine Zufallsstichprobe von 1.000 Stellen wurde ohne Vorschläge neu gelesen. „Blindprüfung“ vergleicht den früheren Stand mit der unabhängigen Lesung und der aktuellen Wortkarte.'),
    ('Doppelprüfung','Für alle Wortstellen stehen zwei KI-Lesungen in „Gegenprüfung“. Der frühere Durchgang 11a–17b ist dort gesondert erkennbar.'),
    ('Nachprüfung','1.743 Stellen wurden nochmals einzeln von KI geprüft. „Nachprüfung“ dokumentiert die frühere Auswahl, die neue Erstlesart und die Begründung. Weitere Lesarten stehen im gleichnamigen Blatt.'),
    ('Verfahren','Außerhalb von 11a–17b sahen zwei Agenten dieselben Vorschläge in unabhängig gemischter Reihenfolge. Beide konnten korrigieren. Sie bewerteten die Wörter im Satz.'),
    ('Übereinstimmung','„Gleiche Form“ vergleicht normalisierte Grundform, Morphologie und Subjektklitikon. „Gleiche Funktion“ vergleicht die Rollen. Gemeinsame Ausgangsfehler sind möglich.'),
    ('Prüfgruppen','1 und 2 betreffen abweichende Sprachurteile mit und ohne mehrere Vorschläge. 3 und 4 betreffen gleiche Sprachurteile mit und ohne mehrere Vorschläge.'),
    ('Abgleich','Die Erstlesart nach dem Abgleich steht in „Wörter“. Sie berücksichtigt auch redaktionelle Korrekturen und Regeln. Eine unsichere Satzfunktion ist ausdrücklich markiert.'),
    ('Quellenabgleich','PDF-Blätter zählen ab 1 in der jeweiligen hochgeladenen Datei. Sokoloff 1 und 2 bezeichnen die beiden Teile. Die Angaben sind Suchhinweise auf gemeinsame Wortfolgen.'),
    ('Beleggrenzen','Eine Textparallele belegt für sich keine Lesart. Maʾagarim kann eine andere Schreibung, Segmentierung oder Wortart ansetzen. Leere Quellenfelder bleiben unbelegt.'),
    ('Satzsprache','Zwei KI-Lesungen pro Satzteil außerhalb von 11a–17b. A bedeutet Aramäisch, H Hebräisch, B hebräisches Bibelzitat. Die Sprache eines einzelnen Wortes kann abweichen.'),
    ('Sprachvergleich','„Abweichend“ umfasst auch Unterschiede bei Zitatgrenzen. Die früheren Sprachurteile konnten die Reihenfolge im Ausgangsdatensatz beeinflussen.'),
    ('KI-Formanalyse','Analyse einer einzelnen Form am angegebenen Vorkommen mit kurzem Kontext. „KI-Glosse“ ergänzt eine deutsche Bedeutung zur vorhandenen Analyse.'),
    ('Formvergleich','Ein gleich vokalisiertes Wort liefert eine mögliche Analyse oder Glosse. Eine angegebene Vergleichsstelle verweist auf den Beleg. Die Bedeutung kann hier abweichen.'),
    ('Weitere Methoden','Kontextregeln verwenden lokale Wortfolgen. „Vorhandene Analyse“ umfasst auch frühere maschinelle Vorschläge. Der frühere Pilot 2a–10b ist separat gekennzeichnet.'),
    ('Grammatik','H und A am Codeanfang bezeichnen die Wortsprachen. Schrägstriche gliedern Bestandteile. Sp bezeichnet ein Pronominalsuffix. Subjektklitika stehen gesondert, soweit bestimmt.'),
    ('Verbalansatz','Die angesetzte Verbalgrundform. Der Siegal-Verweis bezeichnet ein Vergleichsmuster. Beides ist nur bei passenden Formen eingetragen.'),
    ('Quellen','Safran, Maʾagarim, Bar-Asher Siegal (2013), Sokoloff (2002), Open Scriptures Hebrew Bible und HebrewLexicon (CC BY 4.0). Die Morphologie ist für Safran auf Deutsch erläutert.'),
    ('Bibelvergleich','https://github.com/openscriptures/morphhb  ·  https://github.com/openscriptures/HebrewLexicon  ·  https://creativecommons.org/licenses/by/4.0/'),
]


def export(db, directory):
    directory.mkdir(exist_ok=True,parents=True)
    tid, total, excluded = db.execute("SELECT id,woerter,ausgeschlossen FROM traktat WHERE titel='Berakhot'").fetchone()
    codes = descriptions(db)
    metadata = {tuple(r[:3]):r[3:] for r in db.execute('SELECT * FROM berakhot')}
    votes = {tuple(r[:3]):r[3:] for r in db.execute('SELECT * FROM satzpruefung')}
    reasons = {tuple(r[:3]):r[3] for r in db.execute('SELECT blatt,segment,wort_nr,begruendung FROM nachpruefung')}
    case_count = len(reasons)
    reasons.update({tuple(r[:3]):r[3] for r in db.execute('SELECT blatt,segment,wort_nr,begruendung FROM korrektur')})
    review = export_blind.decisions(db)
    reasons.update({tuple(r[1:4]):r[-1] for r in review})
    counts = dict(db.execute('SELECT analyse_id,count(*) FROM lesart GROUP BY analyse_id'))
    sizes = {tuple(r[:3]):counts[r[3]] for r in db.execute(
        """SELECT s.blatt,s.segment,s.wort_nr,COALESCE(q.analyse_id,s.analyse_id)
           FROM stelle s LEFT JOIN quellenpruefung q USING(traktat_id,blatt,segment,wort_nr)
           WHERE s.traktat_id=? ORDER BY s.id""",(tid,))}
    if db.execute('SELECT count(*) FROM gegenpruefung').fetchone()[0]!=len(sizes):
        raise ValueError('Missing audit entries')
    if len(sizes)!=total-excluded or metadata.keys()!=sizes.keys():
        raise ValueError('Berakhot coverage mismatch')
    book = directory/'Berakhot.xlsx'
    with xlsxwriter.Workbook(book, {'constant_memory':True,'strings_to_formulas':False,'strings_to_urls':False}) as wb, \
         ZipFile(directory/'Berakhot-CSV.zip','w',compression=ZIP_DEFLATED) as z:
        head = wb.add_format(dict(bg_color='#153E4D',font_color='white',bold=True,text_wrap=True,valign='vcenter'))
        accent = wb.add_format(dict(bg_color='#D4EEE8',font_color='#123B38',bold=True,valign='vcenter'))
        text = wb.add_format(dict(text_wrap=True,valign='vcenter'))
        he = wb.add_format(dict(font_size=14,reading_order=2,align='right',valign='vcenter'))
        warning = wb.add_format(dict(bg_color='#FFEDC7',font_color='#803B0C'))
        def sheet(name, labels, widths, rtl=(), frozen=1, height=45):
            s = wb.add_worksheet(name)
            s.set_zoom(85)
            s.set_default_row(height)
            s.set_row(0,39)
            for i,width in enumerate(widths):
                s.set_column(i,i,width,he if i in rtl else text)
            s.freeze_panes(1,frozen)
            s.write_row(0,0,labels,head)
            return s
        guide = sheet('Lesehilfe',['Berakhot','Gemara · Wortbestimmung und Quellen'],[28,112],height=38)
        pages = sheet('Blattübersicht',['Blatt','Wörter','Zwei Grammatiklesungen','Zwei Sprachlesungen','Abweichender Kontext',
                   'Mehrere Lesarten','Früherer Formvergleich','Früher ohne Grundform'],[12,14,21,21,19,19,18,18],height=22)
        def output(s,labels,rows):
            n = 0
            with z.open(s.get_name()+'.csv','w') as stream, io.TextIOWrapper(stream,encoding='utf-8-sig',newline='') as out:
                writer = csv.writer(out,delimiter=';')
                writer.writerow(labels)
                for n,row in enumerate(rows,1):
                    s.write_row(n,0,row)
                    writer.writerow(row)
            s.autofilter(0,0,n,len(labels)-1)
            return n
        positions = defaultdict(Counter)
        for key, size in sizes.items():
            status,a,b,method,*_ = metadata[key]
            positions[key[0]].update(words=1, double=1, context=int(bool(a and b)),
                diff=int(a!=b), multi=int(size>1), transfer=int(method=='transfer'), missing=int(status=='open'))
        totals = sum(positions.values(),Counter())
        def overview():
            for daf,stats in positions.items():
                yield [daf]+[stats[k] for k in ('words','double','context','diff','multi','transfer','missing')]
        output(pages,['Blatt','Wörter','Grammatik doppelt','Satzsprache doppelt','Kontext abweichend','Mehrere Lesarten',
                      'Früherer Formvergleich','Früher offen'],overview())
        def number(n):
            return f'{n:,}'.replace(',','.')
        intro = [('Umfang',f"{number(len(sizes))} Wörter auf {len(positions)} Blattseiten. {number(excluded)} der {number(total)} Positionen im Ausgangstext sind ausgespart."),
                 ('Prüfstand',f"{number(totals['double'])} Wortstellen mit zwei KI-Lesungen und {number(totals['context'])} doppelte Sprachprüfungen. {number(totals['multi'])} Stellen mit mehreren Lesarten.")]
        for n,(title,body) in enumerate(intro+GUIDE,1):
            guide.write(n,0,title,accent)
            guide.write(n,1,body,text)
        z.writestr('Lesehilfe.txt','\n\n'.join(k+'\n'+v for k,v in intro+GUIDE)+'\n')
        def tokens(primary):
            for raw in db.execute(QUERY,(tid,)):
                if (raw[5]==1)!=primary:
                    continue
                key = raw[:3]
                st,a,b,method,ref,ranked,partial = metadata[key]
                v = votes.get(key)
                check = [v[0], 'ja' if v[10] else 'nein', 'ja' if v[11] else 'nein',v[13]] if v else ['', '', '', 'Frühere Doppelprüfung']
                if key in reasons:
                    check[-1] = reasons[key]
                r = details(raw,codes)
                if raw[6]=='קא' and raw[7]=='AT':
                    r[9] = 'Aspektpartikel (קא)'
                yield [*key,r[3],r[6],r[11],r[7],r[9],r[8],r[10],r[12],METHODS[method],r[5],sizes[key],a,b,
                       ('gleich' if a==b else 'abweichend') if a else '', 'ja' if ranked else '', ref,
                       r[14],r[13],r[17],r[15],r[16],r[4],LABELS[st],*check]
        for name,primary in [('Wörter',True),('Weitere Lesarten',False)]:
            s = sheet(name,HEADER,WIDTHS,(3,4,21),4,height=52)
            n = output(s,HEADER,tokens(primary))
            if n!=(len(sizes) if primary else sum(sizes.values())-len(sizes)):
                raise ValueError(name)
            s.conditional_format(1,16,n,16,dict(type='text',criteria='containing',value='abweichend',format=warning))
        labels = ['Blatt','Segment','Wort Nr.','Wort','Lemma A','Code A','Lesung A','Lemma B','Code B','Lesung B',
                  'Entscheidung','Gruppe','Vorschläge','Wahl A','Wahl B','Änderung A','Änderung B','Entscheidungsgrund']
        audit = sheet('Gegenprüfung',labels,[10,10,10,19,18,21,46,18,21,46,38,10,13,11,11,42,42,45],(3,4,7),4)
        def pairs():
            for r in db.execute("""SELECT g.* FROM stelle s JOIN gegenpruefung g USING(blatt,segment,wort_nr)
                                   WHERE s.traktat_id=? ORDER BY s.id""",(tid,)):
                v = votes.get(r[:3])
                extra = [*v[:4], v[6],v[7],v[13]] if v else ['']*6+['Frühere Doppelprüfung']
                if r[:3] in reasons:
                    extra[-1] = reasons[r[:3]]
                yield [*r[:-1],LABELS[r[-1]],*extra]
        output(audit,labels,pairs())
        checks = list(export_blind.rows(db))
        blind = sheet('Blindprüfung',export_blind.HEAD,export_blind.WIDTHS,(4,7,8,12,16),6,height=74)
        if output(blind,export_blind.HEAD,(r for r in checks if r[0]))!=1000:
            raise ValueError('Missing blind reviews')
        extra = sheet('Abgleich',export_blind.DECISION_HEAD,export_blind.DECISION_WIDTHS,(4,6,9),5,height=89)
        output(extra,export_blind.DECISION_HEAD,review)
        parallels = sheet('Parallelkorrekturen',export_blind.HEAD,export_blind.WIDTHS,(4,7,8,12,16),6,height=74)
        output(parallels,export_blind.HEAD,(r for r in checks if not r[0]))
        cases = sheet('Nachprüfung',CASE_FIELDS,CASE_WIDTHS,(3,5,6),4,height=78)
        if output(cases,CASE_FIELDS,case_rows(db,segment_words(db)))!=case_count:
            raise ValueError('Missing follow-up records')
        labels = ['Blatt','Segment','Wort Nr.','Wort','Grundform','Code','Maʾagarim-Abgleich','Maʾagarim-Eintrag',
                  'Paradigma · Siegal S.','Formbeleg','Textparallele im PDF']
        sources = sheet('Quellenabgleich',labels,[9,10,10,18,21,21,34,43,16,31,45],(3,4,7),4)
        output(sources,labels,db.execute("""SELECT s.blatt,s.segment,s.wort_nr,s.wort,l.lemma,l.morph,
               q.akademie_abgleich,q.akademie_beleg,q.paradigma,q.formbeleg,q.parallelstelle
               FROM stelle s JOIN quellenabgleich q USING(blatt,segment,wort_nr)
               JOIN lesart l ON l.analyse_id=s.analyse_id AND l.alternative=1
               WHERE s.traktat_id=? ORDER BY s.id""",(tid,)))
        labels = ['Siegal S.','Klasse','Stamm','Form','Subjekt','Objekt oder Suffix','Wurzel','Muster','Hinweis']
        patterns = sheet('Paradigmen',labels,[12,21,14,20,13,16,16,23,70],(6,7))
        output(patterns,labels,db.execute('SELECT * FROM paradigma ORDER BY seite,rowid'))
    export_blind.workbook(directory/'Berakhot-Blindpruefung.xlsx',checks,review)
    export_checks(db,directory)
    print(totals)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('database',type=Path)
    parser.add_argument('directory',type=Path)
    args = parser.parse_args()
    with sqlite3.connect(args.database.resolve().as_uri()+'?mode=ro',uri=True) as db:
        export(db,args.directory)
