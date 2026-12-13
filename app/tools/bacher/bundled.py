"""Hilfsfunktionen für Nacharbeiten an den eingebauten Bacher-Texten (bundled/own/…).

Die Seitendateien der Transkription liegen nicht mehr vor; spätere Verbesserungen arbeiten deshalb
direkt auf den eingebauten JSON-Texten und schreiben Text und Manifest-Hash zurück."""
import json, hashlib, os, re, glob

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORKS = ['Agada der Tannaiten', 'Agada der palästinensischen Amoräer', 'Agada der babylonischen Amoräer',
         'Agada der Tannaiten und Amoräer, Bibelstellenregister', 'Exegetische Terminologie der jüdischen Traditionsliteratur',
         'Agada der Gelehrten', 'Tradition und Tradenten']
TERM = 'Exegetische Terminologie der jüdischen Traditionsliteratur'


def path(title):
    m = json.load(open(os.path.join(ROOT, 'bundled', 'manifest.json'), encoding='utf-8'))
    return os.path.join(ROOT, 'bundled', [x for x in m['items'] if x['title'] == title][0]['rel'])


def load(title):
    return json.load(open(path(title), encoding='utf-8'))


def save(title, book):
    p = path(title)
    buf = json.dumps(book, ensure_ascii=False).encode()
    open(p, 'wb').write(buf)
    mp = os.path.join(ROOT, 'bundled', 'manifest.json')
    m = json.load(open(mp, encoding='utf-8'))
    for x in m['items']:
        if x['title'] == title: x['hash'] = hashlib.sha1(buf).hexdigest()
    open(mp, 'w', encoding='utf-8').write(json.dumps(m, ensure_ascii=False, indent=1) + '\n')


PAGE = re.compile(r'<small>\[(?:(I{1,3}|Erg\.), )?S\. ([0-9]+|[IVXLC]+)\]</small>')


def pages(book):
    """Seitenregister aus den Seitenzeichen: {Band: {Seite: [Abschnitt, Absatz]}} (Band 'I' ohne Bandangabe)."""
    out = {}
    for si, sec in enumerate(book['text'], 1):
        for pi, para in enumerate(sec, 1):
            for m in PAGE.finditer(para):
                vol = m.group(1) or 'I'
                if vol == 'Erg.' or not m.group(2).isdigit(): continue
                out.setdefault(vol, {}).setdefault(int(m.group(2)), [si, pi])
    return out


def at(pg, vol, n):
    """Absatz, auf dem die Druckseite n beginnt oder weiterläuft (nächstkleinere bekannte Seite)."""
    P = pg.get(vol, {})
    k = n
    while k > 0 and k not in P: k -= 1
    return P.get(k) if k > 0 else None


def outside_a(p, fn):
    """fn nur auf Text außerhalb von Tags und vorhandenen Verweisen anwenden."""
    out, ina = [], 0
    for part in re.split(r'(<[^>]+>)', p):
        if part.startswith('<a') and not part.startswith('<abbr'): ina += 1; out.append(part)
        elif part == '</a>': ina = max(0, ina - 1); out.append(part)
        elif part.startswith('<'): out.append(part)
        else: out.append(part if ina else fn(part))
    return ''.join(out)
