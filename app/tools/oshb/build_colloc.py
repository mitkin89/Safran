#!/usr/bin/env python3
"""Wortverbindungen im Status constructus je Westminster-Lemma: ein Nomen im Constructus und das unmittelbar folgende
Nomen oder der folgende Eigenname (דְּבַר־יְהוָה, בֵּית־אֵל), gezählt im mitgelieferten Westminster Leningrad Codex.

Schreibt oshb-colloc.js: window.OSHB_COLLOC = {lemma: [[side, other, count, surface, ref, de, en], ...]}
  side 'r' = dieses Lemma steht im Constructus, der andere folgt, 'l' = dieses Lemma ist das folgende Wort; surface = häufigste Schreibung
  des Paares (ohne Akzente, mit Vokalen, Maqaf bleibt); ref = erste Fundstelle; de/en = häufigste Wiedergabe des Paares bei Zunz und in der JPS
  (1985) nach der Wortzuordnung (interlin/, jps-il/), gezählt an den Stellen mit dieser Schreibung, sonst an allen; '' ohne Zuordnung.
Aufruf: python3 tools/oshb/build_colloc.py
"""
import json, re, collections, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
SPAN = re.compile(r'<span class="w" data-l="([^"]*)" data-m="([^"]*)">([^<]*)</span>')
ACC = re.compile('[֑-ֽ֯׀׃ׅ׆]')
MIN, TOP = 1, 20
pairs = collections.Counter(); surf = collections.defaultdict(collections.Counter); first = {}
manifest = json.loads((root / 'bundled/manifest.json').read_text(encoding='utf-8'))

def main_seg(m):  # Hauptwort-Segment: das letzte, das kein Suffix (Sp1cs …) ist; Vorsilben (R/, C/, Td/) stehen davor
    segs = [x for x in m[1:].split('/') if not x.startswith('S')]
    return segs[-1] if segs else m[1:].split('/')[-1]

def pos_of(m):
    seg = main_seg(m)
    if seg.startswith('Np'): return 'Np'
    return seg[0]

def state_of(m):  # Zustand des Hauptwortes bei Nomen: a absolut, c Constructus, d bestimmt
    seg = main_seg(m)
    return seg[-1] if seg.startswith('N') and len(seg) >= 5 and not seg.startswith('Np') else ''

def lade(pfad):  # window.X["Buch"]={…}; -> dict
    if not pfad.exists(): return {}
    t = pfad.read_text(encoding='utf-8'); i = t.rindex('"]={') + 3 if '"]={' in t else t.index('={') + 1
    return json.loads(t[i:].rstrip().rstrip(';'))
ART = {'de': re.compile(r"^(?:und|aber|die|der|das|den|dem|des|ein|eine|einen|einem|einer|eines)\s+(?=\S)", re.I), 'en': re.compile(r"^(?:and|the|an|a)\s+(?=\S)", re.I)}
RAND = ' ,.;:!?()[]„“”"»«—–-'
def wiedergabe(segs, i, lang):  # Text der Segmente, die genau diese beiden Wörter (i, i+1; ab 1 gezählt) übersetzen und nebeneinander stehen
    teile = [(k, set(x[0]), x[1]) for k, x in enumerate(segs) if set(x[0]) & {i, i + 1}]
    if not teile or any(not (x <= {i, i + 1}) for _, x, _ in teile) or set().union(*(x for _, x, _ in teile)) != {i, i + 1}: return ''
    if teile[-1][0] - teile[0][0] != len(teile) - 1: return ''
    t = re.sub(r'\s+', ' ', ' '.join(x for _, _, x in teile)).strip(RAND)
    if re.search(r'[.;:!?—]', t): return ''
    while ART[lang].match(t): t = ART[lang].sub('', t)
    t = t.replace('sraél', 'sraël')
    return t
PRAEP = re.compile(r"^(?:in|im|an|am|zu|zum|zur|nach|von|vom|bei|beim|auf|aus|mit|für|durch|to|of|from|by|with|for|at|on|into)\s+(?:(?:the|das|den|dem|der|die)\s+)?", re.I)
def waehle(c, vorsilbe, lang):  # häufigste Wiedergabe; steht im Hebräischen keine Vorsilbe, lieber die ohne Präposition („Haus des Ewigen“ statt „in das Haus des Ewigen“)
    if not c: return ''
    t, n = c.most_common(1)[0]
    if not vorsilbe and PRAEP.match(t):
        ohne = [(m, x) for x, m in c.items() if not PRAEP.match(x)]
        if ohne and max(ohne)[0] * 4 >= n: n, t = max(ohne, key=lambda y: y[0])
    if lang != 'de': return t
    erst, *rest = t.split(' ')  # lieber die Grundform: „Haus des Ewigen“ statt „Hauses des Ewigen“, „Stämme“ statt „Stämmen“
    grund = [x for x in c if x.split(' ')[1:] == rest and re.fullmatch(re.escape(x.split(' ')[0]) + '(?:e?s|n)', erst)]
    return min(grund, key=len) if grund else t
mitvor = collections.Counter()
ren = {'de': collections.defaultdict(collections.Counter), 'en': collections.defaultdict(collections.Counter)}

for e in manifest['items']:
    if not (e.get('versionTitle') or '').startswith('Westminster'): continue
    doc = json.loads((root / 'bundled' / e['rel']).read_text(encoding='utf-8'))
    datei = e['title'].replace(' ', '_') + '.js'
    IL = {'de': lade(root / 'interlin' / datei).get('Zunz', {}), 'en': lade(root / 'jps-il' / datei)}
    for ci, ch in enumerate(doc['text']):
        for vi, verse in enumerate(ch):
            ws = []
            for m in SPAN.finditer(verse):
                ws.append((m.group(1).split('/')[-1], pos_of(m.group(2)), ACC.sub('', m.group(3)), m.start(), m.end(), state_of(m.group(2)), '/' in re.sub(r'/S[^/]*$', '', m.group(2)), '/Sp' in m.group(2)))  # a[7]: Pronominalsuffix (שְׁמוֹ „sein Name“) steht nicht im Constructus zum nächsten Wort
            for i in range(len(ws) - 1):
                a, b = ws[i], ws[i + 1]
                if a[1] != 'N' or a[5] != 'c' or a[7] or b[1] not in ('N', 'Np') or a[0] == b[0]: continue
                glue = verse[a[4]:b[3]]
                sep = '־' if '־' in glue else ' '
                k = (a[0], b[0])
                pairs[k] += 1
                surf[k][a[2] + sep + b[2]] += 1
                if a[6]: mitvor[(k, a[2] + sep + b[2])] += 1
                for lang, D in IL.items():
                    t = wiedergabe(D.get(f'{ci + 1}:{vi + 1}') or [], i + 1, lang)
                    if t: ren[lang][(k, a[2] + sep + b[2])][t] += 1; ren[lang][k][t] += 1
                first.setdefault((k, a[2] + sep + b[2]), f"{e['title']} {ci + 1}:{vi + 1}")
per = collections.defaultdict(list)
for (a, b), n in pairs.items():
    if n < MIN: continue
    s = surf[(a, b)].most_common(1)[0][0]
    r = first[((a, b), s)]
    g = [next((waehle(c, mitvor[((a, b), s)], lang) for c in (ren[lang][((a, b), s)], ren[lang][(a, b)]) if c), '') for lang in ('de', 'en')]
    per[a].append(['r', b, n, s, r, *g])
    per[b].append(['l', a, n, s, r, *g])
out = {k: sorted(v, key=lambda x: -x[2])[:TOP] for k, v in per.items()}
txt = '// Wortverbindungen im Status constructus je Westminster-Lemma (auch einmalige Verbindungen); tools/oshb/build_colloc.py\nwindow.OSHB_COLLOC=%s;\n' % json.dumps(out, ensure_ascii=False, separators=(',', ':'))
(root / 'oshb-colloc.js').write_text(txt, encoding='utf-8')
print(len(out), 'Lemmata', len(txt) // 1024, 'KB')
for lem in ('1697',):
    for r in out.get(lem, []): print(r)
