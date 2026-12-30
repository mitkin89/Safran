#!/usr/bin/env python3
# Reiche und Grenzen je Zeit → map/gebiete.js. Aufruf in app/: python3 tools/gebiete/gebiete.py
# Eigene, vereinfachte Linien: Sie laufen so, dass die Orte auf der Seite liegen, die die Literatur ihnen zuweist (Orte und Lagen: map/places.js). Keine Karte ist abgezeichnet.
# Stand „David und Schlomo“: Zuordnung der Länder nach Tübinger Bibelatlas, Blatt B IV 5 (1985), und K. A. Kitchen, Reliability (2003), S. 101–102; 2 Sam 8; 1 Kön 4–5. Küste aus map/relief.jpg.
import json
from PIL import Image
B = dict(W0=24, N0=42, ppd=150, k=.84)
im = Image.open('map/relief.jpg').convert('RGB'); W, H = im.size
def meer(x, y): r, g, b = im.getpixel((x, y)); return b > r + 25 and b > g + 5
def kueste(la0, la1, n):  # Punkte der Küste von Nord nach Süd (oder umgekehrt), knapp auf dem Land
    out = []
    for i in range(n + 1):
        la = la0 + (la1 - la0) * i / n; y = int((B['N0'] - la) * B['ppd']); x = int((36.6 - B['W0']) * B['ppd'] * B['k'])
        xs = [x0 for x0 in range(int((33.9 - B['W0']) * B['ppd'] * B['k']), x) if all(meer(x0 - d, y) for d in range(1, 7)) and not any(meer(x0 + d, y) for d in range(0, 5))]
        if xs: out.append([round(B['W0'] + (xs[0] - 1) / (B['ppd'] * B['k']), 3), round(la, 3)])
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
G = [dict(id='david-schlomo', von=1003.5, bis=931, auch=['david'], wann=['um 1000–931 v.', 'c. 1000–931 BCE', 'בערך 1000–931 לפנה״ס'],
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
open('map/gebiete.js', 'w', encoding='utf8').write('// Reiche und Grenzen je Zeit, erzeugt von tools/gebiete/gebiete.py\nwindow.GEBIETE=' + json.dumps(G, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(L['kA']), len(L['kP']), len(L['kT']), 'Küstenpunkte', L['kA'][0], L['kA'][-1], L['kP'][-1], L['kT'])
