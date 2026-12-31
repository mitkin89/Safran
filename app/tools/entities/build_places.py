#!/usr/bin/env python3
"""Gemeinsames Ortsregister (erster Schritt): Fundorte aus ANET/COS (anet-sites.js), TUAT (tuat-sites.js) und den
Inschriften (tools/ciip/inscriptions.json, Feld g) werden den biblischen Orten (map/places.js, OpenBible.info) zugeordnet
oder als eigene Orte geführt. Einem biblischen Ort wird ein Fundort nur zugeordnet, wenn der Name gleich ist
(deutsch oder englisch, ohne Zusätze) und die Lage passt (unter 5 km); biblische Orte werden nie untereinander
zusammengelegt (OpenBible gibt vielen Namen dieselbe Koordinate, z. B. Toren in Jerusalem). Fundorte aus ANET, TUAT
und Inschriften, die weniger als 1,5 km auseinanderliegen, gelten als derselbe Ort.
Jeder Ort bekommt eine stabile ID; die Oberfläche benutzt das Register noch nicht.

Ausgabe: places.json  { "places": { id: { name, name_de, lon, lat, bible: [...], cos: [...], tuat: [...], inscr: [...] } } }
"""
import json, math, re
from pathlib import Path
HERE = Path(__file__).parent; ROOT = HERE.parent.parent
MAXKM = 1.5
# Fundorte, die in der Bibel anders heißen (Schlüssel nach norm())
AUCH = {'uruk': 'erech', 'assur': 'asshur', 'kalḫu': 'calah', 'kalhu': 'calah', 'nimrud': 'calah'}

def js_obj(path, var):
    s = (ROOT / path).read_text(encoding='utf8'); i = s.index(var + ' =') if var + ' =' in s else s.index(var + '=')
    j = s.index('{', i); return json.JSONDecoder().raw_decode(s[j:])[0]

def km(a, b):
    (lo1, la1), (lo2, la2) = a, b
    x = math.radians(lo2 - lo1) * math.cos(math.radians((la1 + la2) / 2)); y = math.radians(la2 - la1)
    return 6371 * math.hypot(x, y)

def slug(s):
    s = re.sub(r'[^a-z0-9]+', '-', s.lower().replace('ʿ', '').replace('ʾ', '')).strip('-')
    return s or 'ort'

def build():
    bm = js_obj('map/places.js', 'window.BMAP')['places']
    anet = js_obj('anet-sites.js', 'window.ANET_SITES'); tuat = js_obj('tuat-sites.js', 'window.TUAT_SITES')
    ins = json.loads((ROOT / 'tools/ciip/inscriptions.json').read_text())['ins']
    places, seeds, bible = {}, [], {}   # seeds: Fundorte (lon, lat, id); bible: normalisierter Name -> [(lon, lat, id)]
    norm = lambda n: re.sub(r'\s*[/(].*$', '', str(n or '')).strip().lower()
    def new(name, lon, lat, name_de=None, seed=True):
        base = slug(name); pid = base; k = 2
        while pid in places: pid = f'{base}-{k}'; k += 1
        places[pid] = {'name': name, **({'name_de': name_de} if name_de and name_de != name else {}), 'lon': round(lon, 5), 'lat': round(lat, 5)}
        if seed: seeds.append((lon, lat, pid))
        return pid
    def near(lon, lat, names):
        for n in names:   # gleicher Name und passende Lage: der biblische Ort
            for blon, blat, pid in bible.get(norm(n), []) + bible.get(AUCH.get(norm(n), ''), []):
                if km((lon, lat), (blon, blat)) < 5: return pid
        best = None
        for slon, slat, pid in seeds:
            if abs(slat - lat) > 0.02: continue
            d = km((lon, lat), (slon, slat))
            if d < MAXKM and (best is None or d < best[0]): best = (d, pid)
        return best[1] if best else None
    def put(pid, field, val):
        lst = places[pid].setdefault(field, [])
        if val not in lst: lst.append(val)
    for bi, p in enumerate(bm):   # jeder biblische Ort für sich
        pid = new(p[0], p[2], p[3], seed=False); put(pid, 'bible', p[0]); places[pid]['bmap'] = bi
        bible.setdefault(norm(p[0]), []).append((p[2], p[3], pid))
    for field, src in (('cos', anet), ('tuat', tuat)):
        for key, sites in src.items():
            for de, en, lon, lat, _sure in sites:
                pid = near(lon, lat, [en, de]) or new(en, lon, lat, de)
                put(pid, field, key)
    for key, x in ins.items():
        g = x.get('g')
        if not g: continue
        lon, lat = g[0], g[1]; names = [x.get('site_en'), x.get('site')]
        pid = near(lon, lat, [n for n in names if n]) or new(x.get('site_en') or x.get('site') or key, lon, lat, x.get('site'))
        put(pid, 'inscr', key)
    return places

if __name__ == '__main__':
    P = build()
    (HERE / 'places.json').write_text(json.dumps({'note': 'Erzeugt von tools/entities/build_places.py; biblische Orte nur bei gleichem Namen und passender Lage, Fundorte untereinander unter 1,5 km.', 'places': P}, ensure_ascii=False, separators=(',', ':')) + '\n')
    # Für die Karte: biblischer Ort (Index in map/places.js) -> hier gefundene Texte (COS, TUAT, Inschriften)
    # TUAT-Texte ohne eigenen Fundort haben den ihrer COS-Entsprechung (wie library-anet.js, textSites); Zwischenüberschriften nicht
    tt = js_obj('tuat-data.js', 'window.TUAT_DATA')['t']; ts = js_obj('tuat-sites.js', 'window.TUAT_SITES')
    for v in P.values():
        cs = set(v.get('cos', []))
        if 'bmap' in v and cs: v['tuat'] = v.get('tuat', []) + [k for k, t in tt.items() if not t[5] and not ts.get(k) and cs & set(t[7])]
    pt = {str(v['bmap']): [v.get('cos', []), v.get('tuat', []), v.get('inscr', [])] for v in P.values() if 'bmap' in v and (v.get('cos') or v.get('tuat') or v.get('inscr'))}
    (ROOT / 'place-texts.js').write_text('// Erzeugt von tools/entities/build_places.py: biblischer Ort (Index in map/places.js) -> [COS, TUAT, Inschriften], die dort gefunden wurden.\n// Zuordnung nur bei gleichem Ortsnamen und passender Lage.\nwindow.PLACE_TEXTS=' + json.dumps(pt, ensure_ascii=False, separators=(',', ':')) + ';\n')
    shared = [k for k, v in P.items() if sum(1 for f in ('bible', 'cos', 'tuat', 'inscr') if v.get(f)) >= 2]
    print(len(P), 'Orte;', len(shared), 'mit Belegen aus mehreren Sammlungen; z. B.', ', '.join(sorted(shared)[:12]))
