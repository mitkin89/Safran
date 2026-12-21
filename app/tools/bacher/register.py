#!/usr/bin/env python3
"""Bacher, Die Agada der Tannaiten und Amoräer. Bibelstellenregister (Straßburg 1902) -> Verknüpfungen.
Das Register nennt zu jedem Bibelvers die Seiten in T (Agada der Tannaiten I 1884, II 1890), P (Agada der palästinensischen
Amoräer I–III) und B (Agada der babylonischen Amoräer, 1878). Die Seiten werden über die Seitenregister der beiden
Werke (pages.json aus build.py) in Abschnitt:Absatz umgerechnet; T I zählt nach der 1. Auflage (Randzahlen [¹…]).
Aufruf: python3 tools/bacher/register.py SEITEN_REGISTER AUSGABE_TANN AUSGABE_PALAM LINKORDNER [AUSGABE_BAB]   (Ausgabeordner von build.py: pages.json, text.json)
Schreibt die Zeilen in LINKORDNER/<Buch>.tsv (beide Richtungen), ohne vorhandene Zeilen zu ändern; meldet nicht auflösbare Einträge."""
import os, re, sys, glob, json

SRC, PT, PP, LINKS = sys.argv[1:5]
PB = sys.argv[5] if len(sys.argv) > 5 else None
BOOKS = {'Genesis': 'Genesis', 'Exodus': 'Exodus', 'Leviticus': 'Leviticus', 'Numeri': 'Numbers', 'Deuteronomium': 'Deuteronomy',
         'Josua': 'Joshua', 'Richter': 'Judges', 'Samuel I': 'I Samuel', 'Samuel II': 'II Samuel', 'Könige I': 'I Kings', 'Könige II': 'II Kings',
         'Jesaja': 'Isaiah', 'Jeremias': 'Jeremiah', 'Ezekiel': 'Ezekiel', 'Hosea': 'Hosea', 'Joel': 'Joel', 'Amos': 'Amos', 'Obadja': 'Obadiah',
         'Jona': 'Jonah', 'Micha': 'Micah', 'Nachum': 'Nahum', 'Habakkuk': 'Habakkuk', 'Zephanja': 'Zephaniah', 'Chaggai': 'Haggai',
         'Zacharia': 'Zechariah', 'Maleachi': 'Malachi', 'Psalmen': 'Psalms', 'Proverbia': 'Proverbs', 'Hiob': 'Job', 'Hohelied': 'Song of Songs',
         'Ruth': 'Ruth', 'Klagelieder': 'Lamentations', 'Koheleth': 'Ecclesiastes', 'Esther': 'Esther', 'Daniel': 'Daniel', 'Esra': 'Ezra',
         'Nehemia': 'Nehemiah', 'Chronik I': 'I Chronicles', 'Chronik II': 'II Chronicles'}
# Bachers Zählung weicht hier von der hebräischen Zählung der Bibliothek ab (Stellen, die es dort so nicht gibt; am Text geprüft)
HEB = {'Exodus 20:24': 'Exodus 20:21', 'Exodus 20:25': 'Exodus 20:22', 'Jeremiah 30:25': 'Jeremiah 31:1', 'I Chronicles 21:31': 'I Chronicles 22:1'}
TANN, PALAM, BAB = 'Agada der Tannaiten', 'Agada der palästinensischen Amoräer', 'Agada der babylonischen Amoräer'
TT = json.load(open(os.path.join(PT, 'text.json')))['text']; TP = json.load(open(os.path.join(PP, 'text.json')))['text']
PT = json.load(open(os.path.join(PT, 'pages.json'))); PP = json.load(open(os.path.join(PP, 'pages.json')))
TB = json.load(open(os.path.join(PB, 'text.json')))['text'] if PB else []; PGB = json.load(open(os.path.join(PB, 'pages.json')))['I'] if PB else {}
PLAIN = {BAB: [[re.sub(r'<[^>]+>', ' ', x) for x in sec] for sec in TB], TANN: [[re.sub(r'<[^>]+>', ' ', x) for x in sec] for sec in TT], PALAM: [[re.sub(r'<[^>]+>', ' ', x) for x in sec] for sec in TP]}
def refine(work, r, c, v, P, page):
    # Die Seite reicht vom Absatz r bis zum Absatz der nächsten Seite: dort den Absatz suchen, der den Vers nennt („27, 29“)
    nxt = pref(P, page + 1) if str(page + 1) in P else None
    s, a = r; secs = PLAIN[work][s - 1]; last = nxt[1] if nxt and nxt[0] == s else min(len(secs), a + 3)
    pat = re.compile(rf'(?<![\d,]){c}\s*,\s*{v}(?!\d)')
    for j in range(a, last + 1):
        if j <= len(secs) and pat.search(secs[j - 1]): return [s, j]
    return r

def pref(P, n):
    k = n
    while k > 0 and str(k) not in P: k -= 1
    return P.get(str(k)) if k > 0 else None

# Einträge einlesen: (Buch, Kapitel, Vers, Verweistext)
entries, book, report = [], None, []
for fn in sorted(glob.glob(SRC + '/*.txt')):
    for line in open(fn, encoding='utf-8').read().split('\n'):
        if line.startswith('@book'):
            name = re.sub(r'\s+[֐-׿].*$', '', line[5:].strip())
            book = BOOKS.get(name)
            if not book: report.append(f'{fn[-8:-4]}: Buch {name!r} unbekannt')
            continue
        if line.startswith('@') or '\t' not in line or not book: continue
        key, refs = line.split('\t', 1)
        if key == '+':
            if entries: entries[-1][3] += ' ' + refs
            continue
        entries.append([book, key, fn[-8:-4], refs])

links = {}  # Datei -> Zeilen
def add(f, line): links.setdefault(f, []).append(line)
n_ok = n_skip = 0
for book, key, leaf, refs in entries:
    m = re.match(r'^(\d+):(\d+)', key)
    if not m: continue  # ganzes Buch („*“) oder ganzes Kapitel: keine Versverknüpfung
    verse = f'{book} {int(m.group(1))}:{int(m.group(2))}'
    verse = HEB.get(verse, verse)
    sig = vol = None
    for tok in re.findall(r'\b[TPB]\b|\b(?:III|II|I)\b|\d+(?:\[\?\])?', re.sub(r'<[^>]+>', '', refs)):
        if tok in ('T', 'P', 'B'): sig, vol = tok, ('I' if tok == 'B' else None); continue  # B: ein Band
        if tok in ('I', 'II', 'III'): vol = tok; continue
        if '[?]' in tok or not sig or not vol or (sig == 'B' and not PB): n_skip += 1; continue
        page = int(tok)
        if sig == 'B': P, work = PGB, BAB
        else: P = PT['I1'] if (sig == 'T' and vol == 'I') else (PT if sig == 'T' else PP).get(vol, {}); work = TANN if sig == 'T' else PALAM
        r = pref(P, page)
        if r: r = refine(work, r, int(m.group(1)), int(m.group(2)), P, page)
        if not r: n_skip += 1; report.append(f'{leaf}: {verse} {sig} {vol} {page} nicht gefunden'); continue
        n_ok += 1
        add(work, f'{r[0]}:{r[1]}\t{verse}\treference\tTanakh')
        add(book, f'{verse.split(" ")[-1]}\t{work} {r[0]}:{r[1]}\treference\tEigene Texte')
for f, new in links.items():
    p = os.path.join(LINKS, f + '.tsv')
    old = open(p, encoding='utf-8').read().split('\n') if os.path.exists(p) else []
    have = set(old); add_ = [l for l in dict.fromkeys(new) if l not in have]
    if add_: open(p, 'w', encoding='utf-8').write('\n'.join([l for l in old if l] + add_) + '\n')
print(f'{len(entries)} Registereinträge, {n_ok} Seitenverweise verknüpft, {n_skip} übersprungen (ohne Band/Sigle, unsicher)')
open('/tmp/bacherbreg/report.txt', 'w').write('\n'.join(report))
