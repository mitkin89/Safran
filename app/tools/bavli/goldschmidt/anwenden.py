#!/usr/bin/env python3
"""Korrekturen anwenden: korrekturen/<Traktat>.txt → fertig/<Traktat>.txt (Format wie tools/interlinear: Blatt:Segment TAB n[,n]:Text | …, „-“ ohne Gegenstück).
Korrekturdatei: „## 4a“ beginnt eine gelesene Seite; „3 14 folgender; 22 will; - wohl“ = Segment 3, die Wörter „folgender“ gehören zu hebräischem Wort 14 usw.
Die Wortfolgen stehen in deutscher Reihenfolge und werden nacheinander gesucht (Satzzeichen zählen nicht). „<“ vor einer Wortfolge: Suche wieder ab Segmentanfang.
„9/22“ verweist auf Wort 22 im Segment 9 derselben Seite (verschobene Abschnitte), „34a/2/5“ auf Seite 34a, Segment 2, Wort 5 (nur Nachbarseite).
`korrekturen/<Traktat>/nachtrag.txt` darf Seiten nochmals öffnen und überschreibt.
Seiten ohne „##“ gelten als nicht gelesen und werden nicht ausgegeben."""
import json, re, sys, os
T = sys.argv[1]; fn = re.sub('[^A-Za-z]', '_', T); V = json.load(open(f'vorschlag/{fn}.json')); bad = 0; out = []; n = c = leer = 0; hleer = []
norm = lambda w: re.sub(r'[.,;:?!–"“”„‘’«»()\[\]]', '', w).lower() or w
def seite(p): return 2 * int(p[:-1]) - (2 if p[-1] == 'a' else 1)
cur, seiten = None, {}
import glob
nur = sys.argv[sys.argv.index('--nur') + 1] if '--nur' in sys.argv else None  # nur diese Datei prüfen, nichts schreiben
dateien = [nur] if nur else [x for x in [f'korrekturen/{fn}.txt', *sorted(glob.glob(f'korrekturen/{fn}/*.txt'))] if os.path.exists(x)]
for ln, l in ((f'{os.path.basename(f)}:{n}', l) for f in dateien for n, l in enumerate(open(f), 1)):
    l = l.strip()
    if not l or l[0] == '%': continue
    if l.startswith('##'): cur = l[2:].strip(); nach = 'nachtrag' in ln; assert nach or cur not in seiten, ('doppelt', cur); seiten[cur] = seiten[cur] if cur in seiten else V[str(seite(cur))]; continue
    m = re.match(r'(\d+) (.*)', l); s = seiten[cur].get(str(int(m[1]) - 1))
    if not s: print(ln, 'Segment fehlt', l); bad += 1; continue
    pos = 0; low = [norm(w) for w in s['de']]
    for q in m[2].split(';'):
        q = q.strip()
        if not q: continue
        k = re.match(r'(-|[\dab,/]+) (<?)(.+)', q)
        if not k: print(ln, 'unlesbar', q); bad += 1; continue
        w = [norm(x) for x in k[3].split()]
        if k[2]: pos = 0
        for x in range(pos, len(low) - len(w) + 1):
            if low[x:x+len(w)] == w: break
        else: print(ln, cur, m[1], 'nicht gefunden:', k[3], '| ab', ' '.join(s['de'][pos:pos+6])); bad += 1; continue
        a = [] if k[1] == '-' else [int(z) if '/' not in z else z for z in k[1].split(',')]
        def gut(z):  # „9/22“: Wort 22 in Segment 9 derselben Seite
            if isinstance(z, str) and z.count('/') == 2: q, a2, b2 = z.split('/'); g, z = V.get(str(seite(q)), {}).get(str(int(a2) - 1)), int(b2); return bool(g) and 1 <= z <= len(g['he'])
            g, z = (seiten[cur].get(str(int(z.split('/')[0]) - 1)), int(z.split('/')[1])) if isinstance(z, str) else (s, z)
            return bool(g) and 1 <= z <= len(g['he']) and re.search('[א-ת]', g['he'][z-1])
        if not all(gut(z) for z in a): print(ln, 'Nummer', q); bad += 1; continue
        for y in range(x, x + len(w)): s['a'][y] = a; s.setdefault('fest', set()).add(y); c += 1
        pos = x + len(w)
for p, S in sorted(seiten.items(), key=lambda x: seite(x[0])):
    ziel = {(int(z.split('/')[0]), int(z.split('/')[1])) if isinstance(z, str) else (int(j)+1, z) for j, s in S.items() for a in s['a'] for z in a if str(z).count('/') < 2} | {tuple(map(int, z.split('/')[1:])) for S2 in seiten.values() for s in S2.values() for a in s['a'] for z in a if str(z).startswith(p + '/')}
    for j, s in sorted(S.items(), key=lambda x: int(x[0])):
        g = []
        for x, (w, a) in enumerate(zip(s['de'], s['a'])):
            n += 1
            if not a and x not in s.get('fest', ()): leer += 1; print('offen', p, int(j)+1, w)
            k = ','.join(map(str, a)) or '-'
            if g and g[-1][0] == k: g[-1][1].append(w)
            else: g.append([k, [w]])
        h = [f'{k+1}{w}' for k, w in enumerate(s['he']) if re.search('[א-ת]', w) and (int(j)+1, k+1) not in ziel]
        if h: hleer.append(f"{p}:{int(j)+1} {' '.join(h)}")
        out.append(f"{p}:{int(j)+1}\t" + ' | '.join(f"{k}:{' '.join(w)}" for k, w in g))
if '-v' in sys.argv: print('Hebräisch ohne Deutsch:', *hleer, sep='\n')
if bad: sys.exit(f'{bad} Fehler')
if nur:
    for p, S in seiten.items():
        a = sum(len(s['de']) for s in S.values()); b = sum(len(s.get('fest', ())) for s in S.values()); print(f'{p}: {a} Wörter, {b} von Hand gesetzt')
if nur: print(f'{len(seiten)} Seiten, {leer} offen'); sys.exit()
os.makedirs('fertig', exist_ok=True); open(f'fertig/{fn}.txt', 'w').write('\n'.join(out) + '\n')
print(f'{len(seiten)} Seiten, {n} deutsche Wörter, {c} korrigiert, {leer} offen, {sum(len(x.split()) - 1 for x in hleer)} hebräische Wörter ohne Deutsch')
