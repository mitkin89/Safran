#!/usr/bin/env python3
"""Bacher, Die Agada der Tannaiten I (2. Aufl. 1903) und II (1890): Seitentranskriptionen -> Safran-Text und Gliederung.
Die Seiten (NNNN.txt = Bild NNNN der archive.org-Digitalisate dieagadadertanna0000bach bzw. dieagadadertanna0002bach_z3f7)
wurden mit Claude (Opus) aus den Seitenbildern transkribiert: „@page N“, „+“ = Seite beginnt mitten im Absatz,
„# / ## / ###“ Überschriften, <g>gesperrt</g>, {A1:n} Seitenzahl der 1. Auflage am Rand (nur Band I), [^n] Fußnotenzeichen,
nach „---“ die Fußnoten („[^+]“ = Fortsetzung von der Vorseite).
Band II zitiert Band I nach der ersten Auflage („oben I, 407“): solche Verweise führen an die Randzahl [¹407] in Band I.
Aufruf: python3 tools/bacher/build.py SEITEN_BAND_I SEITEN_BAND_II AUSGABEORDNER  (schreibt text.json, outline.json, report.txt)"""
import json, os, re, sys, glob, html, unicodedata

# Aufruf: build.py WERK AUSGABEORDNER   (WERK: tann = Agada der Tannaiten I–II, palam = Agada der palästinensischen Amoräer I–III, bab = Agada der babylonischen Amoräer)
WORK = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('/') else 'tann'
OUT = next((a for a in sys.argv[1:] if a.startswith('/')), '/tmp/bacher/out')
os.makedirs(OUT, exist_ok=True)
report = []
ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX']
WORKS = {
  'tann': {'title': 'Agada der Tannaiten', 'vols': [
    {'vol': 'I', 'src': '/tmp/bacher/txt', 'toc': ['0011', '0012'], 'sub': {'IV', 'XIII'}, 'arabic': (13, 508), 'roman_from': (7, 5), 'last': 496, 'pfx': ''},
    {'vol': 'II', 'src': '/tmp/bacher2/txt', 'toc': ['0009', '0010'], 'sub': {'XIII', 'XIV', 'XVIII', 'XIX'}, 'arabic': (13, 590), 'roman_from': (9, 5), 'last': 578, 'pfx': 'II, '}]},
  'palam': {'title': 'Agada der palästinensischen Amoräer', 'vols': [
    {'vol': 'I', 'src': '/tmp/bacherpa1/txt', 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 600, 'pfx': ''},
    {'vol': 'II', 'src': '/tmp/bacherpa2/txt', 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 560, 'pfx': 'II, '},
    {'vol': 'III', 'src': '/tmp/bacherpa3/txt', 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 820, 'pfx': 'III, '}]},
  'term': {'title': 'Exegetische Terminologie der jüdischen Traditionsliteratur', 'dict': True, 'vols': [
    {'vol': 'I', 'src': '/tmp/bacherterm1/txt', 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 207, 'pfx': ''},
    {'vol': 'II', 'src': '/tmp/bacherterm2/txt', 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 258, 'pfx': 'II, '}]},
  'rab': {'title': 'Agada der Gelehrten', 'vols': [
    {'vol': 'I', 'src': '/tmp/bacherrab/txt', 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 104, 'pfx': ''}]},
  'trad': {'title': 'Tradition und Tradenten', 'vols': [
    {'vol': 'I', 'src': '/tmp/bachertrad/txt', 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 704, 'pfx': ''}]},
  'bab': {'title': 'Agada der babylonischen Amoräer', 'vols': [
    {'vol': 'I', 'src': '/tmp/bacherbab/txt', 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 151, 'pfx': ''}],
    # Neuabdruck 1913: Vorwort und „Ergänzungen und Berichtigungen“ (eigenes Heft, archive.org ergnzungenundb00bach) als letzter Abschnitt
    'extra': {'src': '/tmp/bacherbabe/txt', 'title': 'Neuabdruck 1913: Vorwort, Ergänzungen und Berichtigungen', 'pfx': 'Erg. '}},
}
TITLE = WORKS[WORK]['title']
VOLS = WORKS[WORK]['vols']

def first_word(x):
    w = re.sub(r'<[^>]+>', '', x).split()
    return re.sub(r'[^a-z]', '', unicodedata.normalize('NFD', w[0].lower())) if w else ''

def join(a, b):
    """Absatz a (Seitenende) mit b (Fortsetzung) verbinden; Trennstrich am Ende entfernen."""
    if re.search(r'[A-Za-zäöüßÄÖÜ]-$', a) and b[:1].islower():
        return a[:-1] + b
    return a + ' ' + b

def build_volume(cfg):
    V = cfg['vol']
    def parse(fn):
        lines = open(fn, encoding='utf-8').read().split('\n')
        pg = {'file': V + os.path.basename(fn)[:4], 'page': '?', 'cont': False, 'kind': 'text', 'body': [], 'fn': []}
        i = 0
        if lines and lines[0].startswith('@page'):
            pg['page'] = lines[0][5:].strip(); i = 1
        leaf = int(os.path.basename(fn)[:4])
        if cfg['arabic']:
            a0, a1 = cfg['arabic']; r0, rn = cfg['roman_from']
            if pg['page'] == '?' and a0 <= leaf <= a1: pg['page'] = str(leaf - 12)  # ungedruckte Seitenzahl aus der Bildfolge
            elif pg['page'] == '?' and r0 <= leaf < a0: pg['page'] = ROMAN[rn - 1 + leaf - r0]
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
        paras, cur = [], []
        for l in body:
            if not l.strip():
                if cur: paras.append(' '.join(cur)); cur = []
            elif ' | ' in l or l.strip().startswith('| ') or l.strip().startswith('– ') or re.match(r'^(„\s?„|Zu S\.)\s?\d', l.strip()):
                if cur: paras.append(' '.join(cur)); cur = []
                paras.append(l.strip())
            else:
                cur.append(l.strip())
        if cur: paras.append(' '.join(cur))
        pg['body'] = paras; pg['fn'] = fns
        return pg

    pages = [parse(f) for f in sorted(glob.glob(cfg['src'] + '/*.txt'))]
    # ungedruckte Seitenzahl (Kapitelanfang): Vorgänger + 1; doppelt gescannte Seiten fallen weg
    prev, seen, keep = None, set(), []
    for pg in pages:
        if pg['kind'] != 'text': keep.append(pg); continue
        if pg['page'] == '?' and prev and prev.isdigit(): pg['page'] = str(int(prev) + 1)
        elif pg['page'] == '?' and prev in ROMAN[:-1]: pg['page'] = ROMAN[ROMAN.index(prev) + 1]
        if pg['page'] != '?' and pg['page'] in seen and pg['page'].isdigit():
            report.append(f'{pg["file"]}: Seite {pg["page"]} doppelt gescannt, übersprungen'); continue
        seen.add(pg['page']); prev = pg['page']; keep.append(pg)
    pages = keep
    # Kapitelnummer allein („## VI.“) und Name als nächste Überschrift („# Jose b. Zimra.“) zusammenfassen
    for pg in pages:
        b = pg['body']; i = 0
        while i < len(b) - 1:
            m1 = re.match(r'^#{1,3}\s+([IVXL]+)\.?\s*$', b[i]); m2 = re.match(r'^#{1,3}\s+(.*)$', b[i + 1])
            if m1 and m2: b[i:i + 2] = ['# ' + m1.group(1) + '. ' + m2.group(1)]
            i += 1
    # Unterkapitel aus dem Inhaltsverzeichnis: (Kapitel, Nummer) -> Name
    TOCSUB = {}; chap = None
    toc = '\n'.join(open(os.path.join(cfg['src'], t + '.txt'), encoding='utf-8').read() for t in cfg['toc'])
    for l in toc.split('\n'):
        m = re.match(r'^([IVX]+)\. ', l)
        if m: chap = m.group(1) if m.group(1) in cfg['sub'] else None; continue
        if l.startswith('+') or l.startswith('@'): continue
        if chap and l[:1].isdigit():
            parts = re.split(r'(?:(?<=^)|(?<=\s))(\d{1,2})\.\)?\s+(?=[A-ZÄÖÜ])', l)
            for k in range(1, len(parts) - 1, 2):
                name = re.sub(r',?\s*\d{1,3}\.?\s*—?\s*$', '', parts[k + 1].strip()).strip().rstrip(',')
                TOCSUB[(chap, int(parts[k]))] = name
    SUBSPLIT = re.compile(r'^(\d+)\.\)?\s+(.+?)\.?$')

    def inline(s, pid):
        s = re.sub(r'([A-Za-zäöüßÄÖÜ])-\s*(\{A1:[^}]+\})\s*([a-zäöüß][^\s,.;:!?)“]*)', r'\1\3 \2', s)  # Randzahl mitten im getrennten Wort: nach das Wort
        s = html.escape(s, quote=False)
        s = s.replace('&lt;g&gt;', '<i>').replace('&lt;/g&gt;', '</i>').replace('&lt;b&gt;', '<b>').replace('&lt;/b&gt;', '</b>').replace('&lt;i&gt;', '<i>').replace('&lt;/i&gt;', '</i>')
        s = re.sub(r'\s*\{A1:([^}]+)\}', lambda m: ' <small>[¹' + m.group(1) + ']</small>', s)
        s = re.sub(r'\s*\[\^([^\]]+)\]', lambda m: '\x00FN' + pid + '|' + m.group(1) + '\x00', s)
        return s

    sections, outline, foot, order = [], [], {}, []
    last_fn_key = None
    def new_section(title):
        sections.append({'title': title, 'paras': []}); outline.append({'head': title, 'items': []})
    new_section('Vorwort')
    for pg in pages:
        if pg['kind'] != 'text': continue
        pid = pg['file']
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
            if key in foot: report.append(f'{pid}: Fußnote {n} doppelt'); key += '+'
            foot[key] = t; order.append(key); last_fn_key = key
        marker = f'<small>[{cfg["pfx"]}S. {pg["page"]}]</small>' if pg['page'] != '?' else ''
        first = True
        for p in pg['body']:
            h = re.match(r'^(#{1,3})\s+(.*)$', p)
            if h:
                lvl, t = len(h.group(1)), h.group(2).strip()
                t_clean = re.sub(r'\s*\[\^[^\]]+\]', '', re.sub(r'\s*\{A1:[^}]+\}', '', re.sub(r'<[^>]+>', '', t))).strip()
                sm = SUBSPLIT.match(t_clean); ch = sections[-1]['title'].split('.')[0]
                is_sub = bool(sm) and ch in cfg['sub'] and (ch, int(sm.group(1))) in TOCSUB and (first_word(TOCSUB[(ch, int(sm.group(1)))])[:2] == first_word(sm.group(2))[:2] or (sm.group(1) != '1' and sections[-1]['title'].startswith(f'{ch}. {int(sm.group(1)) - 1}. ')))
                if t_clean.rstrip('.') == 'Inhalt':
                    new_section('Inhalt')
                elif t_clean.rstrip('.') == 'Vorwort' and sections[-1]['title'] != 'Vorwort':
                    new_section('Vorwort')
                elif lvl <= 2 and re.match(r'^[\u05d0-\u05ea]\.?$', t_clean):  # Wörterbuch (Terminologie): Buchstabe als Abschnitt
                    new_section(t_clean.rstrip('.'))
                elif lvl == 1 and (re.match(r'^[IVXL]+a?\.', t_clean) or re.match(r'^(Vorbemerkung|Einleitung|Anhang|Berichtigungen|Ergänzungen|Nachträg|Register|Sachregister|Deutsches |Hebräisches )', t_clean)):
                    new_section(t_clean.rstrip('.'))
                elif lvl <= 2 and is_sub:
                    new_section(ch + '. ' + t_clean.rstrip('.'))
                elif lvl == 2 and sections[-1]['title'].startswith('Anhang') and re.match(r'^[IV]+\. ', t_clean):
                    if sections[-1]['title'] == 'Anhang' and len(sections[-1]['paras']) <= 1: sections[-1]['title'] = 'Anhang ' + t_clean.rstrip('.'); outline[-1]['head'] = sections[-1]['title']
                    else: new_section('Anhang ' + t_clean.rstrip('.'))
                else:
                    outline[-1]['items'].append({'para': len(sections[-1]['paras']) + 1, 'text': t_clean.rstrip('.') + (f' ({cfg["pfx"]}S. {pg["page"]})' if pg['page'] != '?' else '')})
                    sections[-1]['paras'].append((marker + ' ' if marker and first else '') + ('<b>' if lvl < 3 else '<i>') + inline(t, pid) + ('</b>' if lvl < 3 else '</i>'))
                    first = False
                    continue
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
                    w = re.match(r'[^\s,.;:!?)“]*', txt).group(0)
                    sections[-1]['paras'][-1] = prev[:-1] + w + (' ' + marker if marker else '') + txt[len(w):]  # Seitenmarke nach dem getrennten Wort
                else:
                    sections[-1]['paras'][-1] = prev + (' ' + marker if marker else '') + ' ' + txt
            else:
                sections[-1]['paras'].append((marker + ' ' if marker and first else '') + txt)
            first = False
    used = set()
    def fnrep(m):
        key = m.group(1); pid, n = key.split('|')
        if key not in foot:
            report.append(f'{pid}: Fußnotenzeichen {n} ohne Fußnote'); return ''
        used.add(key)
        return f'<sup class="footnote-marker">{html.escape(n.split('~')[0])}</sup><i class="footnote">{inline(foot[key], pid)}</i>'
    for s in sections:
        for _ in range(2):  # auch Zeichen in Fußnoten
            s['paras'] = [re.sub('\x00FN([^\x00]+)\x00', fnrep, p) for p in s['paras']]
    for k in order:
        if k not in used: report.append(f'{k.split("|")[0]}: Fußnote {k.split("|")[1]} ohne Zeichen im Text')
    keep = [i for i, s in enumerate(sections) if s['paras']]
    return [sections[i] for i in keep], [outline[i] for i in keep]

vols = []
for cfg in VOLS:
    secs, ols = build_volume(cfg)
    vols.append((cfg, secs, ols))
# Abschnitte beider Bände hintereinander; Titel mit Bandangabe
sections, outlines = [], []
for cfg, secs, ols in vols:
    for s, o in zip(secs, ols):
        s['vol'] = cfg['vol']; s['title'] = f'{cfg["vol"]} · {s["title"]}'
        sections.append(s); outlines.append(o)
# Wörterbuch: jedes Stichwort („<b>בין</b>.“ am Absatzanfang) in die Gliederung
if WORKS[WORK].get('dict'):
    for s_, o in zip(sections, outlines):
        o['items'] = [it for it in o['items'] if not re.match(r'^[\u05d0-\u05ea]\.?$', it['text'])]
        for j, p in enumerate(s_['paras']):
            m = re.match(r'^(?:<small>\[[^\]]*\]</small>\s*)?<b>([^<]{1,40})</b>', p)
            if m and re.search(r'[\u05d0-\u05ea]', m.group(1)) and not re.match(r'^[\u05d0-\u05ea]\.?$', m.group(1).strip()): o['items'].append({'para': j + 1, 'text': m.group(1)})
        o['items'].sort(key=lambda it: it['para'])
EXTRA = WORKS[WORK].get('extra')
if EXTRA:  # alle Seiten des Zusatzheftes in einem Abschnitt; Seitenzeichen „[Erg. S. n]“ (nicht im Seitenregister des Bandes)
    secs, ols = build_volume({'vol': 'I', 'src': EXTRA['src'], 'toc': [], 'sub': set(), 'arabic': None, 'roman_from': None, 'last': 0, 'pfx': EXTRA['pfx']})
    s = {'vol': 'I', 'title': 'I · ' + EXTRA['title'], 'paras': [p for x in secs for p in x['paras']], 'extra': True}
    o = {'head': s['title'], 'items': []}; off = 0
    for x, ol in zip(secs, ols):
        o['items'] += [{'para': it['para'] + off, 'text': it['text']} for it in ol['items']]; off += len(x['paras'])
    sections.append(s); outlines.append(o)
# Berichtigungen/Nachträge: je Eintrag ein Absatz
for s in sections:
    if re.search(r'· (Berichtigungen|Ergänzungen|Nachträg)', s['title']):
        out = []
        for p in s['paras']:
            if '<b>' in p[:80]: out.append(p); continue
            out.extend(re.split(r' — (?=(?:Zu )?S\.\s?\d)', p))
        s['paras'] = out
# Seitenregister je Band: Druckseite -> (Abschnitt, Absatz); dazu die Randzahlen der 1. Auflage von Band I
PAGE = {'I': {}, 'II': {}, 'III': {}, 'I1': {}}
nofn = lambda p: re.sub(r'<i class="footnote">.*?</i>', '', p)
for i, s in enumerate(sections):
    for j, p in enumerate(s['paras']):
        for m in re.finditer(r'<small>\[(?:(III|II), )?S\. (\d+)\]</small>', nofn(p)):
            PAGE[m.group(1) or 'I'].setdefault(int(m.group(2)), (i + 1, j + 1))
        for m in re.finditer(r'<small>\[¹(\d+)\]</small>', nofn(p)):
            PAGE['I1'].setdefault(int(m.group(1)), (i + 1, j + 1))
def pref(vol, n):
    n = int(n); P = PAGE[vol]
    m0 = n
    while n > 0 and n not in P: n -= 1  # Seite beginnt mitten im Absatz der Vorseite
    if n == 0 and vol == 'I1' and P and m0 < min(P): return P[min(P)]  # vor der ersten Randzahl
    return P.get(n)
def plink(text, vol, num):
    r = pref(vol, num)
    return f'<a class="aref" data-sref="{TITLE} {r[0]}:{r[1]}">{text}</a>' if r else text
# Berichtigungen als Tabelle (Seite | Anmerkung | Zeile | für | lies, bab. Am.): je Zeile ein Satz
for s_ in sections:
    if re.search(r'· Berichtigungen', s_['title']):
        def tab(p, vol=s_['vol']):
            c = [x.strip() for x in p.split('|')]
            if len(c) != 5 or not c[0].isdigit(): return None if c[0] == 'Seite' else p
            where = ', '.join(x for x in ['S. ' + c[0], f'Anm. {c[1]}' if c[1] else '', f'Z. {c[2]}' if c[2] else ''] if x)
            return f'{where}: für {c[3]} lies {c[4]}'  # „S. n“ verlinkt selfref unten
        s_['paras'] = [q for q in (tab(p) for p in s_['paras']) if q is not None]
# Zusatzheft: „(Zu) S. <b>12</b>“ führt an die Seite des Bandes
for s_ in sections:
    if s_.get('extra'):
        s_['paras'] = [re.sub(r'S\. <b>(\d{1,3})</b>', lambda m: plink(f'S. <b>{m.group(1)}</b>', 'I', m.group(1)), p) for p in s_['paras']]
# Register, Inhalt: Seitenzahlen verlinken
for s in sections:
    base = s['title'].split(' · ', 1)[1]
    if base.startswith('Register') or base == 'Inhalt' or base.startswith('Sachregister') or re.match(r'(Deutsches|Hebräisches) (Namen|Sach)register', base):
        def reg(p, vol=s['vol'], sach=base.startswith('Sachregister'), inhalt=base == 'Inhalt'):
            if ' | ' not in p and not p.startswith('| '):
                return re.sub(r'(?<![\d.])(\d{1,3})(?=\.?\s*(?:—|\d{1,2}\.\s|$))', lambda m: plink(m.group(1), vol, m.group(1)), p) if inhalt else p
            name, _, pgs = p.partition('| '); pgs = pgs.replace(' | ', ', ').replace('| ', '')
            if sach:  # „I, 123, 125; II, 45“: Band vor der Zahl gilt bis zum nächsten Band; Band I nach der 1. Auflage (Randzahlen)
                cur = ['I1' if WORK == 'tann' else vol]
                def sv(m):
                    if m.group(1): cur[0] = ('I1' if WORK == 'tann' else 'I') if m.group(1) == 'I' else m.group(1)
                    return (m.group(0)[:m.start(2) - m.start(0)]) + plink(m.group(2), cur[0], m.group(2))
                pgs = re.sub(r'(?:\b(III|II|I)\b\.?,?\s*)?(?<![\d])(\d{1,3})(?![\d])', sv, pgs)
            else:
                pgs = re.sub(r'(<b>)?(?<![\d])(\d{1,3})(</b>)?(?![\d])', lambda m: plink((m.group(1) or '') + m.group(2) + (m.group(3) or ''), vol, m.group(2)), pgs)
            return (name.rstrip() + ' … ' if name.strip() else '… ') + pgs
        s['paras'] = [reg(p) for p in s['paras']]
# Verweise im Buch: „oben S. 24“ (im selben Band), in Band II „oben I, 407“ (Band I nach der 1. Auflage), in Berichtigungen „S. 5“
def selfref(p, vol, berichtigung=False):
    pat = r'(?:(?<=oben )|(?<=unten )|(?<=s\. )|(?<=S\. )|(?<=vgl\. )|(?<=Vgl\. ))S\.\s?(\d{1,3})(?![\d])' if not berichtigung else r'(?<![A-Za-zäöüÄÖÜß\[,])S\.\s?(\d{1,3})(?![\d])'
    last = next(c['last'] for c in VOLS if c['vol'] == vol)
    p = re.sub(pat, lambda m: plink(m.group(0), vol, m.group(1)) if int(m.group(1)) <= last else m.group(0), p)
    if vol in ('II', 'III'):  # spätere Bände verweisen auf frühere („oben I, 407“); die Tannaiten zitieren Band I nach der 1. Auflage
        ok = ('I',) if vol == 'II' else ('I', 'II')
        p = re.sub(r'(?:(?<=oben )|(?<=oben, )|(?<=s\. )|(?<=Vgl\. )|(?<=vgl\. )|(?<=und )|(?<=zu ))(II|I),\s?(\d{1,3})(?![\d])', lambda m: plink(m.group(0), ('I1' if WORK == 'tann' else 'I') if m.group(1) == 'I' else 'II', m.group(2)) if m.group(1) in ok else m.group(0), p)
    return p
# Verweise auf die Agada der Tannaiten („Ag. d. Tann. I, 123“, „Ag. d. T. II, 463“): Band I nach der 1. Auflage (Randzahlen), Band II nach Seiten
TANN = None
if WORK != 'tann':
    try: TANN = json.load(open('/tmp/bacher/out/pages.json'))
    except Exception: report.append('Seitenregister der Agada der Tannaiten fehlt (erst „build.py tann“ laufen lassen)')
def tannref(p):
    if not TANN: return p
    def f(m):
        vol, n = m.group(2), int(m.group(3)); P = TANN['I1' if vol == 'I' else 'II']
        k = n
        while k > 0 and str(k) not in P: k -= 1
        if k == 0: return m.group(0)
        r = P[str(k)]
        return m.group(1) + f'<a class="aref" data-sref="Agada der Tannaiten {r[0]}:{r[1]}">{m.group(2)}, {m.group(3)}</a>'
    return re.sub(r'(Ag(?:ada)?\.?\s*(?:d\.|der)\s*T(?:ann(?:aiten)?)?\.?\s*)(II|I)\s*,\s*(\d{1,3})(?![\d])', f, p)
for s in sections:
    s['paras'] = [tannref(p) for p in s['paras']]
# Verweise auf die Agada der babylonischen Amoräer (1878): „Ag. d. bab. Am. S. 120“, „Ag. d. bab. Am. 96“ – die Seitenzahl führt in den Text
BAB = None
if WORK != 'bab':
    try: BAB = json.load(open('/tmp/bacherbab/out/pages.json'))['I']
    except Exception: report.append('Seitenregister der Agada der babylonischen Amoräer fehlt (erst „build.py bab“ laufen lassen)')
def babref(p):
    if not BAB: return p
    def f(m):
        n = int(m.group(3)); k = n
        while k > 0 and str(k) not in BAB: k -= 1
        if k == 0 or n > 151: return m.group(0)
        r = BAB[str(k)]
        return m.group(1) + f'<a class="aref" data-sref="Agada der babylonischen Amoräer {r[0]}:{r[1]}">{m.group(2) or ""}{m.group(3)}</a>'
    return re.sub(r'(Ag(?:ada|\.)\s*(?:d\.|der)\s*(?:bab|b|babylonischen)\.?\s*Am(?:or|m)?\.?,?\s*)(S\.\s*)?(\d{1,3})(?![\d])', f, p)
for s in sections:
    s['paras'] = [babref(p) for p in s['paras']]
# Spätere Werke (Terminologie, Rabbanan, Tradition und Tradenten): Kurzzitate „A. T. I², 149, 3“, „A. P. III, 770“, „Ag. pal. Am. II, 297“, „A. B. 45“
def outside_a(p, fn):  # fn nur auf Text außerhalb vorhandener Verweise anwenden
    out, ina = [], 0
    for part in re.split(r'(<a[\s>][^>]*>|</a>)', p):
        if part.startswith('<a'): ina += 1; out.append(part)
        elif part == '</a>': ina = max(0, ina - 1); out.append(part)
        else: out.append(part if ina else fn(part))
    return ''.join(out)
AGP = {}
if WORK in ('term', 'rab', 'trad'):
    for k, f in (('T', '/tmp/bacher/out/pages.json'), ('P', '/tmp/bacherpa/out/pages.json'), ('B', '/tmp/bacherbab/out/pages.json')):
        try: AGP[k] = json.load(open(f))
        except Exception: report.append(f'Seitenregister {f} fehlt')
AGT = {'T': 'Agada der Tannaiten', 'P': 'Agada der palästinensischen Amoräer', 'B': 'Agada der babylonischen Amoräer'}
def agref(p):
    if not AGP: return p
    def f(m):
        w = 'T' if re.search(r'T', m.group(2)) else 'P' if re.search(r'P|pal', m.group(2)) else 'B'
        vol, sup, n = m.group(3), m.group(4), int(m.group(5))
        if w == 'B': key = 'I'
        elif w == 'T': key = 'I' if (vol == 'I' and sup) else ('I1' if vol == 'I' else vol)
        else: key = vol
        P = AGP.get(w, {}).get(key or '', {})
        k = n
        while k > 0 and str(k) not in P: k -= 1
        if k == 0 or not vol and w != 'B': return m.group(0)
        r = P[str(k)]
        return m.group(1) + f'<a class="aref" data-sref="{AGT[w]} {r[0]}:{r[1]}">{m.group(0)[len(m.group(1)):]}</a>'
    pat = r'((?<![\w.])(A\.\s?[TPB]\.|Ag\.\s?(?:d\.\s?)?(?:T(?:ann)?\.|pal\.\s?Am(?:or)?\.|bab\.\s?Am(?:or)?\.))\s?)(?:(III|II|I)(²|2)?,?\s?)?(\d{1,3})(?![\d])'
    return re.sub(pat, f, p)
for s in sections:
    s['paras'] = [outside_a(p, agref) for p in s['paras']]
for s in sections:
    s['paras'] = [selfref(p, s['vol'], s['vol'] == 'I' and bool(re.search(r'· (Berichtigungen|Ergänzungen|Nachträg)', s['title']))) if not (s['vol'] == 'II' and '· Nachträg' in s['title']) else p for p in s['paras']]
for s in sections:
    if s['vol'] == 'II' and re.search(r'· Nachträg', s['title']):
        s['paras'] = [re.sub(r'^(Zu S\.\s?|„\s?„\s?)(\d{1,3})(?![\d])', lambda m: m.group(1) + plink(m.group(2), 'I1', m.group(2)), p) for p in s['paras']]
# Kurztitel beim Überfahren (nur sichere Fälle)
HOVER = {
  'pal': 'W. Bacher, Die Agada der palästinensischen Amoräer, Bd. I–III (Straßburg 1892–1899)',
  'bab': 'W. Bacher, Die Agada der babylonischen Amoräer (Straßburg 1878)',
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
def hover(p):  # nur im Text, nicht in Tags und nicht in Verweisen
    out, ina = [], 0
    for part in re.split(r'(<[^>]+>)', p):
        if part.startswith('<'):
            if re.match(r'<a[\s>]', part): ina += 1
            elif part.startswith('</a'): ina = max(0, ina - 1)
            out.append(part)
        else: out.append(part if ina else hover_text(part))
    return ''.join(out)
def hover_text(p):
    p = re.sub(r'(?<![\wäöü])((?:Die )?Ag(?:ada|\.)\s*(?:d\.|der)\s*(pal|p|palästinensischen|bab|b|babylonischen)\.?\s*Am(?:or|m)?\.?)',
               lambda m: f'<abbr class="gab kbib" data-t="{HOVER["bab" if m.group(2).startswith("b") else "pal"]}">{m.group(1)}</abbr>', p)
    def g(m):
        v = GHOVER.get(m.group(1))
        return f'<abbr class="gab kbib" data-t="{v}">{m.group(0)}</abbr>' if v else m.group(0)
    return p
def hover_names(p):
    def g(m):
        v = GHOVER.get(m.group(1))
        return f'<abbr class="gab kbib" data-t="{v}">{m.group(0)}</abbr>' if v else m.group(0)
    return re.sub(r'<i>(' + '|'.join(GHOVER) + r')</i>(?=,?\s*(?:[IVX]+\b|\d|S\.|p\.|s\. v\.|Wörterb|Wörterbuch))', g, p)
for s in sections:
    s['paras'] = [hover_names(hover(p)) for p in s['paras']]

json.dump({'sections': [s['title'] for s in sections], 'text': [s['paras'] for s in sections]}, open(OUT + '/text.json', 'w'), ensure_ascii=False)
# Gliederung: je Abschnitt ein Kopf mit Anfangsseite, darunter die Zwischenüberschriften
ol_secs = []; cur = None
for i, (s, o) in enumerate(zip(sections, outlines)):
    m0 = re.match(r'<small>\[((?:III, |II, )?S\. [^\]]+)\]</small>', nofn(s['paras'][0]))
    fp = m0.group(1) if m0 else cur
    for p in s['paras']:
        for m in re.finditer(r'<small>\[((?:III, |II, )?S\. [^\]]+)\]</small>', nofn(p)): cur = m.group(1)
    items = [{'ref': f'{i + 1}:1', 'text': s['title'].split(' · ', 1)[1] + (f' ({fp})' if fp else '')}]
    items += [{'ref': f'{i + 1}:{it["para"]}', 'text': it['text']} for it in o['items']]
    ol_secs.append({'head': s['title'] if len(VOLS) > 1 else s['title'].split(' · ', 1)[1], 'items': items})  # ein Band: ohne Bandangabe
json.dump(ol_secs, open(OUT + '/outline.json', 'w'), ensure_ascii=False, indent=0)
open(OUT + '/report.txt', 'w').write('\n'.join(report))
json.dump({k: {str(n): v for n, v in d.items()} for k, d in PAGE.items()}, open(OUT + '/pages.json', 'w'))
print(len(sections), 'Abschnitte,', sum(len(s['paras']) for s in sections), 'Absätze,', len(report), 'Meldungen')
if '-v' in sys.argv:
    for s in sections: print(' ', s['title'], len(s['paras']))
