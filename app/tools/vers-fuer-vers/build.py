"""Baut den Kommentar „Vers für Vers (KI-Entwurf) on Genesis“ aus den Markdown-Kapiteln in tools/vers-fuer-vers/Genesis/.

Aufruf (im Ordner app): python3 tools/vers-fuer-vers/build.py && node tools/ownlinks/build.js --only "Vers für Vers (KI-Entwurf) on Genesis"
Korrekturen gehören in die Markdown-Dateien, nicht in die JSON-Datei."""
import hashlib, html, json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Genesis')
TITLE = 'Vers für Vers (KI-Entwurf) on Genesis'
VERSION = 'KI-Zusammenfassung aus Luzzatto, Daʿat Mikra, Alter, Sarna und Cassuto (Entwurf, noch nicht redigiert)'
VERSES = [31,25,24,26,32,22,24,22,29,32,32,20,18,24,21,16,27,33,38,18,34,24,20,67,34,35,46,22,35,43,54,33,20,31,29,43,36,30,23,23,57,38,34,34,28,34,31,22,33,26]


def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    return re.sub(r'\*(.+?)\*', r'<i>\1</i>', t)


def body(lines):
    out = []
    for l in lines:
        if not l.strip(): continue
        m = re.match(r'^(\s*)[-*] (.+)$', l)
        out.append(('\u2003◦ ' if m and m[1] else '• ' if m else '') + inline(m[2] if m else l.strip()))
    return '<br>'.join(out)


def numbers(s):
    out = []
    for part in s.split(', '):
        a, *b = re.split(r'\s?[–-]\s?', part)
        out += range(int(a), int(b[0] if b else a) + 1)
    return out


def chapter(c):
    lines = open(os.path.join(SRC, f'Genesis_{c:02}.md'), encoding='utf-8').read().split('\n')
    verses, intro, cur = [''] * VERSES[c - 1], [], None
    blocks = []
    for l in lines:
        m = re.match(r'^\*\*(\d+)(b?)((?:\s?[–-]\s?\d+)?(?:, \d+(?:\s?[–-]\s?\d+)?)*) (.+)\*\*\s*$', l)
        if m: cur = [numbers(m[1] + m[3]), m[1] + m[2] + m[3], m[4], []]; blocks.append(cur)
        elif cur: cur[3].append(l)
        elif not l.startswith('# ') and not l.startswith('Grundlage:'): intro.append(l)
    for nums, label, head, rest in blocks:
        text = f'<b>{(label + " ") if len(nums) > 1 else ""}{inline(head)}</b>'
        b = body(rest)
        if b: text += '<br>' + b
        first = nums[0]
        verses[first - 1] += ('<br><br>' if verses[first - 1] else '') + text
        for n in nums[1:]:
            if not verses[n - 1]: verses[n - 1] = f'<i>Zusammen mit Vers {first} erklärt.</i>'
    i = body(intro)
    if i: verses[0] = i + '<br><br>' + verses[0]
    assert all(verses), (c, [n for n, v in enumerate(verses, 1) if not v])
    return verses


def main():
    text = [chapter(c) for c in range(1, 51)]
    book = {'title': TITLE, 'heTitle': '', 'language': 'English', 'versionTitle': VERSION, 'versionSource': 'eigener Text',
            'sectionNames': ['Chapter', 'Verse'], 'text': text}
    rel = f'own/{TITLE}/de/{VERSION}.json'
    p = os.path.join(ROOT, 'bundled', rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    buf = json.dumps(book, ensure_ascii=False).encode(); open(p, 'wb').write(buf)
    mp = os.path.join(ROOT, 'bundled', 'manifest.json'); man = json.load(open(mp, encoding='utf-8'))
    item = {'rel': rel, 'title': TITLE, 'heTitle': '', 'language': 'English', 'versionTitle': VERSION,
            'categories': ['Eigene Texte', 'Kommentare'], 'kind': 'de', 'hash': hashlib.sha1(buf).hexdigest()}
    man['items'] = [x for x in man['items'] if x['title'] != TITLE] + [item]
    open(mp, 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=1) + '\n')
    print(sum(map(len, text)), 'Verse,', len(buf), 'Bytes')


if __name__ == '__main__': main()
