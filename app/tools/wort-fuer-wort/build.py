"""Baut den grammatischen Kommentar „Tummim (KI-Entwurf) on …“ und die „Themenkarten“ aus den Markdown-Dateien
in tools/wort-fuer-wort/. Fehlende Kapitel bleiben leer, bis ihre Datei vorliegt.

Aufruf (im Ordner app): python3 tools/wort-fuer-wort/build.py && node tools/ownlinks/build.js --only "Tummim (KI-Entwurf) on Genesis"
Korrekturen gehören in die Markdown-Dateien, nicht in die JSON-Datei."""
import hashlib, html, json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HERE = os.path.dirname(os.path.abspath(__file__))
SHAPE = json.load(open(os.path.join(ROOT, 'tools/ownlinks/tanakh_shape.json'), encoding='utf-8'))
VERSION = 'KI-Kommentar zu Wörtern und Grammatik nach Gesenius-Kautzsch, Joüon-Muraoka, Waltke-O’Connor und van der Merwe (Entwurf, noch nicht redigiert)'
BOOKS = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy', 'Joshua', 'Judges']
DE = {'Leviticus': 'Levitikus', 'Numbers': 'Numeri', 'Deuteronomy': 'Deuteronomium', 'Joshua': 'Josua', 'Judges': 'Richter'}  # Buchname in den Überschriften der Markdown-Dateien


def inline(t):
    t = html.escape(t.replace('\\*', '\ue000'), quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    return re.sub(r'\*(.+?)\*', r'<i>\1</i>', t).replace('\ue000', '∗')


def body(lines):
    out = []
    for l in lines:
        if not l.strip(): continue
        m = re.match(r'^(\s*)[-*] (.+)$', l)
        h = re.match(r'^\*\*(Für Anfänger|Für Fortgeschrittene|Für Profis)\*\*\s*$', l)
        if h: out.append(('<br>' if out else '') + f'<b>{h[1]}</b>')
        elif l.startswith('Schlagworte: '): out.append(f'<br><i>{inline(l.strip())}</i>')
        else: out.append(('\u2003◦ ' if m and m[1] else '• ' if m else '') + inline(m[2] if m else l.strip()))
    return '<br>'.join(out)


def sections(path, head):
    cur, out = None, []
    for l in open(path, encoding='utf-8').read().split('\n'):
        m = re.match(head, l)
        if m: cur = (m[1], []); out.append(cur)
        elif cur: cur[1].append(l)
    return out


def write(title, version, text, names):
    book = {'title': title, 'heTitle': '', 'language': 'English', 'versionTitle': version, 'versionSource': 'eigener Text', 'sectionNames': names, 'text': text}
    rel = f'own/{title}/de/{version}.json'[:-5][:200] + '.json'
    p = os.path.join(ROOT, 'bundled', rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    buf = json.dumps(book, ensure_ascii=False).encode(); open(p, 'wb').write(buf)
    mp = os.path.join(ROOT, 'bundled', 'manifest.json'); man = json.load(open(mp, encoding='utf-8'))
    item = {'rel': rel, 'title': title, 'heTitle': '', 'language': 'English', 'versionTitle': version,
            'categories': ['Eigene Texte', 'Kommentare'], 'kind': 'de', 'hash': hashlib.sha1(buf).hexdigest()}
    at = next((i for i, x in enumerate(man['items']) if x['title'] == title), len(man['items']))
    man['items'][at:at + 1] = [item]
    open(mp, 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=1) + '\n')
    print(title, len(buf), 'Bytes')


cards = sections(os.path.join(HERE, 'Karten.md'), r'^## (.+)$')
names = {n for n, _ in cards}
for book in BOOKS:
    text = [[''] * n for n in SHAPE[book]]
    for f in sorted(os.listdir(os.path.join(HERE, book))):
        c = int(re.search(r'_(\d+)\.md$', f)[1])
        secs = sections(os.path.join(HERE, book, f), rf'^## {DE.get(book, book)} {c},(\d+)$')
        assert [int(v) for v, _ in secs] == list(range(1, SHAPE[book][c - 1] + 1)), (f, [v for v, _ in secs])
        for v, lines in secs:
            for k in re.findall(r'siehe Karte „(.+?“?)“(?=[).])', '\n'.join(lines)): assert any(n == k or n.startswith(k) for n in names), (f, v, k)
            text[c - 1][int(v) - 1] = body(lines)
    write(f'Tummim (KI-Entwurf) on {book}', VERSION, text, ['Chapter', 'Verse'])
write('Tummim – Themenkarten (KI-Entwurf)', VERSION, [[f'<b>{inline(n)}</b><br>' + body(l)] for n, l in cards], ['Karte', 'Absatz'])

# Wortkarte „In Tummim erklärt“: Index neu bauen, sonst zeigt sie auf alte Erklärungen
import subprocess
subprocess.run(['node', str(__import__('pathlib').Path(__file__).resolve().parent / 'karten-index.js')], check=True)
