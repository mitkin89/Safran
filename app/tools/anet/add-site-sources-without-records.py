#!/usr/bin/env python3
"""Ergänzt anet-site-sources.js um TUAT-Fundorte ohne Objektnachweis (z. B. Fundort aus der TUAT-Einleitung):
Editionslinks aus tuat-data.js, Koordinatenquelle aus sites-provenance.json; der Fundort gilt als „missing“ (kein Objektnachweis).
Bestehende Einträge bleiben unverändert. Gleiche Logik wie make() in build-site-sources.py für Einträge ohne Museumsdaten."""
import json,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def data(name,var):return json.JSONDecoder().raw_decode((ROOT/name).read_text().split('window.'+var,1)[1].split('=',1)[1].lstrip())[0]
TD=data('tuat-data.js','TUAT_DATA')['t'];TS=data('tuat-sites.js','TUAT_SITES');S=data('anet-site-sources.js','ANET_SITE_SOURCES')
a=json.loads((ROOT/'tools/anet/sites-provenance.json').read_text())
n=0
for id,rows in TS.items():
    if id in S['tuat']:continue
    links=[]
    for label,url in TD[id][8]:
        if re.match(r'^https://',url):links.append(dict(label=label,url=url.replace('cdli.mpiwg-berlin.mpg.de','cdli.earth').replace('www.hethport.uni-wuerzburg.de','hethport.net'),kind='edition'))
    for site in rows:
        p=next((p for p in a['places'].values() if p['lon']==site[2] and p['lat']==site[3]),None)
        if p:
            url=p['source'] if p['source'].startswith('https://') else 'https://www.openbible.info/geo/'
            links.append(dict(label=site[0]+' / '+site[1],url=url,kind='coordinates',sites=[site[2:4]]))
    S['tuat'][id]=dict(links=links,missing=[r[2:4] for r in rows]);n+=1
src=(ROOT/'anet-site-sources.js').read_text();head=src[:src.index('window.ANET_SITE_SOURCES')]
(ROOT/'anet-site-sources.js').write_text(head+'window.ANET_SITE_SOURCES = '+json.dumps(S,ensure_ascii=False,indent=2)+';\n')
print(n,'Einträge ergänzt')
