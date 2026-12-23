#!/usr/bin/env python3
"""vorschlag/ + fertig/ → app/mekhilta-wuensche/<Traktat>.js (faul geladen).
bauen.py            baut alle Traktate; in einem anderen Werkverzeichnis (tools/bereschit-rabba/wort) nach app/midrasch-wuensche, große Werke in Dateien zu 25 Kapiteln (<Werk>_1.js …)
bauen.py --zurueck  stellt vorschlag/ aus den App-Dateien wieder her (vorschlag/ steht nicht im Repo)
Je Kapitel: Liste von [hebräisches Segment, „n[,n]:Text|…“]; n = Wortnummer im Segment, „s/n“ = Wort n in Segment s desselben Kapitels, „c/s/n“ = Kapitel c, „-“ ohne Gegenstück, „?“ offen."""
import glob, json, os, re, sys
MEK = os.path.realpath('.') == os.path.dirname(os.path.realpath(__file__)); A = '../../../mekhilta-wuensche/' if MEK else '../../../midrasch-wuensche/'; os.makedirs(A, exist_ok=True); os.makedirs('vorschlag', exist_ok=True)
def woerter(r):
    for g in r.split('|') if r else []:
        n, w = g.split(':', 1)
        for q in w.split(' '): yield q, n
if '--zurueck' in sys.argv:
    W = {}
    hier = {os.path.basename(x)[:-4] for x in glob.glob('fertig/*.txt')}  # nur die Werke dieses Verzeichnisses
    for f in sorted(glob.glob(A + '*.js')):
        if re.sub(r'_\d+$', '', os.path.basename(f)[:-3]) not in hier: continue
        V = W.setdefault(re.sub(r'_\d+$', '', os.path.basename(f)[:-3]), {})
        for p, S in json.loads(re.search(r'\]=(\{.*\});$', open(f).read().strip(), re.S)[1])['pages'].items():
            V[p] = {str(j): {'he': h.split(' ') if h else [], 'de': [w for w, _ in woerter(r)], 'a': [[] if n in '-?' or '/' in n else [int(z) for z in n.split(',')] for _, n in woerter(r)], 's': [1] * sum(1 for _ in woerter(r))} for j, (h, r) in enumerate(S)}
    for t, V in W.items(): json.dump(V, open(f'vorschlag/{t}.json', 'w'), ensure_ascii=False)
    sys.exit()
n = r = 0
for f in sorted(glob.glob('vorschlag/*.json')):
    fn = os.path.basename(f)[:-5]; V = json.load(open(f)); F = {}; pages = {}
    if os.path.exists(f'fertig/{fn}.txt'):
        for l in open(f'fertig/{fn}.txt'):
            k, x = l.rstrip('\n').split('\t'); p, j = k.split(':'); F.setdefault(p, {})[int(j)] = [tuple(g.split(':', 1)) for g in x.split(' | ')] if x else []
    for p in sorted(V, key=int):
        rows = []
        for j in range(max(map(int, V[p])) + 1):
            s = V[p][str(j)]
            if p in F: g = F[p].get(j + 1, [])
            else:
                g = []
                for w, a in zip(s['de'], s['a']):
                    k = ','.join(map(str, a)) or '?'
                    if g and g[-1][0] == k: g[-1] = (k, g[-1][1] + ' ' + w)
                    else: g.append((k, w))
            assert ' '.join(w for _, w in g).split() == s['de'], (fn, p, j + 1)
            assert not any('|' in w for w in s['de']), (fn, p, j + 1)
            rows.append([' '.join(s['he']), '|'.join(f'{k}:{w}' for k, w in g)]); n += len(s['de']); r += len(s['de']) * (p in F)
        pages[p] = rows
    for i in range(1, 2 if MEK else -(-len(pages) // 25) + 1):
      teil = pages if MEK else {p: x for p, x in pages.items() if -(-int(p) // 25) == i}; name = fn if MEK else f'{fn}_{i}'; d = {'read': [p for p in sorted(F, key=int) if p in teil], 'pages': teil}
      assert MEK or not re.search(r'[:|]\d+/\d+/\d+', json.dumps(teil)), 'Verweis auf anderes Kapitel'
      open(f'{A}{name}.js', 'w').write('// Erzeugt von tools/mechilta/wort/bauen.py\n(window.WUENSCHE_IL=window.WUENSCHE_IL||{})[' + json.dumps(name) + ']=' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'{n} deutsche Wörter, davon {r} in gelesenen Kapiteln')
