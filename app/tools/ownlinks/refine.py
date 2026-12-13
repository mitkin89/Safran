#!/usr/bin/env python3
"""Grobe Verknüpfungen eigener Texte verfeinern: Ein Verweis wie „Gen. r. c. 17“ oder „Schabbat 31a“ zeigt nur auf ein Kapitel / ein Daf.
Steht neben der Stellenangabe im eigenen Text ein hebräisches Zitat, wird es mit den Abschnitten dieses Kapitels (Sefaria, hebräisch)
verglichen; ist ein Abschnitt klar der beste, zeigt die Verknüpfung auf ihn („Bereshit Rabbah 17:4“), sonst bleibt sie beim Kapitel.

Schritte:  node tools/ownlinks/refine-collect.js > coarse.json      (Kandidaten mit hebräischem Umfeld)
           python3 tools/ownlinks/refine.py coarse.json CACHE        (CACHE: Ordner mit Sefarias Ausgaben „<Buch>.json“, hebräisch „merged“)
Ergebnis: tools/ownlinks/refined.tsv (eigener Text, Stelle, grobes Ziel, feines Ziel, Wertung) – build.js wendet die Tabelle an;
          dieses Skript ersetzt außerdem die Zeilen in bundled/links (beide Richtungen)."""
import json, math, os, re, sys, collections

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
cand = json.load(open(sys.argv[1], encoding='utf-8'))
CACHE = sys.argv[2]
FIN = str.maketrans('ךםןףץ', 'כמנפצ')
STOP = set('של את על אמר אמרו רבי רב לו לא הוא היא מה זה זו אם כי אלא כך אין עד כל היה הי לה להם אותו ומה שנ שנאמר דכתיב כתיב ואומר אומר הדא הדה הוא דכתיב אף גם או בן בר ביה ליה מן עם אל לך לי יש אני אתה תני תנא'.split())


def key(w):
    w = w.translate(FIN)
    return w[0] + re.sub('[וי]', '', w[1:]) if len(w) > 1 else w


def toks(s):
    s = re.sub(r'<[^>]+>', ' ', s)
    s = re.sub(r'[֑-ׇ]', '', s)
    s = re.sub(r'["\'׳״]', '', s)
    ws = [w for w in re.findall(r'[א-ת]+', s) if len(w) >= 2 and w not in STOP]
    return [key(w) for w in ws]


books = {}
def book(b):
    if b not in books:
        p = os.path.join(CACHE, b + '.json')
        try: books[b] = json.load(open(p, encoding='utf-8'))['text']
        except Exception: books[b] = None
    return books[b]


def unit(target):
    m = re.match(r'^(.+?) (\d+)([ab]?)$', target)
    title, n, ab = m.groups()
    base, _, part = title.partition(', ')
    t = book(base)
    if t is None: return None
    if isinstance(t, dict): t = t.get(part) if part else t.get('', t.get('default'))
    elif part: return None
    if not isinstance(t, list): return None
    i = (int(n) - 1) * 2 + (ab == 'b') if ab else int(n) - 1
    if i < 0 or i >= len(t) or not isinstance(t[i], list): return None
    leaves = []
    def walk(x, addr):
        if isinstance(x, list):
            for k, y in enumerate(x): walk(y, addr + [k + 1])
        elif isinstance(x, str) and x.strip(): leaves.append((addr, x))
    walk(t[i], [])
    return leaves


done, kept, out = {}, 0, []
for c in cand:
    ctx = [w for w in toks(c['he'].replace('|', ' '))]
    if len(ctx) < 3: continue
    k = (c['t'])
    if k not in done:
        lv = unit(c['t'])
        if not lv or len(lv) < 2: done[k] = None
        else:
            segs = [(a, toks(x)) for a, x in lv]
            df = collections.Counter(w for _, ts in segs for w in set(ts))
            done[k] = (segs, df)
    u = done[k]
    if not u: continue
    segs, df = u
    N = len(segs)
    cset = set(ctx)
    cbig = set(zip(ctx, ctx[1:]))
    sc = []
    for a, ts in segs:
        sh = cset & set(ts)
        s = sum(math.log((N + 1) / (df[w] + 0.5)) for w in sh)
        big = len(cbig & set(zip(ts, ts[1:])))
        sc.append((s + 1.5 * big, len(sh), big, a))
    sc.sort(key=lambda x: -x[0])
    b1, b2 = sc[0], (sc[1] if len(sc) > 1 else (0, 0, 0, None))
    if b1[0] < 6 or b1[1] < 3 or (b1[2] < 1 and (b1[0] < 9 or b1[0] < 2 * b2[0])): continue  # ohne gemeinsames Wortpaar nur bei deutlichem Vorsprung
    adr = b1[3]
    if b1[0] < 1.5 * b2[0]:
        # zwei benachbarte Abschnitte (Zitat über die Grenze): als Bereich, sonst unentschieden
        if b2[3] and len(adr) == 1 and abs(b2[3][0] - adr[0]) == 1 and b2[0] >= 0.6 * b1[0] and (len(sc) < 3 or b2[0] >= 1.5 * sc[2][0]):
            lo, hi = sorted([adr[0], b2[3][0]]); fine = f"{c['t']}:{lo}-{hi}"
        else: continue
    else: fine = c['t'] + ':' + ':'.join(map(str, adr))
    out.append((c['f'], c['src'], c['t'], fine, round(b1[0], 1)))
# zweiter Weg (nur Bacher): kein brauchbares Zitat, aber der Absatz steht im Kapitel über einen Gelehrten – kommt sein Name
# in genau einem Abschnitt (oder zwei benachbarten) des Kapitels vor, zeigt die Verknüpfung dorthin
import bisect
CN = json.load(open(os.path.join(ROOT, 'tools', 'bacher', 'chapter-names.json'), encoding='utf-8'))
have = {(f, s_, t) for f, s_, t, *_ in out}
def wseq(s):
    s = re.sub(r'<[^>]+>', ' ', s); s = re.sub(r'[\u0591-\u05C7]', '', s)
    s = re.sub(r"(^|[^א-ת])ר['׳](?=\s)", r'\1רבי', s); s = re.sub(r'["\'׳״]', '', s)
    return ' ' + ' '.join(key(w) for w in re.findall(r'[א-ת]+', s)) + ' '
nn = 0
for c in cand:
    if c['f'] not in CN or (c['f'], c['src'], c['t']) in have: continue
    try: sp = tuple(map(int, c['src'].split(':')[:2]))
    except ValueError: continue
    ch = CN[c['f']]; i = bisect.bisect_right([(x[0], x[1]) for x in ch], sp) - 1
    if i < 0: continue
    forms = [wseq(h) for h in ch[i][2] if len(h.split()) >= 2]
    if not forms: continue
    lv = unit(c['t'])
    if not lv or len(lv) < 2: continue
    hit = [a for a, x in lv if any(fm in wseq(x) for fm in forms)]
    if len(hit) == 1: fine = c['t'] + ':' + ':'.join(map(str, hit[0]))
    elif len(hit) == 2 and len(hit[0]) == 1 and hit[1][0] - hit[0][0] == 1: fine = f"{c['t']}:{hit[0][0]}-{hit[1][0]}"
    else: continue
    out.append((c['f'], c['src'], c['t'], fine, 'Name')); nn += 1
print(f'über den Namen des Gelehrten: {nn}', file=sys.stderr)
print(f'Kandidaten {len(cand)}, verfeinert {len(out)}', file=sys.stderr)
with open(os.path.join(os.path.dirname(__file__), 'refined.tsv'), 'w', encoding='utf-8') as f:
    f.write('# eigener Text\tStelle\tgrobes Ziel\tfeines Ziel\tWertung – erzeugt von tools/ownlinks/refine.py\n')
    for r in out: f.write('\t'.join(map(str, r)) + '\n')

# ---------- in bundled/links anwenden (beide Richtungen) ----------
def safe(s):
    s = re.sub(r'[\\:*?"<>|\x00-\x1f/]', '_', s or '_')
    s = re.sub(r'^\.+$', '_', s); s = re.sub(r'[. ]+$', '', s)[:150]
    return s or '_'

by_file = collections.defaultdict(dict)  # Datei -> {alte Zeile ohne Kategorie: neue erste zwei Spalten}
for f, src, coarse, fine, _ in out:
    tb, tt = coarse.rsplit(' ', 1)
    by_file[safe(f)][(src, coarse)] = (src, fine)
    by_file[safe(tb)][(tt, f'{f} {src}')] = (fine.rsplit(' ', 1)[1], f'{f} {src}')
n = 0
for fn, rep in by_file.items():
    p = os.path.join(ROOT, 'bundled', 'links', fn + '.tsv')
    if not os.path.exists(p): continue
    lines = open(p, encoding='utf-8').read().split('\n')
    seen, new = set(), []
    for l in lines:
        c = l.split('\t')
        if len(c) >= 2 and (c[0], c[1]) in rep:
            c[0], c[1] = rep[(c[0], c[1])]; l = '\t'.join(c); n += 1
        if l and l in seen: continue
        seen.add(l); new.append(l)
    open(p, 'w', encoding='utf-8').write('\n'.join(new).rstrip('\n') + '\n')
print(f'ersetzte Zeilen in bundled/links: {n}', file=sys.stderr)
