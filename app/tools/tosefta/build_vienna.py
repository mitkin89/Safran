"""Tosefta according to codex Vienna (ÖNB Cod. hebr. 20) as its own Hebrew version in Safran.

Usage: python3 build_vienna.py MISHNAH_DATA_CHECKOUT [--segment LIEBERMAN_DIR]

Source: Digital Mishnah (umd-mith/mishnah-data, pinned commit) tosefta/ref-t.xml, the project's word-by-word
transcription of the Vienna manuscript (S00040); where the manuscript has a gap the project fills in words
from another source (P120724), which are marked here.

The text keeps the manuscript's spelling and abbreviations. Editorial signs:
  ⟦ ⟧ struck out in the manuscript (delSpan)    ⸂ ⸃ added by a later hand (addSpan)
  [ ] damaged, […] lost letters (damageSpan)     ⸢ ⸣ uncertain reading (? in the transcription)
  ⟨ ⟩ not from the Vienna manuscript: gap filled by the project from P120724

So that it can stand next to Sefaria's version, the text is divided like that version: Lieberman's edition
(Tosefta X (Lieberman)) for Zeraim to Bava Batra, the public-domain text (Tosefta X) for the rest. The words
are aligned by consonants over the whole tractate and each Vienna word goes to the halakha of its aligned
counterpart; the division is stored in vienna-segmentation.json (word ids -> refs), so the build is
reproducible without the comparison texts. With --segment the division is computed anew; Lieberman's text is
read from Sefaria API files in LIEBERMAN_DIR and never written out.
"""
import sys, re, json, gzip, hashlib, difflib, os
from collections import defaultdict
from pathlib import Path
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]
COMMIT = '39389be30e93032d722e8dd3b7bcdfe15e76a421'
VERSION = 'Codex Vienna (ÖNB Cod. hebr. 20), Digital Mishnah transcription'
SEG = HERE / 'vienna-segmentation.json'
FIN = str.maketrans('ךםןףץ', 'כמנפצ')
def cons(s): return re.sub('[^א-ת]', '', s or '').translate(FIN)
def skel(s): c = cons(s); return c[0] + re.sub('[וי]', '', c[1:]) if c else ''
TOK = re.compile(r'<[^>]+>|[^<]+')

def span_aliases(xml):
    """Match the two prefixes used for the same numbered TEI endpoint in ref-t.

    A literal ID always wins. Only pair unique, unclaimed anchors of the
    expected type that occur later in the same halakha.
    """
    starts, ends = defaultdict(list), defaultdict(list)
    kinds = {'delSpan': 'del', 'addSpan': 'add', 'damageSpan': 'gap'}
    block = 0
    for m in re.finditer(r'<(ab|delSpan|addSpan|damageSpan|anchor|pc)\b[^>]*>', xml):
        tag = m[1]
        if tag == 'ab':
            block += 1
            continue
        attrs = dict(re.findall(r'([\w:]+)="([^"]*)"', m[0]))
        if tag in kinds:
            target = attrs.get('spanTo', '')
            if target.startswith('#'):
                starts[target[1:]].append((block, m.start(), kinds[tag]))
        elif 'xml:id' in attrs:
            ends[attrs['xml:id']].append((block, m.start(), attrs.get('type') if tag == 'anchor' else None))

    aliases = {}
    for key, spans in starts.items():
        match = re.fullmatch(r'(wit|S00040)\.(tt[0-9]+)', key)
        if not match or key in ends or len(spans) != 1:
            continue
        other = ('wit.' if match[1] == 'S00040' else 'S00040.') + match[2]
        if other in starts or len(ends.get(other, ())) != 1:
            continue
        start_block, start, kind = spans[0]
        end_block, end, anchor_type = ends[other][0]
        if start_block == end_block and start < end and kind == anchor_type:
            aliases[key] = other
    return aliases


def parse(xml):
    """Tractate id (O.T) -> list of (word id, ref C:H, rendered word, alignment key)."""
    aliases = span_aliases(xml)
    out = {}; state = {'del': set(), 'add': set(), 'dmg': set()}
    in_w = skip = 0; head = False; wid = src = None; buf = []; ab = None
    for t in TOK.findall(xml):
        if t.startswith('<'):
            name = re.match(r'</?([\w:]+)', t); name = name.group(1) if name else ''
            closing = t.startswith('</'); empty = t.endswith('/>')
            if name == 'ab' and not closing:
                ab = re.search(r'xml:id="ref-t\.(\d+)\.(\d+)\.(\d+)\.(\d+)"', t); head = False
                for v in state.values(): v.clear()   # a span never runs past its halakha
            elif name in ('head', 'trailer') and not empty: head = not closing
            elif name == 'expan' and not empty: skip = 0 if closing else 1
            elif name == 'w' and not closing:
                in_w = 1; buf = []; m1 = re.search(r'xml:id="([^"]+)"', t); m2 = re.search(r'corresp="([A-Z0-9]+)', t); wid = m1.group(1) if m1 else ''; src = m2.group(1) if m2 else ''
                if state['del']: buf.append('⟦')
                if state['add']: buf.append('⸂')
                if state['dmg']: buf.append('[')
            elif name == 'w' and closing:
                if state['dmg']: buf.append(']')
                if state['add']: buf.append('⸃')
                if state['del']: buf.append('⟧')
                in_w = 0; skip = 0
                if head or not ab or not wid.startswith('ref-t.') or '.H.' in wid: continue
                word = ''.join(buf)
                word = word.replace('[]', '[…]').replace('⟦⟧', '').replace('⸂⸃', '')
                word = re.sub(r'\?([^?\s]+)\?', r'⸢\1⸣', word).replace('?', '')
                key = skel(re.sub('⟦[^⟧]*⟧', '', word))
                o = ab.group(1) + '.' + ab.group(2)
                out.setdefault(o, []).append((wid, ab.group(3) + ':' + ab.group(4), word, key, src != 'S00040' and src != 'S000040'))
            elif name in ('delSpan', 'addSpan', 'damageSpan'):
                k = {'delSpan': 'del', 'addSpan': 'add', 'damageSpan': 'dmg'}[name]
                target = re.search(r'spanTo="#([^"]+)"', t)
                if not target: continue
                if in_w and not state[k]: buf.append({'del': '⟦', 'add': '⸂', 'dmg': '['}[k])
                state[k].add(aliases.get(target[1], target[1]))
            elif name in ('anchor', 'pc'):
                # Sotah 12:5 points to the unitEnd punctuation itself.
                aid = re.search(r'xml:id="([^"]+)"', t)
                for k, open_ in state.items():
                    if aid and aid.group(1) in open_:
                        open_.discard(aid.group(1))
                        if in_w and not open_: buf.append({'del': '⟧', 'add': '⸃', 'dmg': ']'}[k])
        elif in_w and not skip:
            buf.append(re.sub(r'\s+', '', t))
    return out

def words_of(text):
    """Halakha words of a Sefaria-shaped text: list of (chapter, halakha, key)."""
    out = []
    for ci, ch in enumerate(text, 1):
        for hi, h in enumerate(ch or [], 1):
            for w in re.sub(r'<[^>]+>', ' ', h or '').split():
                k = skel(w)
                if k: out.append((ci, hi, k))
    return out

def segment(vw, target):
    """Assign each Vienna word the halakha of its aligned target word; unmatched words follow their neighbour.
    Aligned piecewise (one Vienna halakha against a moving window of the target), which keeps difflib exact."""
    tw = words_of(target); tk = [t[2] for t in tw]; at = [None] * len(vw); ptr = 0; i = 0
    while i < len(vw):
        j = i
        while j < len(vw) and vw[j][1] == vw[i][1]: j += 1
        q = [w[3] for w in vw[i:j]]; lo = max(0, ptr - 50); hi = min(len(tk), ptr + 3 * len(q) + 300)
        sm = difflib.SequenceMatcher(None, q, tk[lo:hi], autojunk=False); blocks = [b for b in sm.get_matching_blocks() if b.size]
        # Keep only blocks in a plausible run: drop isolated single-word hits far from the main blocks.
        solid = [b for b in blocks if b.size >= 3] or sorted(blocks, key=lambda b: -b.size)[:1]
        if solid:
            a0 = min(b.b for b in solid) - 2 * len(q); a1 = max(b.b + b.size for b in solid) + 2 * len(q)
            for b in blocks:
                if a0 <= b.b <= a1:
                    for k in range(b.size): at[i + b.a + k] = tw[lo + b.b + k][:2]
            ptr = lo + max(b.b + b.size for b in solid)
        i = j
    first = next((x for x in at if x), (1, 1)); last = first; res = []
    for x in at:
        if x and x >= last: last = x
        res.append(last)
    return res

def main(data, lieb_dir=None):
    data = Path(data); xml = (data / 'tosefta/ref-t.xml').read_text()
    T = parse(xml)
    PD = json.loads(gzip.decompress((ROOT / 'tools/mishnah/sources/tosefta-public-domain-all.json.gz').read_bytes()))
    idx = json.loads((HERE / 'vienna-targets.json').read_text())          # title -> {heTitle, categories, shape}
    seg = json.loads(SEG.read_text()) if SEG.exists() and not lieb_dir else {}
    mf = ROOT / 'bundled/manifest.json'; manifest = json.loads(mf.read_text()); stats = {}
    by_rel = {e['rel']: e for e in manifest['items'] if 'rel' in e}
    for o, vw in sorted(T.items(), key=lambda x: [int(y) for y in x[0].split('.')]):
        pd = PD.get('ref-t.' + o)
        if not pd: continue
        lt = pd['title'] + ' (Lieberman)'; title = lt if lt in idx and idx[lt].get('lieberman') else pd['title']
        meta = idx[title]; src_title = title; title = meta.get('title', title)
        if lieb_dir:
            target = pd['text']
            if src_title == lt: target = json.loads((Path(lieb_dir) / (lt.replace(' ', '_') + '.json')).read_text())['versions'][0]['text']
            refs = segment(vw, target); seg[o] = {'title': src_title, 'refs': [f'{c}:{h}' for c, h in refs]}
        refs = seg[o]['refs']; assert len(refs) == len(vw), o
        text = [[''] * n for n in meta['shape']]
        runs = {}
        for (wid, pref, word, key, supplied), ref in zip(vw, refs):
            c, h = map(int, ref.split(':')); runs.setdefault((c, h), []).append((word, supplied))
        for (c, h), ws in runs.items():
            parts = []; open_ = False
            for word, supplied in ws:
                if supplied and not open_: word = '⟨' + word; open_ = True
                elif not supplied and open_: parts[-1] += '⟩'; open_ = False
                parts.append(word)
            if open_: parts[-1] += '⟩'
            text[c - 1][h - 1] = ' '.join(parts)
        doc = {'language': 'he', 'actualLanguage': 'he', 'title': title, 'heTitle': meta['heTitle'], 'versionTitle': VERSION,
               'versionSource': f'https://github.com/umd-mith/mishnah-data/blob/{COMMIT}/tosefta/ref-t.xml',
               'license': 'Digital Mishnah (the file carries no licence statement of its own)',
               'attribution': 'Transcription of codex Vienna, Österreichische Nationalbibliothek Cod. hebr. 20: Digital Mishnah / Hayim Lapin, University of Maryland. Divided into halakhot like ' + ('Lieberman’s edition' if src_title == lt else 'the public-domain text') + ' by automatic word alignment.',
               'versionNotes': '⟦ ⟧ gestrichen · ⸂ ⸃ von späterer Hand ergänzt · [ ] beschädigt, […] Buchstaben verloren · ⸢ ⸣ unsichere Lesung · ⟨ ⟩ nicht aus der Wiener Handschrift: Lücke, vom Projekt aus P120724 ergänzt',
               'categories': meta['categories'], 'sectionNames': ['Chapter', 'Halakhah'], 'direction': 'rtl', 'isSource': True, 'isPrimary': False,
               'text': text}
        rel = f'own/{title}/he/{VERSION}.json'; p = ROOT / 'bundled' / rel; p.parent.mkdir(parents=True, exist_ok=True)
        b = (json.dumps(doc, ensure_ascii=False, indent=1) + '\n').encode(); p.write_bytes(b)
        entry = {'rel': rel, 'title': title, 'heTitle': meta['heTitle'], 'language': 'Hebrew', 'versionTitle': VERSION,
                 'categories': meta['categories'], 'kind': 'he', 'hash': hashlib.sha1(b).hexdigest()}
        if rel in by_rel:
            by_rel[rel].update(entry)
        else:
            manifest['items'].append(entry)
        stats[title] = {'words': len(vw), 'supplied': sum(1 for w in vw if w[4]), 'halakhot': sum(1 for ch in text for h in ch if h)}
    mf.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
    if lieb_dir: SEG.write_text(json.dumps(seg, ensure_ascii=False, separators=(',', ':')) + '\n')
    tot = {k: sum(s[k] for s in stats.values()) for k in ['words', 'supplied', 'halakhot']}; tot['tractates'] = len(stats)
    print(json.dumps(tot)); return stats

if __name__ == '__main__':
    a = sys.argv[1:]; lieb = a[a.index('--segment') + 1] if '--segment' in a else None
    main(a[0], lieb)
