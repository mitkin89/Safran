"""Gemara-only suggestions. Repetition and table compatibility never count as a second reading."""
from collections import defaultdict
from functools import lru_cache
import re
import json

from build_lexicon import APP, GRAMMAR, normalize, scope_for, shared
from gemara_comparison import Comparisons
from gemara_formulas import formula
from gemara_evidence import HERE, table, clean, head, js_value, windows

# An analysis is (segmented lemma, morphology, evidence, gloss, function, caveat, subject).
# Keep subject clitics separate from the object marker Sp in the morphology.
def reading(lemma, morph, source, gloss='', role='', note='', subject=''):
    return (lemma, morph, source, gloss, role, note, subject)


def checked():
    result = {}
    for path in sorted(HERE.glob('berakhot-*.tsv')):
        name = path.stem.split('-')[1]
        for row in table('berakhot-'+name):
            page = int(row['page']) if 'page' in row else (int(name[:-1])-1)*2 + int(name[-1]=='b')
            side = 'ab'[page%2]
            number, index = int(row['segment']), int(row['index'])
            assert 1 <= number and index > 0
            loc = (f'[{page},{number-1}]', index-1)
            assert loc not in result
            fields = {k: '' if v == '-' else v for k,v in row.items()}
            status = fields['decision']
            assert status in ('agree','resolved','ambiguous','partial')
            subject = fields.get('subject') or {
                (20,7,3):'1cp', (20,7,27):'2ms', (20,7,30):'2ms',
                (21,3,2):'1cp', (21,4,9):'1cp', (21,4,14):'1cp',
                (21,6,5):'1cp', (21,6,15):'2ms', (21,15,9):'1cs',
                (22,12,4):'1cp', (22,12,8):'1cp', (23,18,7):'1cp', (23,18,13):'1cp'
            }.get((page,number,index), '')
            options = []
            for prefix in ('','alt'):
                lemma, code = ('lemma','morph') if not prefix else ('altLemma','altMorph')
                if fields[lemma] or fields[code]:
                    options.append(reading(fields[lemma] or fields['lemma'], fields[code],
                                           f'Berakhot {page//2+1}{side} · zwei KI-Lesungen',
                                           fields['gloss'] if not prefix else '', fields['role'] if not prefix else '',
                                           fields['note'] if not prefix else 'Alternative',
                                           subject if not prefix or re.search('V.[rs]',fields[code]) else ''))
            result[loc] = (row['word'],status,tuple(options))
    return result


def pilot_additions(direct):
    result = {}
    for r in table('pilot-supplement'):
        daf = r['daf']
        p = 2*(int(daf[:-1])-1) + int(daf[-1]=='b')
        loc = (f"[{p},{int(r['segment'])-1}]", int(r['index'])-1)
        if loc in result or direct[loc]['status'] != 'unresolved':
            raise ValueError(loc)
        source = 'Safran · Berakhot '+daf+' · Nachprüfung'
        options = [reading(r['lemma'], r['morph'], source, r['gloss'], r['role'], r['note'])]
        if r['altMorph'] != '-':
            options.append(reading(r['altLemma'],r['altMorph'],source,note='Alternative'))
        result[loc] = (r['word'],r['decision'],tuple(options))
    return result


def from_pilot(entry):
    options = []
    for a in entry.get('analyses', [entry]):
        if not a.get('lemma'):
            continue
        sub = a.get('subject', {})
        subject = ''.join(sub.get(k,'') for k in ('person','gender','number'))
        options.append(reading(a['lemma'], a.get('morph',''), 'Safran · Berakhot 2a–10b',
                               note=a.get('note') or entry.get('note',''), subject=subject))
    return tuple(options)


def frequent():
    result = defaultdict(dict)
    for row in table('frequent'):
        word = normalize(row['word'])
        sub = {'אָמְרִינַן':'1cp', 'קָאָמְרִינַן':'1cp', 'עָסְקִינַן':'1cp', 'בָּעֵינַן':'1cp', 'אָמֵינָא':'1cs', 'יָדַעְנָא':'1cs'}.get(word, '')
        value = reading(row['lemma'], row['morph'], row['ref'], row['gloss'], subject=sub)
        result[word][value[:2]] = value
    return {w:tuple(opts.values()) for w,opts in result.items()}


def prefixed(pilot, frequent):
    # Forward generation only. Match all vowels and license only a single
    # new proclitic on an independently attested unprefixed form.
    values = defaultdict(dict)
    for word in sorted(set(pilot) | set(frequent)):
        if len(shared.key(word)) < 3 or not re.fullmatch('[א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7]+',word):
            continue
        if word[1:2] == 'ְ' or not re.search('[\u05b0-\u05bc]',word):
            continue
        base = {o[:2]:o for o in frequent.get(word,())}
        for pair, ref in pilot.get(word,{}).items():
            base.setdefault(pair,reading(*pair,ref))
        for (lemma,morph), opt in base.items():
            if '/' in lemma or '/' in morph or len(morph) < 2:
                continue
            choices = [('וְ','ו','C')]
            if morph[0] == 'A':
                choices += [('דְּ','ד','Tr'),('דְ','ד','Tr')]
            if morph[1] in 'NA':
                choices += [('לְ','ל','R'),('בְּ','ב','R'),('כְּ','כ','R')]
            if word[0] in 'במפ':
                choices += [('וּ','ו','C')]
            stem = re.sub('^([בגדכפת][\u05b0-\u05bb]*)\u05bc',r'\1',word)
            for spelling, part, code in choices:
                joined = normalize(spelling+stem)
                if spelling == 'וְ' and word[0] in 'במפ':
                    continue
                new = reading(part+'/'+lemma,morph[0]+code+'/'+morph[1:],opt[2],
                              note='Vergleichsform ohne Vorsilbe · '+word,subject=opt[6])
                values[joined].setdefault(new[:2],new)
    return {w:tuple(opts.values()) for w,opts in values.items()}


def templates():
    """Consonant matches are cross-references only, never lemma decisions."""
    index = defaultdict(set)
    for name in ('strong','weak','suffix'):
        for row in table(name):
            if row['class'] == 'genitive' or re.search('unsicher|Zauber|GBA|Anan|HPS',row['note']):
                continue
            if re.fullmatch('[א-ת]+',row['pattern']):
                index[row['pattern']].add((row['page'],row['root'],row['class'],row['form']))
    return dict(index)


def sublemma(x):
    return shared.key(x.split('/')[-1].strip('־'))


def academy(items):
    for label, code, root in items:
        if not int(code) or not head(label):
            continue
        # The Academy may identify a Hebrew stem and conjugation, but not
        # the person, the number or every prefix of this occurrence.
        tag = re.search(r'\[([^\]]+)\]', label)
        morph = ''
        if tag:
            parts = re.sub('[\u0591-\u05c7]', '', tag[1]).split(',')
            stem = {'קל':'q','נפעל':'N','פיעל':'p','פועל':'P','הפעיל':'h',
                    'הופעל':'H','התפעל':'t'}.get(parts[0])
            if stem:
                tense = {'עבר':'p','עתיד':'i','בינוני':'r','בינוני פעול':'s',
                         'ציווי':'v','מקור':'c'}.get(parts[1].strip(),'') if len(parts)>1 else ''
                morph = 'HV'+stem+tense
        yield reading(head(label),morph,'Maʾagarim '+str(code),note=label)


def root_of(lemma, morph):
    # This is the verbal lexical base, not a reconstruction of nominal roots.
    if not morph:
        return ''
    parts = morph[1:].split('/')
    lemmas = lemma.split('/')
    if len(lemmas)!=sum(not x.startswith('S') for x in parts):
        return ''
    for key, part in zip(lemmas,(x for x in parts if not x.startswith('S'))):
        if part.startswith('V'):
            base = shared.key(key)
            return base if re.fullmatch('[א-ת]{3,4}',base) else ''
    return ''


def primary(word, left, right):
    """Fixed sequences with particular homographs. Vowels and clause edges matter."""
    prev = left[-1] if left else ''
    after = right[0] if right else ''
    if word == 'עַל':
        if after == 'לְגַבֵּיהּ':
            return reading('עלל','AVqp3ms','Berakhot 5b:14','er trat ein','Prädikat vor einer Richtungsangabe')
        if after == 'דָּא':
            return reading('על','AR','Berakhot 5b:15','wegen, über','Präposition vor einem Demonstrativum')
        if prev in ('אַף','וְאַף') and after == 'פִּי':
            return reading('על','HR','Berakhot 2b:8','obwohl','Teil der Verbindung אף על פי')
    if word == 'מִי':
        if after in ('סָבְרַתְּ','אִיכָּא','לֵימָא','כְּתִיב','הֲוָה','קָתָנֵי'):
            return reading('מי','ATi','Siegal 187–188','etwa?','Entscheidungsfrage')
        if prev in ('כָּל','כׇּל') and after.startswith('שֶׁ'):
            return reading('מי','HPi','Berakhot 5b:5','wer','Bezugswort eines Relativsatzes')
    if word == 'אָמַר' and after in ('לוֹ','לָהֶם','לָהֶן'):
        return reading('אמר','HVqp3ms','Safran','er sagte','Redeverb vor hebräischem Empfängerpronomen')
    if word == 'מַאי' and after == 'מַשְׁמַע':
        return reading('מאי','APi','Berakhot 11a:5','woraus?','Frage nach der Grundlage des Schlusses')
    if word == 'כִּי' and after == 'הֵיכִי':
        return reading('כי','AC','Sokoloff 376–377','damit, wie','Teil der Verbindung כי היכי')
    if word == 'בַּר' and after in ('יוֹחַאי','אַבָּא','יִצְחָק','נַחְמָנִי','חָנָא'):
        return reading('בר','ANcmsc','Sokoloff 231–232','Sohn von','Vatersname folgt')
    if word == 'אֵימָא' and after in ('סֵיפָא','רֵישָׁא'):
        return reading('אמר','AVqv2ms','Sokoloff 141','lies, betrachte','Aufforderung zum Vergleich')
    if word == 'קָא' and after == 'מַשְׁמַע':
        return reading('קא','AT','Sokoloff 976','', 'Partikel vor dem Afʿel-Partizip')
    if word == 'מַשְׁמַע' and prev == 'קָא' and after == 'לַן':
        return reading('שמע','AVarmsa','Sokoloff 1160','lehrt','Prädikat mit indirektem Objekt')
    if word == 'שְׁמַע' and (prev == 'תָּא' or after == 'מִינַּהּ'):
        return reading('שמע','AVqv2ms','Sokoloff 1158–1159',
                       'höre' if prev == 'תָּא' else 'schließe','Aufforderung')
    if word == 'תָּנוּ' and after == 'רַבָּנַן':
        return reading('תני','AVqp3cp','Sokoloff 1218–1220','lehrten','Pluralisches Prädikat der Zitierformel')
    if word == 'כְּתִיב' and prev == 'מִי':
        return reading('כתב','AVqsmsa','Sokoloff 607','geschrieben','Prädikat der Frage')


class Analyzer:
    def __init__(self, evidence):
        self.direct, self.pilot, self.phrases, self.academy = evidence
        self.checked = checked()
        self.additions = pilot_additions(self.direct)
        self.comparisons = Comparisons(self.pilot,self.checked)
        self.frequent = frequent()
        self.tables = templates()
        self.prefixed = prefixed(self.pilot,self.frequent)
        self.dictionary = js_value(APP/'rabbinic-lemmas.js','{"dictionaries":')

    @lru_cache(maxsize=200000)
    def possibilities(self, word):
        values = {a[:2]:a for a in self.frequent.get(word,())}
        for pair, ref in self.pilot.get(word,{}).items():
            values.setdefault(pair, reading(*pair, ref))
        return tuple(values.values())

    @lru_cache(maxsize=200000)
    def concordance(self, word, opts):
        hits = self.tables.get(shared.key(word), ())
        pages = set()
        for lemma, morph, *_ in opts:
            if not morph.startswith('A'):
                continue
            for page, root, cls, form in hits:
                if root != '-' and sublemma(lemma) != root:
                    continue
                if root == '-' and not (cls in ('personal','demonstrative') and morph.startswith('AP')):
                    continue
                pages.add(page)
        return ', '.join(sorted(pages, key=int))

    def resolve(self, title, addr, i, word, left, right, record, bible, ctx):
        if title == 'Berakhot':
            verified = self.checked.get((addr,i)) or self.additions.get((addr,i))
            if verified:
                source, decision, answers = verified
                if normalize(source) != normalize(word):
                    raise ValueError((addr,i,word,source))
                return decision, answers
            entry = self.direct.get((addr,i))
            if entry:
                return 'pilot-'+entry['status'], from_pilot(entry)
        w = clean(word)
        original = tuple(academy(record[1])) if record else ()
        if bible:
            lemma, code, ref = bible
            return 'verse', (reading(lemma,code,'OSHB · '+ref),)
        if original:
            if not record[2] and not record[3] and len(record[1]) == 1:
                proposal = self.comparisons.enrich(w,original)
                if proposal:
                    return 'corroborated', (proposal,)
            return 'variant' if record[2] or record[3] else 'academy', original
        rule = primary(w,left,right)
        if rule:
            return 'syntax', (rule,)
        if ctx:
            _, _, lemma, grammar, gloss, djba, siegal, why = ctx
            ref = ' · '.join(v for v in (djba and 'Sokoloff '+djba,siegal and 'Siegal '+siegal) if v) or 'Safran'
            alternatives = formula(w,ctx,sublemma(lemma),ref)
            if alternatives:
                return 'formula',alternatives
            opts = [o for o in self.possibilities(w) if sublemma(o[0]) == sublemma(lemma)]
            # Keep the existing context reading if the additional morphology is ambiguous.
            code = ''
            if len(opts)==1:
                lemma, code = opts[0][:2]
            return 'context', (reading(lemma,code,ref,gloss,grammar,why),)
        for key in windows(left,w,right):
            parallel = self.phrases.get(key)
            if parallel:
                pair, ref = parallel
                return 'phrase', (reading(*pair,ref,note='Gleiche Folge von '+str(1+len(key[0])+len(key[2]))+' Wörtern'),)
        options = self.possibilities(w)
        if options:
            return ('multiple' if len(options)>1 else 'form'), options
        kind = 'language' if record and record[3]=='language' else 'open'
        if scope_for('bavli',kind,w)=='bavli':
            lemma, desc, gloss, djba, siegal, _ = GRAMMAR[w]
            ref = 'Sokoloff '+djba+(' · Siegal '+siegal if siegal else '')
            return 'grammar', (reading(lemma,'',ref,gloss,desc),)
        if w in self.prefixed:
            return 'prefix', self.prefixed[w]
        if kind == 'open' and w in self.academy:
            lemma, code, n, ref = self.academy[w]
            # Form-level match only. A matching dictionary form may add a
            # grammar proposal, but does not create an Academy witness here.
            spec = self.comparisons.hebrew.get(w)
            note = f'Maʾagarim {code} · {n} Vergleichsstellen'
            if spec:
                segmented, morph, gloss = spec
                root = sublemma(segmented)
                if root == sublemma(lemma) or ('V' in morph and root.endswith('ה')
                                               and root[:-1]+'י' == sublemma(lemma)):
                    return 'compare', (reading(segmented,morph,ref+' · Safran',gloss,note=note),)
            return 'compare', (reading(lemma,'',ref,note=note),)
        lex = self.dictionary['forms']['language' if kind=='language' else 'general'].get(w)
        if lex and lex[1]!='parallel':
            src = ', '.join(self.dictionary['dictionaries'][i][1].split(',')[0] for i in lex[3])
            return 'dictionary', (reading(lex[0],'',src),)
        location = ''
        if title == 'Berakhot' and w in self.comparisons.extra:
            page, line = json.loads(addr)
            location = f"Berakhot {page//2+1}{'ab'[page%2]}:{line+1}"
        extra = self.comparisons.supplement(w,kind=='language',location)
        if extra:
            return 'additional', extra
        return 'open', ()
