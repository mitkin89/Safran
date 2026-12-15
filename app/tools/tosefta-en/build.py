#!/usr/bin/env python3
"""Englische Übersetzungen der Tosefta von Sefaria an Safrans eigene Tosefta (Codex Wien, Liebermans Zählung) anpassen.

Quellen (nur freie Lizenzen): „Sefaria Community Translation“ (CC0) und „Rabbi Mike Feuer, Jerusalem Anthology“ (CC-BY),
jeweils am Sefaria-Titel ohne „(Lieberman)“ (Vilna/Zuckermandel-Zählung, hebräisch Machon Mamre) und – soweit vorhanden –
am Lieberman-Titel. Jede englische Halacha wird über ihren hebräischen Paralleltext (gleiche Sefaria-Stelle) der
ähnlichsten Halacha unserer Ausgabe zugeordnet (monotone Ausrichtung über Zeichen-4-Gramme).
Ausgabe: bundled/own/<Titel>/en/<Version>.json, Manifest-Einträge (kind 'en'), bundled/tosefta-vilna-lieberman.json
(Zuordnung Vilna-Stelle → Lieberman-Stelle) und ein Bericht.
Aufruf (in app/): python3 tools/tosefta-en/build.py [Cache-Ordner]
"""
import json, os, re, sys, hashlib, subprocess, urllib.parse, html

APP = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/tosefta-en-cache'
os.makedirs(CACHE, exist_ok=True)
MAN = os.path.join(APP, 'bundled/manifest.json')
VERSIONS = {  # Sefaria-Versionstitel → Lizenz
    'Sefaria Community Translation': 'CC0',
    'Rabbi Mike Feuer, Jerusalem Anthology': 'CC-BY',
}

def get(title, lang, vt=None):
    key = re.sub(r'[^\w]+', '_', f'{title}_{lang}_{vt or ""}') + '.json'
    p = os.path.join(CACHE, key)
    if os.path.exists(p):
        return json.load(open(p))
    v = lang + ('|' + vt if vt else '')
    u = 'https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(title) + '?version=' + urllib.parse.quote(v)
    r = subprocess.run(['curl', '-s', '-m', '120', u], capture_output=True, text=True).stdout
    d = json.loads(r)
    vs = [x for x in d.get('versions', []) if not vt or x.get('versionTitle') == vt]
    out = vs[0] if vs else None
    json.dump(out, open(p, 'w'), ensure_ascii=False)
    return out

def versions_of(title):
    p = os.path.join(CACHE, re.sub(r'[^\w]+', '_', title) + '_versions.json')
    if not os.path.exists(p):
        r = subprocess.run(['curl', '-s', '-m', '60', 'https://www.sefaria.org/api/texts/versions/' + urllib.parse.quote(title)], capture_output=True, text=True).stdout
        open(p, 'w').write(r)
    try:
        return json.load(open(p))
    except Exception:
        return []

def segs(text):  # [(Kapitel, Halacha, Text)] ohne leere
    out = []
    for ci, c in enumerate(text or []):
        if isinstance(c, str):
            c = [c]
        for hi, s in enumerate(c or []):
            if isinstance(s, list):
                s = ' '.join(x for x in s if isinstance(x, str))
            if s and str(s).strip():
                out.append((ci + 1, hi + 1, s))
    return out

def cons(s):
    s = re.sub(r'<[^>]+>', ' ', html.unescape(str(s)))
    s = re.sub(r'[֑-ׇ]', '', s)
    s = s.replace('ך', 'כ').replace('ם', 'מ').replace('ן', 'נ').replace('ף', 'פ').replace('ץ', 'צ')
    return re.sub(r'[^א-ת]', '', s.replace('י', '').replace('ו', ''))

def grams(s, n=4):
    c = cons(s)
    return {c[i:i + n] for i in range(max(0, len(c) - n + 1))}

def align(src, ours):
    """src, ours: Listen von 4-Gramm-Mengen. Liefert je src-Element den Index in ours (monoton) und die Ähnlichkeit."""
    n, m = len(src), len(ours)
    sim = [[(len(a & b) / (min(len(a), len(b)) or 1)) if a and b else 0.0 for b in ours] for a in src]
    NEG = -1e9
    best = [[NEG] * m for _ in range(n)]
    back = [[0] * m for _ in range(n)]
    for i in range(n):
        run, arg = NEG, 0
        for j in range(m):
            prev = 0.0 if i == 0 else best[i - 1][j]
            if prev > run:
                run, arg = prev, j
            best[i][j] = run + sim[i][j]
            back[i][j] = arg
    j = max(range(m), key=lambda k: best[n - 1][k])
    res = [0] * n
    for i in range(n - 1, -1, -1):
        res[i] = j
        j = back[i][j]
    return [(res[i], sim[i][res[i]]) for i in range(n)]

man = json.load(open(MAN))
ours = [x for x in man['items'] if x['title'].startswith('Tosefta ') and x['kind'] == 'he']
man['items'] = [x for x in man['items'] if not (x['title'].startswith('Tosefta ') and x['kind'] == 'en' and x['rel'].startswith('own/Tosefta'))]
mapping, report = {}, []
for it in sorted(ours, key=lambda x: x['title']):
    title = it['title']
    vil = title.replace(' (Lieberman)', '')
    our = json.load(open(os.path.join(APP, 'bundled', it['rel'])))
    otext = our['text']
    oseg = segs(otext)
    og = [grams(s) for _, _, s in oseg]
    # hebräische Paralleltexte je Sefaria-Titel
    sources = []
    for st in dict.fromkeys([vil, title]):
        vs = versions_of(st)
        hev = [v for v in vs if v.get('language') == 'he' and 'Rabbi Mike Feuer' not in v.get('versionTitle', '') and 'unknown' != v.get('license')]
        if not hev:
            continue
        he = get(st, 'hebrew', hev[0]['versionTitle'])
        if not he:
            continue
        hs = segs(he['text'])
        al = align([grams(s) for _, _, s in hs], og)
        refmap = {(c, h): al[k] for k, (c, h, _) in enumerate(hs)}
        if st == vil and st != title:
            mapping[vil] = {f'{c}:{h}': f'{oseg[a[0]][0]}:{oseg[a[0]][1]}' for (c, h), a in refmap.items()}
        sources.append((st, refmap, [v['versionTitle'] for v in vs if v.get('language') == 'en' and v.get('versionTitle') in VERSIONS]))
    for vt, lic in VERSIONS.items():
        # je unserer Halacha: Texte aus dem Lieberman-Titel bevorzugt (gleiche Zählung), sonst aus dem Vilna-Titel
        per = {}
        used = {}
        for st, refmap, ens in sorted(sources, key=lambda s: s[0] != title):
            if vt not in ens:
                continue
            en = get(st, 'english', vt)
            if not en:
                continue
            got = {}
            for c, h, s in segs(en['text']):
                a = refmap.get((c, h))
                if not a or a[1] < 0.2:
                    report.append(f'{title}: {st} {c}:{h} ({vt}) nicht sicher zugeordnet ({a[1]:.2f})' if a else f'{title}: {st} {c}:{h} ({vt}) ohne hebräische Parallele')
                    continue
                got.setdefault(a[0], []).append(s)
            for j, ss in got.items():
                if j not in per:
                    per[j] = ' '.join(ss); used[j] = st
        if not per:
            continue
        text = [[''] * len(c) for c in otext]
        for j, s in per.items():
            c, h, _ = oseg[j]
            text[c - 1][h - 1] = s
        srcs = sorted(set(used.values()))
        book = {'title': title, 'heTitle': it.get('heTitle', ''), 'language': 'en', 'versionTitle': vt,
                'versionSource': 'https://www.sefaria.org/' + urllib.parse.quote(srcs[0].replace(' ', '_')),
                'license': lic, 'sectionNames': our.get('sectionNames', ['Chapter', 'Halakhah']),
                'versionNotes': f'Englische Übersetzung von Sefaria ({vt}, {lic}), aus {" und ".join(srcs)} per Textvergleich des hebräischen Paralleltextes den Halachot dieser Ausgabe (Liebermans Zählung) zugeordnet.',
                'text': text}
        rel = f'own/{title}/en/{vt}.json'
        p = os.path.join(APP, 'bundled', rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        data = json.dumps(book, ensure_ascii=False)
        open(p, 'w').write(data)
        man['items'].append({'rel': rel, 'title': title, 'heTitle': it.get('heTitle', ''), 'language': 'English', 'versionTitle': vt,
                             'categories': it['categories'], 'kind': 'en', 'hash': hashlib.sha1(data.encode()).hexdigest()})
        report.append(f'= {title} · {vt}: {len(per)}/{len(oseg)} Halachot übersetzt (aus {", ".join(srcs)})')
open(os.path.join(APP, 'tosefta-vilna-lieberman.js'), 'w').write('// Tosefta: Stelle nach Vilna/Zuckermandel (Sefaria-Titel ohne „(Lieberman)“) → Halacha in Safrans Lieberman-Ausgabe; erzeugt von tools/tosefta-en/build.py\nwindow.TOSEFTA_VL=' + json.dumps(mapping, ensure_ascii=False, separators=(',', ':')) + ';\n')
s = json.dumps(man, ensure_ascii=False, indent=1)
open(MAN, 'w').write(s + '\n')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'report.md'), 'w').write('# Tosefta Englisch – Zuordnung\n\n' + '\n'.join('- ' + r for r in report) + '\n')
print('\n'.join(r for r in report if r.startswith('=')))
print(sum(1 for r in report if not r.startswith('=')), 'unsichere/fehlende Zuordnungen')
