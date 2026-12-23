#!/usr/bin/env python3
"""vorschlag/ + fertig/ → app/yerushalmi-guggenheimer/<Traktat>.js (faul geladen).  bauen.py --zurueck stellt vorschlag/ aus den App-Dateien wieder her.
„Seite“ = Kapitel:Halacha; je Seite Liste von [hebräischer Abschnitt, „n[,n]:Text|…“]; n = Wortnummer im Abschnitt, „s/n“ = Wort n in Abschnitt s derselben Halacha, „-“ ohne Gegenstück, „?“ offen."""
import json, re, sys, os, glob
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../yerushalmi-guggenheimer/'); os.makedirs(A, exist_ok=True); os.makedirs('vorschlag', exist_ok=True); num = lambda k: tuple(map(int, k.split(':')))
if '--zurueck' in sys.argv:
    for f in glob.glob(A + '*.js'):
        d = json.loads(re.search(r'\]=(\{.*\});$', open(f).read().strip(), re.S)[1]); V = {}
        for p, S in d['pages'].items():
            for j, (h, r) in enumerate(S, 1):
                g = [(w, n) for x in r.split('|') if x for n, t in [x.split(':', 1)] for w in t.split(' ')]
                V[f'{p}:{j}'] = {'he': h.split(' '), 'en': [w for w, _ in g], 'a': [[0] if n == '-' else [] if n == '?' or '/' in n else [int(z) for z in n.split(',')] for _, n in g], 's': [1] * len(g)}
        json.dump(V, open(f'vorschlag/{os.path.basename(f)[:-3]}.json', 'w'), ensure_ascii=False)
    sys.exit()
ges = [0, 0]
for f in sorted(glob.glob('vorschlag/*.json')):
    t = os.path.basename(f)[:-5]; V = json.load(open(f)); F = {}
    if os.path.exists(f'fertig/{t}.txt'):
        for l in open(f'fertig/{t}.txt'): k, r = l.rstrip('\n').split('\t'); F[k] = [tuple(g.split(':', 1)) for g in r.split(' | ') if g]
    gelesen = {k.rsplit(':', 1)[0] for k in F}; pages = {}
    for k in sorted(V, key=num):
        s = V[k]; p, j = k.rsplit(':', 1)
        if p in gelesen: g = F[k]
        else:
            g = []
            for w, a in zip(s['en'], s['a']):
                n = '-' if a == [0] else ','.join(map(str, a)) or '?'
                if g and g[-1][0] == n: g[-1] = (n, g[-1][1] + ' ' + w)
                else: g.append((n, w))
        assert ' '.join(w for _, w in g).split() == s['en'] and not any('|' in w for w in s['en']), (t, k)
        assert len(pages.setdefault(p, [])) == int(j) - 1, (t, k); pages[p].append([' '.join(s['he']), '|'.join(f'{n}:{w}' for n, w in g)])
        ges[0] += len(s['en']); ges[1] += len(s['en']) * (p in gelesen)
    open(f'{A}{t}.js', 'w').write('// Erzeugt von tools/yerushalmi/guggenheimer/bauen.py\n(window.GUGGENHEIMER_IL=window.GUGGENHEIMER_IL||{})[' + json.dumps(t) + ']=' + json.dumps({'read': sorted(gelesen, key=num), 'pages': pages}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'{ges[0]} englische Wörter, davon {ges[1]} in gelesenen Halachot')
