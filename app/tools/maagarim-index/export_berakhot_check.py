"""Write a compact review queue from the Gemara-only rows of the Berakhot database."""
from collections import defaultdict

import xlsxwriter


def context(segment, index):
    items = []
    for pos in range(max(1, index-5), min(max(segment), index+5)+1):
        if pos in segment:
            word = segment[pos]
            items.append('⟦'+word+'⟧' if pos==index else word)
        elif not items or items[-1]!='…':
            items.append('…')
    return ' '.join(items)


CASE_FIELDS = ['Blatt','Segment','Wort Nr.','Wort','Nachprüfung','Umfeld im Segment · ⟦Wort⟧',
               'Grundform','Code','Bedeutung','Funktion','Begründung','Frühere Lesarten',
               'Frühere Funktion','Gewählte Nr. vor Korrektur','Maʾagarim-Abgleich','Paradigma · Siegal S.',
               'Formbeleg','PDF-Suchhinweise']
CASE_WIDTHS = [9,10,10,18,24,52,19,21,27,29,53,43,32,14,33,15,30,34]


def segment_words(db):
    segments = defaultdict(dict)
    for daf, seg, pos, word in db.execute("""SELECT blatt,segment,wort_nr,wort
            FROM stelle JOIN traktat ON traktat.id=traktat_id WHERE titel='Berakhot' ORDER BY stelle.id"""):
        segments[daf,seg][pos] = word
    return segments


def case_rows(db,segments):
    query = """SELECT s.blatt,s.segment,s.wort_nr,s.wort,n.entscheidung,l.lemma,l.morph,l.bedeutung,
                      l.funktion,n.begruendung,n.vorher_lesarten,n.vorher_funktion,n.auswahl,
                      q.akademie_abgleich,q.paradigma,q.formbeleg,q.parallelstelle
               FROM stelle s JOIN traktat t ON s.traktat_id=t.id
               JOIN lesart l ON l.analyse_id=s.analyse_id
               JOIN nachpruefung n USING(blatt,segment,wort_nr)
               JOIN quellenabgleich q USING(blatt,segment,wort_nr)
               WHERE t.titel='Berakhot' AND l.alternative=1 ORDER BY s.id"""
    for row in db.execute(query):
        daf,seg,idx = row[:3]
        yield [*row[:5],context(segments[daf,seg],idx),*row[5:]]


def export_checks(db, directory):
    segments = segment_words(db)
    alternatives = defaultdict(list)
    for *key, lemma, morph, gloss in db.execute("""SELECT blatt,segment,wort_nr,lemma,morph,bedeutung
            FROM wortkarten WHERE titel='Berakhot' AND alternative>1 ORDER BY alternative"""):
        alternatives[tuple(key)].append(' · '.join(filter(None,[lemma,morph,gloss])))
    fields = ['Blatt','Segment','Wort Nr.','Wort','Prüfgrund','Umfeld im Segment · ⟦Wort⟧',
              'Grundform','Code','Bedeutung','Funktion','Weitere Lesarten','Hinweis','Maʾagarim-Abgleich',
              'PDF-Suchhinweise','Eigene Entscheidung','Eigene Notiz']
    widths = [9,10,9,18,24,52,19,20,25,30,39,47,38,38,32,40]
    query = """SELECT s.blatt,s.segment,s.wort_nr,s.wort,a.status,l.lemma,l.morph,l.bedeutung,
                      l.funktion,l.hinweis,q.akademie_abgleich,q.parallelstelle
               FROM stelle s JOIN traktat t ON s.traktat_id=t.id JOIN analyse a ON s.analyse_id=a.id
               JOIN lesart l ON a.id=l.analyse_id JOIN quellenabgleich q USING(blatt,segment,wort_nr)
               WHERE t.titel='Berakhot' AND l.alternative=1 ORDER BY s.id"""
    with xlsxwriter.Workbook(directory/'Berakhot-Pruefliste.xlsx',
                            {'strings_to_formulas':False,'strings_to_urls':False}) as wb:
        cases = wb.add_worksheet('Einzelentscheidungen')
        sheet = wb.add_worksheet('Weiter offen')
        sheet.freeze_panes(1,4)
        sheet.set_zoom(85)
        sheet.set_default_row(68)
        sheet.set_row(0,40)
        style = dict(text_wrap=True,valign='vcenter')
        head = wb.add_format(dict(style,bg_color='#153E4D',font_color='white',bold=True))
        rtl = wb.add_format(dict(style,reading_order=2,font_size=14,align='right'))
        plain = wb.add_format(style)
        entry = wb.add_format(dict(style,bg_color='#E5F4F0'))
        flag = wb.add_format(dict(style,bg_color='#FFEDC7',font_color='#803B0C'))
        for j,width in enumerate(widths):
            fmt = rtl if j in (3,5,6) else flag if j==4 else entry if j>=14 else plain
            sheet.set_column(j,j,width,fmt)
        sheet.write_row(0,0,fields,head)
        sheet.write_comment('F1','Bis zu fünf Positionen davor und danach. Auslassungen innerhalb des Ausschnitts sind mit … markiert.')
        sheet.write_comment('N1','Textparallelen dienen der Suche. Die PDF-Zählung beginnt pro Datei bei 1.')
        n = 0
        for daf, seg, idx, word, status, lemma, morph, gloss, role, note, check, pdf in db.execute(query):
            others = alternatives.get((daf,seg,idx),[])
            issues = []
            if others:
                issues.append('Mehrere Lesarten')
            if status in ('pair-check','partial'):
                issues.append('Form unsicher')
            if role.startswith('Satzfunktion unsicher'):
                issues.append('Funktion unsicher')
            if issues:
                n += 1
                sheet.write_row(n,0,[daf,seg,idx,word,' · '.join(issues),context(segments[daf,seg],idx),
                                     lemma,morph,gloss,role,'\n'.join(others),note,check,pdf,'',''])
        sheet.autofilter(0,0,n,len(fields)-1)

        cases.freeze_panes(1,4)
        cases.set_zoom(85)
        cases.set_default_row(78)
        cases.set_row(0,40)
        for j,width in enumerate(CASE_WIDTHS):
            cases.set_column(j,j,width,rtl if j in (3,5,6) else plain)
        cases.write_row(0,0,CASE_FIELDS,head)
        cases.write_comment('E1','Ergebnis der zusätzlichen KI-Prüfung. Bei mehreren Lesarten steht der bevorzugte Vorschlag zuerst. Die verbleibenden Fälle stehen auch im zweiten Blatt.')
        cases.write_comment('L1','Die Nummer zählt in der früheren Reihenfolge ab 1. Einzelne Angaben können bei der Nachprüfung korrigiert worden sein.')
        n = 0
        for n,row in enumerate(case_rows(db,segments),1):
            cases.write_row(n,0,row)
            cases.write(n,4,row[4],entry if row[4]=='Eine Lesart' else flag)
        cases.autofilter(0,0,n,len(CASE_FIELDS)-1)
