#!/usr/bin/env python3
# Reiche und Grenzen je Zeit → map/gebiete.js. Aufruf in app/: python3 tools/gebiete/gebiete.py
# Eigene, vereinfachte Linien: Sie laufen so, dass die Orte auf der Seite liegen, die die Literatur ihnen zuweist (Orte und Lagen: map/places.js). Keine Karte ist abgezeichnet.
# Stand „David und Schlomo“: Zuordnung der Länder nach Tübinger Bibelatlas, Blatt B IV 5 (1985), und K. A. Kitchen, Reliability (2003), S. 101–102; 2 Sam 8; 1 Kön 4–5. Küste aus map/hi.
import json
from PIL import Image
B = dict(W0=24, N0=42, ppd=150, k=.84)
# Küste aus dem feinen Relief (map/hi, Stufe 1: 1200 Punkte je Grad); fehlende Kacheln sind Meer
import os
HI = json.loads(open('map/hi/meta.js', encoding='utf8').read().split('window.BMAPHI =')[1].strip().rstrip(';')); F = HI['lv'][1]['f']; KA = {}
def land(x, y):
    k = (x // HI['ts'], y // HI['ts'])
    if k not in KA: p = f'map/hi/1/{k[0]}_{k[1]}.jpg'; KA[k] = Image.open(p).convert('RGB').load() if os.path.exists(p) else None
    if not KA[k]: return False
    try: r, g, b = KA[k][x % HI['ts'], y % HI['ts']]
    except IndexError: return False
    return not (b > r + 25 and b > g + 5)
def kueste(la0, la1, n):  # Punkte der Küste von Nord nach Süd (oder umgekehrt), etwa 200 m vor dem Strand, damit Hafenorte im Land liegen
    out = []; n *= 3
    for i in range(n + 1):
        la = la0 + (la1 - la0) * i / n; y = round(((B['N0'] - la) * B['ppd'] - HI['y0']) * F)
        x = next(x for x in range(0, HI['lv'][1]['w'] - 40) if all(land(x + d, y) for d in range(0, 24, 2))); out.append([round(B['W0'] + (HI['x0'] + (x - 2) / F) / (B['ppd'] * B['k']), 3), round(la, 3)])
    return out
def glatt(p, n=2):  # Chaikin, Enden bleiben
    for _ in range(n): p = [p[0]] + [q for a, b in zip(p, p[1:]) for q in ([a[0]*.75+b[0]*.25, a[1]*.75+b[1]*.25], [a[0]*.25+b[0]*.75, a[1]*.25+b[1]*.75])] + [p[-1]]
    return p
YAR, KAR, HAM, GAZ, TYR = 32.10, 32.82, 33.10, 31.42, 33.34
L = dict(kA=kueste(KAR, YAR, 14), kP=kueste(YAR, GAZ, 12), kT=kueste(HAM, TYR, 6))
yar, kar, ham, gaz, tyr = L['kA'][-1], L['kA'][0], L['kT'][0], L['kP'][-1], L['kT'][-1]
DS, AM, AE, S1, N1, NE, KS, DE, IE = [35.43, 31.0], [35.58, 31.46], [35.86, 31.45], [35.88, 31.8], [35.9, 32.12], [36.2, 32.87], [35.6, 32.71], [35.69, 33.22], [35.69, 33.42]
bes, IW = [34.45, 31.2], [35.52, 33.38]
R = dict(
 west=[yar, [34.92, 32.06], [34.97, 31.98], [34.87, 31.88], [34.885, 31.8], [34.9, 31.7], [34.74, 31.52], [34.58, 31.36], bes],
 suedP=[gaz, [34.36, 31.3], bes],
 sued=[bes, [34.7, 31.14], [34.98, 31.1], [35.12, 30.92], [35.25, 30.76], [35.36, 30.84], DS],
 tot=[DS, [35.45, 31.2], [35.5, 31.35], AM], arnon=[AM, [35.7, 31.43], AE], ost1=[AE, [35.89, 31.62], S1], amm=[S1, [35.875, 31.93], [35.895, 32.02], N1],
 ost2=[N1, [35.98, 32.26], [36.1, 32.42], [36.17, 32.62], NE], bas=[NE, [36.02, 32.95], [35.85, 32.88], [35.72, 32.74], KS],
 jor=[KS, [35.63, 32.86], [35.62, 33.05], DE], dan=[DE, IE], ij=[IE, IW], lit=[IW, [35.46, 33.27], [35.32, 33.27], [35.2, 33.19], ham], akko=[ham, [35.16, 33.04], [35.18, 32.94], [35.12, 32.85], kar],
 amR=[N1, [36.1, 32.17], [36.24, 32.02], [36.18, 31.8], [36.02, 31.73], S1], moR=[AE, [35.96, 31.3], [35.97, 31.08], [35.75, 30.96], DS],
 edR=[DS, [35.75, 30.94], [35.93, 30.65], [35.8, 30.3], [35.5, 29.9], [35.12, 29.56], [34.96, 29.53], [35.08, 29.95], [35.2, 30.4], [35.33, 30.78], DS],
 gesR=[NE, [36.3, 33.0], [36.15, 33.15], [35.95, 33.2], [35.82, 33.38], IE],
 zoR=[IE, [35.64, 33.6], [35.86, 33.88], [36.1, 34.2], [36.27, 34.5], [36.42, 34.78], [36.95, 34.84], [37.33, 34.55], [37.22, 34.15], [36.95, 33.88], [36.6, 34.0], [36.25, 33.9], [35.98, 33.65], [35.82, 33.38], IE],
 daR=[[35.82, 33.38], [35.98, 33.65], [36.25, 33.9], [36.6, 34.0], [36.95, 33.88], [36.98, 33.6], [36.8, 33.35], [36.45, 33.17], [36.15, 33.15], [35.95, 33.2], [35.82, 33.38]],
 haR=[[36.42, 34.78], [36.95, 34.84], [37.15, 35.1], [37.1, 35.5], [36.6, 35.6], [36.3, 35.35], [36.27, 35.0], [36.42, 34.78]], tyR=[tyr, [35.32, 33.3], [35.24, 33.2], ham])
for k, v in R.items(): L[k] = glatt(v)
def flaeche(*n):
    out = []
    for x in n: p = L[x[1:]][::-1] if x[0] == '-' else L[x]; out += p[1:] if out else p
    return [[round(a, 3), round(b, 3)] for a, b in out]
G = [dict(id='david-schlomo', name=['Reich Davids und Schlomos', 'Realm of David and Solomon', 'ממלכת דוד ושלמה'], lesen={'II Samuel': [8, 10], 'I Kings': [4, 5]}, von=1003.5, bis=931, auch=['david'], wann=['um 1000–931 v.', 'c. 1000–931 BCE', 'בערך 1000–931 לפנה״ס'],
  t=['David verbindet Jehuda und Israel, unterwirft die Nachbarn im Osten und setzt in Damaskus Statthalter ein. Unter Schlomo gehen Edom und Damaskus zum Teil wieder verloren (1 Kön 11,14–25). Dor, Megiddo, Bet-Schean und Geser waren kanaanäische Städte innerhalb des Landes.',
     'David joins Judah and Israel, subdues the neighbours in the east and puts governors in Damascus. Under Solomon, Edom and Damascus are partly lost again (1 Kgs 11:14–25). Dor, Megiddo, Beth-shean and Gezer were Canaanite cities inside the land.'],
  u=['Der Umfang ist umstritten: Andere Forscher, etwa Finkelstein und Sergi, halten das Reich für viel kleiner.', 'The extent is disputed: other scholars, such as Finkelstein and Sergi, think the kingdom was much smaller.'],
  q=['Tübinger Bibelatlas, Blatt B IV 5; Kitchen, S. 101–102. Linien von Safran, ungefähr.', 'Tübingen Bible Atlas, sheet B IV 5; Kitchen, pp. 101–102. Lines by Safran, approximate.'],
  g=[dict(a='k', n=['Israel und Jehuda', 'Israel and Judah', 'ישראל ויהודה'], m=[35.2, 32.25], p=flaeche('kA', 'west', 'sued', 'tot', 'arnon', 'ost1', 'amm', 'ost2', 'bas', 'jor', 'dan', 'ij', 'lit', 'akko')),
     dict(a='s', n=['Aram-Damaskus', 'Aram-Damascus', 'ארם דמשק'], m=[36.5, 33.68], p=flaeche('daR')), dict(a='s', n=['Edom', 'Edom', 'אדום'], m=[35.58, 30.5], p=flaeche('edR')),
     dict(a='t', n=['Ammon', 'Ammon', 'עמון'], m=[36.06, 31.85], p=flaeche('amm', 'amR')), dict(a='t', n=['Moab', 'Moab', 'מואב'], m=[35.74, 31.25], p=flaeche('arnon', 'moR', 'tot')),
     dict(a='t', n=['Aram-Zowa', 'Aram-Zobah', 'ארם צובה'], m=[36.7, 34.4], p=flaeche('zoR')), dict(a='t', n=['Geschur', 'Geshur', 'גשור'], m=[35.88, 33.05], p=flaeche('-bas', 'gesR', '-dan', '-jor')),
     dict(a='f', n=['Zor (Tyros)', 'Tyre', 'צור'], m=[35.22, 33.27], p=flaeche('kT', 'tyR')), dict(a='f', n=['Chamat', 'Hamath', 'חמת'], m=[36.72, 35.25], p=flaeche('haR')),
     dict(a='u', n=['Philister', 'Philistines', 'פלשתים'], m=[34.66, 31.62], p=flaeche('kP', 'suedP', '-west'))])]
# Stand „Stämme“: Grenzlinien und Ortslisten in Jos 13–19 (Lagen: map/places.js); Verlauf und offene Stellen nach T. B. Dozeman, Joshua 13–24 (Anchor Yale). Einschlüsse (Schimon, Dan im Norden) liegen über dem Nachbarn.
MU, T1, N0_, SEE = [35.55, 31.768], [35.07, 31.816], [35.075, 31.883], [35.575, 32.688]
kJ, kD, kM, kA2 = kueste(31.875, GAZ, 10), kueste(32.15, 31.875, 6), kueste(32.665, 32.2, 10), kueste(33.5, 32.665, 18)
kE = [kM[-1], kD[0]]
JS, JB, JM = [35.545, 31.9], [35.56, 32.53], [35.095, 32.648]  # Jordan bei Jericho, bei Bet-Schean; Karmel
ME, MI, MN, NW, GE, HU, RG, GM = [35.46, 31.905], [35.22, 32.625], [35.235, 32.81], [35.36, 33.25], [35.37, 32.715], [35.63, 33.17], [35.87, 31.822], [35.93, 32.14]
Z = dict(
 judN=[MU, [35.5, 31.812], [35.36, 31.812], [35.27, 31.772], [35.236, 31.765], [35.222, 31.772], [35.197, 31.787], [35.16, 31.785], [35.13, 31.803], [35.105, 31.819], T1],
 judD=[T1, [35.045, 31.798], [35.02, 31.77], [34.99, 31.76], [34.96, 31.762], [34.92, 31.775], [34.87, 31.788], [34.84, 31.793], [34.81, 31.818], [34.775, 31.828], [34.74, 31.862], kJ[0]],
 judW=[kJ[-1], [34.3, 31.36], [34.2, 31.31], [34.05, 31.225], [33.81, 31.14]], judS=[[33.81, 31.14], [33.83, 31.0], [34.0, 30.85], [34.22, 30.66], [34.42, 30.58], [34.75, 30.57], [34.95, 30.78], [35.13, 30.89], [35.32, 30.92], DS],
 meer=[DS, [35.45, 31.2], AM], su=[AM, [35.5, 31.6], MU], jor1=[MU, [35.54, 31.83], JS], jor2=[JS, [35.53, 32.05], [35.555, 32.2], [35.57, 32.35], JB], jor3=[JB, [35.57, 32.6], SEE],
 beO=[JS, ME], beN=[ME, [35.44, 31.882], [35.36, 31.9], [35.335, 31.97], [35.25, 31.985], [35.2, 31.975], [35.193, 31.91], [35.17, 31.885], [35.12, 31.873], N0_], beW=[N0_, [35.068, 31.85], T1],
 daN=[N0_, [35.03, 31.885], [34.98, 31.892], [34.95, 31.87], [34.943, 31.835], [34.9, 31.832], [34.89, 31.87], [34.9, 31.95], [34.925, 32.03], [34.92, 32.08], [34.86, 32.12], [34.8, 32.147], kD[0]],
 eO=[ME, [35.445, 31.95], [35.43, 32.05], [35.41, 32.17], [35.37, 32.195], [35.27, 32.187], [35.215, 32.128], [35.1, 32.15], [34.95, 32.142], [34.88, 32.17], kM[-1]],
 mI=[JB, [35.47, 32.53], [35.4, 32.51], [35.32, 32.52], [35.26, 32.56], MI], mS=[MI, [35.17, 32.635], JM], mA=[JM, [35.0, 32.65], kM[0]],
 sA=[JM, [35.1, 32.675], [35.14, 32.692], [35.15, 32.74], [35.17, 32.79], MN], sN=[MN, [35.3, 32.81], [35.37, 32.8], [35.365, 32.75], GE], sI=[GE, [35.35, 32.685], [35.3, 32.67], [35.25, 32.64], MI],
 iN=[GE, [35.42, 32.707], [35.48, 32.702], [35.53, 32.697], SEE], aN=[MN, [35.24, 32.86], [35.25, 32.92], [35.28, 33.0], [35.31, 33.06], [35.35, 33.12], NW], aO=[NW, [35.4, 33.35], [35.42, 33.5], kA2[0]],
 nN=[NW, [35.46, 33.275], [35.57, 33.28], [35.59, 33.19], HU], nO=[HU, [35.63, 33.05], [35.62, 32.9], [35.6, 32.8], SEE],
 ruS=[AM, [35.7, 31.43], [35.9, 31.44], [35.98, 31.47], [35.95, 31.6], [35.9, 31.75], RG], ruN=[MU, [35.6, 31.8], [35.66, 31.802], [35.75, 31.815], RG], gaO=[RG, [35.86, 31.88], [35.9, 31.93], [35.895, 32.02], GM],
 gaN=[GM, [35.8, 32.17], [35.7, 32.2], [35.64, 32.27], [35.62, 32.45], [35.625, 32.65], SEE], moO=[GM, [36.05, 32.3], [36.2, 32.5], [36.2, 32.78], [36.1, 33.0], [35.95, 33.15], [35.78, 33.22], HU],
 simR=[[34.63, 31.44], [34.89, 31.43], [35.0, 31.28], [35.0, 31.12], [34.95, 30.93], [34.76, 30.96], [34.55, 31.2], [34.63, 31.44]], danR=[[35.57, 33.28], [35.64, 33.32], [35.73, 33.27], [35.71, 33.2], HU, [35.59, 33.19], [35.57, 33.28]])
for k, v in Z.items(): L['z' + k] = glatt(v)
L.update(zkJ=kJ, zkD=kD, zkM=kM, zkA=kA2, zkE=kE)
def fl(t): return flaeche(*[('-z' + x[1:]) if x[0] == '-' else 'z' + x for x in t.split()])
def stamm(c, n, m, r, p, **k): return dict(a='z', c=c, n=n, m=m, r=r, p=fl(p), **k)
G.insert(0, dict(id='staemme', name=['Stammesgebiete', 'Tribal areas', 'נחלות השבטים'], lesen={'Joshua': [13, 14, 15, 16, 17, 18, 19]}, von=1215, bis=1045, auch=[], titel=['Stammesgebiete', 'Tribal areas'], wann=['Jos 13–19', 'Josh 13–19', 'יהושע יג–יט'],
  t=['So teilt das Buch Jehoschua das Land zu. Es ist der Anspruch, nicht der Besitz: Vieles ist noch nicht erobert (Jos 13,1–6; Ri 1). Schimon wohnt mitten in Jehuda (Jos 19,9). Menasche hat Land auf beiden Seiten des Jordans. Dan verliert sein Gebiet und zieht in den Norden (Jos 19,47; Ri 18). Levi bekommt kein Land, sondern Städte (Jos 21).',
     'This is how the book of Joshua allots the land. It is the claim, not the possession: much is not yet conquered (Josh 13:1–6; Judg 1). Simeon lives within Judah (Josh 19:9). Manasseh has land on both sides of the Jordan. Dan loses its area and moves north (Josh 19:47; Judg 18). Levi receives no land, but cities (Josh 21).'],
  u=['Die Linien sind ungefähr. Genau beschreibt der Text nur die Grenzen von Jehuda und Binjamin. Bei Jissachar, Dan und Schimon nennt er nur Orte. Einige Orte stehen bei zwei Stämmen, zum Beispiel Ekron und Kirjat-Jearim.', 'The lines are approximate. The text describes only the borders of Judah and Benjamin in detail. For Issachar, Dan and Simeon it only lists places. Some places are named for two tribes, for example Ekron and Kiriath-jearim.'],
  q=['Jos 13–19; Dozeman, Joshua 13–24. Lagen: OpenBible.info. Linien von Safran.', 'Josh 13–19; Dozeman, Joshua 13–24. Locations: OpenBible.info. Lines by Safran.'],
  g=[stamm(11, ['Schimon', 'Simeon', 'שמעון'], [34.8, 31.17], 'Joshua 19:1', 'simR', e=1), stamm(6, ['Dan (später)', 'Dan (later)', 'דן (אחר כך)'], [35.66, 33.25], 'Joshua 19:47', 'danR', e=1),
     stamm(1, ['Jehuda', 'Judah', 'יהודה'], [34.98, 31.56], 'Joshua 15:1', 'judN judD kJ judW judS meer su'), stamm(0, ['Binjamin', 'Benjamin', 'בנימין'], [35.32, 31.86], 'Joshua 18:11', '-judN jor1 beO beN beW'),
     stamm(6, ['Dan', 'Dan', 'דן'], [34.86, 31.95], 'Joshua 19:40', 'daN kD -judD -beW'), stamm(2, ['Efrajim', 'Ephraim', 'אפרים'], [35.17, 32.05], 'Joshua 16:5', '-beN eO kE -daN'),
     stamm(3, ['Menasche', 'Manasseh', 'מנשה'], [35.2, 32.36], 'Joshua 17:1', '-beO jor2 mI mS mA kM -eO'), stamm(5, ['Jissachar', 'Issachar', 'יששכר'], [35.43, 32.6], 'Joshua 19:17', '-mI jor3 -iN sI'),
     stamm(9, ['Sewulun', 'Zebulun', 'זבולן'], [35.27, 32.74], 'Joshua 19:10', 'sA sN sI mS'), stamm(10, ['Ascher', 'Asher', 'אשר'], [35.18, 33.0], 'Joshua 19:24', '-mA sA aN aO kA'),
     stamm(7, ['Naftali', 'Naphtali', 'נפתלי'], [35.46, 32.98], 'Joshua 19:32', 'iN -nO -nN -aN sN'), stamm(8, ['Ruwen', 'Reuben', 'ראובן'], [35.76, 31.62], 'Joshua 13:15', 'ruS -ruN -su'),
     stamm(4, ['Gad', 'Gad', 'גד'], [35.74, 32.02], 'Joshua 13:24', 'ruN gaO gaN -jor3 -jor2 -jor1'), stamm(3, ['Menasche (Ost)', 'Manasseh (east)', 'מנשה'], [35.9, 32.62], 'Joshua 13:29', '-gaN moO nO')]))
# Stände „Omri und Achaw“ und „nach Mescha“: Tübinger Bibelatlas, Blatt B IV 6 (Nord- und Südteil, 1992), verglichen mit O. Sergi, A Historical Archaeology of the Kingdom of Israel (2026), und der Mescha-Stele. Abweichung vom Atlas: Gat bleibt philistäisch (Grabung Tell es-Safi; 2 Kön 12,18).
TP, IJ, DA, YM, AW, HE = [34.9, 31.835], [35.565, 33.38], [35.69, 33.18], [35.6, 32.7], [35.93, 32.16], [35.855, 31.8]
HM, SE, GO, EL, EW = [35.75, 33.42], [36.07, 32.45], [34.45, 31.2], [35.005, 29.515], [34.83, 29.47]
kI, kPh, kPl = kueste(32.665, 32.1, 11) , kueste(33.6, 32.83, 16), kueste(32.1, GAZ, 13)
kK = [kPh[-1]] + kueste(32.815, 32.665, 3)
Y = dict(
 phI=[kPh[-1], [35.0, 32.79], [35.07, 32.79], [35.13, 32.83], [35.215, 32.855], [35.26, 32.92], [35.28, 33.02], [35.35, 33.13], [35.45, 33.19], [35.51, 33.26], [35.53, 33.34], IJ], phO=[IJ, [35.55, 33.5], [35.5, 33.62], kPh[0]],
 arN=[IJ, [35.61, 33.385], [35.635, 33.31], [35.7, 33.28], [35.72, 33.23], DA], arJ=[DA, [35.65, 33.09], [35.635, 32.95], [35.62, 32.87], [35.61, 32.76], YM], arS=[YM, [35.68, 32.695], [35.82, 32.725], [35.96, 32.71], [36.04, 32.62], [36.075, 32.53], SE],
 arO=[SE, [36.3, 32.45], [36.65, 32.8], [36.9, 33.2], [37.0, 33.6], [36.93, 33.9], [36.6, 34.0], [36.25, 33.92], [35.95, 33.68], HM], arH=[HM, [35.65, 33.42], IJ],
 osN=[SE, [36.02, 32.3], AW], osA=[AW, [35.9, 32.08], [35.866, 32.0], [35.852, 31.93], [35.85, 31.86], HE],
 am=[AW, [36.1, 32.17], [36.24, 32.02], [36.18, 31.8], [36.03, 31.7], [35.93, 31.72], HE],
 osM=[HE, [35.93, 31.71], [35.97, 31.62], [35.965, 31.56]], moA=[[35.965, 31.56], [35.88, 31.557], [35.8, 31.545], [35.76, 31.53], [35.7, 31.52], [35.67, 31.49], AM], moB=[HE, [35.81, 31.778], [35.765, 31.768], [35.72, 31.765], [35.68, 31.735], [35.63, 31.7], [35.52, 31.67]],
 mOA=[[35.965, 31.56], [36.02, 31.42], [36.0, 31.15], [35.85, 30.97], [35.62, 30.97], DS], mOB=[HE, [35.87, 31.735], [35.96, 31.66], [36.02, 31.52], [36.02, 31.3], [35.98, 31.1], [35.83, 30.96], [35.62, 30.97], DS],
 seN=[[35.52, 31.67], [35.535, 31.72], MU], seM=[AM, [35.49, 31.55], [35.52, 31.67]], seS=[DS, [35.45, 31.2], AM],
 ij=[TP, [34.945, 31.835], [34.99, 31.855], [35.03, 31.86], [35.08, 31.872], [35.14, 31.89], [35.2, 31.9], [35.235, 31.898], [35.275, 31.877], [35.31, 31.862], [35.37, 31.835], [35.45, 31.81], [35.52, 31.785], MU],
 phil=[kPl[0], [34.83, 32.095], [34.9, 32.09], [34.915, 32.04], [34.905, 31.97], [34.89, 31.91], [34.882, 31.87], TP],
 ju=[TP, [34.935, 31.815], [34.94, 31.78], [34.925, 31.75], [34.915, 31.72], [34.895, 31.68], [34.855, 31.645], [34.81, 31.61], [34.77, 31.54], [34.7, 31.46], [34.6, 31.4], [34.52, 31.31], GO], gaz=[kPl[-1], [34.36, 31.3], GO],
 neg=[GO, [34.4, 31.05], [34.28, 30.85], [34.25, 30.65], [34.32, 30.45], [34.5, 30.15], [34.68, 29.8], EW], golf=[EW, [34.92, 29.51], [34.97, 29.535], EL],
 ara=[EL, [35.045, 29.62], [35.09, 29.95], [35.16, 30.3], [35.24, 30.58], [35.3, 30.78], [35.36, 30.9], DS], edO=[DS, [35.62, 30.97], [35.85, 30.9], [35.93, 30.6], [35.8, 30.2], [35.5, 29.85], [35.2, 29.6], EL])
for k, v in Y.items(): L['y' + k] = glatt(v)
L['ygolf'] = Y['golf']; L.update(ykI=kI, ykK=kK, ykPh=kPh, ykPl=kPl)
def fy(t): return flaeche(*[('-y' + x[1:]) if x[0] == '-' else 'y' + x for x in t.split()])
def zwei(m):  # m: nach Meschas Abfall
    return [dict(a='k', c=1, n=['Israel', 'Israel', 'ישראל'], m=[35.22, 32.33], p=fy('kK kI phil ij -seN ' + ('-moB' if m else '-seM -moA -osM') + ' -osA -osN -arS -arJ -arN -phI')),
     dict(a='k', c=2, n=['Jehuda', 'Judah', 'יהודה'], m=[34.98, 31.45], p=fy('ju neg golf ara seS seM seN -ij')),
     dict(a='s', c=2, n=['Edom', 'Edom', 'אדום'], m=[35.58, 30.45], p=fy('ara edO')),
     dict(a='n' if m else 't', n=['Moab', 'Moab', 'מואב'], m=[35.78, 31.62] if m else [35.78, 31.25], p=fy('moB -seM -seS -mOB') if m else fy('moA -seS -mOA')),
     dict(a='n', n=['Ammon', 'Ammon', 'עמון'], m=[36.06, 31.9], p=fy('osA -am')), dict(a='n', n=['Aram-Damaskus', 'Aram-Damascus', 'ארם דמשק'], m=[36.3, 33.35], p=fy('arN arJ arS arO arH')),
     dict(a='n', n=['Philister', 'Philistines', 'פלשתים'], m=[34.68, 31.68], p=fy('kPl gaz -ju -phil')), dict(a='f', n=['Zor und Zidon', 'Tyre and Sidon', 'צור וצידון'], m=[35.27, 33.27], p=fy('kPh phI phO'))]
QL = ['Tübinger Bibelatlas, Blatt B IV 6; Sergi 2026; Mescha-Stele. Linien von Safran, ungefähr.', 'Tübingen Bible Atlas, sheet B IV 6; Sergi 2026; Mesha stele. Lines by Safran, approximate.']
UL = ['Unsicher ist vor allem der Norden: Dan und Ijon zählt der Atlas zu Israel, Sergi hält Dan erst später sicher für israelitisch. Gat steht hier bei den Philistern, weil die Grabungen dort bis zur Zerstörung durch Hasael eine große Philisterstadt zeigen (2 Kön 12,18).', 'The north is the most uncertain part: the atlas counts Dan and Ijon as Israelite, Sergi considers Dan securely Israelite only later. Gath is placed with the Philistines because the excavations show a large Philistine city there until Hazael destroyed it (2 Kgs 12:18).']
G += [dict(id='omri', name=['Israel und Jehuda unter Achaw', 'Israel and Judah under Ahab', 'ישראל ויהודה בימי אחאב'], lesen={'I Kings': [16, 17, 18, 19, 20, 21, 22]}, von=885.5, bis=852, auch=[], wann=['um 885–852 v.', 'c. 885–852 BCE', 'בערך 885–852 לפנה״ס'],
  t=['Omri und Achaw machen Israel zur stärksten Macht im Land. Moab zahlt Tribut (2 Kön 3,4), mit Zor und Zidon ist Israel verschwägert (1 Kön 16,31). Jehuda ist mit Israel verbündet. In Edom sitzt ein Statthalter, so erreicht Jehoschafat das Schilfmeer bei Ezjon-Gewer (1 Kön 22,48–49). Um Ramot-Gilead kämpfen Israel und Aram (1 Kön 22).', 'Omri and Ahab make Israel the strongest power in the land. Moab pays tribute (2 Kgs 3:4), and Israel is tied by marriage to Tyre and Sidon (1 Kgs 16:31). Judah is allied with Israel. Edom has a governor, so Jehoshaphat reaches the Sea of Reeds at Ezion-geber (1 Kgs 22:48–49). Israel and Aram fight over Ramoth-gilead (1 Kgs 22).'], u=UL, q=QL, g=zwei(False)),
 dict(id='mescha', name=['Israel und Jehuda nach Meschas Abfall', 'Israel and Judah after Mesha’s revolt', 'ישראל ויהודה אחרי מרד מישע'], lesen={'II Kings': [1, 3, 8]}, von=852, bis=841, auch=[], wann=['um 850–841 v.', 'c. 850–841 BCE', 'בערך 850–841 לפנה״ס'],
  t=['Nach Achaws Tod fällt Moab ab (2 Kön 3,5). Auf seiner Stele rühmt sich Mescha, Atarot, Nebo und Jahaz erobert zu haben. Israel behält nur den Norden bis in die Gegend von Cheschbon. Bald danach löst sich auch Edom von Jehuda (2 Kön 8,20–22). Ab 841 verliert Israel das Land östlich des Jordans an Hasael (2 Kön 10,32–33).', 'After Ahab’s death Moab breaks away (2 Kgs 3:5). On his stele Mesha boasts of taking Ataroth, Nebo and Jahaz. Israel keeps only the north, as far as the area of Heshbon. Soon Edom also breaks away from Judah (2 Kgs 8:20–22). From 841 on, Israel loses the land east of the Jordan to Hazael (2 Kgs 10:32–33).'], u=UL, q=QL, g=zwei(True))]
# Stände Jerowam II. bis Perserzeit: Tübinger Bibelatlas, Blatt B IV 15 (1991) und B IV 16; für 701 v. Sanheribs Prisma und neuere Literatur (Bet-Schemesch: Levant 2026; Kletter 1999), für Jehud Lipschits, Edelman 2018, Finkelstein.
# Abweichung vom Atlas: Geser bleibt bei Israel bzw. Samerina.
AQ, JI, RN, JO, JJ, AR, GB = [34.92, 32.1], [35.0, 31.86], [35.06, 32.47], [35.555, 32.36], [35.545, 31.93], [35.3, 30.78], [34.66, 31.2]
KW, KL, EG = [35.06, 31.83], [34.97, 31.62], [35.46, 31.42]
kN, kPn, kGz = kueste(33.09, 32.83, 6), kueste(33.6, 33.09, 11), kueste(31.6, GAZ, 4)
kJo, kAs = kueste(32.1, 32.0, 2), kueste(32.0, 31.6, 7)
X = dict(
 phi1=[kPl[0], [34.84, 32.1], AQ], phi2=[AQ, [34.915, 32.04], [34.905, 31.97], [34.89, 31.91], [34.882, 31.87], TP], ijW=[TP, [34.945, 31.838], JI],
 ijO=[JI, [35.04, 31.862], [35.08, 31.872], [35.14, 31.89], [35.2, 31.9], [35.235, 31.898], [35.275, 31.877], [35.31, 31.862], [35.37, 31.835], [35.45, 31.81], [35.52, 31.785], MU],
 phS=[kPn[-1], [35.2, 33.1], [35.28, 33.14], [35.32, 33.24], [35.4, 33.29], [35.5, 33.31], [35.53, 33.35], IJ], jB=[HE, [35.8, 31.83], [35.74, 31.825], [35.66, 31.8], [35.6, 31.77], MU],
 juG=[TP, [34.885, 31.81], [34.875, 31.765], [34.825, 31.745], [34.79, 31.7], [34.785, 31.62], [34.765, 31.54], [34.7, 31.46], [34.6, 31.4], [34.52, 31.31], GO],
 sW=[AQ, [34.97, 32.2], [35.0, 32.32], [35.03, 32.42], RN], rN=[RN, [35.15, 32.495], [35.27, 32.49], [35.4, 32.45], [35.48, 32.4], JO], dM=[RN, [35.07, 32.56], [35.1, 32.64], [35.07, 32.72], [35.06, 32.79], kN[-1]],
 jM=[JO, [35.57, 32.45], [35.56, 32.55], [35.59, 32.64], YM], jS1=[JO, [35.555, 32.2], [35.54, 32.05], JJ], jS2=[JJ, [35.54, 31.86], MU],
 negA=[GO, [34.4, 31.05], [34.28, 30.85], [34.25, 30.65], [34.35, 30.5], [34.55, 30.45], [34.85, 30.55], [35.1, 30.65], AR], araN=[AR, [35.36, 30.9], DS], araS=[EL, [35.045, 29.62], [35.09, 29.95], [35.16, 30.3], [35.24, 30.58], AR],
 jw=[JI, [35.04, 31.8], [35.045, 31.74], [35.03, 31.68], [35.03, 31.6], [35.0, 31.53], [34.94, 31.46], [34.88, 31.4], [34.76, 31.32], GB], negB=[GB, [34.8, 31.1], [35.0, 31.05], [35.2, 31.02], [35.33, 30.97], DS], gG=[GO, [34.55, 31.17], GB],
 jN=[KW, [35.12, 31.88], [35.2, 31.94], [35.26, 31.96], [35.33, 31.95], [35.42, 31.935], JJ], seW=[MU, [35.5, 31.6], EG], jeS=[EG, [35.36, 31.42], [35.25, 31.5], [35.15, 31.55], [35.1, 31.555], [35.04, 31.56], [34.98, 31.575], KL], seE=[AM, [35.52, 31.44], EG],
 jeW=[KL, [34.965, 31.68], [34.975, 31.73], [35.0, 31.77], KW], kw=[KW, [34.98, 31.845], TP], jo=[kJo[-1], [34.85, 32.02], [34.9, 32.06], AQ], aI=[kAs[-1], [34.65, 31.6], [34.8, 31.61], [34.9, 31.63], KL])
for k, v in X.items(): L['y' + k] = glatt(v)
L.update(ykN=kN, ykPn=kPn, ykGz=kGz, ykJo=kJo, ykAs=kAs)
def r(a, de, en, he, m, p, **k): return dict(a=a, n=[de, en, he], m=m, p=fy(p), **k)
ISR, JUD = ('Israel', 'Israel', 'ישראל'), ('Jehuda', 'Judah', 'יהודה')
NACH = [r('t', 'Ammon', 'Ammon', 'עמון', [36.06, 31.9], 'osA -am'), r('t', 'Moab', 'Moab', 'מואב', [35.78, 31.45], 'jB -seN -seM -seS -mOB'), r('t', 'Edom', 'Edom', 'אדום', [35.58, 30.45], 'araS araN edO'), r('t', 'Zor und Zidon', 'Tyre and Sidon', 'צור וצידון', [35.27, 33.27], 'kPn phS phO')]
PROV = [r('p', 'Megiddo', 'Megiddo', 'מגידו', [35.32, 32.78], 'kN -dM rN jM -arJ -arN -phS'), r('p', 'Dor', 'Dor', 'דור', [34.95, 32.45], 'kK kI phi1 sW dM'), r('p', 'Gilad', 'Gilead', 'גלעד', [35.8, 32.35], 'jM arS osN osA jB -jS2 -jS1'), r('p', 'Damaskus und Karnajim', 'Damascus and Karnaim', 'דמשק וקרנים', [36.3, 33.35], 'arN arJ arS arO arH')]
JUDA = r('k', *JUD, [34.98, 31.45], 'juG negA araN seS seM seN -ijO -ijW', c=2); PHI = r('t', 'Philister', 'Philistines', 'פלשתים', [34.68, 31.68], 'kPl gaz -juG -phi2 -phi1')
UP = ['Sicher bezeugt ist die Provinz Megiddo. Ob Dor und Gilad eigene Provinzen waren, ist umstritten: Der Atlas zeichnet sie ein, andere rechnen Dor zu Megiddo. Geser zählt der Atlas zu Jehuda, hier steht es bei Israel.', 'The province of Megiddo is securely attested. Whether Dor and Gilead were provinces of their own is disputed: the atlas shows them, others count Dor with Megiddo. The atlas assigns Gezer to Judah; here it is placed with Israel.']
QP = ['Tübinger Bibelatlas, Blatt B IV 15 (1991); Na’aman 1995; Radner. Linien von Safran, ungefähr.', 'Tübingen Bible Atlas, sheet B IV 15 (1991); Na’aman 1995; Radner. Lines by Safran, approximate.']
RUMPF = 'sW rN jS1 jS2 -ijO -ijW -phi2'
G += [dict(id='jerowam', name=['Israel und Jehuda unter Jerowam II.', 'Israel and Judah under Jeroboam II', 'ישראל ויהודה בימי ירבעם השני'], lesen={'II Kings': [14], 'II Chronicles': [26], 'Amos': [1, 2, 6, 7], 'Hosea': [1]}, von=794, bis=733, auch=[], wann=['um 790–733 v.', 'c. 790–733 BCE', 'בערך 790–733 לפנה״ס'],
  t=['Israel ist so groß wie nie seit Schlomo. Jerowam stellt die Grenze von Lewo-Chamat bis zum Meer der Arawa wieder her (2 Kön 14,25). Usija baut Elat wieder auf und bricht die Mauern von Gat, Jawne und Aschdod (2 Kön 14,22; 2 Chr 26,6). In diese gute Zeit sprechen Amos und Hoschea ihre Warnungen.', 'Israel is larger than at any time since Solomon. Jeroboam restores the border from Lebo-hamath to the Sea of the Arabah (2 Kgs 14:25). Uzziah rebuilds Elath and breaks down the walls of Gath, Jabneh and Ashdod (2 Kgs 14:22; 2 Chr 26:6). Into these good years Amos and Hosea speak their warnings.'],
  u=['Gezeichnet ist die Grenze kurz vor dem Einfall der Assyrer, wie der Atlas sie ansetzt. Wie weit Jerowams Macht nach Damaskus und Chamat reichte (2 Kön 14,28), ist umstritten. Geser zählt der Atlas zu Jehuda, hier steht es bei Israel.', 'The line shows the border shortly before the Assyrian invasion, as the atlas places it. How far Jeroboam’s power reached towards Damascus and Hamath (2 Kgs 14:28) is disputed. The atlas assigns Gezer to Judah; here it is placed with Israel.'],
  q=['Tübinger Bibelatlas, Blatt B IV 15 (1991); Sergi 2026. Linien von Safran, ungefähr.', 'Tübingen Bible Atlas, sheet B IV 15 (1991); Sergi 2026. Lines by Safran, approximate.'],
  g=[r('k', *ISR, [35.22, 32.33], 'kN kK kI phi1 phi2 ijW ijO -jB -osA -osN -arS -arJ -arN -phS', c=1), r('k', *JUD, [34.98, 31.45], 'juG neg golf ara seS seM seN -ijO -ijW', c=2), PHI | dict(a='n'), NACH[0] | dict(a='n'), NACH[1] | dict(a='n'), r('n', 'Edom', 'Edom', 'אדום', [35.58, 30.45], 'ara edO'), NACH[3] | dict(a='n'), r('n', 'Aram-Damaskus', 'Aram-Damascus', 'ארם דמשק', [36.3, 33.35], 'arN arJ arS arO arH')]),
 dict(id='nach732', name=['Israel nach 732 v.', 'Israel after 732 BCE', 'ישראל אחרי 732 לפנה״ס'], lesen={'II Kings': [15, 16], 'Isaiah': [7, 8, 9]}, von=733, bis=722, auch=[], wann=['732–722 v.', '732–722 BCE', '732–722 לפנה״ס'],
  t=['Tiglat-Pileser nimmt Israel den Norden, die Küste und das Land östlich des Jordans und führt viele Bewohner weg (2 Kön 15,29). König Hoschea bleibt nur das Bergland um Schomron. Auch Jehuda und alle Nachbarn zahlen jetzt an Assyrien. Elat geht an Edom verloren (2 Kön 16,6).', 'Tiglath-pileser takes the north, the coast and the land east of the Jordan from Israel and deports many of its people (2 Kgs 15:29). King Hoshea is left with only the hill country around Samaria. Judah and all the neighbours now pay Assyria too. Elath is lost to Edom (2 Kgs 16:6).'], u=UP, q=QP,
  g=[r('k', *ISR, [35.23, 32.22], RUMPF, c=1), JUDA] + PROV + [PHI] + NACH),
 dict(id='nach722', name=['Das Land nach dem Fall Schomrons', 'The land after the fall of Samaria', 'הארץ אחרי נפילת שומרון'], lesen={'II Kings': [17], 'Isaiah': [20]}, von=722, bis=701, auch=[], wann=['722–701 v.', '722–701 BCE', '722–701 לפנה״ס'],
  t=['Schomron fällt, das Nordreich ist zu Ende. Aus dem Rest Israels wird die Provinz Samerina. Assyrien führt Bewohner weg und siedelt andere an (2 Kön 17,6.24). Jehuda bleibt als eigener Staat übrig, zahlt aber Tribut. 711 v. wird auch Aschdod assyrisch (Jes 20,1).', 'Samaria falls, the northern kingdom is at an end. What was left of Israel becomes the province of Samerina. Assyria deports inhabitants and settles others (2 Kgs 17:6, 24). Judah remains as a state of its own, but pays tribute. In 711 BCE Ashdod becomes Assyrian too (Isa 20:1).'], u=UP, q=QP,
  g=[JUDA, r('p', 'Samerina (Schomron)', 'Samerina (Samaria)', 'שומרון', [35.23, 32.22], RUMPF)] + PROV + [PHI] + NACH),
 dict(id='nach701', name=['Jehuda nach Sanherib', 'Judah after Sennacherib', 'יהודה אחרי סנחריב'], lesen={'II Kings': [18, 19, 20, 21], 'Isaiah': [36, 37], 'II Chronicles': [32, 33], 'Micah': [1]}, von=701, bis=640, auch=[], wann=['701 bis um 640 v.', '701 to c. 640 BCE', '701 עד בערך 640 לפנה״ס'],
  t=['Sanherib schreibt, er habe 46 befestigte Städte Jehudas erobert und das Land an die Könige von Aschdod, Ekron und Asa gegeben. Jerusalem nimmt er nicht ein. Jehuda verliert vor allem das Hügelland mit Lachisch, seinen besten Boden.', 'Sennacherib writes that he took 46 fortified towns of Judah and gave the land to the kings of Ashdod, Ekron and Gaza. He does not take Jerusalem. Judah loses above all the foothills with Lachish, its best land.'],
  u=['Wie viel Land verloren ging und wann Jehuda es zurückbekam, ist umstritten. Lachisch wurde im 7. Jh. v. wieder befestigt und gehörte am Ende wieder zu Jehuda (Jer 34,7). Die Grenze im Süden ist nur vermutet.', 'How much land was lost, and when Judah regained it, is disputed. Lachish was fortified again in the 7th c. BCE and belonged to Judah again in the end (Jer 34:7). The southern border is only a guess.'],
  q=['Sanheribs Prisma; R. Kletter 1999; neuere Grabungen in Lachisch und Bet-Schemesch. Provinzen: Tübinger Bibelatlas, Blatt B IV 15. Linien von Safran, ungefähr.', 'Sennacherib’s prism; R. Kletter 1999; recent excavations at Lachish and Beth-shemesh. Provinces: Tübingen Bible Atlas, sheet B IV 15. Lines by Safran, approximate.'],
  g=[r('k', *JUD, [35.13, 31.48], 'jw negB seS seM seN -ijO', c=2), r('p', 'Samerina (Schomron)', 'Samerina (Samaria)', 'שומרון', [35.23, 32.22], RUMPF)] + PROV + [r('t', 'Aschdod, Ekron, Asa', 'Ashdod, Ekron, Gaza', 'אשדוד, עקרון, עזה', [34.72, 31.62], 'kPl gaz gG -jw -ijW -phi2 -phi1')] + NACH),
 dict(id='jehud', name=['Jehud unter den Persern', 'Yehud under the Persians', 'יהוד בימי פרס'], lesen={'Nehemiah': [1, 2, 3, 4, 5, 6, 11, 13], 'Ezra': [1, 2, 3, 4, 5, 6, 7, 8], 'Haggai': [1, 2], 'Zechariah': [1]}, von=539, bis=332, auch=[], wann=['539–332 v.', '539–332 BCE', '539–332 לפנה״ס'],
  t=['Jehud ist eine kleine Provinz im Perserreich, etwa von Bet-El bis Bet-Zur und von Keila bis Jericho und En-Gedi. Hebron und der Süden gehören nicht mehr dazu, dort leben Edomiter und Araber. Rundherum sitzen Nechemjas Gegner: Sanballat in Schomron, Towija in Ammon, der Araber Geschem und die Leute von Aschdod (Neh 2,19; 4,1).', 'Yehud is a small province in the Persian empire, roughly from Bethel to Beth-zur and from Keilah to Jericho and En-gedi. Hebron and the south no longer belong to it; Edomites and Arabs live there. All around sit Nehemiah’s opponents: Sanballat in Samaria, Tobiah in Ammon, Geshem the Arab and the people of Ashdod (Neh 2:19; 4:7).'],
  u=['Die Grenzen sind nicht überliefert, man erschließt sie aus Ortslisten, Siegeln und Münzen. Ob Lod und Ono dazugehörten, ist unsicher. Finkelstein hält Jehud für kleiner. Gezeigt sind nur die direkten Nachbarn.', 'The borders are not recorded; they are inferred from lists of places, seals and coins. Whether Lod and Ono belonged to it is uncertain. Finkelstein thinks Yehud was smaller. Only the immediate neighbours are shown.'],
  q=['Tübinger Bibelatlas, Blatt B IV 16; E. Stern; O. Lipschits; D. Edelman 2018. Linien von Safran, ungefähr.', 'Tübingen Bible Atlas, sheet B IV 16; E. Stern; O. Lipschits; D. Edelman 2018. Lines by Safran, approximate.'],
  g=[r('k', 'Jehud', 'Yehud', 'יהוד', [35.24, 31.7], 'jN jS2 seW jeS jeW', c=2), r('q', 'Schomron', 'Samaria', 'שומרון', [35.23, 32.22], 'sW rN jS1 -jN kw -phi2'), r('q', 'Aschdod', 'Ashdod', 'אשדוד', [34.76, 31.78], 'kAs aI jeW kw -phi2 -jo'), r('q', 'Edomiter und Araber', 'Edomites and Arabs', 'אדומים וערבים', [34.88, 31.38], 'kGz gaz gG negB seS seE jeS -aI'), r('q', 'Dor und Jafo (Zidon)', 'Dor and Joppa (Sidon)', 'דור ויפו (צידון)', [34.95, 32.45], 'kK kI kJo jo sW dM'), r('q', 'Ammon', 'Ammon', 'עמון', [36.06, 31.9], 'osA -am')])]
open('map/gebiete.js', 'w', encoding='utf8').write('// Reiche und Grenzen je Zeit, erzeugt von tools/gebiete/gebiete.py\nwindow.GEBIETE=' + json.dumps(G, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(L['kA']), len(L['kP']), len(L['kT']), 'Küstenpunkte', L['kA'][0], L['kA'][-1], L['kP'][-1], L['kT'])
