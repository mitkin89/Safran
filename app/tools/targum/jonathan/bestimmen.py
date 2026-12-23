#!/usr/bin/env python3
"""Aramäische Wörter des Targum Jonathan bestimmen: Vorlage sind die im ETCBC Targum Corpus bestimmten Formen (Onkelos doppelt gewichtet,
Pseudo-Jonathan, Neofiti). Bei mehreren Möglichkeiten entscheiden Vokale und das hebräische Gegenstück (gibt Onkelos dieses Lemma mit dem Lexem wieder?).
  python3 -I tools/targum/jonathan/bestimmen.py --test   Güte an Onkelos selbst messen (jedes Buch ohne sich selbst als Vorlage)"""
import sys, os, re, json, glob, math, collections
A = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
TORA = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy']; TG = {'Onkelos': 3, 'Pseudo-Jonathan': 1, 'Neofiti': 1}
def js(f):
    s = open(os.path.join(A, f), encoding='utf8').read(); return json.loads(s[s.index('=') + 1:].strip().rstrip(';'))
cons = lambda s: re.sub(r'[^א-ת]', '', s)
voc = lambda s: re.sub(r'[^א-תְ-ׇּ]', '', s).replace('ּ', '').replace('ֽ', '')
LEX = js('targum-lex.js')
def heb(html):  # hebräische Wörter: Lemmaschlüssel und Bestimmung des Hauptworts (wie tools/targum/align.py)
    o = []
    for l, m in re.findall(r'<span class="w" data-l="([^"]*)" data-m="([^"]*)"', html):
        ls, ms = l.split('/'), m[1:].split('/'); i = next((k for k, x in enumerate(ls) if re.search(r'\d', x)), None)
        if i is None: o.append(('', '')); continue
        suf = [x for x in ms[i + 1:] if x.startswith('S')]; o.append((ls[i].strip(), m[0] + (ms[i] if i < len(ms) else ms[-1]) + ('/' + suf[0] if suf else '')))
    return o
def west(b): return json.load(open(glob.glob(os.path.join(A, 'bundled/own', b, 'he/Westminster*'))[0], encoding='utf8'))['text']
def corpus():
    IL = js('targum-il.js'); out = []
    for b in TORA:
        he = west(b)
        for t in TG:
            ar = json.load(open(glob.glob(os.path.join(A, 'bundled/own', b, 'other', 'Targum ' + t + '*'))[0], encoding='utf8'))['text']
            for c, ch in enumerate(ar):
                for v, html in enumerate(ch):
                    ws = [w for w in re.split(r'\s+(?![^<]*>)', html or '') if cons(re.sub('<[^>]+>', '', w))]
                    ks = IL[t][b][c][v].split() if v < len(IL[t][b][c]) else []; H = heb(he[c][v]) if v < len(he[c]) else []
                    if len(ks) != len(ws): ks = ['-'] * len(ws)
                    for w, k in zip(ws, ks):
                        p = re.findall(r'data-l="([^"]*)" data-m="([^"]*)">(.*?)</span>', w)
                        if p: out.append((b, t, re.sub('<[^>]+>', '', w), tuple((l, m, cons(x)) for l, m, x in p), [H[int(i) - 1][0] for i in k.split(',')] if k != '-' else []))
    return out
main = lambda a: next((x for x in reversed(a) if not (len(x[2]) <= 1 and x[1].split('.')[0] in ('conj', 'prep', 'art'))), a[-1])
class Modell:
    def __init__(s, rows):
        s.C = collections.defaultdict(collections.Counter); s.V = collections.defaultdict(collections.Counter); s.R = collections.defaultdict(collections.Counter); s.body = collections.defaultdict(collections.Counter)
        for b, t, w, a, hs in rows:
            g = TG[t]; s.C[cons(w)][a] += g; s.V[voc(w)][a] += g; m = main(a)
            for h in hs: s.R[h][m[0]] += g
            s.body[''.join(x[2] for x in a[a.index(m):])][a[a.index(m):]] += g
        s.pre = {'ו': None, 'ד': None, 'ל': None, 'ב': None, 'כ': None, 'מ': None}
        for p in s.pre:
            c = collections.Counter(x for k in s.C for a in s.C[k] for x in a[:1] if x[2] == p and len(a) > 1 and x[1].split('.')[0] in ('conj', 'prep', 'pron')); s.pre[p] = c.most_common(1)[0][0] if c else None
    def cand(s, w):
        k = cons(w); out = {}
        for a, n in s.C.get(k, {}).items(): out[a] = math.log(1 + n) + 1
        for a, n in s.V.get(voc(w), {}).items(): out[a] = out.get(a, 0) + 1.5 * math.log(1 + n)
        if out: return out, 'form'
        for i in range(1, min(4, len(k) - 1)):  # Vorsilben abtrennen, Rest ist belegt
            if k[i - 1] not in s.pre or not s.pre[k[i - 1]]: break
            if k[i:] in s.body and len(k) - i > 1:
                P = tuple(s.pre[x] for x in k[:i])
                for a, n in s.body[k[i:]].items(): out[P + a] = math.log(1 + n) - .5 * i
                return out, 'teil'
        return {}, ''
    def best(s, w, hs):
        C, art = s.cand(w)
        if not C: return None, ''
        def sc(a):
            m = main(a)[0]; x = C[a]
            for h in hs:
                r = s.R.get(h)
                if r: x += 2.2 * math.log(1 + 20 * r[m] / sum(r.values()))
            return x
        a = max(C, key=lambda a: (sc(a), str(a))); o = sorted((sc(x) for x in C if main(x)[0] != main(a)[0]), reverse=True)
        return a, art if not o or sc(a) - o[0] > 1 else art + '?'
if __name__ == '__main__' and '--test' in sys.argv:
    R = corpus(); st = collections.Counter()
    for b in TORA:
        M = Modell([r for r in R if r[0] != b])
        for bb, t, w, a, hs in R:
            if bb != b or t != 'Onkelos': continue
            p, art = M.best(w, hs); st['n'] += 1
            if not p: continue
            st['art ' + art] += 1; x, y = main(p), main(a); st['bestimmt'] += 1; st['lexem'] += x[0] == y[0]; st['lexem ' + art] += x[0] == y[0]
            st['wortart'] += x[1].split('.')[0] == y[1].split('.')[0]; st['ganz'] += [z[:2] for z in p] == [z[:2] for z in a]; st['ganz ' + art] += [z[:2] for z in p] == [z[:2] for z in a]
    n, k = st['n'], st['bestimmt']; print('Onkelos: %d Wörter, bestimmt %.1f %%; davon Lexem richtig %.1f %%, Wortart %.1f %%, ganze Bestimmung %.1f %%' % (n, 100 * k / n, 100 * st['lexem'] / k, 100 * st['wortart'] / k, 100 * st['ganz'] / k))
    for x in ('form', 'form?', 'teil', 'teil?'):
        if st['art ' + x]: print('  %-6s %6d  Lexem %.1f %%  ganz %.1f %%' % (x, st['art ' + x], 100 * st['lexem ' + x] / st['art ' + x], 100 * st['ganz ' + x] / st['art ' + x]))
