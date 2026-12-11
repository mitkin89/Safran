#!/usr/bin/env python3
"""Midrasch Mischle: Wünsches Lemmata („Cap. VI, V. 6.“ / „V. 6.“) und Sefarias Versangaben („(משלי ו ו)“) als gemeinsame Anker;
der deutsche Text wird an übereinstimmenden Ankern in Blöcke geschnitten, je Block die Sefaria-Segmente (he/en) -> seg/in/jobNN.json.
Aufruf: blocks_mischle.py ORDNER SEFARIA_JSON"""
import json, re, difflib, os, sys
D, SEF = sys.argv[1], sys.argv[2]
T = json.load(open(D + '/text.json'))['text']
T = T[T.find('## MIDRASCH MISCHLE.'):].replace('## MIDRASCH MISCHLE.', '', 1).strip()
strip = lambda s: re.sub(r'<[^>]+>', '', s or '').strip()
HN = {c: v for c, v in zip('אבגדהוזחטיכלמנסעפצקר', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200])}
hnum = lambda w: sum(HN.get(c, 0) for c in w)
ROM = {'I': 1, 'V': 5, 'X': 10, 'L': 50}
def rom(s):
    v = [ROM[c] for c in s if c in ROM]
    return sum(-a if i + 1 < len(v) and a < v[i + 1] else a for i, a in enumerate(v))
sef = json.load(open(SEF))
segs, sanch = [], []
for ci, c in enumerate(sef):
    for si, h in enumerate(c['he']):
        e = c.get('en') or []
        segs.append({'id': f'Midrash Mishlei {ci + 1}:{si + 1}', 'he': strip(h), 'en': strip(e[si]) if si < len(e) else ''})
        m = re.match(r'\.*\s*\(משלי ([א-ת"]+)\s*,?\s*([א-ת"]+)', strip(h))
        if m: sanch.append((len(segs) - 1, (hnum(m.group(1)), hnum(m.group(2)))))
mask = re.sub(r'<i class="footnote">.*?</i>', lambda m: '\x01' * len(m.group(0)), T)
ganch, chap = [], 1
for m in re.finditer(r'(?:Cap\.\s*([IVXL]+)\s*,\s*)?(?<![\w(])V\.\s*(\d+)\s*[.:]', mask):
    if m.group(1): chap = rom(m.group(1))
    st = m.start()
    if not m.group(1) and not (st == 0 or mask[st - 1] in ' >' ): continue
    ganch.append((st, (chap, int(m.group(2)))))
sm = difflib.SequenceMatcher(None, [a[1] for a in sanch], [a[1] for a in ganch], autojunk=False)
pairs = [(sanch[b.a + k][0], ganch[b.b + k][0]) for b in sm.get_matching_blocks() for k in range(b.size)]
pairs[0] = (0, 0)
blocks = []
for k, (si, gi) in enumerate(pairs):
    si2, gi2 = pairs[k + 1] if k + 1 < len(pairs) else (len(segs), len(T))
    blocks.append({'block': k, 'de': T[gi:gi2].strip(), 'segs': segs[si:si2]})
print('Anker Sefaria', len(sanch), 'Wünsche', len(ganch), 'gemeinsam', len(pairs), 'Blöcke', len(blocks))
jobs, cur, ns, nc = [], [], 0, 0
for b in blocks:
    if cur and (ns + len(b['segs']) > 45 or nc + len(b['de']) > 22000):
        jobs.append(cur); cur, ns, nc = [], 0, 0
    cur.append(b); ns += len(b['segs']); nc += len(b['de'])
if cur: jobs.append(cur)
os.makedirs(D + '/seg/in', exist_ok=True); os.makedirs(D + '/seg/out', exist_ok=True)
for j, bl in enumerate(jobs):
    json.dump(bl, open(f'{D}/seg/in/job{j:02d}.json', 'w'), ensure_ascii=False, indent=1)
print('Aufträge', len(jobs), [(sum(len(b['segs']) for b in bl), sum(len(b['de']) for b in bl)) for bl in jobs])
print('größte Blöcke', sorted(((len(b['segs']), len(b['de']), b['segs'][0]['id'] if b['segs'] else '-') for b in blocks), reverse=True)[:6])
print('Blöcke ohne Deutsch', [b['segs'][0]['id'] for b in blocks if not b['de']], 'ohne Segmente', [b['de'][:40] for b in blocks if not b['segs']])
