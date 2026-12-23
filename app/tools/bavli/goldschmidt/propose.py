#!/usr/bin/env python3
"""Vorschläge der Wortzuordnung (Goldschmidt ↔ William Davidson) aus dem automatischen Lauf als Lesevorlage.
Aufruf: propose.py <Arbeitsordner mit meta2.jsonl, fwd2.txt, rev2.txt, *_he.json, *_de.json> <Traktat> → vorschlag/<Traktat>.json
Je Segment: {"he": [Wörter], "de": [Wörter], "a": [je deutschem Wort Liste der hebräischen Wortnummern ab 1], "s": [1 sicher, 0 unsicher]}"""
import difflib, html, json, re, sys, os, collections
W, T = sys.argv[1], sys.argv[2]
fn = re.sub('[^A-Za-z]', '_', T)
H, G = (json.load(open(f'{W}/{fn}_{x}.json')) for x in ('he', 'de'))
def lesetext(s):
    """Text ohne Fußnoten; verschachtelte <i> in Fußnoten werden mitgezählt."""
    s = re.sub(r'<sup[^>]*class="footnote-marker"[^>]*>.*?</sup>\s*', '', s); out = []; pos = 0
    while True:
        k = s.find('<i class="footnote">', pos)
        if k < 0: out.append(s[pos:]); break
        out.append(s[pos:k]); d = 0
        for m in re.finditer(r'<(/?)i\b[^>]*>', s[k:]):
            d += -1 if m[1] else 1
            if d == 0: pos = k + m.end(); break
        else: break
    return html.unescape(re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', ''.join(out)))).strip().split()
def detok(s):  # so wurde der automatische Lauf gefüttert
    s = re.sub(r'<sup[^>]*class="footnote-marker"[^>]*>.*?</sup>\s*', '', s); s = re.sub(r'<i class="footnote">.*?</i>', '', s, flags=re.S)
    return re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', s)).strip().split()
P = lambda l: {tuple(map(int, x.split('-'))) for x in l.split()}
def gdfa(f, r):
    a = f & r; u = f | r; N = [(-1,0),(0,-1),(1,0),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]; ch = True
    while ch:
        ch = False
        for s, t in sorted(a):
            for x, y in N:
                q = (s+x, t+y)
                if q in u and q not in a and (not any(k[0] == q[0] for k in a) or not any(k[1] == q[1] for k in a)): a.add(q); ch = True
    for q in sorted(u):
        if not any(k[0] == q[0] for k in a) and not any(k[1] == q[1] for k in a): a.add(q)
    return a
DET = set('der die das des dem den ein eine einen einem einer eines zu zum zur im am vom ins kein keine'.split())
FUNK = DET | set("""man er sie es ich du wir ihr ist sei sind seien war waren wird werde werden wurde würde habe hat haben hätte sein seine seinem seinen seiner ihre ihren ihrem so doch ja aber auch nur
  sollte sollten soll sollst will wollen kann kannst könnte könne muß müsse müßte darf dürfe möge mögen dies dessen dieser zu nicht sich ihn ihm mir dir uns daß wenn auf hin an ab aus in von mit für bei um noch dann da als wie dem""".split())
kons = lambda w: re.sub('[^א-ת]', '', w)
def fuellen(he, de, a):
    """Nicht zugeordnete Wörter: Redeverb zu freiem אמר; Hilfs- und Fürwörter zum nächsten zugeordneten Wort desselben Satzteils."""
    low = [re.sub('[^a-zäöüß]', '', w.lower()) for w in de]; used = {x for y in a for x in y}
    frei = [k + 1 for k, w in enumerate(he) if k + 1 not in used and re.fullmatch('[וד]?(אמר|אומר|אמרי|אמרו|תני|תנא|אמרת|קאמר)', kons(w))]
    for x, w in enumerate(low):
        if not a[x] and frei and re.fullmatch('sag(t|te|ten|en|e)|sprach|sprich|erwiderten?|lehrten?|heißt', w): a[x] = [frei.pop(0)]
    ende = lambda x: re.search(r'[.,;:?!–]["“’)\]]*$', de[x]) is not None
    start = [bool(y) for y in a]
    for x in range(len(de)):
        if a[x] or (low[x] not in FUNK and low[x]): continue
        if not low[x]:
            if x and a[x-1]: a[x] = a[x-1]
            continue
        y = x
        while y + 1 < len(de) and not ende(y) and not start[y]: y += 1
        z = x
        while z > 0 and not start[z] and not ende(z-1): z -= 1
        r = y if start[y] else None; l = z if start[z] else None
        if r is not None and (l is None or r - x <= x - l): a[x] = a[r]
        elif l is not None: a[x] = a[l]
out = {}
for m, f, r in zip(open(f'{W}/meta2.jsonl'), open(f'{W}/fwd2.txt'), open(f'{W}/rev2.txt')):
    t, i, j, idx, nd = json.loads(m)
    if t != T: continue
    de = detok(G[i][j]); he = re.sub('<[^>]+>', '', H[i][j]).split(); assert len(de) == nd
    f, r = P(f), P(r); I = f & r; L, LI = collections.defaultdict(set), collections.defaultdict(set)
    for s, x in gdfa(set(f), set(r)): L[x].add(idx[s] + 1)
    for s, x in I: LI[x].add(idx[s] + 1)
    a = [None] * nd
    for x in range(nd - 1, -1, -1):
        cur = LI.get(x) or L.get(x)
        if re.sub('[^a-zäöüß]', '', de[x].lower()) in DET and not LI.get(x) and x + 1 < nd and a[x+1] and not re.search('[.,;:?!–]$', de[x]): cur = a[x+1]
        a[x] = sorted(cur or [])
    s = [1 if LI.get(x) else 0 for x in range(nd)]
    ziel = lesetext(G[i][j])  # auf den bereinigten Lesetext übertragen
    if ziel != de:
        na, ns = [[] for _ in ziel], [0] * len(ziel)
        for x, y, l in difflib.SequenceMatcher(None, [html.unescape(w) for w in de], ziel, autojunk=False).get_matching_blocks():
            for q in range(l): na[y+q], ns[y+q] = a[x+q], s[x+q]
        de, a, s = ziel, na, ns
    fuellen(he, de, a)
    out.setdefault(i, {})[j] = {'he': he, 'de': de, 'a': a, 's': s}
os.makedirs('vorschlag', exist_ok=True); json.dump(out, open(f'vorschlag/{fn}.json', 'w'), ensure_ascii=False)
