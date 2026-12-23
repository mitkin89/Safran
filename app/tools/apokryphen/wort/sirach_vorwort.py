#!/usr/bin/env python3
"""sirach-vorwort.txt → Kapitel 34 von „Ben Sira (Kautzsch, Zusatz)“ (Hash in manifest.json)."""
import hashlib, json, re
from daten import APP, HIER, KAUTZSCH, OWN
kopf, noten = open(f'{HIER}/sirach-vorwort.txt', encoding='utf8').read().split('%% Fußnoten\n')
N = dict(l.split(' ', 1) for l in noten.strip().split('\n')); benutzt = []
def note(m): benutzt.append(m[1]); return f'<sup class="footnote-marker">{m[1][0]}</sup><i class="footnote">{N[m[1]]}</i>'
v = [re.sub(r'\^([a-z]\d)', note, l) for l in kopf.split('\n') if l and l[0] != '%']; v[0] = re.sub('^Vorwort', '<b>Vorwort</b>', v[0])
assert sorted(benutzt) == sorted(N) and len(v) == 3
rel = f'own/Ben Sira (Kautzsch, Zusatz)/de/{KAUTZSCH}'; f = f'{APP}/bundled/{rel}'; roh = open(f, encoding='utf8').read(); d = json.loads(roh); d['text'] = d['text'][:33] + [v]
eng = json.dumps(json.loads(roh), ensure_ascii=False, separators=(',', ':')) == roh.strip()
neu = json.dumps(d, ensure_ascii=False, separators=(',', ':')) if eng else json.dumps(d, ensure_ascii=False, indent=1 if '\n "' in roh else None); neu += '\n' * roh.endswith('\n')
open(f, 'w', encoding='utf8').write(neu); mp = f'{APP}/bundled/manifest.json'; m = open(mp, encoding='utf8').read()
alt = next(x['hash'] for x in json.loads(m)['items'] if x['rel'] == rel); assert m.count(alt) == 1; open(mp, 'w', encoding='utf8').write(m.replace(alt, hashlib.sha1(neu.encode()).hexdigest()))
