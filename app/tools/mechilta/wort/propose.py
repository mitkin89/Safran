#!/usr/bin/env python3
"""Vorschlag der Wortzuordnung Winter/Wünsche ↔ Mechilta (Beeri-Ausgabe, Koren 2019, über Sefaria).
propose.py <he.json aus dem Sefaria-Export (merged.json)> → vorschlag/<Traktat>.json
propose.py <he.json> "Bereshit Rabbah" → vorschlag/Bereshit_Rabbah.json (Werk ohne Traktate; schreibt ins aktuelle Verzeichnis und lernt auch aus Mechilta und den anderen gelesenen Midraschbänden)
Lernmaterial des automatischen Laufs (eflomal): die Mechilta selbst, die Tora mit Zunz/Philippson/Hirsch, die Bavli-Zuordnungen (Goldschmidt).
Je Kapitel und Segment: {"he": [Wörter], "de": [Wörter], "a": [je deutschem Wort Liste hebräischer Wortnummern ab 1], "s": [1 sicher, 0 unsicher]}"""
import collections, glob, html, json, os, re, subprocess, sys, tempfile
from eflomal import Aligner
APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
def lesetext(s):
    s = re.sub(r'<sup[^>]*class="footnote-marker"[^>]*>.*?</sup>', '', s); out = []; pos = 0
    while True:
        k = s.find('<i class="footnote">', pos)
        if k < 0: out.append(s[pos:]); break
        out.append(s[pos:k]); d = 0
        for m in re.finditer(r'<(/?)i\b[^>]*>', s[k:]):
            d += -1 if m[1] else 1
            if d == 0: pos = k + m.end(); break
        else: break
    return html.unescape(re.sub(r'\s+', ' ', re.sub('<[^>]+>', '', re.sub(r'<br\s*/?>', ' ', ''.join(out))))).strip().split()
kons = lambda w: re.sub('[^א-ת]', '', w)
FIN = str.maketrans('ךםןףץ', 'כמנפצ')
def flach(t):
    if isinstance(t, str): return [t]
    return [y for x in t for y in flach(x)]
def lies(f): return json.load(open(f))
paare = []  # (Quelle, he, de)
WERK = sys.argv[2] if len(sys.argv) > 2 else 'Mekhilta DeRabbi Yishmael'
H, G = lies(sys.argv[1])['text'], lies([f for f in glob.glob(f'{APP}/bundled/own/{WERK}/de/*.json') if 'nsche' in f][0])['text']
if isinstance(H, list): H, G = {'Tractate ' + WERK: H}, {'Tractate ' + WERK: G}
for t in H:
    for c, (hc, gc) in enumerate(zip(H[t], G[t]), 1):
        for j in range(max(len(hc), len(gc))): paare.append(((t[9:], c, j), lesetext(hc[j]) if j < len(hc) else [], lesetext(gc[j]) if j < len(gc) else []))
n = len(paare)
for b in ('Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'):
    he = lies(glob.glob(f'{APP}/bundled/own/{b}/he/Westminster*.json')[0])['text']
    for f in glob.glob(f'{APP}/bundled/own/{b}/de/*.json'):
        if not re.search('Zunz|Philippson|Hirsch', f) or 'ommentar' in f: continue
        de = lies(f)['text']
        for hc, gc in zip(he, de):
            if len(hc) == len(gc):
                for h, g in zip(hc, gc):
                    if isinstance(g, str): paare.append((None, lesetext(h.replace('־', ' ')), lesetext(g)))
for f in glob.glob(f'{APP}/bavli-goldschmidt/*.js') + (glob.glob(f'{APP}/mekhilta-wuensche/*.js') + [f for f in glob.glob(f'{APP}/midrasch-wuensche/*.js') if not os.path.basename(f).startswith(re.sub('[^A-Za-z]', '_', WERK))] if len(sys.argv) > 2 else []):
    d = json.loads(re.search(r'\]=(\{.*\});$', open(f).read().strip(), re.S)[1])
    for S in d['pages'].values():
        for h, r in S: paare.append((None, h.split(), [w for g in r.split('|') if r for w in g.split(':', 1)[1].split(' ')]))
VH = collections.Counter(kons(w).translate(FIN) for _, h, _ in paare for w in h)
def hs(w):
    w = kons(w).translate(FIN)
    for _ in range(3):
        if len(w) > 3 and w[0] in 'והבלכמש' and VH[w[1:]] >= max(4, VH[w] // 3): w = w[1:]
        else: break
    return w
def ds(w):
    w = re.sub('[^a-zäöüß]', '', w.lower()).replace('ß', 'ss').replace('th', 't').replace('ey', 'ei')
    if len(w) > 5: w = re.sub('(ern|en|er|es|em|et|te|e|n|s|t)$', '', w)
    return w
A, B, idx = [], [], []
for k, (_, h, g) in enumerate(paare):
    hi = [i for i, w in enumerate(h) if kons(w)]; gi = [i for i, w in enumerate(g) if ds(w)]
    if hi and gi and len(hi) < 1000 and len(gi) < 1000: A.append(' '.join(hs(h[i]) for i in hi)); B.append(' '.join(ds(g[i]) for i in gi)); idx.append((k, hi, gi))
print(len(paare), 'Paare,', n, 'aus dem Werk')
tmp = tempfile.mkdtemp(); Aligner().align(A, B, links_filename_fwd=tmp + '/f', links_filename_rev=tmp + '/r', quiet=True)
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
low1 = lambda w: re.sub('[^a-zäöüß]', '', w.lower())
def fuellen(he, de, a):
    low = [low1(w) for w in de]; used = {x for y in a for x in y}
    frei = [k + 1 for k, w in enumerate(he) if k + 1 not in used and re.fullmatch('[וד]?(אמר|אומר|אומרים|אמרו|אמרת)', kons(w))]
    for x, w in enumerate(low):
        if not a[x] and frei and re.fullmatch('sag(t|te|ten|en|e)|sprach|sprich|erwiderten?|lehrten?|heißt', w): a[x] = [frei.pop(0)]
    ende = lambda x: re.search(r'[.,;:?!–—]["“’)\]]*$', de[x]) is not None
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
for k, h, g in ((k, h, g) for k, (q, h, g) in enumerate(paare[:n])): out.setdefault(paare[k][0][0], {}).setdefault(str(paare[k][0][1]), {})[str(paare[k][0][2])] = {'he': h, 'de': g, 'a': [[] for _ in g], 's': [0] * len(g)}
for (k, hi, gi), f, r in zip(idx, open(tmp + '/f'), open(tmp + '/r')):
    if k >= n: break
    (t, c, j), he, de = paare[k]; f, r = P(f), P(r); L, LI = collections.defaultdict(set), collections.defaultdict(set)
    for s, x in gdfa(set(f), set(r)): L[gi[x]].add(hi[s] + 1)
    for s, x in f & r: LI[gi[x]].add(hi[s] + 1)
    nd = len(de); a = [None] * nd
    for x in range(nd - 1, -1, -1):
        cur = LI.get(x) or L.get(x)
        if low1(de[x]) in DET and not LI.get(x) and x + 1 < nd and a[x+1] and not re.search('[.,;:?!–—]$', de[x]): cur = a[x+1]
        a[x] = sorted(cur or [])
    fuellen(he, de, a); out[t][str(c)][str(j)].update(a=a, s=[1 if LI.get(x) else 0 for x in range(nd)])
os.makedirs('vorschlag', exist_ok=True)
for t, C in out.items(): json.dump(C, open(f"vorschlag/{t.replace(' ', '_')}.json", 'w'), ensure_ascii=False)
print({t: len(C) for t, C in out.items()})
