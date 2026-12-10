#!/usr/bin/env python3
"""Bacher, Die Agada der Tannaiten I (2. Aufl. 1903): Seitentranskriptionen -> Safran-Text und Gliederung.
Die Seiten (NNNN.txt = Bild NNNN des archive.org-Digitalisats dieagadadertanna0000bach) wurden mit Claude (Opus) aus den
Seitenbildern transkribiert: „@page N“, „+“ = Seite beginnt mitten im Absatz, „# / ## / ###“ Überschriften, <g>gesperrt</g>,
{A1:n} Seitenzahl der 1. Auflage am Rand, [^n] Fußnotenzeichen, nach „---“ die Fußnoten („[^+]“ = Fortsetzung von der Vorseite).
Aufruf: python3 tools/bacher/build.py SEITENORDNER AUSGABEORDNER  (schreibt text.json, outline.json, report.txt)"""
import json, os, re, sys, glob, html

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bacher/txt'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/bacher/out'
os.makedirs(OUT, exist_ok=True)
report = []

def parse(fn):
    lines = open(fn, encoding='utf-8').read().split('\n')
    pg = {'file': os.path.basename(fn)[:4], 'page': '?', 'cont': False, 'kind': 'text', 'body': [], 'fn': []}
    i = 0
    if lines and lines[0].startswith('@page'):
        pg['page'] = lines[0][5:].strip(); i = 1
    leaf = int(os.path.basename(fn)[:4])
    if pg['page'] == '?' and 13 <= leaf <= 508: pg['page'] = str(leaf - 12)  # ungedruckte Seitenzahl aus der Bildfolge
    elif pg['page'] == '?' and 7 <= leaf <= 12: pg['page'] = ['V', 'VI', 'VII', 'VIII', 'IX', 'X'][leaf - 7]
    rest = lines[i:]
    if any(l.strip() in ('@blank', '@front') for l in rest[:2]):
        pg['kind'] = 'blank' if any(l.strip() == '@blank' for l in rest[:2]) else 'front'
        return pg
    if rest and rest[0].strip() == '+':
        pg['cont'] = True; rest = rest[1:]
    body, fns, infn = [], [], False
    for l in rest:
        if l.strip() == '---' and not infn:
            infn = True; continue
        if infn:
            if l.strip(): fns.append(l.strip())
        else:
            body.append(l.rstrip())
    # Absätze: Leerzeile trennt
    paras, cur = [], []
    for l in body:
        if not l.strip():
            if cur: paras.append(' '.join(cur)); cur = []
        elif ' | ' in l or l.strip().startswith('| '):
            if cur: paras.append(' '.join(cur)); cur = []
            paras.append(l.strip())
        else:
            cur.append(l.strip())
    if cur: paras.append(' '.join(cur))
    pg['body'] = paras
    pg['fn'] = fns
    return pg

files = sorted(glob.glob(SRC + '/*.txt'))
pages = [parse(f) for f in files]

# Inhaltsverzeichnis: Abschnitte. Hauptkapitel (# ...) und Unterkapitel in IV und XIII (## n. Name) beginnen je einen Abschnitt.
SUBSPLIT = re.compile(r'^(\d+)\.\)?\s+(.+?)\.?$')
TOCSUB = {}  # (Kapitel, Nummer) -> Name aus dem Inhaltsverzeichnis
_toc = open(SRC + '/0011.txt', encoding='utf-8').read() + '\n' + open(SRC + '/0012.txt', encoding='utf-8').read()
_chap = None
for l in _toc.split('\n'):
    m = re.match(r'^(IV|XIII)\. ', l)
    if m: _chap = m.group(1); continue
    if re.match(r'^[IVX]+\. ', l): _chap = None
    if _chap or (l[:1].isdigit() and _chap is None and 'Sohn der Damascenerin' in l):
        for n, name in re.findall(r'(\d+)\.\)?\s+([^—]+?)\s+\d+\.\s*—', l):
            TOCSUB[(_chap or 'XIII', int(n))] = name.strip().rstrip(',')
import unicodedata
def first_word(x):
    w = re.sub(r'<[^>]+>', '', x).split()
    return re.sub(r'[^a-z]', '', unicodedata.normalize('NFD', w[0].lower())) if w else ''

def inline(s, pid):
    s = re.sub(r'([A-Za-zäöüßÄÖÜ])-\s*(\{A1:[^}]+\})\s*([a-zäöüß][^\s,.;:!?)“]*)', r'\1\3 \2', s)  # Randzahl mitten im getrennten Wort: nach das Wort
    s = html.escape(s, quote=False)
    s = s.replace('&lt;g&gt;', '<i>').replace('&lt;/g&gt;', '</i>').replace('&lt;b&gt;', '<b>').replace('&lt;/b&gt;', '</b>')
    s = re.sub(r'\s*\{A1:([^}]+)\}', lambda m: ' <small>[¹' + m.group(1) + ']</small>', s)
    s = re.sub(r'\s*\[\^([^\]]+)\]', lambda m: '\x00FN' + pid + '|' + m.group(1) + '\x00', s)
    return s

def join(a, b):
    """Absatz a (Seitenende) mit b (Fortsetzung) verbinden; Trennstrich am Ende entfernen."""
    if re.search(r'[A-Za-zäöüßÄÖÜ]-$', a) and b[:1].islower():
        return a[:-1] + b
    return a + ' ' + b

sections = []   # [{'title', 'paras': [...] }]
outline = []    # [{'head', 'items': [{'ref','text'}]}]
foot = {}       # (pid, n) -> text
order = []      # Reihenfolge der Fußnoten
last_fn_key = None
pending_page_marker = None

def new_section(title):
    sections.append({'title': title, 'paras': []})
    outline.append({'head': title, 'items': []})

new_section('Vorwort')  # Vorderseiten bis zum ersten Kapitel
in_body = False
for pg in pages:
    if pg['kind'] != 'text':
        continue
    pid = pg['file']
    # Fußnoten dieser Seite
    for f in pg['fn']:
        m = re.match(r'^\[\^([^\]]+)\]\s*(.*)$', f)
        if not m:
            if last_fn_key: foot[last_fn_key] = join(foot[last_fn_key], f)
            continue
        n, t = m.group(1), m.group(2)
        if n == '+':
            if last_fn_key: foot[last_fn_key] = join(foot[last_fn_key], t)
            else: report.append(f'{pid}: Fußnotenfortsetzung ohne Vorgänger')
            continue
        key = pid + '|' + n
        foot[key] = t; order.append(key); last_fn_key = key
    marker = f'<small>[S. {pg["page"]}]</small>' if pg['page'] != '?' else ''
    first = True
    for p in pg['body']:
        h = re.match(r'^(#{1,3})\s+(.*)$', p)
        if h:
            lvl, t = len(h.group(1)), h.group(2).strip()
            t_clean = re.sub(r'\s*\[\^[^\]]+\]', '', re.sub(r'\s*\{A1:[^}]+\}', '', re.sub(r'<[^>]+>', '', t))).strip()
            sm = SUBSPLIT.match(t_clean); chap = sections[-1]['title'].split('.')[0]
            is_sub = bool(sm) and chap in ('IV', 'XIII') and (chap, int(sm.group(1))) in TOCSUB and first_word(TOCSUB[(chap, int(sm.group(1)))]) == first_word(sm.group(2))
            if t_clean.rstrip('.') in ('Inhalt',):
                new_section('Inhalt')
            elif lvl == 1 and (re.match(r'^[IVX]+\.', t_clean) or t_clean.startswith('Anhang') or t_clean.startswith('Berichtigungen') or t_clean.startswith('Register')):
                new_section(t_clean.rstrip('.'))
            elif lvl <= 2 and is_sub:
                new_section(chap + '. ' + t_clean.rstrip('.'))
            elif lvl == 2 and sections[-1]['title'].startswith('Anhang') and re.match(r'^[IV]+\. ', t_clean):
                if sections[-1]['title'] == 'Anhang' and len(sections[-1]['paras']) <= 1: sections[-1]['title'] = 'Anhang ' + t_clean.rstrip('.'); outline[-1]['head'] = sections[-1]['title']
                else: new_section('Anhang ' + t_clean.rstrip('.'))
            else:
                ref = f'{len(sections)}:{len(sections[-1]["paras"]) + 1}'
                outline[-1]['items'].append({'ref': ref, 'text': t_clean.rstrip('.') + (f' (S. {pg["page"]})' if pg['page'] != '?' else '')})
                sections[-1]['paras'].append((marker + ' ' if marker and first else '') + ('<b>' if lvl < 3 else '<i>') + inline(t, pid) + ('</b>' if lvl < 3 else '</i>'))
                first = False
                continue
            # Kapitelüberschrift als erster Absatz, Seitenmarke davor
            sections[-1]['paras'].append((marker + ' ' if marker and first else '') + '<b>' + inline(t, pid) + '</b>')
            first = False
            continue
        txt = inline(p, pid)
        if first and pg['cont'] and sections[-1]['paras']:
            prev = sections[-1]['paras'][-1]
            mm = re.search(r'([A-Za-zäöüß])-((?:\s*<small>\[¹[^\]]+\]</small>)+)$', prev)
            if mm and txt[:1].islower():  # Randzahl am Seitenende mitten im getrennten Wort
                w = re.match(r'[^\s,.;:!?)“]*', txt).group(0)
                sections[-1]['paras'][-1] = prev[:mm.start(1) + 1] + w + mm.group(2) + (' ' + marker if marker else '') + txt[len(w):]
            elif re.search(r'[A-Za-zäöüß]-$', prev) and txt[:1].islower():
                sections[-1]['paras'][-1] = prev[:-1] + txt + (' ' + marker if marker else '')  # Seitenmarke nach dem getrennten Wort
            else:
                sections[-1]['paras'][-1] = prev + (' ' + marker if marker else '') + ' ' + txt
        else:
            sections[-1]['paras'].append((marker + ' ' if marker and first else '') + txt)
        first = False

# Fußnoten einsetzen
used = set()
def fnrep(m):
    key = m.group(1)
    pid, n = key.split('|')
    if key not in foot:
        report.append(f'{pid}: Fußnotenzeichen {n} ohne Fußnote'); return ''
    used.add(key)
    return f'<sup class="footnote-marker">{html.escape(n)}</sup><i class="footnote">{inline(foot[key], pid)}</i>'
for s in sections:
    s['paras'] = [re.sub('\x00FN([^\x00]+)\x00', fnrep, p) for p in s['paras']]
    s['paras'] = [re.sub('\x00FN([^\x00]+)\x00', fnrep, p) for p in s['paras']]  # Zeichen in Fußnoten
for k in order:
    if k not in used: report.append(f'{k.split("|")[0]}: Fußnote {k.split("|")[1]} ohne Zeichen im Text')

sections = [s for s in sections if s['paras']]
TITLE = 'Agada der Tannaiten'
# Berichtigungen: je Eintrag ein Absatz
for s in sections:
    if s['title'].startswith('Berichtigungen'):
        out = []
        for p in s['paras']:
            if p.startswith('<b>') or p.startswith('<small>[S.') and p.count('<b>'): out.append(p); continue
            parts = re.split(r' — (?=(?:Zu )?S\.\s?\d)', p)
            out.extend(parts)
        s['paras'] = out
# Seitenregister: Druckseite -> (Abschnitt, Absatz)
PAGE = {}
for i, s in enumerate(sections):
    for j, p in enumerate(s['paras']):
        for m in re.finditer(r'<small>\[S\. (\d+)\]</small>', re.sub(r'<i class="footnote">.*?</i>', '', p)):
            PAGE.setdefault(int(m.group(1)), (i + 1, j + 1))
def pref(n):
    n = int(n)
    while n > 0 and n not in PAGE: n -= 1  # Seite beginnt mitten im Absatz der Vorseite
    return PAGE.get(n)
def plink(m, num):
    r = pref(num)
    return f'<a class="aref" data-sref="{TITLE} {r[0]}:{r[1]}">{m}</a>' if r else m
# Register und Inhalt: Seitenzahlen verlinken; „ | “ als Trenner
for s in sections:
    if s['title'] in ('Register', 'Inhalt'):
        def reg(p):
            if ' | ' not in p and not p.startswith('| '):
                return re.sub(r'(?<![\d.])(\d{1,3})(?=\.?\s*—)', lambda m: plink(m.group(1), m.group(1)), p) if s['title'] == 'Inhalt' else p
            name, _, pages = p.partition('| ')
            pages = re.sub(r'(<b>)?(?<![\d])(\d{1,3})(</b>)?(?![\d])', lambda m: plink((m.group(1) or '') + m.group(2) + (m.group(3) or ''), m.group(2)), pages)
            return (name.rstrip() + ' … ' if name.strip() else '… ') + pages
        s['paras'] = [reg(p) for p in s['paras']]
# Verweise im Buch selbst: „oben S. 24“, „unten S. 393“, „s. S. 24, Anm. 4“, in den Berichtigungen „S. 5“
def selfref(p, berichtigung=False):
    pat = r'(?:(?<=oben )|(?<=unten )|(?<=s\. )|(?<=S\. )|(?<=vgl\. )|(?<=Vgl\. ))S\.\s?(\d{1,3})(?![\d])' if not berichtigung else r'(?<![A-Za-zäöüÄÖÜß\[])S\.\s?(\d{1,3})(?![\d])'
    def f(m):
        n = int(m.group(1)); 
        if n > 496: return m.group(0)
        return plink(m.group(0), n)
    return re.sub(pat, f, p)
for s in sections:
    s['paras'] = [selfref(p, s['title'].startswith('Berichtigungen')) for p in s['paras']]
# Kurztitel beim Überfahren (nur sichere Fälle)
HOVER = {
  'Ag. d. pal. Am.': 'W. Bacher, Die Agada der palästinensischen Amoräer, Bd. I–III (Straßburg 1892–1899)',
  'Ag. d. bab. Am.': 'W. Bacher, Die Agada der babylonischen Amoräer (Straßburg 1878)',
}
GHOVER = {
  'Weiß': 'I. H. Weiß, Dor Dor we-Dorschaw (Zur Geschichte der jüdischen Tradition), Wien 1871–1891',
  'Frankel': 'Z. Frankel, Darkhe ha-Mischna (Hodegetica in Mischnam), Leipzig 1859',
  'Levy': 'J. Levy, Neuhebräisches und chaldäisches Wörterbuch über die Talmudim und Midraschim, Leipzig 1876–1889',
  'Zunz': 'L. Zunz, Die gottesdienstlichen Vorträge der Juden, historisch entwickelt (Berlin 1832, 2. Aufl. Frankfurt a. M. 1892)',
  'Derenbourg': 'J. Derenbourg, Essai sur l’histoire et la géographie de la Palestine, d’après les Thalmuds et les autres sources rabbiniques, Paris 1867',
  'Neubauer': 'A. Neubauer, La géographie du Talmud, Paris 1868',
  'Kohut': 'A. Kohut, Aruch completum, Wien 1878–1892',
  'Krauß': 'S. Krauß, Griechische und lateinische Lehnwörter im Talmud, Midrasch und Targum, Berlin 1898–1899',
  'Jellinek': 'A. Jellinek, Bet ha-Midrasch, Leipzig und Wien 1853–1877',
  'Brüll': 'J. Brüll, Mebo ha-Mischna (Einleitung in die Mischna), Frankfurt a. M. 1876–1885',
}
def hover(p):
    p = re.sub(r'(?<![\wäöü])((?:Die )?Ag(?:ada|\.)\s*(?:d\.|der)\s*(pal|p|palästinensischen|bab|b|babylonischen)\.?\s*Am(?:or|m)?\.?)',
               lambda m: f'<abbr class="gab kbib" data-t="{HOVER["Ag. d. bab. Am." if m.group(2).startswith("b") else "Ag. d. pal. Am."]}">{m.group(1)}</abbr>', p)
    def g(m):
        v = GHOVER.get(m.group(1))
        return f'<abbr class="gab kbib" data-t="{v}">{m.group(0)}</abbr>' if v else m.group(0)
    return re.sub(r'<i>(Weiß|Frankel|Levy|Zunz|Derenbourg|Neubauer|Kohut|Krauß|Jellinek|Brüll)</i>(?=,?\s*(?:[IVX]+\b|\d|S\.|p\.|s\. v\.|Wörterb|Wörterbuch))', g, p)
for s in sections:
    s['paras'] = [hover(p) for p in s['paras']]

json.dump({'sections': [s['title'] for s in sections], 'text': [s['paras'] for s in sections]}, open(OUT + '/text.json', 'w'), ensure_ascii=False)
# Gliederung: je Abschnitt ein Kopf mit Anfangsseite, darunter die Zwischenüberschriften
START = []; _cur = None
for s_ in sections:
    p0 = re.sub(r'<i class="footnote">.*?</i>', '', s_['paras'][0])
    m0 = re.match(r'<small>\[S\. ([^\]]+)\]</small>', p0)
    START.append(m0.group(1) if m0 else _cur)
    for p in s_['paras']:
        for m in re.finditer(r'<small>\[S\. ([^\]]+)\]</small>', re.sub(r'<i class="footnote">.*?</i>', '', p)): _cur = m.group(1)
def first_page(i): return START[i]
ol_secs = []
for i, s in enumerate(sections):
    o = next((o for o in outline if o['head'] == s['title']), {'items': []})
    fp = first_page(i)
    items = [{'ref': f'{i + 1}:1', 'text': s['title'] + (f' (S. {fp})' if fp else '')}]
    for it in o['items']:
        a, b = it['ref'].split(':')
        items.append({'ref': f'{i + 1}:{b}', 'text': it['text']})
    ol_secs.append({'head': s['title'], 'items': items})

ol = [o for o in outline if any(o is outline[i] for i in range(len(outline)))]
json.dump(ol_secs, open(OUT + '/outline.json', 'w'), ensure_ascii=False, indent=0)
open(OUT + '/report.txt', 'w').write('\n'.join(report))
print(len(sections), 'Abschnitte,', sum(len(s['paras']) for s in sections), 'Absätze,', len(order), 'Fußnoten,', len(report), 'Meldungen')
for s in sections: print(' ', s['title'], len(s['paras']))
