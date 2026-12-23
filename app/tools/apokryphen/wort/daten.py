"""Texte und Wortzählung: griechisch (Rahlfs) und deutsch (Kautzsch), beide aus bundled/own."""
import html, json, os, re
HIER = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HIER, '..', '..', '..'); OWN = os.path.join(APP, 'bundled', 'own')
KAUTZSCH = 'Die Apokryphen und Pseudepigraphen des Alten Testaments, übersetzt und herausgegeben von E. Kautzsch (1900).json'
# Kürzel → Titel; nur Bücher, in denen Kapitel und Verse beider Fassungen übereinstimmen
BUECHER = {'Bar': 'Das Buch Baruch', 'EpJer': 'Der Brief Jeremias', '3Makk': 'Das dritte Buch der Makkabäer', 'PsSal': 'Die Psalmen Salomos', 'GebMan': 'Prayer of Manasseh'}
def klar(s):
    s = re.sub(r'<sup class="footnote-marker">[^<]*</sup>\s*<i class="footnote">(?:[^<]|<(?!/?i\b)[^>]*>|<i>.*?</i>)*</i>', '', s, flags=re.S)
    s = re.sub(r'<sup[^>]*>[^<]*</sup>', '', s)  # Zeichen, die auf eine frühere Fußnote zurückverweisen
    assert 'footnote' not in s, s[:200]
    return html.unescape(re.sub(r'<[^>]+>', ' ' if '<br' in s else '', s)).split()
def laden(buch):
    """[Kapitel][Vers] → (griechische Wörter, deutsche Wörter)"""
    t = BUECHER[buch]
    g = json.load(open(f'{OWN}/{t}/other/Septuaginta (Rahlfs).json', encoding='utf8'))['text']; d = json.load(open(f'{OWN}/{t}/de/{KAUTZSCH}', encoding='utf8'))['text']
    if isinstance(g[0], str): g, d = [g], [d]
    assert [len(c) for c in g] == [len(c) for c in d]
    return [[(klar(a), klar(b)) for a, b in zip(x, y)] for x, y in zip(g, d)]
