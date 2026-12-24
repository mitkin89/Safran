#!/usr/bin/env python3
"""korrekturen/<Traktat>*.txt → fertig/<Traktat>.txt („Kap:Hal:Abschn TAB n[,n]:Text | …“, „-“ ohne Gegenstück).   anwenden.py <Traktat> [-v]
„## 1:3“ beginnt eine gelesene Halacha; „3 14 which; 22 he wants; - indeed“ = Abschnitt 3, das Wort „which“ gehört zu hebräischem Wort 14 usw.
Die Wortfolgen stehen in englischer Reihenfolge und werden nacheinander gesucht (Satzzeichen zählen nicht); „<“ davor: Suche wieder ab Anfang. „9/22“: Wort 22 in Abschnitt 9 derselben Halacha; „9.5/1/22“: Wort 22 in Halacha 9:5, Abschnitt 1 (nur im selben Kapitel).
`korrekturen/<Traktat>/nachtrag.txt` darf Halachot nochmals öffnen und überschreibt.
`--nur <Datei>` prüft nur diese Datei und schreibt nichts.
Halachot ohne „##“ gelten als nicht gelesen. Der Vorschlag muss der sein, der beim Lesen vorlag (deshalb steht das fertige Ergebnis im Repo)."""
import glob, json, re, sys, unicodedata
T = sys.argv[1]; V = json.load(open(f'vorschlag/{T}.json')); norm = lambda w: unicodedata.normalize('NFC', re.sub(r'[.,;:?!–—"“”‘’\'()\[\]]', '', w).lower() or w); bad = 0; S = {}; c = 0
nur = sys.argv[sys.argv.index('--nur') + 1] if '--nur' in sys.argv else None  # nur diese Datei prüfen, nichts schreiben
for f in [nur] if nur else sorted(glob.glob(f'korrekturen/{T}.txt') + glob.glob(f'korrekturen/{T}/*.txt')):
    cur = None
    for ln, l in enumerate(open(f), 1):
        l = l.strip()
        if not l or l[0] == '%': continue
        if l.startswith('##'): cur = l[2:].strip(); assert cur not in S or 'nachtrag' in f, ('doppelt', cur); S[cur] = S.get(cur) or {k: s for k, s in V.items() if k.rsplit(':', 1)[0] == cur}; assert S[cur], cur; continue
        m = re.match(r'(\d+) (.*)', l); s = S[cur].get(f'{cur}:{m[1]}')
        if not s: print(f, ln, 'Abschnitt fehlt'); bad += 1; continue
        pos = 0; low = [norm(w) for w in s['en']]
        for q in m[2].split(';'):
            q = q.strip()
            if not q or not re.search(r'\w', q): continue
            k = re.match(r'(-|[\d,/.]+) (<?)(.+)', q)
            if not k: print(f, ln, 'unlesbar', q); bad += 1; continue
            w = [norm(x) for x in k[3].split()]; pos = 0 if k[2] else pos
            x = next((x for x in range(pos, len(low) - len(w) + 1) if low[x:x+len(w)] == w), None)
            if x is None: print(f, ln, 'nicht gefunden:', k[3], '| ab', ' '.join(s['en'][pos:pos+6])); bad += 1; continue
            a = [] if k[1] == '-' else [int(z) if '/' not in z else z for z in k[1].split(',')]
            for z in a:
                if isinstance(z, str): *hal, ab, y = z.split('/'); g, y = V.get(f"{hal[0].replace('.', ':') if hal else cur}:{ab}"), int(y)
                else: g, y = s, z
                if not g or not 1 <= y <= len(g['he']): print(f, ln, 'Nummer', q); bad += 1
            for y in range(x, x + len(w)): s['a'][y] = a or [0]; c += 1
            pos = x + len(w)
if bad: sys.exit(f'{bad} Fehler')
out = []; n = leer = 0; ohne = []; fern = {z for q in S.values() for s in q.values() for a in s['a'] for z in a if isinstance(z, str) and z.count('/') == 2}
for p in sorted(S, key=lambda p: tuple(map(int, p.split(':')))):
    ziel = {z for s in S[p].values() for a in s['a'] for z in a if isinstance(z, str)}
    for k, s in S[p].items():
        g = []
        for w, a in zip(s['en'], s['a']):
            n += 1
            if not a: leer += 1; print('offen', k, w)
            q = ','.join(map(str, a)) if a and a != [0] else '-'
            if g and g[-1][0] == q: g[-1][1].append(w)
            else: g.append([q, [w]])
        used = {z for a in s['a'] for z in a}; h = [f'{i+1}{w}' for i, w in enumerate(s['he']) if re.search('[א-ת]', w) and i + 1 not in used and f"{k.split(':')[2]}/{i+1}" not in ziel and f"{p.replace(':', '.')}/{k.split(':')[2]}/{i+1}" not in fern]
        if h: ohne.append(k + ' ' + ' '.join(h))
        out.append(k + '\t' + ' | '.join(f"{q}:{' '.join(w)}" for q, w in g))
if '-v' in sys.argv: print('Hebräisch ohne Englisch:', *ohne, sep='\n')
if nur: print(f'{len(S)} Halachot, {n} Wörter, {c} von Hand gesetzt, {leer} offen'); sys.exit()
import os; os.makedirs('fertig', exist_ok=True); open(f'fertig/{T}.txt', 'w').write('\n'.join(out) + '\n')
print(f'{len(S)} Halachot, {n} Wörter, {c} von Hand gesetzt, {leer} offen')
