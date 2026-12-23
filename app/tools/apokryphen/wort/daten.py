"""Texte und Wortzählung: griechisch (Rahlfs) und deutsch (Kautzsch), beide aus bundled/own."""
import html, json, os, re, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HIER, '..', '..', '..'); OWN = os.path.join(APP, 'bundled', 'own')
KAUTZSCH = 'Die Apokryphen und Pseudepigraphen des Alten Testaments, übersetzt und herausgegeben von E. Kautzsch (1900).json'
# Kürzel → Titel. Bei 1., 2. und 4. Makkabäer kommt Kautzschs Text je griechischem Vers aus der geprüften Versabgleichung (makkabaeer.js);
# in den übrigen Büchern stimmen Kapitel und Verse beider Fassungen überein.
BUECHER = {'Bar': 'Das Buch Baruch', 'EpJer': 'Der Brief Jeremias', '3Makk': 'Das dritte Buch der Makkabäer', 'PsSal': 'Die Psalmen Salomos', 'GebMan': 'Prayer of Manasseh', '1Makk': 'Makkabäer I', '2Makk': 'Makkabäer II', '4Makk': 'Makkabäer IV', 'Weish': 'Weisheit Salomos (Septuaginta)', '3Esr': 'Esdras I (Septuaginta)'}
# Kapitel gleich, Verse verschieden gezählt: Der deutsche Text eines Kapitels läuft durch und wird beim Lesen auf die griechischen Verse verteilt.
STROM = {'Weish': 'The Wisdom of Solomon', '3Esr': 'Das dritte Buch Esra'}
def klar(s):
    s = re.sub(r'<sup class="footnote-marker">[^<]*</sup>\s*<i class="footnote">(?:[^<]|<(?!/?i\b)[^>]*>|<i>.*?</i>)*</i>', '', s, flags=re.S)
    s = re.sub(r'<sup[^>]*>[^<]*</sup>', '', s)  # Zeichen, die auf eine frühere Fußnote zurückverweisen
    assert 'footnote' not in s, s[:200]
    return html.unescape(re.sub(r'<[^>]+>', ' ' if '<br' in s else '', s)).split()
def strom(buch):
    """[Kapitel][deutscher Vers] → Wörter"""
    return [[klar(v) for v in c] for c in json.load(open(f'{OWN}/{STROM[buch]}/de/{KAUTZSCH}', encoding='utf8'))['text']]
def laden(buch):
    """[Kapitel][Vers] → (griechische Wörter, deutsche Wörter)"""
    t = BUECHER[buch]
    if buch in ('1Makk', '2Makk', '4Makk'):
        r = json.loads(subprocess.run(['node', f'{HIER}/makkabaeer.js', t], capture_output=True, text=True, check=True).stdout)
        return [[(klar(a), klar(b)) for a, b in c] for c in r]
    g = json.load(open(f'{OWN}/{t}/other/Septuaginta (Rahlfs).json', encoding='utf8'))['text']
    if buch in STROM: return [[(klar(v), None) for v in c] for c in g]
    d = json.load(open(f'{OWN}/{t}/de/{KAUTZSCH}', encoding='utf8'))['text']
    if isinstance(g[0], str): g, d = [g], [d]
    assert [len(c) for c in g] == [len(c) for c in d]
    return [[(klar(a), klar(b)) for a, b in zip(x, y)] for x, y in zip(g, d)]
