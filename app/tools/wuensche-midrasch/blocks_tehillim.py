#!/usr/bin/env python3
"""Midrasch Tehillim: Wünsches Absatznummern „(1.)“, „(2.)“ … je Psalm entsprechen Bubers Absätzen und damit (meist) den
Sefaria-Segmenten. Je Psalm: stimmt die Zahl der fortlaufend nummerierten Absätze mit den Sefaria-Segmenten überein, wird direkt
zugeordnet (ein Block je Segment); sonst wird der ganze Psalm ein Block für die Aufteilung durch Claude (seg/in/jobNN.json).
Aufruf: blocks_tehillim.py ORDNER SEFARIA_JSON"""
import json, re, os, sys
D, SEF = sys.argv[1], sys.argv[2]
T = json.load(open(D + '/text.json'))['text']
strip = lambda s: re.sub(r'<[^>]+>', '', s or '').strip()
ROM = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100}
def rom(s):
    v = [ROM[c] for c in s]
    return sum(-a if i + 1 < len(v) and a < v[i + 1] else a for i, a in enumerate(v))
sef = json.load(open(SEF))
parts = re.split(r'\n## Psalm ([CLXVI]+)\.\s*', T[:T.find('\n## Psalm I.')].replace('\n## MIDRASCH TEHILLIM.','') + T[T.find('\n## Psalm I.'):])
psalms = {}
for k in range(1, len(parts), 2):
    body = re.sub(r'\n## (?:ERSTES|ZWEITES|DRITTES|VIERTES|FÜNFTES) BUCH\.\s*', ' ', parts[k + 1])  # Buchüberschriften entfernen
    body = re.sub(r'\n## ', ' ', body).strip()
    n = rom(parts[k]); psalms[n] = (psalms[n] + ' ' + body) if n in psalms else body
for n in sorted(psalms, reverse=True):  # Psalmen ohne Sefaria-Text (Buber fasst sie mit dem vorigen zusammen) an den vorigen hängen
    if not sef[n - 1].get('he') and n - 1 in psalms:
        print('Psalm', n, 'an Psalm', n - 1, 'gehängt', file=sys.stderr)
        psalms[n - 1] += ' Psalm ' + str(n) + '. ' + psalms.pop(n)
blocks, direct, agent = [], 0, []
for n in range(1, 151):
    segs = [{'id': f'Midrash Tehillim {n}:{i + 1}', 'he': strip(h), 'en': strip(e) if e else ''}
            for i, (h, e) in enumerate(zip(sef[n - 1].get('he', []), (sef[n - 1].get('en') or []) + [''] * 999))]
    de = psalms.get(n, '')
    if not segs:
        if de: print('Psalm', n, 'hat bei Sefaria keinen Text, Wünsche', len(de), 'Zeichen', file=sys.stderr)
        continue
    mask = re.sub(r'<i class="footnote">.*?</i>', lambda m: '\x01' * len(m.group(0)), de)
    cuts, want = [], 1
    for m in re.finditer(r'(?:(?<=\s)|^)[(\[]\s*(\d+)\s*\.?\s*[)\]]\s', mask):
        if int(m.group(1)) == want: cuts.append(m.start()); want += 1
    if cuts and cuts[0] != 0 and not de[:cuts[0]].strip():
        cuts[0] = 0
    if len(segs) == 1:
        blocks.append({'de': de, 'segs': segs}); direct += 1
    elif len(cuts) == len(segs) and cuts and cuts[0] == 0:
        for i, c in enumerate(cuts):
            blocks.append({'de': de[c:cuts[i + 1] if i + 1 < len(cuts) else len(de)].strip(), 'segs': [segs[i]]})
        direct += 1
    else:
        blocks.append({'de': de, 'segs': segs, 'note': f'Wünsche-Absätze {len(cuts)}, Sefaria-Segmente {len(segs)}'}); agent.append((n, len(cuts), len(segs), len(de)))
print('Psalmen direkt', direct, 'zur Aufteilung', len(agent))
print(agent)
os.makedirs(D + '/seg/in', exist_ok=True); os.makedirs(D + '/seg/out', exist_ok=True)
json.dump(blocks, open(D + '/seg/all_blocks.json', 'w'), ensure_ascii=False)
multi = [b for b in blocks if len(b['segs']) > 1]
jobs, cur, nc = [], [], 0
for b in multi:
    if cur and nc + len(b['de']) > 40000:
        jobs.append(cur); cur, nc = [], 0
    cur.append(b); nc += len(b['de'])
if cur: jobs.append(cur)
for j, bl in enumerate(jobs):
    json.dump(bl, open(f'{D}/seg/in/job{j:02d}.json', 'w'), ensure_ascii=False, indent=1)
print('Aufträge', len(jobs), [sum(len(b['de']) for b in bl) for bl in jobs])
