"""Texte und Wortzählung: griechisch (Rahlfs) und deutsch (Kautzsch), beide aus bundled/own."""
import html, json, os, re, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HIER, '..', '..', '..'); OWN = os.path.join(APP, 'bundled', 'own')
KAUTZSCH = 'Die Apokryphen und Pseudepigraphen des Alten Testaments, übersetzt und herausgegeben von E. Kautzsch (1900).json'
# Kürzel → Titel. Bei 1., 2. und 4. Makkabäer kommt Kautzschs Text je griechischem Vers aus der geprüften Versabgleichung (makkabaeer.js);
# in den übrigen Büchern stimmen Kapitel und Verse beider Fassungen überein.
BUECHER = {'Bar': 'Das Buch Baruch', 'EpJer': 'Der Brief Jeremias', '3Makk': 'Das dritte Buch der Makkabäer', 'PsSal': 'Die Psalmen Salomos', 'GebMan': 'Prayer of Manasseh', '1Makk': 'Makkabäer I', '2Makk': 'Makkabäer II', '4Makk': 'Makkabäer IV', 'Weish': 'Weisheit Salomos (Septuaginta)', '3Esr': 'Esdras I (Septuaginta)', 'Jdt': 'Judit (Septuaginta)', 'Sus': 'Susanna (Septuaginta)', 'SusLXX': 'Susanna (Septuaginta)', 'Bel': 'Bel und der Drache (Septuaginta)', 'BelLXX': 'Bel und der Drache (Septuaginta)', 'Tob': 'Tobit (Septuaginta)', 'Sir': 'Jesus Sirach (Septuaginta)'}
THEODOTION = {'Sus', 'Bel'}  # griechisch nach Theodotion; BelLXX und SusLXX nach der alten Septuaginta
# Kapitel gleich, Verse verschieden gezählt: Der deutsche Text eines Kapitels läuft durch und wird beim Lesen auf die griechischen Verse verteilt.
STROM = {'Weish': 'The Wisdom of Solomon', '3Esr': 'Das dritte Buch Esra', 'Jdt': 'Book of Judith', 'Sus': 'The Book of Susanna', 'Bel': 'Zusätze zu Daniel', 'BelLXX': 'Zusätze zu Daniel', 'Tob': 'Book of Tobit', 'Sir': 'Ben Sira'}
NUR = {'BelLXX': 1, 'Bel': 2}  # Kapitel (ab 0) der „Zusätze zu Daniel“
VORZIEHEN = {'Jdt': {6: 4, 16: 1}}  # Kautzschs erste n Verse des Kapitels gehören griechisch noch zum vorigen
ZURUECK = {'Jdt': {16: 3}}  # davon die letzten n Wörter („Und Judith sprach:“) wieder zum Kapitel
# Kapitel verschieden geteilt: Wortlaut, mit dem das griechische Kapitel im Deutschen anfängt
SCHNITT = {'Tob': ['Als ich aber in mein Haus', 'Und betrübt weinte ich', 'An diesem Tage gedachte Tobit', 'Und Tobias antwortete und sprach zu ihm: Vater,', 'Die aber zogen ihre Straße', 'Und sie kamen nach Ekbatana.', 'Als sie aber gespeist hatten,', 'Und Tobias rief den Rafael', 'Sein Vater Tobit aber zählte', 'Und er reiste, bis sie nahe', 'Tobit aber rief seinen Sohn', 'Und Tobit schrieb ein Freudengebet', 'Und Tobit endigte seinen Lobpreis.']}
def klar(s):
    s = re.sub(r'<sup class="footnote-marker">[^<]*</sup>\s*<i class="footnote">(?:[^<]|<(?!/?i\b)[^>]*>|<i>.*?</i>)*</i>', '', s, flags=re.S)
    s = re.sub(r'<sup[^>]*>[^<]*</sup>', '', s)  # Zeichen, die auf eine frühere Fußnote zurückverweisen
    assert 'footnote' not in s, s[:200]
    return html.unescape(re.sub(r'<[^>]+>', ' ' if '<br' in s else '', s)).split()
def sirach():
    """Kautzschs Sirach steht in zwei Titeln; sirach-folge.txt gibt je griechischem Kapitel die Reihenfolge des Drucks."""
    T = {k: json.load(open(f'{OWN}/{t}/de/{KAUTZSCH}', encoding='utf8'))['text'] for k, t in (('A', 'Ben Sira'), ('Z', 'Ben Sira (Kautzsch, Zusatz)'))}; out = []
    for l in open(f'{HIER}/sirach-folge.txt', encoding='utf8'):
        if l[0] == '#': continue
        out.append([])
        for k, c, a, b in re.findall(r'([AZ])(\d+),(\d+a?)(?:-(\d+))?', l):
            for v in range(int(a.rstrip('a')), int(b or a.rstrip('a')) + 1):
                w = klar(T[k][int(c) - 1][v - 1])
                if a[-1] == 'a': w = w[:next(i for i in range(len(w)) if w[i:i + 3] == ['und', 'für', 'jedwedes'])]
                if w: out[-1].append(w[1:] if k == 'Z' and re.match(r'\d+,|Vorwort', w[0]) else w)  # „Zusatz“: Verszahl des Drucks am Anfang; Kapitel 34 = Vorwort (Rahlfs 52)
    return out
def strom(buch):
    """[Kapitel][deutscher Vers] → Wörter"""
    if buch == 'Sir': return sirach()
    t = [[klar(v) for v in c] for c in json.load(open(f'{OWN}/{STROM[buch]}/de/{KAUTZSCH}', encoding='utf8'))['text']]
    if buch in NUR: t = [t[NUR[buch]]]
    for c, n in VORZIEHEN.get(buch, {}).items(): t[c - 2] += t[c - 1][:n]; t[c - 1] = t[c - 1][n:]
    for c, n in ZURUECK.get(buch, {}).items(): t[c - 1] = [t[c - 2][-1][-n:]] + t[c - 1]; t[c - 2][-1] = t[c - 2][-1][:-n]
    if buch in SCHNITT:
        w = [(i, x) for c, k in enumerate(t, 1) for i, v in enumerate(k, 1) for x in v]; ab = [0]
        for s in map(str.split, SCHNITT[buch]):
            o = [i for i in range(len(w)) if [x for _, x in w[i:i + len(s)]] == s]; assert len(o) == 1 and o[0] > ab[-1], (s, o); ab.append(o[0])
        t = []
        for a, b in zip(ab, ab[1:] + [len(w)]):
            t.append([]); alt = None
            for i, x in w[a:b]:
                if i != alt: t[-1].append([]); alt = i
                t[-1][-1].append(x)
    return t
def laden(buch):
    """[Kapitel][Vers] → (griechische Wörter, deutsche Wörter)"""
    t = BUECHER[buch]
    if buch in ('1Makk', '2Makk', '4Makk'):
        r = json.loads(subprocess.run(['node', f'{HIER}/makkabaeer.js', t], capture_output=True, text=True, check=True).stdout)
        return [[(klar(a), klar(b)) for a, b in c] for c in r]
    g = json.load(open(f'{OWN}/{t}/other/Septuaginta (Rahlfs{", Theodotion" if buch in THEODOTION else ""}).json', encoding='utf8'))['text']
    if buch in STROM: return [[(klar(v), None) for v in c] for c in g]
    datei = KAUTZSCH.replace('.json', ', nach der alten Septuaginta.json') if buch == 'SusLXX' else KAUTZSCH
    d = json.load(open(f'{OWN}/{t}/de/{datei}', encoding='utf8'))['text']
    if isinstance(g[0], str): g, d = [g], [d]
    assert [len(c) for c in g] == [len(c) for c in d]
    return [[(klar(a), klar(b)) for a, b in zip(x, y)] for x, y in zip(g, d)]
