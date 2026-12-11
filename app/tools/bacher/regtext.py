#!/usr/bin/env python3
"""Bacher, Die Agada der Tannaiten und Amoräer. Bibelstellenregister (Straßburg 1902) als lesbarer Text.
Ein Abschnitt je biblisches Buch (ein Absatz je Registereintrag: Vers verlinkt auf die Bibel, die Seiten von T und P
auf den Absatz in der Agada der Tannaiten, der palästinensischen bzw. der babylonischen Amoräer),
davor das Vorwort, danach das Namen-Register zur Agada der babylonischen Amoräer. Verlagsanzeigen entfallen.
Aufruf: python3 tools/bacher/regtext.py SEITEN_REGISTER AUSGABE_TANN AUSGABE_PALAM AUSGABE_BAB AUSGABEORDNER  (schreibt text.json, outline.json)"""
import os, re, sys, glob, json, html

SRC, PT, PP, PB, OUT = sys.argv[1:6]
BOOKS = {'Genesis': 'Genesis', 'Exodus': 'Exodus', 'Leviticus': 'Leviticus', 'Numeri': 'Numbers', 'Deuteronomium': 'Deuteronomy',
         'Josua': 'Joshua', 'Richter': 'Judges', 'Samuel I': 'I Samuel', 'Samuel II': 'II Samuel', 'Könige I': 'I Kings', 'Könige II': 'II Kings',
         'Jesaja': 'Isaiah', 'Jeremias': 'Jeremiah', 'Ezekiel': 'Ezekiel', 'Hosea': 'Hosea', 'Joel': 'Joel', 'Amos': 'Amos', 'Obadja': 'Obadiah',
         'Jona': 'Jonah', 'Micha': 'Micah', 'Nachum': 'Nahum', 'Habakkuk': 'Habakkuk', 'Zephanja': 'Zephaniah', 'Chaggai': 'Haggai',
         'Zacharia': 'Zechariah', 'Maleachi': 'Malachi', 'Psalmen': 'Psalms', 'Proverbia': 'Proverbs', 'Hiob': 'Job', 'Hohelied': 'Song of Songs',
         'Ruth': 'Ruth', 'Klagelieder': 'Lamentations', 'Koheleth': 'Ecclesiastes', 'Esther': 'Esther', 'Daniel': 'Daniel', 'Esra': 'Ezra',
         'Nehemia': 'Nehemiah', 'Chronik I': 'I Chronicles', 'Chronik II': 'II Chronicles'}
link_refs_cv = None
TANN, PALAM, BAB = 'Agada der Tannaiten', 'Agada der palästinensischen Amoräer', 'Agada der babylonischen Amoräer'
TT = json.load(open(os.path.join(PT, 'text.json')))['text']; TP = json.load(open(os.path.join(PP, 'text.json')))['text']
PGT = json.load(open(os.path.join(PT, 'pages.json'))); PGP = json.load(open(os.path.join(PP, 'pages.json')))
TB = json.load(open(os.path.join(PB, 'text.json')))['text']; PGB = json.load(open(os.path.join(PB, 'pages.json')))['I']
PLAIN = {BAB: [[re.sub(r'<[^>]+>', ' ', x) for x in sec] for sec in TB], TANN: [[re.sub(r'<[^>]+>', ' ', x) for x in sec] for sec in TT], PALAM: [[re.sub(r'<[^>]+>', ' ', x) for x in sec] for sec in TP]}

def pref(P, n):
    k = n
    while k > 0 and str(k) not in P: k -= 1
    return P.get(str(k)) if k > 0 else None

def refine(work, r, c, v, P, page):
    if c is None: return r
    nxt = pref(P, page + 1) if str(page + 1) in P else None
    s, a = r; secs = PLAIN[work][s - 1]; last = nxt[1] if nxt and nxt[0] == s else min(len(secs), a + 3)
    pat = re.compile(rf'(?<![\d,]){c}\s*,\s*{v}(?!\d)')
    for j in range(a, last + 1):
        if j <= len(secs) and pat.search(secs[j - 1]): return [s, j]
    return r

HEB = {}
for line in open(os.path.join(SRC, '0011.txt'), encoding='utf-8'):
    m = re.match(r'^(.+?)\s+([֐-׿][֐-׿ ]*?)\s*\|', line)
    if m: HEB[m.group(1)] = m.group(2)

def link_refs(refs, c, v):
    """T I 17 62 II 349; P I 107 … → Seitenzahlen als Verweise (Markup wie <b>/<i> bleibt)."""
    out, sig, vol = [], None, None
    for part in re.split(r'(<[^>]+>)', refs):
        if part.startswith('<'): out.append(part); continue
        def tok(m):
            nonlocal sig, vol
            t = m.group(0)
            if t in ('T', 'P', 'B'): sig, vol = t, ('I' if t == 'B' else None); return t  # B: ein Band
            if t in ('I', 'II', 'III'): vol = t; return t
            if not t.isdigit() or not sig or not vol: return t
            page = int(t)
            if sig == 'B': P, work = PGB, BAB
            else: P = PGT['I1'] if (sig == 'T' and vol == 'I') else (PGT if sig == 'T' else PGP).get(vol, {}); work = TANN if sig == 'T' else PALAM
            r = pref(P, page)
            if not r: return t
            r = refine(work, r, c, v, P, page)
            return f'<a class="aref" data-sref="{work} {r[0]}:{r[1]}">{t}</a>'
        out.append(re.sub(r'\b[TPB]\b|\b(?:III|II|I)\b|\d+(?:\[\?\])?', tok, html.escape(part, quote=False).replace('&lt;', '<').replace('&gt;', '>')))
    return ''.join(out)

sections, outline = [], []
def new_section(title):
    sections.append({'title': title, 'paras': []}); outline.append({'head': title, 'items': []})
book = de = None; mode = 'front'; lastch = None; pending_page = ''
for fn in sorted(glob.glob(SRC + '/*.txt')):
    txt = open(fn, encoding='utf-8').read()
    lines = txt.split('\n')
    if any(l.startswith(('@front', '@blank')) for l in lines[:3]): continue
    if re.search(r'^# .*(VERLAG|Verlagskatalog)', txt, re.M) and mode == 'names': break
    m = re.match(r'@page (\S+)', lines[0]); pg = m.group(1) if m else '?'
    pending_page = f'<small>[S. {pg}]</small> ' if pg != '?' else ''
    para_buf = []; cont = [False]
    def flush():
        global pending_page
        if para_buf:
            t = ' '.join(para_buf).strip()
            if t:
                t = html.escape(t, quote=False).replace('&lt;g&gt;', '<i>').replace('&lt;/g&gt;', '</i>').replace('&lt;b&gt;', '<b>').replace('&lt;/b&gt;', '</b>').replace('&lt;i&gt;', '<i>').replace('&lt;/i&gt;', '</i>')
                if cont[0] and sections[-1]['paras']: sections[-1]['paras'][-1] += ' ' + pending_page + t
                else: sections[-1]['paras'].append(pending_page + t)
                pending_page = ''
            cont[0] = False; para_buf.clear()
    for line in lines[1:]:
        if line.startswith('@book'):
            flush()
            name = re.sub(r'\s+[֐-׿].*$', '', line[5:].strip())
            if BOOKS.get(name) != book:
                book, de, lastch = BOOKS[name], name, None
                new_section(f'{name} · {HEB.get(name, "")}'.rstrip(' ·')); mode = 'bible'
            continue
        if line.startswith('#'):
            flush()
            t = line.lstrip('#').strip().rstrip('.')
            if t == 'Vorwort': new_section('Vorwort'); mode = 'front'
            elif t.startswith('Namen-Register'): new_section('Namen-Register zur Agada der babylonischen Amoräer'); mode = 'names'
            elif t in ('Inhalt', 'Anhang'): mode = 'skip'
            elif mode == 'names': sections[-1]['paras'].append(pending_page + f'<b>{html.escape(re.sub(r"</?g>", "", t))}</b>'); pending_page = ''
            continue
        if mode == 'skip' or not sections: continue
        if mode == 'bible' and '\t' in line:
            key, refs = line.split('\t', 1)
            if key == '+':
                ps = sections[-1]['paras']
                ps[-1] += ' ' + link_refs(refs, *link_refs.cv)
                continue
            m = re.match(r'^(\d+)(?::(\d+))?', key)
            if key == '*': head, cv = '<b>(ganzes Buch)</b>', (None, None)
            elif m:
                c, v = int(m.group(1)), (int(m.group(2)) if m.group(2) else None)
                sref = f'{book} {c}' + (f':{v}' if v else '')
                shown = key.replace(':', ', ')
                head, cv = f'<b><a class="aref" data-sref="{sref}">{html.escape(shown)}</a></b>', (c, v)
                if c != lastch:
                    lastch = c; outline[-1]['items'].append({'para': len(sections[-1]['paras']) + 1, 'text': f'Kap. {c}' + (f' (S. {pg})' if pg != '?' else '')})
            else: head, cv = f'<b>{html.escape(key)}</b>', (None, None)
            link_refs.cv = cv
            sections[-1]['paras'].append(pending_page + head + ' — ' + link_refs(refs, *cv)); pending_page = ''
            continue
        if mode == 'names' and '|' in line:
            name, pages = [x.strip() for x in line.split('|', 1)]
            sections[-1]['paras'].append(pending_page + f'{html.escape(name)} — ' + link_refs('B ' + pages, None, None)); pending_page = ''
            continue
        if line.strip() in ('---',) or line.startswith('@'): continue
        if line.strip() == '': flush(); continue
        if line.strip() == '+': cont[0] = True; continue
        para_buf.append(line.strip())
    flush()

text = [s['paras'] for s in sections]
ol = [{'head': o['head'], 'items': [{'ref': f'{i + 1}:{it["para"]}', 'text': it['text']} for it in o['items']] or [{'ref': f'{i + 1}:1', 'text': o['head']}]}
      for i, o in enumerate(outline)]
os.makedirs(OUT, exist_ok=True)
json.dump({'text': text, 'titles': [s['title'] for s in sections]}, open(os.path.join(OUT, 'text.json'), 'w', encoding='utf-8'), ensure_ascii=False)
json.dump(ol, open(os.path.join(OUT, 'outline.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(text), 'Abschnitte,', sum(map(len, text)), 'Absätze,', sum(p.count('class="aref"') for s in text for p in s), 'Verweise')
