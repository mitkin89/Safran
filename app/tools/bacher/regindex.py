#!/usr/bin/env python3
"""Register zu Bachers Agada-Werken (eigener Text) und Namensdaten für das Fach „Bacher“.

Quellen, alle schon eingebaut:
- die Gliederungen (outlines/) der Agada der Tannaiten, der palästinensischen und der babylonischen Amoräer:
  Kapitel und Unterkapitel mit Gelehrtennamen, darunter Bachers Rubriken („Exegetisches“, „Gleichnisse“ …);
- das hebräische und das deutsche Namenregister in „Tradition und Tradenten“ (M. Guttmann 1914):
  hebräische Namensform ↔ Bachers Umschrift, T/p/b (Tannait, palästinensischer, babylonischer Amora);
- die Texte selbst für Tradentenketten („ר׳ X בשם ר׳ Y“, „X tradirt im Namen Y’s“).

Ausgaben:
- bundled/own/Register zu Bachers Agada-Werken/de/….json (+ Manifest) und outlines/Register zu Bachers Agada-Werken.json
- bacher-rabbis-data.js: window.BACHER_RABBIS = { he: [[hebräische Form, Person]], p: [[Umschrift, T/p/b, [[Stelle, Kapitel]]]] }
  (nur eindeutige Formen mit Titel רבי/רב/רבן oder Vatersnamen; für Hinweise in Talmud und Midrasch)
Aufruf: python3 tools/bacher/regindex.py"""
import collections, hashlib, json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(__file__))
from bundled import load, ROOT, PAGE

TITLE = 'Register zu Bachers Agada-Werken'
VT = 'Register zu Wilhelm Bachers Agada-Werken – für Safran zusammengestellt aus Bachers Gliederungen und Guttmanns Namenregister'
AG = {'Agada der Tannaiten': ('Ag. d. Tann.', 'T'), 'Agada der palästinensischen Amoräer': ('Ag. d. pal. Am.', 'p'),
      'Agada der babylonischen Amoräer': ('Ag. d. bab. Am.', 'b')}
SHORT = {**{k: v[0] for k, v in AG.items()}, 'Tradition und Tradenten': 'Trad. u. Trad.', 'Agada der Gelehrten': 'Rabbanan',
         'Exegetische Terminologie der jüdischen Traditionsliteratur': 'Terminologie'}
NOTNAME = re.compile(r'^(Vorwort|Inhalt|Register|Sachregister|Berichtigungen|Ergänzungen|Nachträg|Anhang|Einleitung|Neuabdruck|Verschiedene|Die |Der |Das |Zu |Zur |Ueber|Über|Agada|Exeget|Homilet|Sentenz|Gott|Israel|Gleichn|Pseudep|Pro[oö]em|Kosmo|Eschat|Messian|Studium|Gebet|Religions|Erzähl|Hebräisch|Deutsch|Amoräer|Tannaiten|[AB]\. |Schüler|Andere|Zeitgenossen|Charakter|Biographisches|Polemisches|Halach|Anonym|Schulen|Aus |Lehr|Kontrovers|Sprüche|Worterkl|Bibl|Dialoge)|Zeitgenossen|Schüler$|Söhne')
JUNK = re.compile(r'Zeitgenossen|Suraner|Ergänzung|Gruppensätze|Halachisch|Pro[oö]?emien|Schüler|Söhne|Gleichnisse|Nachträg')
RUBRICS = [('Exegetisches', r'Exeget|Worterkl'), ('Homiletisches', r'Homilet'),
           ('Zu den biblischen Personen und Erzählungen', r'biblischen (Personen|Erzählungen)'),
           ('Zu den biblischen Geboten', r'Gebote'), ('Sentenzen und Sprüche', r'Sentenz|Sprüche|Charakteristische|Aussprüche'),
           ('Studium der Lehre', r'Studium|Lehre\b'), ('Gebet', r'Gebet'), ('Gott und Welt', r'Gott und Welt|Kosmolog|Religionsphilos'),
           ('Eschatologisches und Messianisches', r'Eschatolog|Messian'),
           ('Israel und die Völker', r'Israel|Heiden|Proselyt|Völker|Polemi|Religionsgespr|Christen|Rom\b'),
           ('Gleichnisse', r'Gleichnis'), ('Erzählungen und Sagen', r'Sagen|Anekdot|Erzählungen und'),
           ('Pseudepigraphisches', r'Pseudepigr'), ('Prooemien', r'Pro[oö]em')]


def esc(s): return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
def a(ref, text): return f'<a class="aref" data-sref="{esc(ref)}">{esc(text)}</a>'
def norm_de(s):
    s = unicodedata.normalize('NFKD', re.sub(r'\([^)]*\)', '', s).replace('’', "'"))
    s = ''.join(c for c in s if not unicodedata.combining(c)).replace(',', ' ').replace(' ben ', ' b. ')
    return re.sub(r"\s+", ' ', re.sub(r"(?<=\w)'s?\b|[.,;:?]+$", '', s)).strip().lower()
def norm_he(s):
    s = re.sub(r'[֑-ׇ]', '', s).replace('״', '"').replace('׳', "'").replace('’', "'").replace('ʼ', "'")
    s = re.sub(r"(^|\s)ר'(?=\s)", r'\1רבי', s)
    return re.sub(r'\s+', ' ', s).strip()


def page_index(title):
    """(Abschnitt, Absatz) -> 'Band, S. n' nach dem letzten Seitenzeichen bis zu diesem Absatz."""
    book, cur, out = load(title), None, {}
    for si, sec in enumerate(book['text'], 1):
        for pi, p in enumerate(sec, 1):
            m0 = PAGE.match(p.strip())
            if m0: cur = (m0.group(1), m0.group(2))
            out[(si, pi)] = cur
            for m in PAGE.finditer(p): cur = (m.group(1), m.group(2))
    return book, out


def cite(title, si, pi, PG):
    pg = PG[title].get((si, pi))
    where = (f'{pg[0]}, ' if pg and pg[0] and pg[0] != 'Erg.' else '') + (f'S. {pg[1]}' if pg else f'{si}:{pi}')
    return a(f'{title} {si}:{pi}', f'{SHORT[title]} {where}')


# ---------- Kapitel der Gelehrten und Rubriken aus den Gliederungen ----------
chapters, rubric_hits = [], collections.defaultdict(list)  # chapters: [Name, Klasse, Werk, Band, ref, Kapiteltext]
for t, (short, cls) in AG.items():
    ol = json.load(open(os.path.join(ROOT, 'outlines', t + '.json'), encoding='utf-8'))
    for s in ol['sections']:
        vol, head = (s['head'].split(' · ', 1) if ' · ' in s['head'] else ('', s['head']))
        hname = re.sub(r'^(?:[IVXL]+\.\s*)?(?:\d+\.\s*)?', '', head).strip()
        hname = re.sub(r' und seine Zeitgenossen$', '', hname)
        cur = hname if not NOTNAME.match(hname) and not JUNK.search(hname) else ''
        for it in s['items']:
            x = re.sub(r'\s*\((?:[IV]+, )?(?:Erg\. )?S\. [^)]*\)$', '', it['text'])
            x = re.sub(r'^(?:[IVXL]+\.\s*)?(?:\d+\.\s*)?(?:[a-z]\)\s*)?', '', x).strip()
            if not x: continue
            x = re.sub(r' und seine Zeitgenossen$', '', x)
            if not NOTNAME.match(x) and not JUNK.search(x) and len(x) <= 45 and x[0].isupper() and not re.search(r'[—:]', x):
                cur = x
                if not any(c[2] == t and c[4] == it['ref'] for c in chapters):
                    chapters.append([x, cls, t, vol, it['ref'], it['text']])
                continue
            for name, rx in RUBRICS:
                if re.search(rx, x): rubric_hits[name].append((cur or hname, t, vol, it['ref'], it['text']))

# ---------- Guttmanns Namenregister in „Tradition und Tradenten“ ----------
TT = load('Tradition und Tradenten')
reg_he = TT['text'][-3]
HEREG = re.compile(r'^(?:\[S\. \d+\]\s*)?(?:\([^)]*\)\s*)?((?:[א-ת"\'׳״\-]+\s)+)(?:\([^)]*\)\s*)?([A-ZÄÖÜẒ].*?)(?: ([Tpb])(?:,\s*[Tpb])*)? …(?: ([Tpb])\b)?')
he_people = []  # [hebr. Form, Umschrift, Klasse, Absatz im Register]
for pi, x in enumerate(reg_he, 1):
    q = re.sub('<[^>]+>', '', x).strip()
    m = HEREG.match(q)
    if m and (m.group(3) or m.group(4)): he_people.append([norm_he(m.group(1)), m.group(2).strip(), m.group(3) or m.group(4), pi])
de_reg = {}  # Umschrift -> Absatz im deutschen Namenregister
reg_de = TT['text'][-1]
section_cls = None
for pi, x in enumerate(reg_de, 1):
    q = re.sub('<[^>]+>', '', x).strip()
    if re.match(r'^(?:\[S\. \d+\]\s*)?(Tannaiten|Amoräer)', q): section_cls = 'T' if 'Tannaiten' in q else 'A'; continue
    m = re.match(r'^(?:\[S\. \d+\]\s*)?(\*?)(.+?) …', q)
    if m and section_cls: de_reg.setdefault((norm_de(m.group(2)), 'T' if section_cls == 'T' else 'b' if m.group(1) else 'p'), pi)
n_tt = len(TT['text'])

# Personen: Bachers Kapitel + hebräische Formen + Registerstellen
people = {}
for name, cls, t, vol, ref, text in chapters:
    for part in re.split(r' und (?=[A-Z])', name):
        k = (norm_de(part), cls)
        p = people.setdefault(k, {'de': re.sub(r'\s*\(\?\)', '', part).strip(), 'cls': cls, 'ch': [], 'he': set()})
        p['ch'].append((t, vol, ref, text))
short_of = {}  # „Akiba b. Joseph“ (Bacher) = „Akiba“ (Guttmann), wenn es den kurzen Namen in der Klasse nicht als eigenes Kapitel gibt
for (n, c) in list(people):
    m = re.match(r'^(\S+) b\. ', n)
    if m and (m.group(1), c) not in people: short_of.setdefault((m.group(1), c), []).append((n, c))
short_of = {k: v[0] for k, v in short_of.items() if len(v) == 1}
for he, de, cls, pi in he_people:
    k = (norm_de(de), cls)
    if k not in people and k in short_of: k = short_of[k]
    if k in people: people[k]['he'].add(he)
    elif (k[0], cls) in de_reg: people.setdefault(k, {'de': re.sub(r'\([^)]*\)', '', de).strip(), 'cls': cls, 'ch': [], 'he': set()})['he'].add(he)

# ---------- Tradentenketten ----------
works = ['Agada der Tannaiten', 'Agada der palästinensischen Amoräer', 'Agada der babylonischen Amoräer', 'Agada der Gelehrten', 'Tradition und Tradenten']
PG = {}
books = {}
for t in works + ['Exegetische Terminologie der jüdischen Traditionsliteratur']:
    books[t], PG[t] = page_index(t)
he2p = collections.defaultdict(set)
for k, p in people.items():
    for h in p['he']: he2p[h].add(k)
# Verweise des Registers („רבי יהושע T s. רבי יהושע בן חנניה“): die kurze Form gehört (auch) zu dieser Person
for x in reg_he:
    q = norm_he(re.sub(r'<[^>]+>', '', x))
    for m in re.finditer(r"((?:[א-ת\"']+ )+?)(?:([Tpb]) )?s\. ((?:[א-ת\"']+ ?)+)", q):
        for k in list(he2p.get(norm_he(m.group(3)), ())):
            if not m.group(2) or m.group(2) == k[1]: he2p[norm_he(m.group(1))].add(k)
TITLEHE = r"(?:רבי|רב|רבן|ר['׳])"
HNAME = r"[א-ת]{2,}(?: (?:בר|בן|ב\"ר) [א-ת]{2,})?"
CHAIN_HE = re.compile(rf"({TITLEHE} {HNAME}) (?:אמר |א\"ר )?(?:בשם |משום |משמיה ד)({TITLEHE} {HNAME})")
denames = sorted({p['de'] for p in people.values() if len(p['de']) > 2}, key=len, reverse=True)
DN = '|'.join(re.escape(d) for d in denames)
CHAIN_DE = re.compile(rf"(?<![\w.])({DN})(?:'s|’s|s)?(?: [a-zäöü]+){{0,2}} im Namen (?:des |von |seines Lehrers )?({DN})(?:'s|’s|s|')?(?!\w)")
de2p = collections.defaultdict(set)
for k, p in people.items(): de2p[p['de']].add(k)


WCLS = {'Agada der Tannaiten': 'T', 'Agada der palästinensischen Amoräer': 'p', 'Agada der babylonischen Amoräer': 'b'}
def who_he(h, t=None):
    h = norm_he(h)
    ks = he2p.get(h, set())
    if len(ks) > 1 and t in WCLS: ks = {k for k in ks if k[1] == WCLS[t]}  # mehrdeutig: nach der Zeit des Werkes
    return next(iter(ks)) if len(ks) == 1 else None


chains = collections.defaultdict(list)  # (Autor, Tradent) -> [(Werk, s, p)]
for t in works:
    for si, sec in enumerate(books[t]['text'], 1):
        for pi, p in enumerate(sec, 1):
            q = norm_he(re.sub(r'<i class="footnote">|</i>', ' ', re.sub(r'<(?!/?i\b)[^>]+>', '', p)))
            q = re.sub(r'<[^>]+>', ' ', q)
            for m in CHAIN_HE.finditer(q):
                tr, au = who_he(m.group(1), t), who_he(m.group(2), t)
                if tr and au and tr != au: chains[(au, tr)].append((t, si, pi))
            for m in CHAIN_DE.finditer(q):
                tr, au = de2p.get(m.group(1), set()), de2p.get(m.group(2), set())
                if len(tr) == 1 and len(au) == 1 and tr != au: chains[(next(iter(au)), next(iter(tr)))].append((t, si, pi))

# ---------- Text zusammensetzen ----------
CLS = {'T': 'Tannait', 'p': 'palästinensischer Amora', 'b': 'babylonischer Amora'}
def chap_link(t, vol, ref, text):
    lab = f"{SHORT[t]}{' ' + vol if vol else ''}: {re.sub(r'^(?:[IVXL]+\.\s*)?(?:\d+\.\s*)?', '', text)}"
    return a(f'{t} {ref}', lab)


secs, outline = [], []
intro = ['Dieses Register ist keine Arbeit Bachers, sondern für Safran aus seinen Werken zusammengestellt (2026):',
         '<b>Gelehrte</b>: alle Tannaiten und Amoräer, denen Bacher in der Agada der Tannaiten, der palästinensischen und der babylonischen Amoräer ein Kapitel oder Unterkapitel widmet, mit der hebräischen Namensform und dem Eintrag in Guttmanns Namenregister zu „Tradition und Tradenten“ (1914), soweit sich beide zuordnen lassen.',
         '<b>Sachrubriken</b>: Bachers wiederkehrende Unterabschnitte („Exegetisches“, „Gleichnisse“, „Gott und Welt“ …) über alle Gelehrten hinweg, nach Sachgebiet zusammengefasst.',
         '<b>Tradentenketten</b>: wer in wessen Namen überliefert, halbautomatisch aus Bachers Text gelesen („ר׳ X בשם ר׳ Y“, „X tradirt im Namen Y’s“); nur Namen, die sich eindeutig einer Person zuordnen lassen. Die Liste ist unvollständig und kann Fehlzuordnungen enthalten; maßgeblich ist die verlinkte Stelle.',
         'Die Kapitel der Gelehrten werden in Safran auch im Fach „Bacher“ (Alles zu dieser Stelle) angezeigt, wenn ihr Name in einem Abschnitt von Talmud oder Midrasch vorkommt.']
secs.append(intro); outline.append({'head': 'Vorbemerkung', 'items': [{'ref': '1:1', 'text': 'Vorbemerkung'}]})

plist = sorted(people.values(), key=lambda p: (re.sub(r'^[^A-Za-zÄÖÜ]+', '', p['de']).lower(), p['cls']))
plist = [p for p in plist if p['ch'] or (norm_de(p['de']), p['cls']) in de_reg]
gel, items, letter = [], [], None
for p in plist:
    L = p['de'][0].upper()
    if L != letter: letter = L; items.append({'ref': f'2:{len(gel) + 1}', 'text': L})
    k = (norm_de(p['de']), p['cls'])
    parts = [f"<b>{esc(p['de'])}</b>" + (f" ({' · '.join(sorted(p['he']))})" if p['he'] else '') + f" – {CLS[p['cls']]}"]
    if p['ch']: parts.append('; '.join(chap_link(*c) for c in p['ch']))
    if k in de_reg: parts.append(a(f'Tradition und Tradenten {n_tt}:{de_reg[k]}', 'Namenregister in Trad. u. Trad.'))
    gel.append(' — '.join(parts))
secs.append(gel); outline.append({'head': 'Gelehrte', 'items': items})

for name, _ in RUBRICS:
    hs = rubric_hits.get(name, [])
    if not hs: continue
    rows = [f'<b>{esc(name)}</b> – Bachers Unterabschnitte dieses Inhalts, nach Werk und Gelehrtem.']
    for sch, t, vol, ref, text in hs:
        rows.append(f"{esc(sch)} ({SHORT[t]}{' ' + vol if vol else ''}): {a(f'{t} {ref}', re.sub(r'^(?:\d+\.\s*)', '', text))}")
    outline.append({'head': f'Sachrubrik: {name}', 'items': [{'ref': f'{len(secs) + 1}:1', 'text': f'{name} ({len(hs)})'}]})
    secs.append(rows)

byau = collections.defaultdict(list)
for (au, tr), occ in chains.items(): byau[au].append((tr, occ))
tk = ['<b>Tradentenketten</b> – unter dem Namen des Lehrers stehen die, die in seinem Namen überliefern (halbautomatisch, siehe Vorbemerkung).']
items, letter = [], None
for au in sorted(byau, key=lambda k: people[k]['de'].lower()):
    L = people[au]['de'][0].upper()
    if L != letter: letter = L; items.append({'ref': f'{len(secs) + 1}:{len(tk) + 1}', 'text': L})
    rows = []
    for tr, occ in sorted(byau[au], key=lambda x: (-len(x[1]), people[x[0]]['de'])):
        occ = sorted(set(occ), key=lambda o: (works.index(o[0]), o[1], o[2]))
        rows.append(f"{esc(people[tr]['de'])} ({len(occ)}×: {', '.join(cite(*o, PG) for o in occ[:8])}{' …' if len(occ) > 8 else ''})")
    tk.append(f"<b>{esc(people[au]['de'])}</b> ({CLS[people[au]['cls']]}) – überliefert von: " + '; '.join(rows))
outline.append({'head': 'Tradentenketten', 'items': items or [{'ref': f'{len(secs) + 1}:1', 'text': 'Tradentenketten'}]})
secs.append(tk)

book = {'title': TITLE, 'heTitle': 'מפתחות לספרי האגדה של באכר', 'language': 'English', 'versionTitle': VT,
        'versionSource': 'eigene Zusammenstellung (Safran) aus W. Bachers Agada-Werken und M. Guttmanns Register zu „Tradition und Tradenten“ (1914)',
        'versionNotes': ' '.join(re.sub('<[^>]+>', '', x) for x in intro), 'license': 'Public Domain',
        'sectionNames': ['Abschnitt', 'Absatz'], 'text': secs}
rel = f'own/{TITLE}/de/{VT}.json'
os.makedirs(os.path.dirname(os.path.join(ROOT, 'bundled', rel)), exist_ok=True)
buf = json.dumps(book, ensure_ascii=False).encode()
open(os.path.join(ROOT, 'bundled', rel), 'wb').write(buf)
mp = os.path.join(ROOT, 'bundled', 'manifest.json')
man = json.load(open(mp, encoding='utf-8'))
man['items'] = [x for x in man['items'] if x['title'] != TITLE]
after = max(i for i, x in enumerate(man['items']) if x['title'] == 'Tradition und Tradenten')
man['items'].insert(after + 1, {'rel': rel, 'title': TITLE, 'heTitle': book['heTitle'], 'language': 'English', 'versionTitle': VT,
                                'categories': ['Eigene Texte', 'Nachschlagewerke'], 'kind': 'de', 'hash': hashlib.sha1(buf).hexdigest()})
open(mp, 'w', encoding='utf-8').write(json.dumps(man, ensure_ascii=False, indent=1) + '\n')
json.dump({'book': TITLE, 'title': book['heTitle'], 'note': 'Gliederung des Registers: Gelehrte (alphabetisch), Sachrubriken, Tradentenketten.', 'sections': outline},
          open(os.path.join(ROOT, 'outlines', TITLE + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# ---------- Namensdaten für Hinweise in Talmud und Midrasch ----------
P, H = [], []
for p in plist:
    if not p['ch']: continue
    idx = len(P)
    P.append([p['de'], p['cls'], [[f'{t} {ref}', f"{SHORT[t]}{' ' + vol if vol else ''}"] for t, vol, ref, text in p['ch']]])
    for h in p['he']:
        w = h.split()
        if len(he2p[h]) != 1: continue  # dieselbe Form für mehrere Gelehrte
        if not (w[0] in ('רבי', 'רב', 'רבן') and len(w) >= 2 or 'בר' in w or 'בן' in w or h in ('אביי', 'רבא')): continue  # Abaji, Raba: ohne Titel, aber eindeutig
        H.append([h, idx])
js = ('// Bachers Gelehrtenkapitel und ihre hebräischen Namensformen (aus Guttmanns Register zu „Tradition und Tradenten“);\n'
      '// erzeugt von tools/bacher/regindex.py – nicht von Hand ändern.\n'
      'window.BACHER_RABBIS = ' + json.dumps({'he': H, 'p': P}, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(ROOT, 'bacher-rabbis-data.js'), 'w', encoding='utf-8').write(js)
print(f'Gelehrte {len(gel)}, mit Kapitel {len(P)}, hebr. Formen {len(H)}; Rubriken {sum(len(v) for v in rubric_hits.values())}; '
      f'Tradentenpaare {len(chains)} ({sum(len(v) for v in chains.values())} Stellen)')

# ---------- Kapitelanfänge mit hebräischen Namensformen (für tools/ownlinks/refine.py: Kapitelverweise über den Namen des Gelehrten verfeinern) ----------
alias = collections.defaultdict(set)
for h, ks in he2p.items():
    for k in ks: alias[k].add(h)
cn = collections.defaultdict(list)
for k, p in people.items():
    forms = sorted(alias.get(k, set()) | p['he'])
    if not forms: continue
    for t, vol, ref, text in p['ch']:
        s_, p_ = map(int, ref.split(':')[:2]); cn[t].append([s_, p_, forms])
for t in cn: cn[t].sort()
json.dump(cn, open(os.path.join(os.path.dirname(__file__), 'chapter-names.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
