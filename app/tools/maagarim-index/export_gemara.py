"""Export the searchable database as per-tractate CSV and a German review workbook."""
import argparse
from collections import Counter
import csv
import io
import json
from pathlib import Path
import sqlite3
import subprocess
from zipfile import ZipFile, ZIP_DEFLATED

from build_gemara import APP, CHECKED, LABELS
from gemara_review import LABELS as PAIRS
from gemara_shabbat import STATUS as SHABBAT

DETAIL = ['Blatt','Segment','Wort Nr.','Wort','Prüfstand','Lesart Nr.','Grundform mit Bestandteilen',
          'Sprache','Code','Grammatik','Subjektklitikon','Bedeutung','Funktion','Hinweis','Beleg',
          'Siegal S. · Formvergleich','Maʾagarim-ID','Verbalansatz']
QUERY = """SELECT s.blatt, s.segment, s.wort_nr, s.wort, a.status, l.alternative,
l.lemma,l.morph,l.subjekt,l.bedeutung,l.funktion,l.hinweis,l.beleg,a.siegal_vergleich,s.maagarim_id,l.verbalansatz
FROM stelle s LEFT JOIN quellenpruefung v USING(traktat_id,blatt,segment,wort_nr)
JOIN analyse a ON a.id=COALESCE(v.analyse_id,s.analyse_id)
LEFT JOIN lesart l ON l.analyse_id=a.id WHERE s.traktat_id=? ORDER BY s.id,l.alternative"""
INFO = [
 'Alle 37 Traktate. Die Wortnummer zählt ab 1 im ursprünglichen Segment der Sefaria-Ausgabe in Safran. Die Zählung behält ausgelassene Positionen bei.',
 'Erkannte Mischna-Abschnitte, abgegrenzte Mischna-Zitate, Abschnittszeichen und Schlussformeln sind ausgespart. Kurze freie Zitate können unerkannt bleiben.',
 'Die Blätter zählen Wortstellen. Die Detailtabellen enthalten eine Zeile je Lesart. Mehrere Lesarten teilen dieselbe Wortnummer und sind einzeln belegt. In Berakhot steht ein Arbeitsvorschlag zuerst.',
 'In Berakhot liegen zwei KI-Lesungen je Stelle vor. Außerhalb von 11a–17b wurden dieselben Vorschläge in unabhängiger Reihenfolge beurteilt und bei Bedarf ergänzt.',
 'In Berakhot wurden außerhalb von 11a–17b die Satzsprachen von zwei KI-Lesern verglichen. Das ist eine eigene Prüfung. Details enthält der separate Berakhot-Export.',
 'Schabbat 2a–157b umfasst 1.827 einzelne KI-Lesungen. Die übrigen Wortstellen beruhen auf Formvergleichen, Regeln und ergänzenden Vorschlägen. Die regelgestützte Zweitbewertung mit verdeckter Herkunft der Vorschläge ersetzt keine vollständige Einzelprüfung.',
 'In Eruvin 2a–105a kommen zu 2.268 KI-Einzellesungen 8.691 Einzelprüfungen mit gesonderter Kennzeichnung verbleibender Unsicherheit hinzu. Alle ersten Lesarten durchlaufen den automatischen Abgleich mit den erfassten Formen und Paradigmen sowie Maʾagarim. Die Bücher wurden nicht erneut durchgesehen.',
 'Der KI-Quellenvergleich umfasst 6.037 Verbvergleiche und 50.958 weitere Stellen. Die Detailtabellen zeigen die aktuelle Lesung. Bei unveränderter Lesung bleibt der bisherige Prüfstand erhalten. Die Gegenprüfung und die Blattstatistik dokumentieren den ursprünglichen Berakhot-Abgleich.',
 'Weitere Stellen beruhen auf maschinellen Vorschlägen oder vorhandenen Belegen. Ein Wörterbucheintrag belegt allein keine Satzfunktion.',
 'Bei Maʾagarim mit ergänzendem Formvorschlag ist das Lemma lokal belegt. Die Flexion ist anhand der Vokalisation ergänzt. Vergleiche belegen keine Satzbedeutung.',
 'Die gedruckte Seitenzahl bei Formvergleich verweist auf ein passendes Konsonantenmuster. Sie belegt keine eindeutige Flexion an dieser Stelle.',
 'Quellen · Bar-Asher Siegal (2013), Sokoloff (2002), Safran, Maʾagarim sowie Open Scriptures Hebrew Bible und HebrewLexicon (CC BY 4.0).',
 'Die Wortformen stammen aus der hebräisch-aramäischen Sefaria-Ausgabe (merged). Sprachangaben gelten für die jeweilige Analyse. H steht für Hebräisch, A für Aramäisch.',
 'Der Verbalansatz folgt der Grundform der jeweiligen Analyse. Maʾagarim-Codes können nur Stamm und Konjugation bezeichnen. Das Feld bleibt für Nomina leer.',
 'Subjektklitika sind gesondert erfasst, soweit bestimmt. Der Morphologiecode Sp bezeichnet ein Pronominalsuffix. Leere Felder haben keine gesicherte Angabe.',
]


def descriptions(db):
    codes = [r[0] for r in db.execute("SELECT DISTINCT morph FROM lesart WHERE morph<>''")]
    script = """const B=require('./bavli-core.js'),M=require('./morph.js');
    const codes=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    console.log(JSON.stringify(Object.fromEntries(codes.map(morph =>
       [morph,B.describe({morph},M).map(p=>p.label).join(' + ')]))));"""
    return json.loads(subprocess.check_output(['node','-e',script],cwd=APP,input=json.dumps(codes).encode()))


def details(row, descriptions):
    daf, seg, i, w, status, alt, lemma, morph, sub, gloss, role, note, src, pages, mid, root = row
    lang = {'A':'Aramäisch','H':'Hebräisch'}.get((morph or '')[:1],'')
    return [daf,seg,i,w,LABELS[status],alt,lemma,lang,morph,descriptions.get(morph,''),sub,gloss,role,note,src,pages,mid,root]


def export(db, directory):
    import xlsxwriter
    codes = descriptions(db)
    counts = {}
    for tid, title, size, excluded in db.execute('SELECT id,titel,woerter,ausgeschlossen FROM traktat ORDER BY id'):
        c = Counter(dict(db.execute("""SELECT status, count(*) FROM stelle s
                                      LEFT JOIN quellenpruefung v USING(traktat_id,blatt,segment,wort_nr)
                                      JOIN analyse a ON a.id=COALESCE(v.analyse_id,s.analyse_id)
                                      WHERE traktat_id=? GROUP BY status""",(tid,))))
        assert c.total()+excluded == size
        c['excluded'] = excluded
        counts[tid,title] = c
    with xlsxwriter.Workbook(directory/'Gemara-Pruefung.xlsx',{'constant_memory':True,
               'strings_to_urls':False,'strings_to_formulas':False}) as wb:
        header = wb.add_format(dict(bold=True, bg_color='#143A4D', font_color='white',valign='vcenter',text_wrap=True))
        he = wb.add_format(dict(font_size=13,reading_order=2,align='right',valign='vcenter'))
        wrap = wb.add_format(dict(text_wrap=True,valign='vcenter'))
        emphasis = wb.add_format(dict(bg_color='#D9F0E7',bold=True))
        def sheet(name, labels, widths, rtl=(), frozen=1):
            s = wb.add_worksheet(name)
            s.set_default_row(43)
            for i,width in enumerate(widths):
                s.set_column(i,i,width,he if i in rtl else wrap)
            s.freeze_panes(1,frozen)
            s.write_row(0,0,labels,header)
            return s
        start = sheet('Übersicht',['Traktat','Positionen im Text','Ausgespart','Gemara','KI-Doppelprüfung','Früherer Pilot',
                                 'Maʾagarim vor Ort','Automatische Vorschläge','Offen','KI-Einzelprüfung'],
                     [24,19,17,17,20,19,20,21,17,19])
        start.set_default_row(22)
        start.set_row(0,40)
        total = sum(counts.values(),Counter())
        for nr, (title, c) in enumerate([*((title,c) for (_,title),c in counts.items()),('Gesamt',total)],1):
            size = c.total()
            checked = sum(c[k] for k in CHECKED | set(PAIRS))
            pilot = sum(n for k,n in c.items() if k.startswith('pilot-') and k!='pilot-unresolved')
            found = c['academy']+c['variant']+c['corroborated']
            unknown = c['open'] + c['pilot-unresolved'] + sum(n for k, n in c.items() if k.endswith('-open'))
            singles = sum(n for k, n in c.items() if k.endswith('-terminal') or k in (
                SHABBAT, 'verb-fix', 'source-fix', 'source-uncertain', 'eruvin-context', 'eruvin-reviewed', 'eruvin-review-uncertain',
                'yoma-reviewed', 'yoma-review-uncertain'))
            other = size-c['excluded']-checked-pilot-found-unknown-singles
            start.write_row(nr,0,[title,size,c['excluded'],size-c['excluded'],checked,pilot,found,other,unknown,singles],
                            emphasis if title=='Gesamt' else None)
        for nr,line in enumerate(INFO,nr+2):
            start.merge_range(nr,0,nr,9,line,wrap)
            start.set_row(nr,33)
        coverage = sheet('Abdeckung',['Traktat','Gemara','Mit Grundform','Mit Grammatikcode, auch teilweise',
                                       'Mit deutscher Bedeutung','Mehrere Lesarten','Grundform offen'],
                         [24,16,19,30,26,21,21])
        coverage.set_default_row(24)
        coverage.set_row(0,43)
        sums = [0]*6
        rows = db.execute("""WITH flags AS (
            SELECT analyse_id, max(lemma<>'') AS head, max(morph<>'') AS grammar,
                max(bedeutung<>'') AS gloss, count(*)>1 AS alternatives FROM lesart GROUP BY analyse_id)
            SELECT t.titel, count(*),sum(head),sum(grammar),sum(gloss),sum(alternatives),count(*)-sum(head)
            FROM stelle s LEFT JOIN quellenpruefung v USING(traktat_id,blatt,segment,wort_nr)
            JOIN traktat t ON t.id=s.traktat_id
            LEFT JOIN flags f ON f.analyse_id=COALESCE(v.analyse_id,s.analyse_id) GROUP BY t.id ORDER BY t.id""")
        for nr,r in enumerate(rows,1):
            coverage.write_row(nr,0,r)
            sums = [x+y for x,y in zip(sums,r[1:])]
        coverage.write_row(nr+1,0,['Gesamt',*sums],emphasis)
        coverage.autofilter(0,0,nr,6)
        coverage.merge_range(nr+3,0,nr+3,6,'Die Spalten überschneiden sich. Für jede Angabe genügt eine Lesart. Auch automatische Vorschläge zählen mit.',wrap)
        coverage.set_row(nr+3,36)
        pages = sheet('Berakhot nach Blatt',['Blatt','Gemara','Doppelt gelesen','Übereinstimmung',
                      'Geklärt','Alternativen nach Abgleich','Unsicher','Grundform offen'],
                      [14,16,19,21,15,23,17,18])
        pages.set_default_row(23)
        pages.set_row(0,42)
        pages_data = db.execute("""SELECT s.blatt,count(*),count(g.entscheidung),
            sum(a.status IN ('agree','pair-same')),sum(a.status IN ('resolved','pair-judged')),sum(a.status IN ('ambiguous','pair-multiple')),
            sum(a.status IN ('partial','pair-check')),sum(a.status IN ('open','pilot-unresolved'))
            FROM stelle s JOIN analyse a ON s.analyse_id=a.id JOIN traktat t ON t.id=s.traktat_id
            LEFT JOIN gegenpruefung g USING(blatt,segment,wort_nr)
            WHERE t.titel='Berakhot' GROUP BY s.blatt ORDER BY min(s.id)""")
        for nr,r in enumerate(pages_data,1):
            pages.write_row(nr,0,r,emphasis if r[1]==r[2] else None)
        pages.autofilter(0,0,nr,7)
        status = sheet('Prüfstände',['Prüfstand','Positionen','Kürzel'],[50,22,25])
        for nr,(key,label) in enumerate(LABELS.items(),1):
            status.write_row(nr,0,[label,total[key],key])
        par = sheet('Paradigmen',['Siegal S.','Wurzelklasse oder Gruppe','Stamm','Form','Subjekt','Objekt oder Suffix','Wurzel','Muster','Hinweis'],
                    [13,21,14,20,13,16,16,23,70],(6,7))
        for nr,r in enumerate(db.execute('SELECT * FROM paradigma ORDER BY seite,rowid'),1):
            par.write_row(nr,0,r)
        par.autofilter(0,0,nr,8)
        checked_sheet = sheet('Berakhot 11a–17b',DETAIL,[10,10,10,21,32,12,24,15,23,54,13,37,35,68,35,20,17,18],(3,6,17),4)
        ber = sheet('Berakhot gesamt',DETAIL,[10,10,10,21,32,12,24,15,23,54,13,37,35,68,35,20,17,18],(3,6,17),4)
        a = b = 0
        with ZipFile(directory/'Gemara-37-Traktate.zip','w',compression=ZIP_DEFLATED,compresslevel=5) as z:
            z.writestr('Liesmich.txt','\n\n'.join(INFO)+'\n\nCSV in UTF-8 mit Semikolon als Trennzeichen.\n')
            for tid,title in counts:
                with z.open(title+'.csv','w') as stream, io.TextIOWrapper(stream,encoding='utf-8-sig',newline='') as out:
                    writer = csv.writer(out,delimiter=';')
                    writer.writerow(DETAIL)
                    for raw in db.execute(QUERY,(tid,)):
                        row = details(raw,codes)
                        writer.writerow(row)
                        if title == 'Berakhot':
                            b+=1
                            ber.write_row(b,0,row)
                            if 11 <= int(raw[0][:-1]) <= 17:
                                a+=1
                                checked_sheet.write_row(a,0,row)
        ber.autofilter(0,0,b,len(DETAIL)-1)
        checked_sheet.autofilter(0,0,a,len(DETAIL)-1)
        audit = sheet('Gegenprüfung',['Blatt','Segment','Wort Nr.','Wort','Lemma A','Code A','Lesung A','Lemma B','Code B','Lesung B','Entscheidung'],
                      [12,12,12,23,21,21,52,21,21,52,36],(3,4,7),4)
        for nr,r in enumerate(db.execute('SELECT * FROM gegenpruefung ORDER BY rowid'),1):
            audit.write_row(nr,0,[*r[:-1],LABELS[r[-1]]])
        audit.autofilter(0,0,nr,10)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('database',type=Path)
    parser.add_argument('directory',type=Path)
    args = parser.parse_args()
    with sqlite3.connect(args.database) as conn:
        export(conn,args.directory)
