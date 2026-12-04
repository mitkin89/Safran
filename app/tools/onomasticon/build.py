#!/usr/bin/env python3
"""Baut app/onomasticon-data.js aus dem CSV-Export von onomasticon.net (M. R. Golub, Hebrew University).
Übernommen werden nur Fakten je Fundstück: Name (Konsonanten), Objektart, Fundort, politische Einheit, Literaturangabe.
Koordinaten: vorhandene Safran-Orte (anet-sites.js, tuat-sites.js) oder OpenBible (map/places.js), siehe sites.json."""
import csv,json,sys,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
src=sys.argv[1]
rows=list(csv.DictReader(open(src,encoding='utf-8-sig'),delimiter=';'))
S=json.load(open(Path(__file__).with_name('sites.json')))
art={};names=collections.defaultdict(list)
for r in rows:
    a=r['Artifact'].strip();site=' '.join(r['Site'].split())
    art.setdefault(a,[r['Artifact Type'].strip(),site,r["Site's Political Unit"].strip(),r['Bibliography'].strip()])
    n=r['Name'].strip()
    if a not in names[n]: names[n].append(a)
sites={k:[v['lon'],v['lat']] for k,v in S.items()}
out=dict(src='onomasticon.net (M. R. Golub), Export 2025-04',art=art,names=names,sites=sites)
js=('// Personennamen der Eisenzeit II auf beschrifteten Fundstücken aus der südlichen Levante – nur Fakten (Name, Objektart, Fundort, Literatur).\n'
    '// Quelle: onomasticon.net (Mitka R. Golub, Hebrew University of Jerusalem), CSV-Export 2025-04. Erzeugt von tools/onomasticon/build.py.\n'
    'window.ONOMASTICON='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
(ROOT/'onomasticon-data.js').write_text(js);print(len(art),'Fundstücke',len(names),'Namen',len(sites),'Orte mit Koordinate',len(js),'Bytes')
