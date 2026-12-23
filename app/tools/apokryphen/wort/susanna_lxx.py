#!/usr/bin/env python3
"""susanna-lxx.txt → bundled/own/Susanna (Septuaginta)/de/<Kautzsch>.json, Eintrag in manifest.json und lesung/SusLXX/1.txt."""
import hashlib, json, os, re
from daten import APP, HIER, KAUTZSCH, OWN
kopf, noten = open(f'{HIER}/susanna-lxx.txt', encoding='utf8').read().split('%% Fußnoten\n')
N = {l.split(' ', 2)[0]: l.split(' ', 2)[1:] for l in noten.strip().split('\n')}; text = [''] * 63; zeilen = []; benutzt = []
for l in kopf.split('\n'):
    if not l or l[0] == '%': continue
    v, r = l.split(' ', 1); zeilen.append(v + ' ' + re.sub(r'\^[a-e]\d|\*', '', r))
    t = ' '.join(g.split(':', 1)[1] for g in r.split('|'))
    t = re.sub(r'\*(.+?)\*', r'<b>\1</b>', t)
    def note(m): benutzt.append(m[1]); a, b = N[m[1]]; return f'<sup class="footnote-marker">{a}</sup><i class="footnote">{b}</i>'
    text[int(v) - 1] = re.sub(r'\^([a-e]\d)', note, t)
assert sorted(benutzt) == sorted(N), set(N) ^ set(benutzt)
VT = KAUTZSCH[:-5] + ', nach der alten Septuaginta'; DATEI = f'{VT}.json'  # Kautzschs Text nach Theodotion steht unter „The Book of Susanna“
T = 'Susanna (Septuaginta)'; g = json.load(open(f'{OWN}/{T}/other/Septuaginta (Rahlfs).json', encoding='utf8')); assert len(g['text'][0]) == len(text)
d = {'title': T, 'heTitle': g['heTitle'], 'language': 'English', 'versionTitle': VT, 'versionSource': 'https://archive.org/details/dieapokryphenund01kautuoft (Bd. 1, S. 184–189, Spalte LXX; Transkription Claude 2026)', 'sectionNames': g['sectionNames'], 'text': [text]}
os.makedirs(f'{OWN}/{T}/de', exist_ok=True); s = json.dumps(d, ensure_ascii=False, separators=(',', ':')); open(f'{OWN}/{T}/de/{DATEI}', 'w', encoding='utf8').write(s)
mp = f'{APP}/bundled/manifest.json'; m = json.load(open(mp, encoding='utf8')); rel = f'own/{T}/de/{DATEI}'; h = hashlib.sha1(s.encode()).hexdigest()
alt = open(mp, encoding='utf8').read(); vorbild = next(x for x in m['items'] if x['rel'] == f'own/{T}/other/Septuaginta (Rahlfs).json')
e = {**vorbild, 'rel': rel, 'language': 'English', 'versionTitle': VT, 'kind': 'de', 'hash': h}
m['items'] = [x for x in m['items'] if x['rel'] != rel]; m['items'].insert(next(i for i, x in enumerate(m['items']) if x['rel'] == vorbild['rel']), e)
neu = json.dumps(m, ensure_ascii=False, indent=1); neu += '\n' if alt.endswith('\n') else ''; open(mp, 'w', encoding='utf8').write(neu)
os.makedirs(f'{HIER}/lesung/SusLXX', exist_ok=True); open(f'{HIER}/lesung/SusLXX/1.txt', 'w', encoding='utf8').write('\n'.join(zeilen) + '\n'); print(len(zeilen), 'Verse,', sum(len(x.split()) for x in text), 'Wörter')
