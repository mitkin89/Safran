#!/usr/bin/env python3
"""Bacher, Agada der Tannaiten: text.json/outline.json aus tools/bacher/build.py in die Bibliothek übernehmen
(bundled/own/…, Eintrag mit Hash in bundled/manifest.json, outlines/Agada der Tannaiten.json).
Aufruf: python3 tools/bacher/install.py [tann|palam] AUSGABEORDNER"""
import json, hashlib, os, sys
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
WORK = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('/') else 'tann'
OUT = next((a for a in sys.argv[1:] if a.startswith('/')), '/tmp/bacher/out')
d = json.load(open(os.path.join(OUT, 'text.json'), encoding='utf-8'))
unc = json.dumps(d, ensure_ascii=False).count('[?]')
if WORK == 'tann':
    TITLE = 'Agada der Tannaiten'
    HE = 'אגדת התנאים'
    SRC = 'eigener Text (Digitalisate archive.org: dieagadadertanna0000bach, dieagadadertanna0002bach_z3f7)'
    OLNOTE = 'Gliederung nach den Inhaltsverzeichnissen und Zwischenüberschriften von W. Bacher, Die Agada der Tannaiten I (2. Aufl. 1903) und II (1890); S. = Druckseite von Band I, II, S. = Druckseite von Band II.'
    VT = 'Wilhelm Bacher, Die Agada der Tannaiten, Bände I–II (Straßburg 1903 und 1890) – Transkription mit Claude'
    unc = json.dumps(d, ensure_ascii=False).count('[?]')
    notes = ('Wilhelm Bacher, Die Agada der Tannaiten. Erster Band: Von Hillel bis Akiba. Von 30 vor bis 135 nach der gewöhnlichen Zeitrechnung. '
             'Zweite verbesserte und vermehrte Auflage, Straßburg (Karl J. Trübner) 1903. Zweiter Band: Von Akiba’s Tod bis zum Abschluß der Mischna '
             '(135 bis 220 nach der gew. Zeitrechnung), Straßburg (Karl J. Trübner) 1890; gemeinfrei. Vorlage: Digitalisate der unveränderten Nachdrucke '
             '(Berlin 1965 und 1966) auf archive.org (dieagadadertanna0000bach, dieagadadertanna0002bach_z3f7; Bibliothek der Claremont School of Theology). '
             'Die Abschnitte folgen den Inhaltsverzeichnissen: zuerst Band I („I · …“: Vorwort, Inhalt, die Kapitel – die Tannaiten aus Kapitel IV und XIII je in einem eigenen Abschnitt –, '
             'Anhang I und II, Berichtigungen und Nachträge, Register), dann Band II („II · …“: Inhalt, Vorwort, die Kapitel – die Tannaiten aus Kapitel XIII, XIV, XVIII und XIX je eigen –, '
             'Nachträge zum ersten Bande, Register und das Sachregister zu beiden Bänden). '
             'Die Druckseiten stehen als [S. …] (Band I), [II, S. …] (Band II) bzw. [III, S. …] (Band III) im Text, die Seitenzahlen der ersten Auflage von Band I (1884), die Bacher am Rand angibt, als [¹…]; '
             'Band II zitiert Band I nach dieser ersten Auflage („oben I, 407“), solche Verweise führen an die Randzahl. Die Fußnoten stehen bei ihrem Zeichen. '
             'Gesperrter Druck ist kursiv wiedergegeben. Mit Claude (Opus) aus den Seitenbildern transkribiert und nicht korrekturgelesen: unsichere Lesungen tragen ein [?] '
             f'({unc} Stellen); Druckfehler sind in der Regel wie gedruckt belassen, die Berichtigungen und Nachträge sind nicht in den Text eingearbeitet. '
             'Stellenangaben (Bibel, Mischna, Tosefta, Bavli, Jeruschalmi nach Blatt und Spalte, Midrasch rabba, Sifrê nach §, Aboth di R. Nathan) sind verlinkt, '
             'ebenso die Seitenzahlen in Inhalt und Registern und Verweise innerhalb des Werkes („oben S. 24“); einige Kurztitel werden beim Überfahren aufgelöst; Verweise auf die Agada der babylonischen Amoräer führen in deren Text. Zusätzlich sind die Einträge aus Bachers Bibelstellenregister zu den Agada-Bänden (Straßburg 1902) als Verknüpfungen zwischen Bibelvers und Absatz eingearbeitet.')

elif WORK == 'bab':
    TITLE = 'Agada der babylonischen Amoräer'
    HE = 'אגדת אמוראי בבל'
    VT = 'Wilhelm Bacher, Die Agada der babylonischen Amoräer (Straßburg 1878, mit den Ergänzungen von 1913) – Transkription mit Claude'
    SRC = 'eigener Text (Digitalisate archive.org: dieagadaderbabyl00bach, ergnzungenundb00bach)'
    OLNOTE = 'Gliederung nach den Kapiteln und Zwischenüberschriften von W. Bacher, Die Agada der babylonischen Amoräer (1878); S. = Druckseite.'
    notes = ('Wilhelm Bacher, Die Agada der babylonischen Amoräer. Ein Beitrag zur Geschichte der Agada und zur Einleitung in den babylonischen Talmud, '
             'Straßburg (Karl J. Trübner) 1878 (zugleich im ersten Jahresbericht der Landes-Rabbinerschule in Budapest); gemeinfrei. '
             'Vorlage: Digitalisat der University of Toronto auf archive.org (dieagadaderbabyl00bach). Nach dieser ersten Ausgabe, nicht nach der zweiten (Frankfurt a. M. 1913), '
             'zitieren Bachers spätere Bände und sein Bibelstellenregister (1902) das Werk. Die zweite Ausgabe ist ein unveränderter Neuabdruck; ihr Vorwort und Bachers Heft „Ergänzungen und Berichtigungen zur Agada der babylonischen Amoräer“ (Frankfurt a. M., J. Kauffmann 1913; Digitalisat der University of Toronto, ergnzungenundb00bach) stehen im letzten Abschnitt, die Seitenangaben dort führen an die Stelle im Band. '
             'Die Abschnitte folgen den Kapiteln (Inhalt, Berichtigungen, Einleitung, Kapitel I–VIII, Anhang, Neuabdruck 1913). Die Druckseiten stehen als [S. …] im Text, die Fußnoten bei ihrem Zeichen; '
             'die Berichtigungen sind nicht in den Text eingearbeitet. Gesperrter Druck ist kursiv wiedergegeben. '
             'Mit Claude (Opus) aus den Seitenbildern transkribiert und nicht korrekturgelesen: unsichere Lesungen tragen ein [?] '
             f'({unc} Stellen); Druckfehler sind in der Regel wie gedruckt belassen. '
             'Stellenangaben (Bibel, Mischna, Tosefta, Bavli, Jeruschalmi, Midrasch rabba) sind verlinkt, ebenso die Seitenzahlen in Inhalt und Berichtigungen und Verweise innerhalb des Werkes („oben S. 24“). '
             'Die Verweise der Agada der Tannaiten und der palästinensischen Amoräer auf dieses Werk („Ag. d. bab. Am. S. 120“) und die B-Seiten des Bibelstellenregisters führen hierher.')

elif WORK == 'term':
    TITLE = 'Exegetische Terminologie der jüdischen Traditionsliteratur'
    HE = 'ערכי מדרש'
    VT = 'Wilhelm Bacher, Die exegetische Terminologie der jüdischen Traditionsliteratur, Teile I–II (Leipzig 1899 und 1905) – Transkription mit Claude'
    SRC = 'eigener Text (Digitalisate archive.org: dieltestetermino00bach, dieexegetischete0000bach_d7k2)'
    OLNOTE = 'Gliederung nach den Buchstaben und Stichwörtern von W. Bacher, Die exegetische Terminologie der jüdischen Traditionsliteratur I (1899) und II (1905); S. = Druckseite von Teil I, II, S. = Druckseite von Teil II.'
    notes = ('Wilhelm Bacher, Die exegetische Terminologie der jüdischen Traditionsliteratur. Erster Teil: Die bibelexegetische Terminologie der Tannaiten '
             '(zuerst als „Die älteste Terminologie der jüdischen Schriftauslegung. Ein Wörterbuch der bibelexegetischen Kunstsprache der Tannaiten“), Leipzig (J. C. Hinrichs) 1899; '
             'Zweiter Teil: Die bibel- und traditionsexegetische Terminologie der Amoräer, Leipzig 1905; gemeinfrei. Vorlage: Digitalisate auf archive.org '
             '(dieltestetermino00bach, Princeton Theological Seminary Library; dieexegetischete0000bach_d7k2). '
             'Die Abschnitte folgen den Buchstaben, zuerst Teil I („I · …“), dann Teil II („II · …“) mit Nachträgen und Register; jedes Stichwort steht in der Gliederung. '
             'Die Druckseiten stehen als [S. …] (Teil I) bzw. [II, S. …] (Teil II) im Text, die Fußnoten bei ihrem Zeichen. '
             'Mit Claude (Opus) aus den Seitenbildern transkribiert und nicht korrekturgelesen: unsichere Lesungen tragen ein [?] '
             f'({unc} Stellen); Druckfehler sind in der Regel wie gedruckt belassen. '
             'Stellenangaben (Bibel, Mischna, Tosefta, Talmud, Midrasch) sind verlinkt, ebenso Verweise innerhalb des Werkes und Bachers Kurzzitate seiner Agada-Bände („A. T. I², 149“, „A. P. III, 770“, „Ag. bab. Am. 45“).')

elif WORK == 'rab':
    TITLE = 'Agada der Gelehrten'
    HE = 'רבנן'
    VT = 'Wilhelm Bacher, Rabbanan. Die Gelehrten der Tradition – Die Agada der Gelehrten (Straßburg 1914) – Transkription mit Claude'
    SRC = 'eigener Text (Digitalisat archive.org: rabbanandiegeleh00bachuoft)'
    OLNOTE = 'Gliederung nach den Kapiteln und Zwischenüberschriften von W. Bacher, Die Agada der Gelehrten (1914); S. = Druckseite.'
    notes = ('Wilhelm Bacher, Rabbanan. Die Gelehrten der Tradition. Die Agada der Gelehrten. Beitrag zur Geschichte der anonymen Agada, '
             'Straßburg (Karl J. Trübner) 1914 (zugleich im 37. Jahresbericht der Landes-Rabbinerschule in Budapest, aus dem Nachlass herausgegeben von Ludwig Blau); gemeinfrei. '
             'Vorlage: Digitalisat der University of Toronto auf archive.org (rabbanandiegeleh00bachuoft). '
             'Die Abschnitte folgen dem Inhaltsverzeichnis (Vorbemerkung, Einleitung, I. Agadische Kontroversen der Gelehrten, II. Agadasätze der Gelehrten, Berichtigungen). '
             'Die Druckseiten stehen als [S. …] im Text, die Fußnoten bei ihrem Zeichen. '
             'Mit Claude (Opus) aus den Seitenbildern transkribiert und nicht korrekturgelesen: unsichere Lesungen tragen ein [?] '
             f'({unc} Stellen); Druckfehler sind in der Regel wie gedruckt belassen. '
             'Stellenangaben (Bibel, Mischna, Tosefta, Talmud, Midrasch) sind verlinkt, ebenso Verweise innerhalb des Werkes und Bachers Kurzzitate seiner Agada-Bände („A. T. I², 149“, „A. P. III, 770“, „Ag. bab. Am. 45“).')

elif WORK == 'trad':
    TITLE = 'Tradition und Tradenten'
    HE = ''
    VT = 'Wilhelm Bacher, Tradition und Tradenten in den Schulen Palästinas und Babyloniens (Leipzig 1914) – Transkription mit Claude'
    SRC = 'eigener Text (Digitalisat archive.org: traditionundtrad00bach)'
    OLNOTE = 'Gliederung nach den Kapiteln und Zwischenüberschriften von W. Bacher, Tradition und Tradenten (1914); S. = Druckseite.'
    notes = ('Wilhelm Bacher, Tradition und Tradenten in den Schulen Palästinas und Babyloniens. Studien und Materialien zur Entstehungsgeschichte des Talmuds '
             '(Schriften herausgegeben von der Gesellschaft zur Förderung der Wissenschaft des Judentums), Leipzig (Gustav Fock) 1914; gemeinfrei. '
             'Vorlage: Digitalisat der University of Toronto auf archive.org (traditionundtrad00bach). '
             'Die Abschnitte folgen den Kapiteln. Die Druckseiten stehen als [S. …] im Text, die Fußnoten bei ihrem Zeichen. '
             'Mit Claude (Opus) aus den Seitenbildern transkribiert und nicht korrekturgelesen: unsichere Lesungen tragen ein [?] '
             f'({unc} Stellen); Druckfehler sind in der Regel wie gedruckt belassen. '
             'Stellenangaben (Bibel, Mischna, Tosefta, Talmud, Midrasch) sind verlinkt, ebenso Verweise innerhalb des Werkes und Bachers Kurzzitate seiner Agada-Bände („A. T. I², 149“, „A. P. III, 770“, „Ag. bab. Am. 45“).')

elif WORK == 'breg':
    TITLE = 'Agada der Tannaiten und Amoräer, Bibelstellenregister'
    HE = 'מפתח הפסוקים לאגדות התנאים והאמוראים'
    VT = 'Wilhelm Bacher, Die Agada der Tannaiten und Amoräer. Bibelstellenregister (Straßburg 1902) – Transkription mit Claude'
    SRC = 'eigener Text (Digitalisat archive.org: dieagadadertanna00bach)'
    OLNOTE = 'Gliederung nach den biblischen Büchern des Registers; S. = Druckseite des Registers.'
    notes = ('Wilhelm Bacher, Die Agada der Tannaiten und Amoräer. Bibelstellenregister. Nebst einem Anhange: Namen-Register zur Agada der babylonischen Amoräer, '
             'Straßburg (Karl J. Trübner) 1902; gemeinfrei. Vorlage: Digitalisat der University of Toronto auf archive.org (dieagadadertanna00bach). '
             'Ein Abschnitt je biblisches Buch, ein Absatz je Registereintrag; T = Die Agada der Tannaiten (I 1884, II 1890), P = Die Agada der palästinensischen Amoräer (I–III), '
             'B = Die Agada der babylonischen Amoräer (1878). Der Vers ist mit der Bibel verlinkt, jede Seitenzahl von T, P und B mit dem Absatz dieser Seite in Safran, '
             'der den Vers nennt (Band I der Tannaiten nach der ersten Auflage, deren Seitenzahlen in Safran am Rand stehen). Das Vorwort und das Namen-Register zur Agada der babylonischen Amoräer '
             'sind mit aufgenommen (auch dessen Seitenzahlen verlinkt), die Verlagsanzeigen am Ende nicht. Mit Claude (Opus) aus den Seitenbildern transkribiert und nicht korrekturgelesen: unsichere Zahlen tragen ein [?] '
             f'({unc} Stellen).')

else:
    TITLE = 'Agada der palästinensischen Amoräer'
    HE = 'אגדת אמוראי ארץ ישראל'
    VT = 'Wilhelm Bacher, Die Agada der palästinensischen Amoräer, Bände I–III (Straßburg 1892–1899) – Transkription mit Claude'
    SRC = 'eigener Text (Digitalisate archive.org: dieagadaderpal01bach, 11838573bsb, 11838574bsb)'
    OLNOTE = 'Gliederung nach den Kapiteln und Zwischenüberschriften von W. Bacher, Die Agada der palästinensischen Amoräer I (1892), II (1896) und III (1899); S. = Druckseite von Band I, II, S. / III, S. = Druckseite von Band II bzw. III.'
    notes = ('Wilhelm Bacher, Die Agada der palästinensischen Amoräer. Erster Band: die erste und zweite Generation (von Chanina b. Chama bis Simlai), Straßburg (Karl J. Trübner) 1892; '
             'Zweiter Band: Die Schüler Jochanans (Eleazar b. Pedath bis Chanina b. Papa), Straßburg 1896; Dritter Band: Die letzten Generationen, Straßburg 1899; gemeinfrei. Vorlage: Digitalisate auf archive.org (dieagadaderpal01bach, University of Toronto; 11838573bsb und 11838574bsb, Bayerische Staatsbibliothek). '
             'Die Abschnitte folgen den Kapiteln: Band I („I · …“), Band II („II · …“) und Band III („III · …“), jeweils mit Anhang und Registern. '
             'Die Druckseiten stehen als [S. …] (Band I), [II, S. …] (Band II) bzw. [III, S. …] (Band III) im Text, die Fußnoten bei ihrem Zeichen. Gesperrter Druck ist kursiv wiedergegeben. '
             'Mit Claude (Opus) aus den Seitenbildern transkribiert und nicht korrekturgelesen: unsichere Lesungen tragen ein [?] '
             f'({unc} Stellen); Druckfehler sind in der Regel wie gedruckt belassen. '
             'Stellenangaben (Bibel, Mischna, Tosefta, Bavli, Jeruschalmi nach Blatt und Spalte, Midrasch rabba, Sifrê nach §, Aboth di R. Nathan) sind verlinkt, '
             'ebenso die Seitenzahlen der Register, Verweise innerhalb des Werkes („oben S. 24“) und auf die Agada der Tannaiten („Ag. d. Tann. I, 123“: Band I nach der ersten Auflage); einige Kurztitel werden beim Überfahren aufgelöst; Verweise auf die Agada der babylonischen Amoräer führen in deren Text. Zusätzlich sind die Einträge aus Bachers Bibelstellenregister zu den Agada-Bänden (Straßburg 1902) als Verknüpfungen zwischen Bibelvers und Absatz eingearbeitet.')

book = {'title': TITLE, 'heTitle': HE, 'language': 'English', 'versionTitle': VT,
        'versionSource': SRC, 'versionNotes': notes, 'license': 'Public Domain',
        'sectionNames': ['Abschnitt', 'Absatz'], 'text': d['text']}
rel = f'own/{TITLE}/de/{VT}.json'
os.makedirs(os.path.join(ROOT, 'bundled', os.path.dirname(rel)), exist_ok=True)
buf = json.dumps(book, ensure_ascii=False).encode()
open(os.path.join(ROOT, 'bundled', rel), 'wb').write(buf)
mp = os.path.join(ROOT, 'bundled', 'manifest.json')
m = json.load(open(mp, encoding='utf-8'))
old = [k for k, x in enumerate(m['items']) if x['title'] == TITLE]
items = [x for x in m['items'] if x['title'] != TITLE]
# vorhandener Eintrag bleibt an seiner Stelle, ein neuer kommt hinter Löw und die übrigen Werke Bachers
i = old[0] - 1 if old else [k for k, x in enumerate(items) if x['title'] in ('Flora der Juden', 'Agada der Tannaiten', 'Agada der palästinensischen Amoräer', 'Agada der babylonischen Amoräer', 'Agada der Tannaiten und Amoräer, Bibelstellenregister', 'Agada der Gelehrten', 'Tradition und Tradenten', 'Exegetische Terminologie der jüdischen Traditionsliteratur')][-1]
items.insert(i + 1, {'rel': rel, 'title': TITLE, 'heTitle': HE, 'language': 'English', 'versionTitle': VT,
                     'categories': ['Eigene Texte', 'Nachschlagewerke'], 'kind': 'de', 'hash': hashlib.sha1(buf).hexdigest()})
m['items'] = items
open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
ol = json.load(open(os.path.join(OUT, 'outline.json'), encoding='utf-8'))
json.dump({'book': TITLE, 'title': HE, 'note': OLNOTE, 'sections': ol},
          open(os.path.join(ROOT, 'outlines', TITLE + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('geschrieben:', rel, len(d['text']), 'Abschnitte,', unc, '[?]')
