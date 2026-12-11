#!/usr/bin/env python3
"""Bezüge (Koreferenz) aus MACULA Hebrew: worauf ein Pronomen, ein Suffix oder das Subjekt eines Verbs verweist.

MACULA (CC BY 4.0) gibt an Wortsegmenten participantref (Pronomen, Suffixe, Demonstrativa) und subjref (Subjekt eines Verbs)
mit der ID des gemeinten Wortes. Hier werden diese Verweise zu Gruppen verbunden („alles, was denselben meint“) und über die
geprüfte OSHB-Ausrichtung der Syntaxsuche (tanakh-syntax/projection.py) auf Safrans Wörter im Westminster-Text abgebildet.
Nur genau ausgerichtete Verse werden übernommen; nichts wird geraten.

Gruppen: ein Verweis mit genau einem Ziel verbindet Quelle und Ziel; Verweise auf mehrere Ziele („wir“ = Jakob und Laban)
machen das Wort zum Mitglied beider Gruppen, ohne sie zu verschmelzen. Gleiche Eigennamen (gleiche Strong-Nummer) werden
innerhalb eines Kapitels verbunden.

Eigene Regel (keine Angabe aus MACULA, ausdrücklich so gewünscht): Ein Nomen mit bestimmtem Artikel („der Haufen“) wird mit der
vorigen Nennung desselben Lemmas (gleiche Strong-Nummer) im selben Kapitel verbunden. So bleibt „der Haufen“ in Gen 31,46–52 eine Sache,
auch wo kein Pronomen die Nennungen verbindet. Abschaltbar mit --ohne-artikelregel.

Ausgabe: app/referents/<Buch>.js mit window.MACULA_REF[<Buch>] = {source, labels:[[Strong, Form]], ch:{c:{"v:i":[[gruppe, art], …]}}}
art: "p" = Pronomen/Suffix, "s" = Subjekt eines Verbs, "n" = genanntes Wort (Name oder Nomen, auf das verwiesen wird)

Aufruf: python3 build.py <macula-hebrew>/WLC/lowfat
"""
import json, re, sys
from collections import defaultdict
from pathlib import Path
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'tanakh-syntax'))
from build import BOOKS, SOURCE, SPAN, VERSION, ROOT, XML_ID, word_ref, letters  # noqa: E402
from projection import load as load_projection, project as project_words  # noqa: E402

STRIP = re.compile(r'[֑-ֽ֯׀׃-׆]')  # Akzente, Meteg, Paseq, Sof pasuq u. a. weg; Vokale bleiben


def build(book, code, chapters, number, src):
    seg = {}        # Segment-ID (ohne „o“) -> (c, v, ordinal, element)
    verses = defaultdict(lambda: defaultdict(dict)); ambiguous = set()
    for chapter in range(1, chapters + 1):
        root = ET.parse(src / f'{number:02}-{code}-{chapter:03}-lowfat.xml').getroot()
        for w in root.iter('w'):
            c, v, n = word_ref(w); form = letters(w.text or '')
            wid = w.attrib[XML_ID][1:]
            seg[wid] = (c, v, n, w)
            if not form: continue
            s = int(wid[-1])
            if verses[c, v][n].setdefault(s, form) != form: ambiguous.add((c, v))
    doc = json.loads((ROOT / 'bundled' / 'own' / book / 'he' / f'{VERSION}.json').read_text(encoding='utf-8'))
    proof_data, proof, tokens, signatures = load_projection(book, doc, SPAN)
    rows = [(f'{c}:{v}', [((c, v, n), ''.join(x for _, x in sorted(ws[n].items()))) for n in sorted(ws)])
            for (c, v), ws in sorted(verses.items()) if (c, v) not in ambiguous]
    projected, verified = project_words(rows, tokens, proof, 'qere')

    def target(wid):  # MACULA-Segment -> (Safran-Ref, Wortindex) oder None
        if wid not in seg: return None
        c, v, n, _ = seg[wid]
        if f'{c}:{v}' not in verified: return None
        locs = projected.get((c, v, n))
        if not locs or len(locs) != 1 or len(locs[0][1]) != 1: return None
        return locs[0][0], locs[0][1][0]

    parent = {}
    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x: parent[x] = parent[parent[x]]; x = parent[x]
        return x
    def union(a, b): parent[find(a)] = find(b)

    links = []  # (Quelle, [Ziele], Art)
    article_links = []  # Nomen, die über die Artikelregel verbunden sind
    for wid, (c, v, n, w) in seg.items():
        for attr, kind in (('participantref', 'p'), ('subjref', 's')):
            ids = [x for x in (w.get(attr) or '').split() if x in seg]
            if ids: links.append((wid, ids, kind))
    for src_id, ids, kind in links:
        if len(ids) == 1: union(src_id, ids[0])
        else:
            for x in ids: find(x)
    # gleiche Eigennamen im selben Kapitel, sofern einer davon schon Ziel eines Verweises ist oder selbst verweist
    referenced = {x for _, ids, _ in links for x in ids}
    by_name = defaultdict(list)
    for wid, (c, v, n, w) in seg.items():
        if w.get('type') == 'proper' and w.get('strongnumberx'): by_name[c, w.get('strongnumberx')].append(wid)
    for ids in by_name.values():
        if any(x in referenced for x in ids):
            for x in ids[1:]: union(ids[0], x)

    # eigene Regel: bestimmtes Nomen -> vorige Nennung desselben Lemmas im Kapitel
    if ARTICLE_RULE:
        order = sorted(seg)  # IDs: Buch, Kapitel, Vers, Wort, Segment – in Textfolge
        last = {}  # (Kapitel, Strong) -> letzte Nennung
        for k, wid in enumerate(order):
            c, v, n, w = seg[wid]
            if w.get('class') != 'noun' or w.get('type') == 'proper' or not w.get('strongnumberx'): continue
            key = (c, w.get('strongnumberx'))
            prev = order[k - 1] if k else None
            definite = prev is not None and seg[prev][3].get('class') == 'art' and seg[prev][:3] == (c, v, n)
            if definite and key in last:
                union(wid, last[key]); article_links.append(wid); article_links.append(last[key])
            last[key] = wid
    members = defaultdict(set)  # Gruppe -> Segmente
    for x in article_links: members[find(x)].add(x)
    for src_id, ids, kind in links:
        for x in ids: members[find(x)].add(x)
        if len(ids) == 1: members[find(src_id)].add(src_id)
    for ids in by_name.values():
        for x in ids:
            if x in parent: members[find(x)].add(x)
    # Bezeichnung: häufigster Eigenname, sonst erstes Nomen der Gruppe
    groups = []; gid = {}
    for root_id, segs in members.items():
        names = defaultdict(int); nouns = []
        for x in segs:
            w = seg[x][3]
            if w.get('type') == 'proper': names[(w.get('strongnumberx'), STRIP.sub('', w.get('lemma') or ''))] += 1
            elif w.get('class') == 'noun': nouns.append((x, w))
        if names: label = max(names, key=names.get)
        elif nouns: w = min(nouns)[1]; label = (w.get('strongnumberx'), STRIP.sub('', w.get('lemma') or ''))
        else: continue  # nur Pronomen ohne Nomen: nichts Sinnvolles zu zeigen
        gid[root_id] = len(groups); groups.append(list(label))
    out = defaultdict(lambda: defaultdict(set))
    def add(x, kind, g):
        t = target(x)
        if t: out[t[0].split(':')[0]][t[0].split(':')[1] + ':' + str(t[1])].add((g, kind))
    for src_id, ids, kind in links:
        for x in ids:
            r = find(x)
            if r in gid: add(src_id, kind, gid[r]); add(x, 'n', gid[r])
    for ids in by_name.values():
        for x in ids:
            r = find(x)
            if r in gid and r in members and x in members[r]: add(x, 'n', gid[r])
    for x in article_links:
        r = find(x)
        if r in gid: add(x, 'n', gid[r])
    # pro Wort und Gruppe nur eine Art (Pronomen/Subjekt vor Nennung)
    ch = {}
    for c in sorted(out, key=int):
        ch[c] = {}
        for k in sorted(out[c], key=lambda s: tuple(map(int, s.split(':')))):
            best = {}
            for g, kind in out[c][k]:
                if g not in best or best[g] == 'n': best[g] = kind
            ch[c][k] = [[g, best[g]] for g in sorted(best)]
    payload = dict(source=SOURCE, labels=groups, ch=ch)
    text = 'window.MACULA_REF=window.MACULA_REF||{};window.MACULA_REF[' + json.dumps(book) + ']=' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n'
    (ROOT / 'referents' / f'{book}.js').write_text(text, encoding='utf-8')
    words = sum(len(x) for x in ch.values())
    print(f'{book}: {len(verified)}/{len(rows)} Verse ausgerichtet, {len(groups)} Gruppen, {words} Wörter mit Bezug, {len(text)//1024} KB', flush=True)


ARTICLE_RULE = True


def main():
    global ARTICLE_RULE
    args = [a for a in sys.argv[1:] if a != '--ohne-artikelregel']
    ARTICLE_RULE = '--ohne-artikelregel' not in sys.argv
    src = Path(args[0])
    only = set(args[1:])
    for number, (book, code, chapters) in enumerate(BOOKS, start=1):
        if not only or book in only: build(book, code, chapters, number, src)


if __name__ == '__main__':
    main()
