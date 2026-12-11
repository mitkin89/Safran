#!/usr/bin/env python3
"""Wünsche, Midrasch Mischle (1885) / Midrasch Tehillim (1892/93): OCR-Seiten (ocr/nNNN.txt, Format wie bei der Mechilta)
zu einem fortlaufenden HTML-Text mit eingebetteten Fußnoten zusammensetzen.
Aufruf: assemble.py ORDNER ERSTE_SEITE LETZTE_SEITE [AUSSCHLUSS,…]  ->  ORDNER/text.json {"text": …, "pages": [[pos, seite], …]}"""
import re, json, glob, os, sys
D, A, B = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
SKIP = {int(x) for x in sys.argv[4].split(',')} if len(sys.argv) > 4 and sys.argv[4] else set()
pages = sorted(n for n in (int(os.path.basename(f)[1:-4]) for f in glob.glob(D + '/ocr/n*.txt')) if A <= n <= B and n not in SKIP)
MARK = r'\*{1,4}|†{1,2}|\d+'


def norm(s):
    s = re.sub(r',,', '„', s)
    s = s.replace('‘‘', '“').replace("''", '“')
    return s


def join_lines(lines):
    t = '\n'.join(lines)
    t = re.sub(r'-</g>\n<g>(?=[a-zäöüß])', '', t)
    t = re.sub(r'-\n(?=(?:<g>)?[a-zäöüß])', '', t)
    t = re.sub(r'</g>\n<g>', ' ', t)
    t = re.sub(r'\s*\n\s*', ' ', t)
    t = re.sub(r'</g>(\s*)<g>', r'\1', t)
    return t.strip()


P = {}
for p in pages:
    raw = open(f'{D}/ocr/n{p:03d}.txt', encoding='utf-8').read()
    if raw.strip() in ('LEER', 'REGISTER'):
        continue
    ls = norm(raw).split('\n')
    body, notes, cont, cur, part = [], {}, [], None, 'body'
    for l in ls[1:] if ls and ls[0].startswith('KOPF:') else ls:
        if l.strip() == '---FUSSNOTEN---':
            part = 'fn'; continue
        if part == 'body':
            if l.strip(): body.append(l.rstrip())
            continue
        if not l.strip(): continue
        m = re.match(r'\s*\[(' + MARK + r'|\+)\]\s*(.*)$', l)
        if m:
            cur = m.group(1)
            if cur == '+': cont.append(m.group(2))
            else: notes[cur] = [m.group(2)]
        elif cur is None or cur == '+': cont.append(l.strip())
        else: notes[cur].append(l.strip())
    P[p] = {'body': body, 'notes': notes, 'cont': cont}

last = None  # letzte Fußnote (Liste), auch über mehrere Seiten
for p in sorted(P):
    if P[p]['cont']:
        if last is not None: last += P[p]['cont']
        else: print('Fortsetzung ohne Vorgänger', p, file=sys.stderr)
    if P[p]['notes']: last = P[p]['notes'][list(P[p]['notes'])[-1]]

segs, pagepos = [], []
for p in sorted(P):
    used = set()
    def rep(m, p=p):
        n = m.group(1); fn = P[p]['notes'].get(n)
        if fn is None:
            print('Fußnote fehlt', p, n, file=sys.stderr); return ''
        used.add(n)
        return '\x00' + json.dumps(join_lines(fn), ensure_ascii=False) + '\x00'
    first = True
    body = P[p]['body']
    for i in range(len(body) - 1):  # Zeichen hinter Trennstrich am Zeilenende ans Ende des getrennten Wortes
        m = re.search(r'-(\^(?:' + MARK + r')\)?)$', body[i])
        if m:
            body[i] = body[i][:m.start(1)]
            body[i + 1] = re.sub(r'^(\S*?)([,.;:!?)]*(?:\s|$))', lambda k: k.group(1) + m.group(1) + k.group(2), body[i + 1], count=1)
    for l in body:
        l = re.sub(r'\^(' + MARK + r')\)?', rep, l)
        if first:
            l = '\x02%d\x02' % p + l; first = False
        segs.append(l)
    for n in P[p]['notes']:
        if n not in used:  # Fußnote ohne Zeichen im Text: ans Seitenende
            print('Fußnote ohne Zeichen (ans Seitenende)', p, n, file=sys.stderr)
            segs[-1] += '\x00' + json.dumps(join_lines(P[p]['notes'][n]), ensure_ascii=False) + '\x00'
t = join_lines(segs)
t = re.sub(r'\x00(".*?")\x00', lambda m: '<sup class="footnote-marker">*</sup><i class="footnote">' + json.loads(m.group(1)) + '</i>', t)
# Seitenmarken herausziehen (Position im Text merken)
out, pos = [], []
for part in re.split(r'(\x02\d+\x02)', t):
    if part.startswith('\x02'): pos.append([sum(len(x) for x in out), int(part.strip('\x02'))])
    else: out.append(part)
t = ''.join(out)
t = re.sub(r'(?<!\w)##\s*', '\n## ', t)
json.dump({'text': t, 'pages': pos}, open(D + '/text.json', 'w'), ensure_ascii=False)
print(len(P), 'Seiten,', len(t), 'Zeichen,', t.count('class="footnote"'), 'Fußnoten')
