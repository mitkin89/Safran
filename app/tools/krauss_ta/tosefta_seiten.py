# Krauss, Talmudische Archäologie: Tosefta-Angaben ohne Traktat („T 5,4, 602₁₁“ = Kapitel 5, Halacha 4, Seite 602 Zeile 11 bei Zuckermandel)
# über die Seitentabelle (tools/tosefta/zuckermandel.json) auf den Traktat bringen und als Link in den eigenen Text schreiben.
# Aufruf aus app/: python3 tools/krauss_ta/tosefta_seiten.py   (mehrfacher Lauf schadet nicht: verlinkte Stellen bleiben, wie sie sind)
import json, re, glob, os, collections, hashlib
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
Z = json.load(open(os.path.join(ROOT, 'tools', 'tosefta', 'zuckermandel.json'), encoding='utf-8'))
RE = re.compile(r'(?<![\w>.])T (\d{1,2}),(\d{1,2}), (\d{1,3})(?=<sub>|[₀-₉]|[;,.) ]|$)')
SEG = re.compile(r'(<a\b.*?</a>|<[^>]+>)', re.S)
st = collections.Counter()
def tract(page, ch, h):
    for dp in (0, -1, 1):
        for name, c, a, b in Z.get(str(page + dp), []):
            a, b = a or 1, b or 99
            if c == ch and (a <= h <= b or dp == 0 and (h == a - 1 or h == b + 1)): return name
    for name, c, a, b in Z.get(str(page), []):
        if c == ch: return name
    return None
def one(m):
    ch, h, pg = int(m.group(1)), int(m.group(2)), int(m.group(3))
    t = tract(pg, ch, h)
    if not t: st['ohne Treffer'] += 1; return m.group(0)
    st['verlinkt'] += 1
    return f'<a class="aref" data-sref="Tosefta {t} {ch}:{h}" title="Tosefta {t} {ch},{h} (Zuckermandel S. {pg})">{m.group(0)}</a>'
def fix(h):
    return ''.join(x if x.startswith('<') else RE.sub(one, x) for x in SEG.split(h))
def walk(x):
    if isinstance(x, str): return fix(x) if 'T ' in x else x
    return [walk(y) for y in x]
for f in glob.glob(os.path.join(ROOT, 'bundled', 'own', 'Talmudische Archäologie', 'de', '*.json')):
    d = json.load(open(f, encoding='utf-8'))
    d['text'] = walk(d['text'])
    buf = json.dumps(d, ensure_ascii=False, indent=1).encode('utf-8'); open(f, 'wb').write(buf)
    mp = os.path.join(ROOT, 'bundled', 'manifest.json'); m = json.load(open(mp, encoding='utf-8'))
    rel = os.path.relpath(f, os.path.join(ROOT, 'bundled')).replace(os.sep, '/')
    for e in m['items']:
        if e.get('rel') == rel: e['hash'] = hashlib.sha1(buf).hexdigest()
    open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
print(dict(st))
