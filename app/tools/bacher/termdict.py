#!/usr/bin/env python3
"""Bachers „Exegetische Terminologie“ (Teil I 1899, Teil II 1905) zusätzlich als Wörterbuch (bundled/dict).

Ein Artikel beginnt mit einem fett gesetzten Stichwort am Absatzanfang („<b>בוא</b>. …“) und reicht bis zum nächsten.
Stichwörter: das fette Wort (Varianten durch Komma getrennt), bei Mehrwort-Termini zusätzlich die übliche Abkürzung
(תלמוד לומר → ת״ל). Vokale, Endbuchstaben und Satzzeichen gleicht die Suche selbst an.
Der Artikel trägt Teil und Druckseite und führt in den Text („Exegetische Terminologie …“).
Aufruf: python3 tools/bacher/termdict.py"""
import gzip, hashlib, json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from bundled import load, ROOT, TERM, PAGE

NAME = 'Bacher, Die exegetische Terminologie der jüdischen Traditionsliteratur (Teil I–II)'
HEB = re.compile(r'[א-ת]')
START = re.compile(r'^((?:<small>\[[^\]]*\]</small>\s*)*)<b>([^<]{1,60})</b>')


def plain(s): return re.sub(r'[֑-ׇ]', '', s)


def abbr(h):
    w = plain(h).split()
    if len(w) < 2 or len(w) > 4: return None
    ini = ''.join(x[0] for x in w)
    return ini[:-1] + '״' + ini[-1]


book = load(TERM)
heads, html = [], []
part, page = 'I', None
for si, sec in enumerate(book['text'], 1):
    cur = None
    for pi, p in enumerate(sec, 1):
        m = START.match(p)
        for mm in PAGE.finditer(p[:m.end()] if m else ''):  # Seitenzeichen vor dem Stichwort zählen schon
            part, page = mm.group(1) or 'I', mm.group(2)
        hw = m.group(2).strip().rstrip('.').strip() if m else ''
        if m and HEB.search(hw) and len(plain(hw).replace(' ', '')) > 1:
            cur = {'heads': [], 'paras': [], 'part': part, 'page': page, 'ref': f'{TERM} {si}:{pi}'}
            for v in re.split(r'\s*[,;]\s*|\s+—\s+', hw):
                v = v.strip(' .')
                for w in (re.sub(r'\([^)]*\)?', '', v), v.replace('(', '').replace(')', '')):  # „תְּתוּבָה(א)“ → beide Formen
                    w = w.strip(' .()')
                    if HEB.search(w) and w not in cur['heads']: cur['heads'].append(w)
            for v in list(cur['heads']):
                a = abbr(v)
                if a and a not in cur['heads']: cur['heads'].append(a)
            heads.append(cur['heads']); html.append(cur)
        if cur is not None: cur['paras'].append(p)
        for mm in PAGE.finditer(p):
            part, page = mm.group(1) or 'I', mm.group(2)
    # Ende des Abschnitts (Buchstabe) beendet den Artikel

rendered = []
for a in html:
    body = ''.join(f'<div class="dl">{p}</div>' for p in a['paras'])
    body = body.replace('class="aref"', 'class="dsrc"')
    pg = f', S. {a["page"]}' if a['page'] and a['page'].isdigit() else ''
    src = (f'<div class="dl dl-src">Bacher, Exeg. Terminologie {a["part"]}{pg} · '
           f'<a class="dsrc" data-sref="{a["ref"]}">im Text lesen</a></div>')
    rendered.append(src + body)

data = {'name': NAME, 'indexLang': 'Hebrew', 'contentsLang': 'German', 'heads': heads, 'html': rendered}
enc = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode()
ident = hashlib.sha1((NAME + '\0bacher-term').encode()).hexdigest()[:12]
bundle = os.path.join(ROOT, 'bundled', 'dict')
open(os.path.join(bundle, ident + '.json.gz'), 'wb').write(gzip.compress(enc, compresslevel=9, mtime=0))
mp = os.path.join(bundle, 'manifest.json')
m = json.load(open(mp, encoding='utf-8'))
item = {'id': ident, 'name': NAME, 'count': len(heads), 'hash': hashlib.sha1(enc).hexdigest()}
m['items'] = [x for x in m['items'] if x['id'] != ident] + [item]
open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
print(ident, len(heads), 'Artikel;', sum(len(h) for h in heads), 'Stichwörter')
