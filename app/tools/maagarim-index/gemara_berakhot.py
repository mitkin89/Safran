"""Position-specific context and lexical comparisons for the Gemara of Berakhot."""
from gemara_analysis import reading
from gemara_comparison import skeleton, verbal_code
from gemara_evidence import clean, table
from build_lexicon import shared

METHODS = {
    'double': 'Zwei grammatische KI-Lesungen',
    'local': 'Kontextregel im Satz',
    'single': 'KI-Formanalyse am Beleg',
    'gloss': 'KI-Glosse am Beleg',
    'transfer': 'Vergleich der punktierten Form',
    'prior': 'Vorhandene Analyse mit Glosse',
}


def specific(ref, word, left, right, language):
    """Narrow local constructions. Do not equate clause and word language."""
    before = shared.key(left[-1]) if left else ''
    after = shared.key(right[0]) if right else ''
    def rule(lemma, morph, gloss, role):
        return reading(lemma, morph, 'Berakhot · Satzkontext', gloss, role)

    if word == 'רַבִּי' and after in {
        'אומר','יהושע','אליעזר','יוחנן','מאיר','יהודה','חנינא','יוסי','אחא','זריקא','אמי',
        'אבא','זירא','אלעזר','עקיבא','אחאי','שמעון','יצחק','חייא','שמואל','ישמעאל','נתן',
        'נחמיה','אבהו','יעקב','טרפון','נחמן','נחמני','זכאי','יהונתן','בנימין','לוי','יונתן'
    }:
        return rule('רבי','HNcmsa','Rabbi','Gelehrtentitel')
    if word == 'אִי' and after == 'אפשר':
        return rule('אי','HTn','nicht','Negation in אי אפשר')
    if word == 'אַף' and before == 'חרון':
        return rule('אף','HNcmsa','Zorn','Genitiv in חרון אף')
    if word == 'בַּר':
        if after in ('מיניה','מן','מהא'):
            return rule('בר','AR','außer','Ausnahme mit מן')
        if after in ('חיובא','טבילה','קטלא'):
            return rule('בר','ANcmsc','jemand, für den dies gilt','Umschreibung einer rechtlichen Verpflichtung')
    if before == 'בר' and word == 'מֵהָא':
        return rule('מן/הא','AR/Pdxfs','diesem','Teil der Ausnahmeformel בר מהא')
    if before == 'בר' and word == 'מִינֵּיהּ':
        return rule('מן','AR/Sp3ms','ihm','Teil der Ausnahmeformel בר מיניה')
    if word == 'שְׁמַע':
        if before.endswith('קריאת'):
            return rule('שמע','HNp','Schma','Name des Gebets nach קריאת')
        if after == 'מינה':
            return rule('שמע','AVqv2ms','schließe','Schlussformel שמע מינה')
        if before == 'תא':
            return rule('שמע','AVqv2ms','höre','Belegformel תא שמע')
        if after == 'ישראל':
            return rule('שמע','HVqv2ms','höre!','Anrede an Israel')
    if word == 'תּוֹךְ':
        if ref in ('39a:10.22','39a:10.23'):
            return rule('תוך','ATj','blubb!','Lautmalerei für das Brodeln des Gerichts')
        return rule('תוך','HNcmsc','inmitten, innerhalb','Nomen in präpositionaler Verwendung')
    if word == 'עַל':
        if after == 'לגביה':
            return rule('עלל','AVqp3ms','er trat ein','Bewegungsverb vor einer Richtungsangabe')
        if before in ('אף','ואף') and after in ('פי','גב'):
            return rule('על','AR' if after=='גב' else 'HR','obwohl','Teil der konzessiven Wendung')
        if after == 'ידי':
            return rule('על','HR','durch','Teil der Verbindung על ידי')
    if word == 'כִּי':
        if after == 'היכי':
            return rule('כי','AC','damit, wie','Teil der Verbindung כי היכי')
        if after == 'הא' and language == 'A':
            return rule('כי','AR','wie','Vergleich vor הא')
        if after in ('הוה','הוו','הוינן','מטא','אתא','אזל'):
            return rule('כי','AC','als, wenn','Einleitung eines Temporalsatzes')
    if word == 'מִי':
        if after in ('כתיב','איכא','לימא','קא','פליגי','סברת','עבדינן','שרי','בעינן'):
            return rule('מי','ATi','etwa?','Entscheidungsfrage')
        if after.startswith('ש') and language == 'H':
            return rule('מי','HPi','wer','Bezugswort vor dem Relativsatz')
    if word in ('אָמַר','אֲמַר'):
        if after in ('ליה','להו','לן'):
            return rule('אמר','AVqp3ms','er sagte','Redeverb vor aramäischer Empfängerangabe')
        if after in ('לו','להם','להן'):
            return rule('אמר','HVqp3ms','er sagte','Redeverb vor hebräischer Empfängerangabe')
    if word == 'שֶׁנֶּאֱמַר':
        return rule('ש/אמר','HTr/VNp3ms','wie es heißt','Einleitung eines Schriftbelegs')
    if word == 'תָּנָא' and after in ('דבי','משמיה'):
        return rule('תני','AVqp3ms','er lehrte','Überlieferungsformel')
    if word == 'רַב' and before in ('שלום','שלל','עם','זמן','ברוב'):
        return rule('רב','HAamsa','viel, groß','Attribut')
    if word == 'הַכִּסֵּא' and before.endswith('בית'):
        return rule('ה/כסא','HTd/Ncmsa','der Sitz','בית הכסא bezeichnet die Latrine')
    if word == 'מִשּׁוּם' and after in ('רבי','רב','רבן','אבא'):
        return rule('מן/שום','HR/Ncmsc','im Namen von','Quellenangabe vor einem Gelehrtennamen')


def incomplete(morph):
    if not morph:
        return True
    verb = verbal_code(morph)
    return bool(verb and (len(verb)<3 or (verb[2] not in 'ca' and len(verb)<6)))


def equivalent(a, b):
    return a[1] == b[1] and skeleton(a[0]) == skeleton(b[0])


# Glosses for different readings of frequent homographs must stay separate.
SHORT = {
    ('עלל','AVqp3ms'):'er trat ein', ('על','HR'):'auf, über', ('על','AR'):'auf, über',
    ('כי','AC'):'als, wenn', ('כי','HC'):'denn, dass', ('כי','AR'):'wie',
    ('תני','AVqp3ms'):'er lehrte', ('תנא','ANcmsd'):'der Lehrer',
    ('מי','ATi'):'etwa?', ('מי','HPi'):'wer?', ('מי','HTi'):'wer?',
    ('שמע','HNp'):'Schma', ('שמע','AVqv2ms'):'höre!', ('שמע','HVqv2ms'):'höre!',
    ('הא','APdx'):'dies', ('הא','APdxfs'):'diese', ('הא','ATm'):'siehe, doch',
    ('רב','HAamsa'):'viel, groß', ('רב','HNcmsc/Sp1cs'):'mein Lehrer',
    ('רב','HNcmsc/Sp3mp'):'ihr Lehrer', ('אמר','AVqrmsa'):'er sagt',
    ('אמר','AVqp3ms'):'er sagte', ('אמר','HVqp3ms'):'er sagte',
    ('ו/אי','AC/C'):'und wenn', ('ו/אי','HC/Tn'):'und nicht',
    ('בר','AR'):'außer', ('בר','ANcmsc'):'Sohn von',
    ('הוא','APp3ms'):'er, es', ('היא','APp3fs'):'sie',
}


class Review:
    def __init__(self):
        self.forms = {}
        self.references = {}
        self.context = {}
        self.audit = []
        for row in table('lexicon'):
            key, kind, ref = row['word'], row['kind'], row['ref']
            if key != clean(key) or key in self.forms or not row['morph'].startswith(('A','H')):
                raise ValueError(row)
            self.forms[key] = {k:'' if v=='-' else v for k,v in row.items()}
            if ref != '-':
                self.references[ref] = key
        for row in table('contexts'):
            for i, pair in enumerate(zip(row['first'],row['second'],strict=True),1):
                if pair == ('-','-'):
                    continue
                ref = row['segment']+'.'+str(i)
                if ref in self.context or any(c not in 'AHBU' for c in pair):
                    raise ValueError(ref)
                self.context[ref] = pair

    def apply(self, daf, number, i, word, left, right, status, options, checked):
        ref = f'{daf}:{number}.{i}'
        if self.references.pop(ref, word) != word:
            raise ValueError(ref)
        first, second = ('','') if checked else self.context.pop(ref)
        lang = ''
        if first == second == 'A':
            lang = 'A'
        elif first in ('H','B') and second in ('H','B'):
            lang = 'H'
        method, origin, ranked = 'double', '', False
        original = status
        if not checked:
            entry = self.forms[word]
            candidate = specific(ref,word,left,right,lang)
            if candidate:
                method = 'local'
            else:
                origin = entry['ref']
                single = origin == ref and entry['kind'] not in ('known','form')
                method = ('gloss' if entry['kind']=='gloss' else 'single') if single else 'transfer'
                source = METHODS[method]
                if not single and origin and origin!=ref:
                    source += ' · Berakhot '+origin
                if origin == ref:
                    origin = ''
                candidate = reading(entry['lemma'],entry['morph'],source,entry['gloss'],
                                    note=entry['note'] if single else '',subject=entry['subject'])
            # The context votes can sort alternatives, never suppress an attested reading.
            # Do not let a vote reverse an earlier location-specific judgment.
            if lang and len(options)>1 and status in ('multiple','formula','form','additional'):
                ordered = tuple(sorted(options,key=lambda o:o[1][:1]!=lang))
                ranked = ordered[0] != options[0]
                options = ordered
            result = []
            prior = False
            for opt in options:
                lemma, code, src, gloss, role, note, sub = opt
                if not code:
                    continue  # Uninflected lemma evidence is kept in the source index.
                if equivalent(opt,candidate):
                    if method == 'local':
                        continue
                    if not gloss:
                        gloss = candidate[3]
                        src += ' · '+candidate[2]
                        note = ' · '.join(filter(None,(note,candidate[5])))
                        sub = sub or candidate[6]
                    elif not result:
                        prior = True
                elif not gloss:
                    gloss = SHORT.get((skeleton(lemma),code),'')
                    if gloss:
                        src += ' · Berakhot · Formglosse'
                    elif skeleton(lemma)==skeleton(candidate[0]) and code[1:]==candidate[1][1:]:
                        gloss = candidate[3]
                        src += ' · '+candidate[2]
                elif not result:
                    prior = True
                opt = reading(lemma,code,src,gloss,role,note,sub)
                if not any(equivalent(opt,x) for x in result):
                    result.append(opt)
            # If no relevant inflection has a gloss, add the marked form proposal
            # separately. Never ascribe an unmatched gloss to a Maʾagarim lemma.
            if method == 'local' or not result or not result[0][3] or incomplete(result[0][1]):
                match = next((o for o in result if equivalent(o,candidate)),candidate)
                result = [match] + [o for o in result if not equivalent(o,match)
                                    and not (incomplete(o[1]) and verbal_code(match[1]).startswith(verbal_code(o[1]))
                                             and skeleton(o[0])==skeleton(match[0]).split('/')[-1])]
                prior = False
            if not prior and result[0][2].endswith(' · Berakhot · Formglosse'):
                method, origin = 'transfer',''
            if ranked and not equivalent(result[0],options[0]):
                ranked = False
            if prior:
                method, origin = 'prior',''
            if ranked:
                lemma, code, src, gloss, role, note, sub = result[0]
                note = ' · '.join(filter(None,(note,'Reihenfolge nach übereinstimmender Satzsprache')))
                result[0] = reading(lemma,code,src,gloss,role,note,sub)
            if not status.startswith('pilot-') and method != 'prior':
                status = 'ber-'+method
            options = tuple(result)
        if not options or not all(options[0][i] for i in (0,1,3)):
            raise ValueError((ref,word,options))
        self.audit.append((daf,number,i,original,first,second,method,origin,int(ranked),int(incomplete(options[0][1]))))
        return status,options

    def save(self, db):
        if self.references or self.context:
            raise ValueError((list(self.references)[:3],list(self.context)[:3]))
        db.executemany('INSERT INTO berakhot VALUES(?,?,?,?,?,?,?,?,?,?)',self.audit)
        db.executemany('INSERT INTO methode VALUES(?,?)',METHODS.items())
