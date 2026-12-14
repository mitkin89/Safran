"""Generate the Berakhot blind-check comparisons for the sample and parallel corrections."""
from collections import Counter
import math
import re

import xlsxwriter

from export_berakhot_check import context, segment_words
from gemara_blind import SEED, VERDICTS

HEAD = ['Nr.','Blatt','Segment','Wort Nr.','Wort','Urteil','Begründung','Wortumfeld',
        'Grundform vorher','Code vorher','Funktion vorher','Glosse vorher',
        'Grundform blind','Code blind','Funktion blind','Glosse blind',
        'Grundform jetzt','Code jetzt','Funktion jetzt','Glosse jetzt',
        'Grundform gleich','Sprache gleich','Wortart gleich','Formcode gleich','Funktion gleich','Glosse gleich']
WIDTHS = [9,10,10,10,19,23,54,55]+[21,23,31,29]*3+[14]*6


def tagged(code,subject):
    return code+('+'+subject if subject else '')


def compare(before,blind):
    """Literal agreement diagnostics, independent of the contextual judgment."""
    def lemma(l):
        return re.sub('[^א-ת/]','',l)
    def pos(code):
        parts = code.split('+')[0][1:].split('/')
        return next(v[0] for v in reversed(parts) if v and not v.startswith('Sp'))
    a,b,c,d = before
    e,f,g,h = blind
    comparisons = [lemma(a)==lemma(e),b[0]==f[0],pos(b)==pos(f),b[1:]==f[1:],c.split(' · ')[0]==g,d==h]
    return ['ja' if v else 'nein' for v in comparisons]


def rows(db):
    sections = segment_words(db)
    query = """SELECT b.nr,v.blatt,v.segment,v.wort_nr,w.wort,coalesce(b.urteil,k.urteil),
                      coalesce(b.begruendung,k.begruendung),v.lemma,v.morph,v.subjekt,v.funktion,v.bedeutung,
                      b.lemma,b.morph,b.funktion,b.bedeutung,w.lemma,w.morph,w.subjekt,w.funktion,w.bedeutung
               FROM vor_blindprobe v JOIN wortkarten w USING(blatt,segment,wort_nr)
               LEFT JOIN blindprobe b USING(blatt,segment,wort_nr)
               LEFT JOIN korrektur k USING(blatt,segment,wort_nr)
               WHERE w.titel='Berakhot' AND w.alternative=1 ORDER BY b.nr IS NULL,b.nr,v.rowid"""
    for r in db.execute(query):
        before = [r[7],tagged(r[8],r[9]),r[10],r[11]]
        blind = list(r[12:16])
        now = [r[16],tagged(r[17],r[18]),r[19],r[20]]
        flags = compare(before,blind) if r[0] else ['']*6
        yield [*r[:7],context(sections[r[1],r[2]],r[3]),*before,*blind,*now,*flags]


def wilson(errors,total):
    p,z = errors/total,1.959964
    center = p+z*z/(2*total)
    delta = z*math.sqrt((p*(1-p)+z*z/(4*total))/total)
    return [(center+x)/(1+z*z/total) for x in (-delta,delta)]


def summary(data):
    sample = [r for r in data if r[0]]
    counts = Counter(r[5] for r in sample)
    n = len(sample)
    errors = counts[VERDICTS['E']]
    lo,hi = wilson(errors,n)
    yield 'Auswahl',f'{n} Wortstellen ohne Zurücklegen aus 66.587 Positionen der Gemara Berakhot. Erkannte Mischna-Abschnitte und Zitate blieben ausgespart.'
    yield 'Ablauf','Sechs neue KI-Agenten lasen je einen Teil der Stichprobe ohne frühere Analysen. Pro Wort gab es eine neue Lesung. Erst danach wurden Differenzen im Kontext bewertet.'
    yield 'Fehler korrigiert',f'{errors} Stellen mit einem als klar bewerteten Fehler in mindestens einem Merkmal, einschließlich der deutschen Glosse. Jede Stelle zählt einmal.'
    yield 'Geschätzter Anteil',f'{errors/n:.1%} mit 95-%-Wilson-Intervall von {lo:.1%} bis {hi:.1%}. Es beschreibt die Stichprobenstreuung der festgestellten Fehler vor der Korrektur.'.replace('.',',',3)
    yield 'Grenzen','Die Einordnung erfolgte durch KI. Gemeinsame Fehlurteile und strittige Auslegungen sind möglich. Eine erneute unabhängige Messung nach der Korrektur steht aus.'
    yield 'Präzisiert',f"{counts[VERDICTS['P']]} vertretbare, im Kontext präzisierte Zuordnungen. Sie zählen nicht als klare Fehler."
    yield 'Offene Abweichung',f"{counts[VERDICTS['U']]} zunächst offene Fälle. Die spätere Prüfung und ihre Begründungen stehen im Blatt Abgleich."
    yield 'Vertretbar',f"{counts[VERDICTS['V']]} Unterschiede in Formulierung, Analyse oder Schreibweise ohne hinreichenden Grund für eine Änderung."
    yield 'Übereinstimmung',f"{counts[VERDICTS['M']]} übereinstimmende Analysen nach Kürzung von Rollen und Normalisierung der Grundform."
    yield 'Parallelstellen',f'{len(data)-n} weitere Änderungen außerhalb der Stichprobe. Sie gehen nicht in die Schätzung ein.'
    yield 'Code','H steht für Hebräisch, A für Aramäisch. Ein Pluszeichen leitet ein Subjektklitikon ein. Ein Fragezeichen in der Blindglosse markiert Unsicherheit.'
    yield 'Merkmalsvergleich','Verglichen werden frühere und blinde Lesung. Wortart ist die Hauptklasse des letzten Bestandteils ohne Pronominalsuffix. Der Formcode umfasst die gesamte Zerlegung ohne Sprachbuchstaben.'
    yield 'Vergleichsgrenzen','Grundformen ohne Vokalisation, erste Funktion und Glosse im Wortlaut. Synonyme, abweichende Transkription und verschiedene Detailgrade können Unterschiede erzeugen.'
    for j in range(6):
        count = sum(r[20+j]=='ja' for r in sample)
        yield HEAD[20+j],f'{count} von {n} nach der angegebenen Vergleichsregel.'
    yield 'Ausgangscommit',SEED
    yield 'Ziehung','SHA-256 über Commit-ID, senkrechten Strich und Positionsschlüssel wie 3b:29.66 in UTF-8. Die ersten 1.000 aufsteigend sortierten Hashwerte bilden die Stichprobe.'


DECISION_HEAD = ['Nr.','Blatt','Segment','Wort Nr.','Wort','Ergebnis','Lemma','Code','Glosse','Alternative','Code 2','Glosse 2','Begründung']
DECISION_WIDTHS = [8,9,10,10,20,19,18,21,30,18,21,30,78]


def decisions(db):
    return list(db.execute("""
        SELECT nr,b.blatt,b.segment,b.wort_nr,w.wort,ergebnis,w.lemma,w.morph,w.bedeutung,
               a.lemma,a.morph,a.bedeutung,d.begruendung
        FROM abgleich d JOIN blindprobe b USING(nr)
        JOIN wortkarten w USING(blatt,segment,wort_nr)
        LEFT JOIN wortkarten a ON (a.titel,a.blatt,a.segment,a.wort_nr)=(w.titel,w.blatt,w.segment,w.wort_nr)
                               AND a.alternative=2
        WHERE w.titel='Berakhot' AND w.alternative=1 ORDER BY nr
    """))


def workbook(path,data,review):
    with xlsxwriter.Workbook(path,{'strings_to_formulas':False,'strings_to_urls':False}) as wb:
        style = dict(text_wrap=True,valign='vcenter')
        head = wb.add_format(dict(style,bg_color='#153E4D',font_color='white',bold=True))
        lead = wb.add_format(dict(style,bg_color='#D4EEE8',font_color='#123B38',bold=True))
        text = wb.add_format(style)
        he = wb.add_format(dict(style,reading_order=2,font_size=14,align='right'))
        mark = wb.add_format(dict(style,bg_color='#FDE5CC',font_color='#703A0F'))
        tab = wb.add_worksheet('Auswertung')
        tab.set_column(0,0,26,lead)
        tab.set_column(1,1,104,text)
        tab.set_default_row(43)
        tab.freeze_panes(1,0)
        tab.write_row(0,0,['Berakhot','Blindprüfung der Gemara'],head)
        for i,row in enumerate(summary(data),1):
            tab.write_row(i,0,row)
        sh = wb.add_worksheet('Abgleich')
        sh.freeze_panes(1,5)
        sh.set_default_row(89)
        sh.set_row(0,32)
        sh.set_zoom(80)
        for col,width in enumerate(DECISION_WIDTHS):
            sh.set_column(col,col,width,he if col in (4,6,9) else text)
        sh.write_row(0,0,DECISION_HEAD,head)
        for i,row in enumerate(review,1):
            sh.write_row(i,0,row)
        sh.autofilter(0,0,len(review),len(DECISION_HEAD)-1)
        for name,inside in [('Stichprobe',True),('Parallelstellen',False)]:
            sh = wb.add_worksheet(name)
            cols = list(range(len(HEAD))) if inside else [*range(1,12),*range(16,20)]
            sh.freeze_panes(1,6 if inside else 5)
            sh.set_zoom(80)
            sh.set_default_row(73)
            sh.set_row(0,40)
            for k,col in enumerate(cols):
                sh.set_column(k,k,WIDTHS[col],he if col in (4,7,8,12,16) else text)
                sh.write(0,k,HEAD[col],head)
            i = 0
            for r in data:
                if bool(r[0])==inside:
                    i += 1
                    sh.write_row(i,0,[r[j] for j in cols])
                    sh.write(i,cols.index(5),r[5],mark if r[5] in ('Fehler korrigiert','Offene Abweichung') else lead)
            sh.autofilter(0,0,i,len(cols)-1)
