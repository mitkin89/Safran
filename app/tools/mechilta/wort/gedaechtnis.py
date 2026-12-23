#!/usr/bin/env python3
"""Wendungen aus gelesenen Texten (Bavli-Goldschmidt ../../bavli/goldschmidt/fertig und eigene fertig/) auf die Vorschläge übertragen; gelesene Kapitel bleiben.
gedaechtnis.py [--nur-eigen]"""
import glob, json, os, re, sys, importlib.util
B = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'bavli', 'goldschmidt')
sp = importlib.util.spec_from_file_location('gd', B + '/gedaechtnis.py'); gd = importlib.util.module_from_spec(sp); sp.loader.exec_module(gd)
R = []; fest = set()
def zeilen(f, he):
    for l in open(f):
        k, r = l.rstrip('\n').split('\t'); p, j = k.split(':'); de, a = [], []
        if not r: continue
        for g in r.split(' | '):
            n, w = g.split(':', 1); x = None if '/' in n else [] if n == '-' else [int(z) for z in n.split(',')]
            for q in w.split(' '): de.append(q); a.append(x)
        R.append((f, p, j, he(p, j), de, a))
if '--nur-eigen' not in sys.argv:
    for f in glob.glob(B + '/fertig/*.txt'):
        t = os.path.basename(f)[:-4]; d = json.loads(re.search(r'\]=(\{.*\});$', open(f'{B}/../../../bavli-goldschmidt/{t}.js').read().strip(), re.S)[1])['pages']
        zeilen(f, lambda p, j: d[p][int(j) - 1][0].split(' '))
M = os.path.dirname(os.path.abspath(__file__))
if '--nur-eigen' not in sys.argv and os.path.realpath('.') != M:  # anderes Werk: auch aus der gelesenen Mechilta
    for f in glob.glob(M + '/fertig/*.txt'):
        d = json.loads(re.search(r'\]=(\{.*\});$', open(f'{M}/../../../mekhilta-wuensche/{os.path.basename(f)[:-4]}.js').read().strip(), re.S)[1])['pages']
        zeilen(f, lambda p, j: d[p][int(j) - 1][0].split(' '))
if '--nur-eigen' not in sys.argv:  # gelesene Midraschbände in den Nachbarverzeichnissen
    for f in glob.glob(M + '/../../*/wort/fertig/*.txt'):
        if os.path.realpath(os.path.dirname(f)) in (os.path.realpath('fertig'), os.path.realpath(M + '/fertig')): continue
        d = {}
        for g in glob.glob(f'{M}/../../../midrasch-wuensche/{os.path.basename(f)[:-4]}_*.js'): d.update(json.loads(re.search(r'\]=(\{.*\});$', open(g).read().strip(), re.S)[1])['pages'])
        zeilen(f, lambda p, j: d[p][int(j) - 1][0].split(' '))
for f in glob.glob('fertig/*.txt'):
    V = json.load(open(f'vorschlag/{os.path.basename(f)}'.replace('.txt', '.json'))); a = len(R); zeilen(f, lambda p, j: V[p][str(int(j) - 1)]['he']); fest |= {(os.path.basename(f)[:-4], r[1]) for r in R[a:]}
P = gd.lernen(R); N = gd.nachschlag(P); print(len(P), 'Wendungen aus', len(R), 'Segmenten')
for f in sorted(glob.glob('vorschlag/*.json')):
    V = json.load(open(f)); n = m = 0
    for c, S in V.items():
        if (os.path.basename(f)[:-5], c) in fest: continue
        for s in S.values(): s['a'], z = gd.anwenden(s, P, N); n += len(s['de']); m += len(z)
    json.dump(V, open(f, 'w'), ensure_ascii=False); print(f, n, 'Wörter,', m, 'aus dem Gedächtnis')
