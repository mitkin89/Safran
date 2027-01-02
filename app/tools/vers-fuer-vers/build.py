"""Baut die Kommentare „Urim (KI-Entwurf) on …“ aus den Markdown-Kapiteln in tools/vers-fuer-vers/<Buch>/.

Aufruf (im Ordner app): python3 tools/vers-fuer-vers/build.py && node tools/ownlinks/build.js --only "Urim (KI-Entwurf) on Genesis"
(ebenso für die übrigen Bücher in BOOKS).
Korrekturen gehören in die Markdown-Dateien, nicht in die JSON-Datei."""
import hashlib, html, json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HERE = os.path.dirname(os.path.abspath(__file__))
SHAPE = json.load(open(os.path.join(ROOT, 'tools/ownlinks/tanakh_shape.json'), encoding='utf-8'))
BOOKS = {
    'Genesis': 'KI-Zusammenfassung aus Luzzatto, Daʿat Mikra, Alter, Sarna und Cassuto (Entwurf, noch nicht redigiert)',
    'Exodus': 'KI-Zusammenfassung aus Hoffmann, Cassuto, Daʿat Mikra, Luzzatto, Alter und Propp (Entwurf, noch nicht redigiert)',
    'Leviticus': 'KI-Zusammenfassung aus Hoffmann, Milgrom, Luzzatto, Daʿat Mikra und Alter (Entwurf, noch nicht redigiert)',
    'Numbers': 'KI-Zusammenfassung aus Daʿat Mikra, Milgrom, Ramban, Netziv, Luzzatto und Alter (Entwurf, noch nicht redigiert)',
    'Deuteronomy': 'KI-Zusammenfassung aus Hoffmann, Daʿat Mikra, Tigay, Ramban, Luzzatto und Alter (Entwurf, noch nicht redigiert)',
    'Joshua': 'KI-Zusammenfassung aus Daʿat Mikra, Hattin, Alter, Olam ha-Tanach, Dozeman und Shulman (Entwurf, noch nicht redigiert)',
    'Judges': 'KI-Zusammenfassung aus Daʿat Mikra, Hattin, Alter, Olam ha-Tanach, Sasson, Shulman und Leibtag (Entwurf, noch nicht redigiert)',
    'I Samuel': 'KI-Zusammenfassung aus Daʿat Mikra, Bazak, Alter, Olam ha-Tanach und Leibtag (Entwurf, noch nicht redigiert)',
    'II Samuel': 'KI-Zusammenfassung aus Daʿat Mikra, Bazak, Alter, Olam ha-Tanach und Leibtag (Entwurf, noch nicht redigiert)',
    'I Kings': 'KI-Zusammenfassung aus Daʿat Mikra, Alex Israel, Alter, Olam ha-Tanach, Cogan, Helfgot und Leibtag (Entwurf, noch nicht redigiert)',
    'II Kings': 'KI-Zusammenfassung aus Daʿat Mikra, Alex Israel, Alter, Olam ha-Tanach, Cogan und Tadmor, Helfgot und Leibtag (Entwurf, noch nicht redigiert)',
    'Isaiah': 'KI-Zusammenfassung aus Daʿat Mikra, Alter, Olam ha-Tanach, Beuken, Berges, Blenkinsopp, Lau und Bin-Nun, Luzzatto und Helfgot (Entwurf, noch nicht redigiert)',
    'Jeremiah': 'KI-Zusammenfassung aus Daʿat Mikra, Lundbom, Maier, Alter, Olam ha-Tanach und Lau (Entwurf, noch nicht redigiert)',
    'Ezekiel': 'KI-Zusammenfassung aus Greenberg, Daʿat Mikra, Helfgot, Olam ha-Tanach, Alter und Cook (Entwurf, noch nicht redigiert)',
}


def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'([\u0590-\u05FF])(?=[,;:.]? ?\d)', '\\1\u200e', t)  # sonst rutscht die Ziffer hinter dem Hebräischen („1 Kön“) nach rechts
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


def chapter(book, c):
    lines = open(os.path.join(HERE, book.replace(' ', '_'), f"{book.replace(' ', '_')}_{c:02}.md"), encoding='utf-8').read().split('\n')
    verses, intro, cur = [''] * SHAPE[book][c - 1], [], None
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
    assert all(verses), (book, c, [n for n, v in enumerate(verses, 1) if not v])
    return verses


def build(name, version):
    title = f'Urim (KI-Entwurf) on {name}'
    text = [chapter(name, c) for c in range(1, len(SHAPE[name]) + 1)]
    book = {'title': title, 'heTitle': '', 'language': 'English', 'versionTitle': version, 'versionSource': 'eigener Text',
            'sectionNames': ['Chapter', 'Verse'], 'text': text}
    rel = f'own/{title}/de/{version}.json'
    p = os.path.join(ROOT, 'bundled', rel); os.makedirs(os.path.dirname(p), exist_ok=True)
    buf = json.dumps(book, ensure_ascii=False).encode(); open(p, 'wb').write(buf)
    mp = os.path.join(ROOT, 'bundled', 'manifest.json'); man = json.load(open(mp, encoding='utf-8'))
    item = {'rel': rel, 'title': title, 'heTitle': '', 'language': 'English', 'versionTitle': version,
            'categories': ['Eigene Texte', 'Kommentare'], 'kind': 'de', 'hash': hashlib.sha1(buf).hexdigest()}
    at = next((i for i, x in enumerate(man['items']) if x['title'] == title), len(man['items']))
    man['items'][at:at + 1] = [item]
    open(mp, 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=1) + '\n')
    print(name, sum(map(len, text)), 'Verse,', len(buf), 'Bytes')


if __name__ == '__main__':
    for b, v in BOOKS.items(): build(b, v)
