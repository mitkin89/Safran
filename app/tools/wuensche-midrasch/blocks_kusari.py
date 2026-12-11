#!/usr/bin/env python3
"""Kusari (Cassel 1869): Cassels Paragraphen „66. Kusari.“ / „67. Meister.“ und Sefarias „(סו)“ als gemeinsame Anker (je Teil).
Blöcke mit genau einem Sefaria-Segment werden direkt zugeordnet, die übrigen gehen als Aufträge an Claude (seg/in/jobNN.json).
Aufruf: blocks_kusari.py ORDNER SEFARIA_JSON"""
import json, re, os, sys, difflib
D, SEF = sys.argv[1], sys.argv[2]
T = json.load(open(D + '/text.json'))['text']
strip = lambda s: re.sub(r'<[^>]+>', '', s or '').strip()
HN = dict(zip('אבגדהוזחטיכלמנסעפצקר', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200]))
sef = json.load(open(SEF))
mask = re.sub(r'<i class="footnote">.*?</i>', lambda m: '\x01' * len(m.group(0)), T)
# Cassels Paragraphen: Zahl am Satzanfang, gefolgt von einem (gesperrten) Sprecher oder Text
anch, part, last = [], 1, 0
for m in re.finditer(r'(?:(?<=[\s>])|^)(\d{1,3})\.\s+(?=<g>|[A-ZÄÖÜ])', mask):
    n = int(m.group(1))
    if n == last + 1 or (last and 0 < n - last <= 3):
        anch.append((m.start(), part, n)); last = n
    elif n == 1 and last > 10:
        part += 1; anch.append((m.start(), part, n)); last = 1
print('Teile', part, 'Anker', len(anch), file=sys.stderr)
blocks = []
for p in range(1, 6):
    segs = []
    for i, h in enumerate(sef[p - 1]['he']):
        e = sef[p - 1].get('en') or []
        t = strip(h); mm = re.match(r'\(([א-ת"״׳]+)\)', t)
        segs.append({'id': f'Sefer Kuzari {p}:{i + 1}', 'he': t, 'en': strip(e[i]) if i < len(e) else '',
                     'num': sum(HN.get(c, 0) for c in mm.group(1)) if mm else None})
    sa = [(i, s['num']) for i, s in enumerate(segs) if s['num']]
    ga = [(pos, n) for pos, pp, n in anch if pp == p]
    if not ga: print('Teil', p, 'ohne deutsche Anker', file=sys.stderr); continue
    pend = [pos for pos, pp, n in anch if pp == p + 1]
    tend = pend[0] if pend else len(T)
    sm = difflib.SequenceMatcher(None, [x[1] for x in sa], [x[1] for x in ga], autojunk=False)
    pairs = [(sa[b.a + k][0], ga[b.b + k][0]) for b in sm.get_matching_blocks() for k in range(b.size)]
    pairs[0] = (0, ga[0][0] if p > 1 else 0)
    if p == 1: pairs[0] = (0, 0)
    for k, (si, gi) in enumerate(pairs):
        si2, gi2 = pairs[k + 1] if k + 1 < len(pairs) else (len(segs), tend)
        de = T[gi:gi2].strip()
        de = re.sub(r'^## [^\n]*\n', '', de).strip() if de.startswith('## ') else de
        blocks.append({'de': de, 'segs': [{x: s[x] for x in ('id', 'he', 'en')} for s in segs[si:si2]]})
    print('Teil', p, 'Sefaria-Anker', len(sa), 'Cassel-Anker', len(ga), 'gemeinsam', len(pairs), file=sys.stderr)
os.makedirs(D + '/seg/in', exist_ok=True); os.makedirs(D + '/seg/out', exist_ok=True)
json.dump(blocks, open(D + '/seg/all_blocks.json', 'w'), ensure_ascii=False)
multi = [b for b in blocks if len(b['segs']) > 1]
jobs, cur, nc = [], [], 0
for b in multi:
    if cur and nc + len(b['de']) > 30000:
        jobs.append(cur); cur, nc = [], 0
    cur.append(b); nc += len(b['de'])
if cur: jobs.append(cur)
for j, bl in enumerate(jobs):
    json.dump(bl, open(f'{D}/seg/in/job{j:02d}.json', 'w'), ensure_ascii=False, indent=1)
print('Blöcke', len(blocks), 'mit mehreren Segmenten', len(multi), 'Aufträge', len(jobs), file=sys.stderr)
