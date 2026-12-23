#!/usr/bin/env python3
"""Einmal nach dem Lesen: gleiche Lexeme gleich ansetzen (Zwölf Propheten); deutsche Bedeutungen nach bedeutungen.txt übernehmen."""
from gemein import *; F = str.maketrans('כמנפצ', 'ךםןףץ'); C = B.collections
def fin(s): return s[:-1] + s[-1].translate(F) if len(s) > 1 else s
NEU = '''אוד//Holzscheit; אחז//Ahas; אכר//Bauer; איליא/אלי/Klagelied; אפרש/פרש/Dauer,_Ewigkeit; דוב//Bär; דוץ/דוץ/frohlocken; דיץ/דוץ/Jubel; דוש/דוש/treten,_dreschen; זכריה//Sacharja; זרובבל//Serubbabel; חבל/חבל/Geburtswehe; חורמיני//Armenien; חמדה/חמד/Kostbarkeit,_Begehrtes; חשיך/חשך/arm,_bedürftig; יאשיה//Joschija; ירבעם//Jerobeam; כלי/כלי/laut_rufen; כדב/כדב/Lüge; מוץ/מוץ/Spreu; מעדיא/עדי/Schwangere; מפלה/נפל/Sturz,_Fall; מרע/מרע/Krankheit,_Plage; נגן/נגן/spielen,_musizieren; סלעם/סלעם/verschlingen,_vernichten; סעורה/סער/Heimsuchung; עזרה/עזר/Tempelhof,_Vorhof; עמיר/עמר/Garben,_Schnittgetreide; עקם/עקם/krümmen,_verdrehen; צבאות//Zebaot; קולא/קול/Schlinge,_Falle; קשט/קשט/bereiten,_richten,_schmücken; רבק/רבק/Mast,_Maststall; רויה/רוי/Trunkenheit; רמס/רמס/treten,_zertreten; שידא//innerster_Teil,_Schiffsboden; תעני/עני/Fasten,_Kasteiung; אתרגושה/רגש/Getümmel,_Aufruhr; אשתממו/שממ/Entsetzen,_Verödung; חואי//Chiwwiter; ארזפה//Hammer; חולי/חלי/Süßigkeit; שקיף/שקף/Felskluft,_Klippe; נהלל//Nahalal; איכבוד//Ikabod; מלכישוע//Malkischua; מרב//Merab; צובה//Zoba; נבוכדנאצר//Nebukadnezar; מחולה//Mechola; חכילה//Chachila; ישי//Jischai; שלמה//Schlomo; כרדוט/כרדוט/Leibrock,_Ärmelgewand; ינקו/ינק/Jugend,_Kindheit; גנז/גנז/Schatz,_Schatzkammer; קצר/קצר/Walker,_Wäscher; שטי/שטי/töricht,_Tor; תכלו/תכל/Kinderlosigkeit; אשכרע//Buchsbaum; מורג//Dreschschlitten; אזמל//Messer; שפע/שפע/Fülle,_Überfluss; חלקיה//Chilkija; גוזאי/גוז/Eunuch,_Kämmerer; גדף/גדף/schmähen,_lästern; אשדה/אשד/Halter,_Armlehne; ארגובל//Maurer; חלישו/חלש/Schwäche; צדקיה//Zidkija; נקש/נקש/schlagen,_einschlagen; זנאי/זני/Hurer,_Ehebrecher; לעב/לעב/Spott; סליחה/סלח/Vergebung; יוצפה/יצף/Sorge; אשקלוני//Aschkeloniter; חיך/חכך/Gaumen; כפף/כפף/beugen,_krümmen'''.split('; ')
ZIEL = {x.split('/')[0]: x for x in NEU}
GLEICH = {'לעיב': 'לעב', 'סליחו': 'סליחה', 'יצפה': 'יוצפה', 'אשקלנאי': 'אשקלוני', 'שחור': 'שיחור', 'תכול': 'תכלו', 'אשכרוע': 'אשכרע', 'אזמיל': 'אזמל', 'צדקיהו': 'צדקיה', 'חלשו': 'חלישו', 'ברזילי': 'ברזלי', 'אי_כבוד': 'איכבוד', 'מלכי_שוע': 'מלכישוע', 'מירב': 'מרב', 'מוריג': 'מורג', 'צובא': 'צובה', 'נבוכדנצר': 'נבוכדנאצר', 'מחולת': 'מחולה', 'חוי': 'חואי', 'ארזפתא': 'ארזפה', 'איכר': 'אכר', 'אליא': 'איליא', 'אלי': 'איליא', 'זרבבל': 'זרובבל', 'חרמיני': 'חורמיני', 'יאשיהו': 'יאשיה', 'כדיב': 'כדב', 'מעדיה': 'מעדיא', 'מרוע': 'מרע', 'סעורן': 'סעורה', 'קול': 'קולא', 'רויו': 'רויה', 'אתרגוש': 'אתרגושה'}
NR = {'חניסנס': '149a', 'ארמלו': '748', 'פחר': '949', 'קסם': '115a', 'נבילה': 'a23', 'מרד': '1f3', 'איה': '6ee', 'בעת': '1511', 'סכן': 'fa0', 'תבור': 'b09', 'מגיזה': '680', 'אפוד': 'a67', 'בוע': '1174', 'בירנית': 'c72', 'זיע': '14f8', 'זיהור': '1536', 'קלקל': 'a43', 'כותל': '663', 'עדן': 'ec', 'צור': 'e10', 'שלם': '257', 'גופן': '2c2', 'עיבור': '469', 'לקיש': '654', 'נימוס': '699', 'מארה': '1339', 'שותפה': '9f8', 'רומאי': '714', 'מרת': 'fee', 'ליסת': 'f53', 'חרבה': '149c', 'אריתה': '140f', 'שעיף': '13e1', 'מסוקית': 'a03', 'שלשלה': '11fc', 'שדל': '1434', 'חופן': '91d', 'פנקס': '75c', 'עבץ': '14ce', 'גרממיא': '2e6', 'קפוטקאי': '31c'}
NRV = {'קבל': '987', 'שנן': '135d'}  # nur das Verb
def teil(w, l, m):
    g = m.split('~')[0].split('.')
    if l[0] == '=':
        a, b, c = l[1:].split('/'); a, b = fin(a), fin(b); k = GLEICH.get(a, a)
        if re.search('Strick|Zur$|klagen|lügnerisch|Schichor', c): k = ''  # gleich geschrieben, anderes Wort
        if k in NR and not (k == 'קלקל' and g[0] != 'verb'): l = NR[k]
        elif a in NRV and g[0] == 'verb': l = NRV[a]
        elif k in ZIEL and not (k == 'כלי' and g[0] != 'verb') and not (k in ('חבל', 'קשט') and g[0] == 'verb' and k == 'חבל'): z = ZIEL[k].split('/'); l = '=' + '/'.join([fin(z[0]), fin(z[1]), z[2]])
        else: l = f'={a}/{b}/{c}'
        if a in ('אלי', 'אתרגוש'): m = re.sub(r'^subs\.m', 'subs.f', m)
    if l.startswith('=חניק/'): l = '=חנק/חנק/Halsfessel'
    if l == '963' and 'מא' in B.cons(w): l = '1008'  # erniedrigen
    if l == '7db': l = '73e'  # Schilo
    k = B.cons(w)
    if l == '3e7': m = m.replace('.Qt.', '.Sht.').replace('.Q.', '.Sh.')
    if l in ('a43', '3ea'): m = re.sub(r'^verb\.(PO|D)\.', 'verb.Q.', m)
    if l in ('2a3', '797'): m = re.sub(r'^subs\.m', 'subs.f', m)
    if l == '14d' and k.startswith('דבב'): l = '=דבב/דבב/Feindschaft'
    if l == 'daf' and 'רברבנ' not in k: l = '64'
    if l == '843' and k == 'חטוף' or l == '1375' and k == 'חטוף': l = '25b'
    l = {'9df': 'f2a', '837': '1cf', '1056': '25a', '420': '295', '13bb': '62e', '8d1': '8ef', 'b44': '6c6', '14c8': 'e8d'}.get(l, l)
    if l.startswith('=דוי/') and g[0] == 'adjv': l = '=דוי/דוי/elend,_betrübt'
    if l.startswith('=רעי/רעי/Weide'): l = '8b8'
    if l in ('1134', '=אחזיה//Achasja') and k in ('עזריהו', 'אחזיהו'): l = '=עזריהו//Asarjahu' if l == '1134' else '=אחזיהו//Achasjahu'
    if g[0] == 'verb' and l.startswith(('=צחי/', '=צוח/')): l = '9cc' if 'צחי' in l else '1ee'
    if l.startswith('=יצף/'): l = '=יצף/יצף/besorgt_sein,_sich_sorgen'
    if l == '1002' and k == 'שמועתא': l = '=שמועה/שמע/Kunde'
    if l == '=אילון//Ajalon': l = '5c0'
    elif l == '5c0' and k == 'אילון' and 'ֵ' in w: l = '=אילון//Elon'
    if g[0] == 'verb' and l.startswith(('=נאף/', '=נוף/')): l = '142a'
    if l == '49e' and k == 'סיופי': l = '=סיוף/סוף/Letztes,_Spätobst'
    return f'{w}={l}:{m}'
if __name__ == '__main__':
    G = C.defaultdict(C.Counter); alt = deutsch(); n = 0; used = set()
    for b, f in fertig():
        out = []
        for z in open(f, encoding='utf8').read().split('\n'):
            m = re.match(r'% DE ([0-9a-z]+)=(.+)', z)
            if m: G[m[1]][m[2].strip().replace('_', ' ')] += 1; continue
            m = re.match(r'(\d+) (\S+)(.*)$', z)
            if m and z[0] != '#':
                y = '+'.join(teil(*re.match(r'([^=]+)=(=[^:]+|[0-9a-z]+):(.+)$', t).groups()) for t in m[2].split('+')); n += y != m[2]; z = f'{m[1]} {y}{m[3]}'; used |= set(re.findall(r'[^=]=([0-9a-z]+):', y))
            out.append(z)
        for i, z in enumerate(out):
            if re.search(r'=10:subs\.ms\.a$', z) and i + 1 < len(out) and re.match(r'\d+ [^=]*=3a:', out[i + 1]): out[i] = z[:-1] + 'c'; n += 1  # „alles, was“: כל bleibt Constructus
            if re.search(r'(מַלְכֵי|פִּ?תְגָמֵי|אִידְרֵי)=\w+:subs\.mp\.e( |$)', z) and i + 1 < len(out) and re.match(r'\d+ [^=]*=3a:', out[i + 1]): out[i] = re.sub(r'subs\.mp\.e( .*)?$', 'subs.mp.c', z); n += 1  # „die Könige von“
            if re.search(r'=c2:adjv\.ms\.e( |$)', z) and i + 1 < len(out) and re.match(r'\d+ ד\S*=3a:rela\+\S*=(\w+):nmpr', out[i + 1]): out[i] = z.replace('=c2:adjv.', '=c2:subs.'); n += 1  # „der Heilige Israels“
            m = re.match(r'(\d+ (?:.*\+)?)(מ[^=]*)=1:prep\+(כ[^=]*)=13a6:advb(.*)', z)
            if m: out[i] = f'{m[1]}{m[2]}{m[3]}=498:advb{m[4]}'; used.add('498'); n += 1
        open(f, 'w', encoding='utf8').write('\n'.join(out).lstrip('\n'))
    FEST = {'a67': 'Efod', '1174': 'jubeln', '14f8': 'Beben, Zittern', '1536': 'Glanz', 'ec': 'Eden', 'e10': 'Zor (Tyrus)', '469': 'Getreide', 'c72': 'Palast, Burg', '699': 'Brauch, Gesetz', '1339': 'Fluch, Verderben', '9f8': 'Gefährte, Gefährtin', '714': 'Römer, römisch', 'fee': 'Most', 'f53': 'Wange', 'b09': 'Tabor', '680': 'Furt', '498': 'von hier, von dieser Seite', '5c0': 'Ajalon', '10a5': 'Aschtarot, Astarte', '52f': 'Kirjat Arba', '8ef': 'Pinchas', '62e': 'Issachar', '73e': 'Schilo', '10b5': 'Schalmaiter (Keniter)', 'a6f': 'Anführer, Richter', '293': 'umkehren, sich wenden, fliehen', '77a': 'aufhängen, pfählen', '1143': 'Pfahl, Galgen', '37f': 'mit der Schärfe (des Schwertes)', '7a8': 'Gastwirtin', '6aa': 'kleine Kinder', '74': 'ordnen, aufstellen; mit קרבא: Krieg führen', '69e': 'mischen; Itpaal: sich vermischen; auch: untergehen (Sonne)', '5ae': 'etwa, dann (im Bedingungssatz)', '892': 'sich beugen, niederknien; Aphel: niederbeugen', '4ff': 'stark, schnell sein; Pael: gürten, rüsten', 'd30': 'Pael: auskundschaften', '519': 'Ufer, Uferrand', '9a4': 'Gott', '6ee': 'Ajja', 'fa0': 'in Gefahr sein; Pael: gefährden', '1511': 'erschrecken, sich fürchten; Pael: ängstigen, überfallen', 'fbe': 'einfach, gewöhnlich; einfacher Mann', '3ef': 'Laib, Fladen', 'e3f': 'Befehlshaber, Statthalter; Posten, Besatzung', '669': 'Unrecht tun; Itpaal: töricht handeln', '936': 'zurückhalten, einsperren; Itpeel: gehemmt werden, aufhören', '60f': 'umsonst, ohne Grund', '4d4': 'saugen; Pael und Aphel: säugen', '932': 'dunkel werden; Pael: verdunkeln; Aphel: Abend werden', 'a9f': 'Mantel, Obergewand', 'fd4': 'töricht, von Sinnen sein; Itpaal: sich wahnsinnig gebärden', '4d0': 'Itpeel: Erleichterung finden; passiv: leer, frei sein', 'e3': 'Leib, Rumpf, Leichnam', '767': 'verderben, sündigen', '39d': 'begleiten, sich anschließen; Aphel: geleiten', '6a9': 'ausziehen, entblößen; Pael: plündern', '1364': 'frühere Zeit, einst', '136b': 'beschämen; Itpaal: sich schämen', '1027': 'umwickeln, einhüllen, umgeben', '6c2': 'schwer sein; Aphel: verhärten', 'a37': 'verpflichten; Partizip: Gläubiger', '13ef': 'Riss, Schaden (am Bau)', 'b1b': 'behauen, aushauen', '39b': 'Plage, Schlag, Aussatz', '1439': 'Rand, Leiste', 'a77': 'Gestell, Untersatz', '1485': 'wahrsagen, Vorzeichen deuten', '68': 'Stunde, Zeit', '1519': 'Ausscheidung, Kot', 'c2c': 'Teil, Abteilung; Herde', 'a23': 'Leichnam, Aas', '149a': 'Götzensäule, Sonnensäule; Schleier', '748': 'Witwenschaft', '949': 'Ton; Töpfer', '156': 'Blatt, Laub', '994': 'stolz, hochmütig', '1534': 'Krone, Kopfschmuck', '35d': 'Zeichen, Mal, Einschnitt', '66f': 'Gluthitze, dürres Land', '671': 'trennen, sich trennen; Pael: versprengen', '675': 'Lagerplatz, Ruheort', '9fe': 'Abräumen, Wegschaffen', '460': 'Schmerz, Leid', '140c': 'Wunderzeichen, Wahrzeichen', '97f': 'Zug, Strecke; Wasserlauf', '84e': 'angenehm, süß', 'e85': 'Dornen, Gestrüpp', 'e86': 'Brachland, Ödland', 'b13': 'worfeln, zerstreuen', 'f41': 'Abtrünnigkeit, widerspenstige Rede', '100c': 'Verödung, Wüste', 'ffb': 'fett werden; Pael: fett machen', '13eb': 'Trieb, Spross', '9cc': 'dürsten', '140f': 'Wassergraben', '13e1': 'Balsamharz', '135d': 'schärfen', 'a03': 'Aufstieg', '91d': 'hohle Hand', '75c': 'Schreibtafel', '14ce': 'Zinn', '2e6': 'Germamja', '31c': 'Kappadokier', '1192': 'Nachbar, Anwohner', '370': 'Geburt, Kindheit, Herkunft'}
    neu = {l: FEST.get(l) or max(c.items(), key=lambda x: (x[1], len(x[0]) < 70, len(x[0])))[0] for l, c in G.items() if l not in alt}; neu.update({l: v for l, v in FEST.items() if l not in alt})
    neu = {l: v for l, v in neu.items() if l in used}; print(n, 'Teile geändert;', len(neu), 'neue Bedeutungen; ohne:', sorted(used - set(alt) - set(neu)))
    s = open(f'{D}/bedeutungen.txt', encoding='utf8').read().rstrip('\n; '); open(f'{D}/bedeutungen.txt', 'w', encoding='utf8').write(s + ('; ' if neu else '') + '; '.join(f'{l}={v}' for l, v in neu.items()) + '\n')
