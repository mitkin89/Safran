# UBS Bible Routes (CC BY-SA 4.0, © United Bible Societies 2023, Leen Ritmeyer) -> map/routes.js
# Aufruf: build_routes.py <ubs-bible-routes/GeoJsonRoutes> <out.js>
# 004 (Negev -> Ägypten) ist in der Quelle derselbe Weg wie 005 und entfällt.
# Die Bibelstellen (ref) und deutschen Titel sind unsere Zuordnung nach dem Dateinamen (grob: Anfang der Erzählung).
import json, glob, os, re, sys
src, out = sys.argv[1], sys.argv[2]
T = """001|Abrams Reise nach Haran|Genesis 11:31
002|Awrams Reise nach Damaskus|Genesis 15:2
003|Awrams Reise nach Sichem|Genesis 12:6
005|Awrams Reise vom Negev nach Ägypten|Genesis 12:10|Abram's Journey from the Negev to Egypt
007|Einfall der Könige aus Mesopotamien|Genesis 14:1
008|Schlacht im Tal Siddim|Genesis 14:8
009|Plünderung Sodoms|Genesis 14:11
012|Awrams Weg nach Salem|Genesis 14:17
013|Awram trifft Melchisedek|Genesis 14:18
015|Hagar|Genesis 16:6
016|Engel nach Sodom|Genesis 18:16
017|Lot nach Zoar|Genesis 19:23
018|Von Hebron nach Gerar|Genesis 20:1
019|Von Gerar nach Morija|Genesis 22:3
020|Das Land Morija|Genesis 22:2
021|Von Morija nach Beerscheba|Genesis 22:19
023|Von Beerscheba nach Haran (Brautwerbung)|Genesis 24:10
024|Von Beerscheba zu Jizchak|Genesis 24:62
025|Jizchak nach Gerar|Genesis 26:1
026|Jizchak nach Beerscheba|Genesis 26:23
027|Jaakow nach Bet-El|Genesis 28:10
028|Von Haran nach Gilead|Genesis 31:21
029|Von Mizpa nach Bet-El|Genesis 35:1
031|Josef nach Dotan|Genesis 37:14
033|Jehuda nach Timna|Genesis 38:12
034|Josefs Brüder nach Ägypten|Genesis 42:3
035|Jaakow nach Goschen|Genesis 46:28
036|Jaakow zum Pharao|Genesis 47:1
037|Jaakows Begräbnis|Genesis 50:7
039|Mosche nach Midian|Exodus 2:15
040|Mosche zum Horeb|Exodus 3:1
041|Aharon zum Horeb|Exodus 4:27
042|Von Ramses zum Sinai|Exodus 13:17|From Rameses to Sinai
043|Vom Sinai nach Kadesch|Numbers 33:16|From Sinai to Kadesh
044|Die Kundschafter|Numbers 13:17
046|38 Jahre Wanderung|Deuteronomy 2:1
047|Ostjordanland|Numbers 21:10
048|Schlacht gegen Sihon und Og|Numbers 21:21
049|Bilams Reise|Numbers 22:21
050|Bilams Sprüche|Numbers 23:1
053|Kundschafter nach Jericho|Joshua 2:1
054|Durchzug durch den Jordan|Joshua 3:1
055|Einnahme Jerichos|Joshua 6:1
056|Eroberung von Ai|Joshua 8:1
057|Segen und Fluch (Ebal und Garizim)|Joshua 8:30
059|List der Gibeoniter|Joshua 9:3
060|Israeliten zu den Gibeonitern|Joshua 9:17
061|Schlacht bei Gibeon|Joshua 10:6
062|Südfeldzug|Joshua 10:29
063|König von Hazor|Joshua 11:1
064|Nordfeldzug|Joshua 11:7
066|Jehudas Eroberung|Judges 1:1
067|Ehuds Kampf|Judges 3:12
068|Dewora|Judges 4:6
069|Gideon|Judges 6:33
070|Awimelech|Judges 9:1
071|Jiftach|Judges 11:1
072|Schimschon|Judges 14:1
073|Wanderung des Stammes Dan|Judges 18:1
074|Die Binjaminiter|Judges 20:1
075|Rut|Ruth 1:1
076|Hanna|I Samuel 1:1
077|Schlacht bei Afek|I Samuel 4:1
078|Reisen der Lade|I Samuel 5:1
079|Schlacht bei Mizpa|I Samuel 7:5
080|Schmuels Rundreise|I Samuel 7:16
081|Schauls Eselinnen|I Samuel 9:3
082|Schlacht bei Jabesch|I Samuel 11:1
083|Die Philister lagern bei Michmas|I Samuel 13:5|The Philistines camp at Michmash
084|Jonatans Überfall bei Michmas|I Samuel 14:1|Jonathan’s raid at Michmash
085|David und Goliat|I Samuel 17:1
086|David flieht vor Schaul|I Samuel 19:18|David flees from Saul
087|David in der Wüste Jehuda|I Samuel 23:13|David in the wilderness of Judah
088|David in Gat und Ziklag|I Samuel 27:1|David in Gath and Ziklag
089|Schauls letzte Schlacht am Gilboa|I Samuel 28:1|Saul’s last battle on Gilboa
090|David wird König in Hebron|II Samuel 2:1|David becomes king in Hebron
091|Jerusalem und die Schlacht bei Refaim|II Samuel 5:6|Jerusalem and the battle at Rephaim
092|Die Lade nach Jerusalem, Krieg gegen Moab|II Samuel 6:1|The Ark to Jerusalem, war against Moab
093|Davids Zug nach Norden|II Samuel 8:3|David marches north
094|Krieg gegen Ammon und Aram|II Samuel 10:6|War against Ammon and Aram
095|Awschaloms Flucht und Aufstand|II Samuel 13:37|Absalom’s flight and revolt
096|Davids Flucht, Schewas Aufstand|II Samuel 15:14|David’s flight, Sheba’s revolt
097|Joaws Volkszählung|II Samuel 24:1|Joab’s census
099|Schlomos Jerusalem|I Kings 6:1
100|Zedern für den Tempel|I Kings 5:15|Cedars for the Temple
101|Chiram kommt aus Zor|I Kings 7:13|Hiram comes from Tyre
102|Schlomos Reich|I Kings 4:7
103|Ofir|I Kings 9:26
104|Königin von Saba|I Kings 10:1
105|Schlomos Gegner|I Kings 11:14
106|Jerowam wird gesalbt|I Kings 11:29
107a|Rechawam nach Sichem|I Kings 12:1
107b|Jerowams Heiligtümer in Dan und Bet-El|I Kings 12:29|Jeroboam’s shrines at Dan and Bethel
108|Jerowams Frau|I Kings 14:1
110|Schischak|I Kings 14:25
111|Baschas Einfall|I Kings 15:16
112|Serach der Kuschiter|II Chronicles 14:8
114|Elijahus Wirken|I Kings 17:1
115|Elijahu auf dem Karmel|I Kings 18:19
116|Elijahu zum Sinai|I Kings 19:3
117|Elijahu und Elischa|I Kings 19:19
118|Belagerung Schomrons|I Kings 20:1
119|Nawots Weinberg|I Kings 21:1
120|Achaws Krieg um Ramot Gilad|I Kings 22:1|Ahab’s war for Ramoth-gilead
121|Elijahu und Achasjas Boten|II Kings 1:1|Elijah and Ahaziah’s messengers
122|Elischas Wirken|II Kings 2:1
123|Moab, Ammon und Seïr gegen Jehoschafat|II Chronicles 20:1
124|Meschas Eroberungen|II Kings 3:5
125|Feldzug gegen Moab|II Kings 3:21
126|Elischa und die Frau aus Schunem|II Kings 4:8|Elisha and the woman of Shunem
127|Naaman|II Kings 5:1
128|Aram sucht Elischa in Dotan|II Kings 6:8|Aram seeks Elisha at Dothan
129|Ben-Hadad|II Kings 6:24
130|Elischa und Hasael|II Kings 8:7
131|Kriege mit Edom und Aram|II Kings 8:20
132|Jehu|II Kings 9:1
133|Krieg mit Hasael|II Kings 10:32
134|Joasch besucht Elischa|II Kings 13:14
135|Amazja|II Kings 14:7
136|Usija|II Chronicles 26:6
137|Jerowam II.|II Kings 14:25
138|Tiglat-Pileser|II Kings 15:29
139|Rezin und Pekach|II Kings 16:5
140|Fall Schomrons|II Kings 17:5
141|Deportation nach Assyrien|II Kings 17:6
142|Sargons Feldzug gegen Aschdod|Isaiah 20:1|Sargon’s campaign against Ashdod
143|Chiskijahu gegen die Philister|II Kings 18:8|Hezekiah against the Philistines
144|Sanheribs Zug gegen Jehuda|II Kings 18:13|Sennacherib marches on Judah
145|Sanheribs Niederlage|II Kings 19:35
146|Von Babylon nach Jerusalem|II Kings 20:12
147|Joschijahus Reform|II Kings 23:15|Josiah’s reform
148|Necho|II Kings 23:29
149|Jojakim|II Kings 24:1
150|Nebukadnezar|II Kings 25:1
151|Babylonisches Exil|II Kings 25:11
151g|Gedalja|II Kings 25:22
155|Jona|Jonah 1:1"""
tab = {}
for line in T.split('\n'):
    k, de, ref, *eng = line.split('|'); tab[k] = (de, ref, eng[0] if eng else '')  # 4. Feld: eigener englischer Titel
def simp(pts, tol):  # Douglas-Peucker
    if len(pts) < 3: return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop(); ax, ay = pts[a]; bx, by = pts[b]; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy; m, mi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = ((px - ax) ** 2 + (py - ay) ** 2) if L == 0 else abs(dy * (px - ax) - dx * (py - ay)) / L ** .5
            if d > m: m, mi = d, i
        if m > tol: keep[mi] = True; st += [(a, mi), (mi, b)]
    return [p for p, k in zip(pts, keep) if k]
res = []; seen = {}
for f in sorted(glob.glob(os.path.join(src, '*.geojson'))):
    stem = os.path.basename(f)[:-8]; m = re.match(r'(\d+[ab]?)', stem)
    if not m: continue
    k = m.group(1)
    if stem == '100.geojson'[:-8]: k = '100x'
    seen[k] = seen.get(k, 0) + 1
    if k == '151' and seen[k] == 2: k = '151g'
    if k not in tab: continue
    j = json.load(open(f)); fs = [j] if j.get('type') == 'Feature' else j.get('features', [])
    lines = []
    for x in fs:
        g = x and x.get('geometry')
        if not g or g['type'] != 'LineString': continue
        pts = simp([(c[0], c[1]) for c in g['coordinates']], 0.002)
        if len(pts) > 1: lines.append([[round(a, 3), round(b, 3)] for a, b in pts])
    if not lines: continue
    en = re.sub(r'^\d+[ab]?\.?\s*', '', stem).strip(); en = re.sub(r'^(GEN|EXO)\s*\d+\s+', '', en)
    en = {'123': 'Moab, Ammon and Seir against Jehoshaphat', '124': 'Mesha’s conquests', '125': 'Campaign against Moab'}.get(k, en)  # Titel der Quelle verwechseln 2 Chr 20 mit 2 Kön 3
    de, ref, eng = tab[k]; res.append({'id': k, 'en': eng or en, 'de': de, 'ref': ref, 'lines': lines})
res.sort(key=lambda r: (int(re.match(r'\d+', r['id']).group()), r['id']))
open(out, 'w').write('// UBS Bible Routes (CC BY-SA 4.0, © United Bible Societies 2023, nach Leen Ritmeyer); Bibelstellen/deutsche Titel: Safran. Erzeugt mit tools/map/build_routes.py\nwindow.BROUTES=' + json.dumps(res, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(res), 'Routen', sum(len(r['lines']) for r in res), 'Linien', os.path.getsize(out) // 1024, 'KB')
