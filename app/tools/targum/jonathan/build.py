#!/usr/bin/env python3
"""Targum Jonathan zu den Propheten (Mikraot Gedolot, gemeinfrei, über Sefaria) mit Wortzuordnung zum Westminster-Text.
Aufruf: python3 -I tools/targum/jonathan/build.py QUELLE ZUORDNUNG
  QUELLE     Ordner mit <Buch>.json {text: [[Vers …] …]} aus der Sefaria-API („Targum Jonathan on <Buch>“, version=source)
  ZUORDNUNG  Ordner mit <Buch>.json [[„Kap:Vers“, hebr. Wörter, aram. Wörter, Zuordnung] …] (Vorschlag plus Durchsicht, siehe REGELN.md)
Schreibt bundled/own/<Buch>/other/<Titel>.json, targum-jonathan/<Buch>.js und die Einträge in bundled/manifest.json."""
import sys, os, re, json, glob, hashlib
src, al = sys.argv[1], sys.argv[2]
A = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
VT = 'Targum Jonathan (Mikraot Gedolot, über Sefaria)'
BOOKS = ['Joshua', 'Judges', 'I Samuel', 'II Samuel', 'I Kings', 'II Kings', 'Isaiah', 'Jeremiah', 'Ezekiel', 'Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi']
man_p = os.path.join(A, 'bundled', 'manifest.json'); raw0 = open(man_p, encoding='utf8').read(); man = json.loads(raw0)
man['items'] = [i for i in man['items'] if i['versionTitle'] != VT]
os.makedirs(os.path.join(A, 'targum-jonathan'), exist_ok=True)
tot = done = 0
for b in BOOKS:
    he = next(i for i in man['items'] if i['title'] == b and i['kind'] == 'he' and i['versionTitle'].startswith('Westminster'))
    H = json.load(open(os.path.join(A, 'bundled', he['rel']), encoding='utf8'))['text']
    text = [[re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', v)).strip() for v in ch] for ch in json.load(open(os.path.join(src, b + '.json'), encoding='utf8'))['text']]
    assert [len(c) for c in text] == [len(c) for c in H], b
    out = [[''] * len(c) for c in text]
    for ref, hw, aw, m in json.load(open(os.path.join(al, b + '.json'), encoding='utf8')):
        c, v = (int(x) - 1 for x in ref.split(':')); n = len(re.findall(r'<span class="w" data-l=', H[c][v]))
        assert text[c][v].split() == aw and len(m) == len(aw) and n == len(hw), (b, ref)
        assert all(1 <= i <= n for k in m for i in k), (b, ref)
        out[c][v] = ' '.join(','.join(map(str, k)) or '-' for k in m); tot += len(m); done += sum(1 for k in m if k)
    assert all(x for c in out for x in c), b
    doc = {'title': b, 'heTitle': he['heTitle'], 'language': 'Aramaic', 'versionTitle': VT, 'versionSource': 'https://www.sefaria.org/Targum_Jonathan_on_%s (Mikraot Gedolot; Public Domain)' % b.replace(' ', '_'), 'license': 'Public Domain', 'sectionNames': ['Chapter', 'Verse'], 'text': text}
    rel = 'own/%s/other/%s.json' % (b, VT); raw = json.dumps(doc, ensure_ascii=False); open(os.path.join(A, 'bundled', rel), 'w', encoding='utf8').write(raw)
    man['items'].append({'rel': rel, 'title': b, 'heTitle': he['heTitle'], 'language': 'Aramaic', 'versionTitle': VT, 'categories': he['categories'], 'kind': 'other', 'hash': hashlib.sha1(raw.encode()).hexdigest()})
    open(os.path.join(A, 'targum-jonathan', b.replace(' ', '_') + '.js'), 'w', encoding='utf8').write('// Targum Jonathan: aramäisches Wort -> Westminster-Wörter („-“ = Zusatz); Vorschlag maschinell, Vers für Vers mit Claude durchgesehen (tools/targum/jonathan/)\n(window.TARGUM_JONATHAN_IL=window.TARGUM_JONATHAN_IL||{})[%s]=%s;\n' % (json.dumps(b), json.dumps(out, separators=(',', ':'))))
ind = 1 if '\n "' in raw0[:40] else None
open(man_p, 'w', encoding='utf8').write(json.dumps(man, ensure_ascii=False, indent=ind) + ('\n' if raw0.endswith('\n') else ''))
print('%d aramäische Wörter, %d zugeordnet (%.1f %%), %d ohne Gegenstück' % (tot, done, 100 * done / tot, tot - done))
