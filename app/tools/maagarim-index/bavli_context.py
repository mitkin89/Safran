"""Conservative local readings in the pointed Bavli. Only match within a clause."""
from collections import defaultdict
from functools import lru_cache
import json
import re

from build_lexicon import APP, GRAMMAR, normalize, shared


def forms(s):
    return tuple(map(normalize, s.split()))


def reading(base, grammar, gloss, djba='', siegal=''):
    return normalize(base), grammar, gloss, str(djba), str(siegal)


def refine(word, role, gloss=None, grammar=None, siegal=None):
    base, desc, meaning, page, ref, _ = GRAMMAR[word]
    return reading(base, (grammar or desc) + ' · ' + role, meaning if gloss is None else gloss,
                   page, ref if siegal is None else siegal)


def patterns():
    rules = defaultdict(list)

    def add(phrase, reason, *parts):
        words = forms(phrase)
        readings = [refine(w, *p) if p and len(p) < 5 else p
                    for w, p in zip(words, parts, strict=True)]
        rules[words[0]].append((words, reason, readings))

    active = 'Verb · Peʿal · Partizip Aktiv · m. Sg.'
    imperative = 'Verb · Peʿal · Imperativ · 2. Person m. Sg.'
    for start in ('מַאי', 'וּמַאי'):
        add(start+' טַעְמָא', 'Die Frage gilt dem Grund der Aussage.',
            ('Frage nach dem Grund', 'was ist …?'), ('Gegenstand der Frage', 'der Grund'))
        add(start+' לָאו', 'Die Frage stellt eine mögliche Deutung zur Diskussion.',
            ('rhetorische Frage', 'ist es …?'), ('Fragenegation', 'nicht', 'Negationspartikel', '187–188, 226–229'))
        add(start+' שְׁנָא', 'Die Formel fragt nach einem Unterschied zwischen zwei Fällen.',
            ('Vergleichsfrage', 'worin?'), reading('שני', 'Verb · Peʿal · Suffixkonjugation · 3. Person m. Sg. · feste Frageformel',
                                                'unterscheidet sich', '635, 1163–1164'))
        add(start+' דִּכְתִיב', 'Die Frage verlangt eine Auslegung des angeführten Schriftworts.',
            ('Auslegungsfrage', 'was bedeutet …?'), ('Relativsatz', 'was geschrieben steht'))
        add(start+' קָאָמַר', 'Die Frage gilt dem Inhalt der Aussage.',
            ('Frage nach dem Inhalt', 'was?'), ('Prädikat der Frage', 'sagt er'))
        add(start+' קָא מַשְׁמַע לַן', 'Die Frage gilt dem Erkenntnisgewinn der Lehre.',
            ('Frage nach dem Inhalt', 'was?'), None, None, None)
    add('קָא מַשְׁמַע לַן', 'Das Partizip steht zwischen קא und der Angabe der Empfänger.',
        ('vor dem Afʿel-Partizip', ''),
        reading('שמע', 'Verb · Afʿel · Partizip Aktiv · m. Sg. · Prädikat', 'lehrt, teilt mit', '1159–1160', '124–126'),
        ('indirektes Objekt', 'uns', None, '92–93, 207–208'))
    add('הֵיכָא קָאֵי', 'קאי verlangt hier einen Bezugspunkt. Die Frage gilt dem Ausgangspunkt der Aussage.',
        reading('הֵיכָא', 'Frageadverb · Frage nach dem Bezugspunkt', 'wo, worauf?', '376, 993'),
        reading('קום', active+' · Prädikat der Frage', 'steht, bezieht sich auf', '992–993', '120–123'))
    for verb_form in ('דָמֵי', 'דָּמֵי'):
        add('הֵיכִי '+verb_form, 'Die Frage verlangt eine Beschreibung des Falls.',
            ('Frage nach der Beschaffenheit', 'wie?', 'Frageadverb'),
            reading('דמי', active+' · Prädikat der Frage', 'ist der Fall beschaffen', '341–342', '120–123'))
    add('הָכִי קָאָמַר', 'הכי kündigt eine Wiedergabe oder Erläuterung der Aussage an.',
        ('Art und Weise der Aussage', 'so, folgendermaßen'), ('Prädikat der Redewiedergabe', 'sagt, meint'))
    add('הָכִי נָמֵי', 'Die Wortfolge überträgt eine Aussage auf einen weiteren Fall.',
        ('Vergleich', 'so'), ('Erweiterung', 'ebenfalls'))
    for place, meaning in [('הָכָא', 'hier, in diesem Fall'), ('הָתָם', 'dort, in jenem Fall')]:
        add(place+' נָמֵי', 'נמי bezieht einen weiteren Fall ein.',
            ('Angabe des Falls', meaning), ('Erweiterung', 'auch'))
    for start in ('אִי', 'וְאִי', 'דְּאִי'):
        add(start+' הָכִי', 'הכי verweist auf die zuvor genannte Voraussetzung.',
            ('Bedingung', 'wenn', None, '222–223'), ('Rückverweis', 'es so ist'))
        add(start+' לָאו', 'לאו verneint die Voraussetzung des Bedingungssatzes.',
            ('Bedingung', 'wenn', None, '222–223'), ('Bedingungssatz', 'nicht', 'Negationspartikel', '229'))
    add('אִי נָמֵי', 'Die Verbindung leitet eine weitere Möglichkeit ein.',
        ('Alternative', 'oder', None, ''), ('Alternative', 'auch'))
    for start in ('מַאן', 'לְמַאן', 'וּמַאן'):
        prefix = {'ל':'Präposition ל · ', 'ו':'Konjunktion ו · '}.get(start[0], '')
        add(start+' דְּאָמַר', 'מאן ist das Bezugswort des mit ד eingeleiteten Relativsatzes.',
            ('Bezugswort', 'nach demjenigen' if prefix.startswith('Prä') else 'wer, derjenige',
             prefix+'Pronomen', '95–96, 221–222'), ('Prädikat im Relativsatz', 'der sagt'))
    add('אִיכָּא דְּאָמְרִי', 'Der Relativsatz nennt eine Gruppe von Sprechern.',
        reading('אִיכָּא', 'Existenzpartikel · Einleitung einer Überlieferung', 'es gibt welche', '113–114', '102–104'), ('Relativsatz', 'die sagen'))
    add('הָנֵי מִילֵּי', 'Das Demonstrativum bestimmt das folgende Substantiv im Plural.',
        ('Attribut zu מילי', 'diese'), ('Bezugswort von הני', 'Worte, Aussagen'))
    for noun, gender, gloss in [('תַּנָּא', 'm.', 'dieser'), ('גַּבְרָא', 'm.', 'dieser'),
                                ('מִילְּתָא', 'f.', 'diese'), ('מִילְתָא', 'f.', 'diese')]:
        add('הַאי '+noun, 'Genus und Numerus ergeben sich aus dem folgenden Substantiv.',
            ('Attribut', gloss, 'Demonstrativum · '+gender+' Sg.'), ('Bezugswort von האי',))
    add('תָּנוּ רַבָּנַן', 'Die Gelehrten stehen als Subjekt im Plural nach dem Verb der Zitierformel.',
        ('Zitierformel', 'lehrten', 'Verb · Peʿal · Suffixkonjugation · 3. Person Pl.'), ('Subjekt',))
    add('תְּנַן הָתָם', 'התם verweist auf eine andere Lehrstelle.',
        ('Verweis auf eine Mischna', 'wir haben gelernt'), ('Verweis auf die zitierte Stelle', 'dort'))
    add('תַּנְיָא נָמֵי הָכִי', 'Eine weitere Überlieferung stützt die Aussage.',
        ('Bestätigung', 'es wird gelehrt'), ('Erweiterung', 'auch'), ('Rückverweis', 'so'))
    add('תָּא שְׁמַע', 'Zwei Imperative leiten einen Beleg ein.',
        reading('אתי', imperative, 'komm', '176', '118–119'),
        reading('שמע', imperative, 'höre', '1158–1159', '118–119'))
    add('שְׁמַע מִינַּהּ', 'Die Schlussformel fordert dazu auf, aus dem Beleg eine Folgerung zu ziehen.',
        reading('שמע', imperative, 'schließe', '1159', '118–119'),
        ('Ausgangspunkt des Schlusses', 'daraus'))
    add('לָא קַשְׁיָא', 'Die Wendung weist einen Einwand oder Widerspruch zurück.',
        ('Verneinung des Prädikats', 'nicht', None, '226–227'),
        reading('קשי', 'Prädikativ · f. Sg. · Adjektiv oder Partizip', 'schwierig, widersprüchlich', '1048–1049'))
    add('לָא שְׁנָא', 'Die Negation hebt die Unterscheidung zwischen Fällen auf.',
        ('Verneinung des Unterschieds', 'nicht', None, '226–227'),
        reading('שני', 'Verb · Peʿal · Suffixkonjugation · 3. Person m. Sg. · feste Wendung', 'macht einen Unterschied', '1163–1164'))
    for first in ('מָר', 'וּמָר', 'דְּמָר'):
        add(first+' סָבַר', 'מר nennt den Vertreter der folgenden Ansicht.', None,
            ('Prädikat zu מר', 'ist der Ansicht'))
    for w in ('הֲוָה', 'דְּהֲוָה'):
        add(w+' קָא', 'הוה und קא weisen auf eine zusammengesetzte Verbform hin.',
            ('mögliches Hilfsverb', 'war', None, '159–161'), ('Verbindung mit הוה', ''))
    add('לָא פְּלִיגִי', 'Die Verneinung bezieht sich auf den Streit zwischen den Beteiligten.',
        ('Verneinung des Prädikats', 'nicht', None, '226–227'),
        reading('פלג', 'Verb · Peʿal · Partizip · m. Pl. · Prädikat', 'sind uneins', '908–909', '120–123'))
    add('אִיבַּעְיָא לְהוּ', 'Das Verb des Fragens bezeichnet mit להו eine Frage der Gruppe.',
        reading('בעי', 'Verb · Itpeʿel · Suffixkonjugation · 3. Person f. Sg. · Frageformel',
                'es stellte sich eine Frage', '225–226', '124–127'),
        ('Beteiligte der Frage', 'ihnen'))
    add('הֲוָה אָמֵינָא', 'Die Wendung führt eine zunächst denkbare Annahme ein.',
        ('Hilfsverb der hypothetischen Aussage', 'würde', None, '159–162'),
        reading('אמר', 'Verb · Peʿal · Partizipialkonjugation · 1. Person Sg.', 'ich würde sagen', '140–142', '122–123'))
    add('לָא צְרִיכָא', 'Nach einem Einwand kann לא die Antwort „nein“ sein. Auch eine Verneinung von צריכא ist möglich.',
        ('Antwort oder Verneinung', 'nein oder nicht', 'Partikel'),
        reading('צריך', 'Prädikativ · f. Sg.', 'nötig', '972'))
    for word, person, meaning in [('אָמַר', 'm. Sg.', 'sagte'), ('אָמְרוּ', 'Pl.', 'sagten')]:
        add(word+' לוֹ', 'Die hebräische Form לו nennt den möglichen Adressaten des Redeverbs.',
            reading('אמר', 'Hebräisch · Verb · Qal · Suffixkonjugation · 3. Person '+person, meaning),
            reading('לְ־', 'Hebräisch · Präposition · Pronominalsuffix 3. Person m. Sg. · Adressat', 'ihm'))
    return rules


RULES = patterns()
TITLES = {normalize(w): (title, prefix) for title, words in [
    ('רב', 'רַב וְרַב דְּרַב לְרַב כְּרַב'), ('רבי', 'רַבִּי וְרַבִּי דְּרַבִּי לְרַבִּי כְּרַבִּי')]
    for w, prefix in zip(words.split(), ('', 'Konjunktion ו · ', 'Vorsilbe ד · ', 'Präposition ל · ',
                                        'Präposition כ · '), strict=True)}
SINGLE = forms('רָבָא אַבָּיֵי שְׁמוּאֵל רַבָּה אַמֵּימָר רָבִינָא')
SPEECH = forms('אָמַר וְאָמַר דְּאָמַר אֲמַר דַּאֲמַר אֲמַרוּ אָמְרִי דְּאָמְרִי קָאָמַר קָאָמְרִי')
SINGULAR = forms('אָמַר וְאָמַר דְּאָמַר אֲמַר דַּאֲמַר')
DATIVES = dict(zip(forms('לֵיהּ לַהּ לְהוּ לִי לַן'), ['ihm', 'ihr', 'ihnen', 'mir', 'uns'], strict=True))
EXIST = forms('אִית לֵית דְּאִית דְּלֵית')
POSSESSORS = dict(zip(DATIVES, ('ihn', 'sie', 'sie', 'mich', 'uns'), strict=True))
QUOTING = forms('כְּתִיב דִּכְתִיב')
TEACHING = forms('תְּנַן דִּתְנַן תַּנְיָא דְּתַנְיָא וְתַנְיָא וְהָתַנְיָא אִיתְּמַר אִתְּמַר')
D_CLAUSE = frozenset(w for w in GRAMMAR if w.startswith('ד')) | set(forms('דְּקָתָנֵי דְּתָנֵי דְּאִיתֵיהּ'))


@lru_cache(maxsize=1)
def names():
    raw = (APP / 'rabbis-data.js').read_text(encoding='utf-8')
    rows = json.JSONDecoder().raw_decode(raw.split('window.RABBIS = ', 1)[1])[0]
    pairs, fathers = set(), set()
    for row in rows:
        for name in [row[1], *row[4]]:
            parts = shared.key(name).split()
            if len(parts) >= 2 and parts[0] in ('רב', 'רבי') and re.fullmatch('[א-ת]+', parts[1]):
                if parts[1] not in ('בר', 'בן', 'בא', 'אב', 'כהן', 'אחי', 'אחר', 'מני', 'אחד', 'לא', 'אבוה'):
                    pairs.add(tuple(parts[:2]))
            for a, b, c in zip(parts, parts[1:], parts[2:]):
                if b == 'בר' and a not in ('רב', 'רבי') and c != 'רב':
                    fathers.add((a, c))
    return pairs, fathers


@lru_cache(maxsize=None)
def verb(word):
    if word in forms('אָמַר וְאָמַר דְּאָמַר'):
        prefix = {'ו':'Konjunktion ו · ', 'ד':'Vorsilbe ד · '}.get(word[0], '')
        return reading('אמר', prefix+'Verb · m. Sg. · Redeformel · Hebräisch oder Aramäisch',
                       'sagte, sagt', '140–141', '112–114, 120–123')
    if word == 'אֲמַרוּ':
        return reading('אמר', 'Verb · Peʿal · Suffixkonjugation · 3. Person Pl. · Redeformel',
                       'sagten', '140–141', '112–114')
    return refine(word, 'Redeformel')


def analyse(words, gaps, following=''):
    """Match one uninterrupted clause. Neighbours may supply evidence, never rewrite them."""
    result = {}
    pairs, fathers = names()

    def put(i, detail, why):
        if i in gaps and detail and i not in result:
            result[i] = (*detail, why)

    for i, w in enumerate(words):
        for phrase, reason, readings in RULES.get(w, ()):
            if words[i:i+len(phrase)] == phrase:
                for j, detail in enumerate(readings, i):
                    put(j, detail, reason)
    if words and re.match(r'\s*[:״"]', following):
        last = words[-1]
        if last in QUOTING:
            put(len(words)-1, refine(last, 'Einleitung eines Schriftbelegs', 'es steht geschrieben'),
                'Nach der Form von כתב folgt ein Doppelpunkt oder der Beginn eines Zitats.')
        elif last in TEACHING:
            put(len(words)-1, refine(last, 'Einleitung einer Überlieferung'),
                'Nach der Überlieferungsformel markiert die Interpunktion den Beginn der Aussage.')
    for i, (w, nxt) in enumerate(zip(words, words[1:])):
        prev = words[i-1] if i else ''
        if w in SPEECH and nxt in DATIVES:
            why = 'Das Verb des Sagens steht vor ל mit einem Pronominalsuffix.'
            put(i, verb(w), why)
            if nxt == 'לַהּ':
                put(i+1, refine(nxt, 'Adressatin oder Inhalt der Rede', 'ihr oder es', siegal='92–93, 207–208'), why)
            else:
                put(i+1, refine(nxt, 'möglicher Adressat', DATIVES[nxt], siegal='92–93, 207–208'), why)
        if w in EXIST and nxt in DATIVES:
            why = 'Die Existenzpartikel mit ל kann Besitz oder die Geltung einer Ansicht ausdrücken.'
            put(i, refine(w, 'Verbindung mit ל', 'es gibt für' if 'ל' not in w else 'es gibt nicht für',
                          siegal='106–107'), why)
            put(i+1, refine(nxt, 'möglicher Besitzer oder Träger der Ansicht',
                            'für '+POSSESSORS[nxt], siegal='92–93, 106–107'), why)
        if w == 'הֵיכָא' and nxt in D_CLAUSE:
            why = 'Das folgende ד leitet den Satz ein, der den Fall näher bestimmt.'
            put(i, refine(w, 'Einleitung eines Nebensatzes', 'wo, in dem Fall, dass', 'Konjunktion'), why)
        if w == 'הֵיכִי' and prev == 'כִּי' and nxt in D_CLAUSE:
            put(i, refine(w, 'Teil einer zusammengesetzten Konjunktion', 'damit, so wie', 'Adverb'),
                'כי und היכי vor einem ד-Satz können Zweck oder Vergleich ausdrücken.')
        if w in TITLES:
            title, prefix = TITLES[w]
            name = shared.key(nxt)
            if (title, name) in pairs:
                why = 'Titel und folgender Name sind in Safrans Gelehrtenverzeichnis belegt.'
                if not prefix and prev in SINGULAR:
                    why = 'Auf das Redeverb folgen Titel und Name aus Safrans Gelehrtenverzeichnis.'
                    put(i-1, verb(prev), why)
                if prev == 'בְּרֵיהּ' and w.startswith('ד'):
                    put(i-1, refine(prev, 'Verwandtschaftsangabe', 'Sohn von'),
                        'Der mit ד angeschlossene Name bestimmt den Vater näher.')
                if i+2 < len(words) and words[i+2] == 'אוֹמֵר' and w[0] in ('ר', 'ו'):
                    put(i+2, reading('אמר', 'Hebräisch · Verb · Qal · Partizip Aktiv · m. Sg.', 'sagt'),
                        'Auf Titel und Namen folgt das hebräische Partizip der Redewiedergabe.')
                put(i, reading(title, prefix+'Gelehrtentitel · m. Sg.', 'Rav' if title=='רב' else 'Rabbi',
                               '1052–1053'), why)
                put(i+1, reading(name, 'Eigenname · Personenname nach Gelehrtentitel', ''), why)
        if w in SINGULAR and nxt in SINGLE:
            why = 'Dem Verb des Sagens folgt ein Gelehrtenname als mögliches Subjekt.'
            put(i, verb(w), why)
            put(i+1, reading(shared.key(nxt), 'Personenname · mögliches Subjekt', ''), why)
        if w == 'בַּר' and prev and (shared.key(prev), shared.key(nxt)) in fathers:
            put(i, reading('בר', 'Substantiv m. Sg. · Status constructus · Vatersname folgt', 'Sohn des', '231–232'),
                'Die Namensfolge mit בר ist im Gelehrtenverzeichnis belegt.')
        if w in SINGULAR and nxt == 'קְרָא':
            why = 'קרא bezeichnet in dieser Redeformel die zitierte Schriftstelle.'
            put(i, verb(w), why)
            put(i+1, reading('קרא', 'Substantiv m. Sg. · Status emphaticus · Subjekt', 'der Schriftvers', '1036'), why)
    return result
