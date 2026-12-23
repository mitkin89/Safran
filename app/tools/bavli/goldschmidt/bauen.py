#!/usr/bin/env python3
"""vorschlag/ + fertig/ → app/bavli-goldschmidt/<Traktat>.js (faul geladen) und Berakhot 2a–10b → ../interlinear/alignment-*.json.
bauen.py            baut alle Traktate, für die ein Vorschlag vorliegt
bauen.py --zurueck  stellt vorschlag/ aus den App-Dateien wieder her (vorschlag/ steht nicht im Repo)
Je Seite: Liste von [hebräisches Segment, „n[,n]:Text|…“]; n = Wortnummer im Segment, „s/n“ = Wort n in Segment s derselben Seite, „-“ ohne Gegenstück, „?“ offen."""
import json, re, sys, os, glob, difflib
A = '../../../bavli-goldschmidt/'; os.makedirs(A, exist_ok=True); os.makedirs('vorschlag', exist_ok=True)
blatt = lambda i: f"{i//2+1}{'ab'[i%2]}"
def index(p): return 2*int(p[:-1]) - (2 if p[-1] == 'a' else 1)
def lies_app(f): return json.loads(re.search(r'\]=(\{.*\});$', open(f).read().strip(), re.S)[1])
def woerter(r):
    for g in r.split('|') if r else []:
        n, w = g.split(':', 1)
        for q in w.split(' '): yield q, n
if '--zurueck' in sys.argv:
    for f in glob.glob(A + '*.js'):
        d = lies_app(f); V = {}
        for p, S in d['pages'].items():
            V[str(index(p))] = {str(j): {'he': h.split(' ') if h else [], 'de': [w for w, _ in woerter(r)], 'a': [[] if n in '-?' or '/' in n else [int(z) for z in n.split(',')] for _, n in woerter(r)], 's': [1] * sum(1 for _ in woerter(r))} for j, (h, r) in enumerate(S)}
        json.dump(V, open(f'vorschlag/{os.path.basename(f)[:-3]}.json', 'w'), ensure_ascii=False)
    sys.exit()
gesamt = [0, 0]; ber = {}
for f in sorted(glob.glob('vorschlag/*.json')):
    fn = os.path.basename(f)[:-5]; V = json.load(open(f)); F = {}
    if os.path.exists(f'fertig/{fn}.txt'):
        for l in open(f'fertig/{fn}.txt'):
            k, r = l.rstrip('\n').split('\t'); p, j = k.split(':'); F.setdefault(p, {})[int(j)] = [tuple(g.split(':', 1)) for g in r.split(' | ') if g]
    pages = {}
    for i in sorted(map(int, V)):
        p = blatt(i); S = V[str(i)]; rows = []
        for j in range(max(map(int, S), default=-1) + 1):
            s = S.get(str(j), {'he': [], 'de': [], 'a': []})
            if p in F: g = F[p].get(j+1, [])
            else:
                g = []
                for w, a in zip(s['de'], s['a']):
                    k = ','.join(map(str, a)) or '?'
                    if g and g[-1][0] == k: g[-1] = (k, g[-1][1] + ' ' + w)
                    else: g.append((k, w))
            assert ' '.join(w for _, w in g).split() == s['de'], (fn, p, j+1)
            assert not any('|' in w for w in s['de']), (fn, p, j+1)
            rows.append([' '.join(s['he']), '|'.join(f'{k}:{w}' for k, w in g)]); n = len(s['de']); gesamt[0] += n; gesamt[1] += n * (p in F)
        if rows: pages[p] = rows
    d = {'read': sorted(F, key=index), 'pages': pages}
    open(f'{A}{fn}.js', 'w').write('// Erzeugt von tools/bavli/goldschmidt/bauen.py\n(window.GOLDSCHMIDT_IL=window.GOLDSCHMIDT_IL||{})[' + json.dumps(fn) + ']=' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
    if fn == 'Berakhot': ber = d
# Berakhot 2a–10b in die ältere Prüfansicht mit Pinner; dort bereits Geprüftes bleibt.
offen = 'Noch ohne lexikalisch abgesicherte Wortzuordnung; kein behaupteter Übersetzerzusatz.'
for f in sorted(glob.glob('../interlinear/alignment-*.json')) if ber else []:
    roh = open(f).read(); d = json.loads(roh)
    for p, x in d['pages'].items():
        alt = [(w, q) for q in x['goldschmidt'] for w in q['de'].split()]
        if p not in ber['read'] and all(q['status'] == 'reviewed' for _, q in alt): continue
        neu = [(w, [] if n in '-?' else [f'{p}:{z}' if '/' in z else f'{p}:{j}/{z}' for z in n.split(',') if z.count('/') < 2], n) for j, (_, r) in enumerate(ber['pages'][p], 1) for w, n in woerter(r)]
        Z = {}
        for a, b, l in difflib.SequenceMatcher(None, [w for w, _ in alt], [w for w, *_ in neu], autojunk=False).get_matching_blocks():
            for k in range(l): Z[a+k] = neu[b+k]
        out = []; vor = None
        for k, (w, q) in enumerate(alt):
            if (q['status'] == 'reviewed' and p not in ber['read']) or k not in Z: key = ('alt', id(q)); e = {**q, 'de': w}
            else:
                _, he, n = Z[k]; st = 'reviewed' if p in ber['read'] else 'machine' if he else 'uncertain'; key = (st, tuple(he)); e = {'he': he, 'de': w, 'status': st, **({'note': offen} if st == 'uncertain' else {})}
            if key == vor: out[-1]['de'] += ' ' + w
            else: out.append(e)
            vor = key
        x['goldschmidt'] = out
    m = re.match(r'\{\n( +)', roh)
    open(f, 'w').write(json.dumps(d, ensure_ascii=False, indent=len(m[1]) if m else None) + ('\n' if roh.endswith('\n') else ''))
print(f'{gesamt[0]} deutsche Wörter, davon {gesamt[1]} auf gelesenen Seiten')
