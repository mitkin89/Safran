#!/usr/bin/env python3
"""Gelehrte aus Sefarias Themen (mishnaic-people, talmudic-people): Generation und Lehrer/Schüler/Familie
-> app/rabbis-data.js (window.RABBIS). Eingabe: persons.json von crawl_sefaria.py.
Aufruf: build.py persons.json"""
import json, sys, os
P = json.load(open(sys.argv[1]))
idx = {p['slug']: i for i, p in enumerate(P)}
FAM = ['child-of', 'parent-of', 'sibling-of', 'spouse-of', 'child-in-law-of', 'parent-in-law-of', 'ancestor-of', 'descendant-of']
out = []
for p in P:
    L = p['links']
    teach = sorted({idx[s] for s in L.get('learned-from', []) if s in idx})
    stud = sorted({idx[s] for s in L.get('taught', []) if s in idx})
    fam = [[r, idx[s]] for r in FAM for s in L.get(r, []) if s in idx]
    out.append([p['slug'], p['he'] or '', p['en'] or '', p['gen'] or '', sorted({t for t in p['titles'] if t and t != p['he']}), teach, stud, fam])
# Gegenrichtung ergänzen (wer bei A „learned-from B“ hat, ist B's Schüler)
for i, r in enumerate(out):
    for t in r[5]:
        if i not in out[t][6]: out[t][6].append(i)
    for s in r[6]:
        if i not in out[s][5]: out[s][5].append(i)
INV = {'child-of': 'parent-of', 'parent-of': 'child-of', 'sibling-of': 'sibling-of', 'spouse-of': 'spouse-of', 'child-in-law-of': 'parent-in-law-of', 'parent-in-law-of': 'child-in-law-of', 'ancestor-of': 'descendant-of', 'descendant-of': 'ancestor-of'}
for i, r in enumerate(out):
    for rel, j in list(r[7]):
        if [INV[rel], i] not in out[j][7]: out[j][7].append([INV[rel], i])
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'rabbis-data.js')
open(dst, 'w', encoding='utf-8').write('// Gelehrte aus Sefarias Themen (mishnaic-people, talmudic-people): [slug, he, en, Generation, weitere hebr. Namen, Lehrer, Schüler, Familie [Beziehung, Nr.]]\n'
    '// Quelle: Sefaria-API /api/v2/topics (Personensammlung); erzeugt von tools/rabbis/build.py – nicht von Hand ändern.\nwindow.RABBIS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(out), sum(1 for r in out if r[5] or r[6]), sum(1 for r in out if r[7]), os.path.getsize(dst))
