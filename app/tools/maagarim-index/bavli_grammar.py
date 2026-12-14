"""Form-level JBA suggestions keyed by exact pointing in Safran's Bavli.
Numbers refer to printed pages, never to the page index of a particular scan.
The pointing identifies a reader form, not a reconstruction of its pronunciation.
"""
from unicodedata import normalize


def paradigms():
    forms = {}

    def add(words, base, grammar, gloss, djba, siegal, *, marked=False):
        for word in words.split():
            key = normalize('NFD', word)
            if key in forms:
                raise ValueError(word)
            forms[key] = (normalize('NFD', base), grammar, gloss, str(djba), str(siegal), marked)

    # Siegal §4.2, table and continuation on the following page. The person
    # belongs to the suffix, not to the preposition. No dative is inferred.
    for head, page, gloss, rows in [
        ('לְ־', 611, 'zu, für oder Objektmarkierung',
         'לֵיהּ לַהּ לַן לְהוּ'),
        ('בְּ־', 181, 'in, mit, durch', 'בֵּיהּ בַּהּ - בְּהוּ'),
        ('מִן', 683, 'von, aus', 'מִינֵּיהּ מִינַּהּ - מִינַּיְיהוּ'),
        ('עַל', 862, 'auf, über', 'עֲלֵיהּ עֲלַהּ - עֲלַיְיהוּ'),
        ('קַמֵּי', 1024, 'vor, in Gegenwart von', 'קַמֵּיהּ - - קַמַּיְיהוּ'),
        ('בָּתַר', 251, 'hinter, nach', 'בָּתְרֵיהּ - - בָּתְרַיְיהוּ'),
    ]:
        for form, suffix in zip(rows.split(), ['3. Person m. Sg.', '3. Person f. Sg.',
                                                '1. Person Pl.', '3. Person Pl.'], strict=True):
            if form != '-':
                add(form, head, 'Präposition · Pronominalsuffix ' + suffix, gloss, page, '92–93',
                    marked=form == 'בַּהּ')
    add('לִי', 'לְ־', 'Präposition · Pronominalsuffix 1. Person Sg.', 'mir, für mich', 611, '92–93', marked=True)
    add('לְקַמֵּיהּ', 'קַמֵּי', 'Vorsilbe ל · Präposition · Pronominalsuffix 3. Person m. Sg.',
        'vor ihn, vor ihm', 1024, '92–93')
    add('בְּרֵיהּ', 'בַּר', 'Substantiv m. Sg. · Pronominalsuffix 3. Person m. Sg.',
        'sein Sohn', 231, '89–92')

    # Independent and demonstrative pronouns, interrogatives and adverbs.
    for word, person, gloss, page in [
        ('אֲנָא', '1. Person Sg.', 'ich', 143), ('אֲנַן', '1. Person Pl.', 'wir', 145),
        ('הוּא', '3. Person m. Sg.', 'er, es', 368), ('הִיא', '3. Person f. Sg.', 'sie, es', 375),
    ]:
        add(word, word, 'Personalpronomen · ' + person, gloss, page, '78–79',
            marked=word in ('הוּא', 'הִיא'))
    add('הַאי', 'הַאי', 'Demonstrativum · Sg. · Genus im Kontext zu klären', 'dieser, diese, dieses', '358–359', '80–82')
    add('הָנֵי', 'הָנֵי', 'Demonstrativum · Pl.', 'diese', 387, '80–82')
    add('מַאי', 'מַאי', 'Fragepronomen', 'was?', '634–635', '95–96')
    add('מַאן', 'מַאן', 'Fragepronomen, auch in Relativkonstruktionen', 'wer?', '635–636', '95–96')
    add('הָכָא', 'הָכָא', 'Ortsadverb', 'hier', 381, 88)
    add('הָתָם', 'הָתָם', 'Ortsadverb', 'dort', 392, 88)
    add('הֵיכָא', 'הֵיכָא', 'Frageadverb oder Konjunktion', 'wo? oder wo, falls', 376, '213–220')
    add('הֵיכִי', 'הֵיכִי', 'Frageadverb oder Konjunktion', 'wie? oder wie', 377, '213–220')
    add('הָכִי', 'הָכִי', 'Adverb der Art und Weise', 'so, auf diese Weise', 382, '')
    add('הַשְׁתָּא', 'הַשְׁתָּא', 'Zeitadverb oder Konjunktion', 'jetzt, nun da', 391, '')
    add('נָמֵי', 'נָמִי', 'Adverb', 'auch, ebenfalls', 755, '')
    add('לָא', 'לָא', 'Negationspartikel', 'nicht, nein', 613, '')
    add('לָאו', 'לָאו', 'Negation oder substantivierter Ausdruck', 'nein, nicht oder Verbot', 614, '')
    add('אִי', 'אִי', 'Konjunktion', 'wenn, ob', 108, '213–220', marked=True)
    add('אֶלָּא', 'אֶלָּא', 'Konjunktion', 'sondern, nur', 132, '', marked=True)
    add('אִית', 'אִית', 'Existenzpartikel', 'es gibt', 126, '102–104')
    add('אִיכָּא', 'אִיכָּא', 'Existenzpartikel', 'es gibt', 113, '102–104')
    add('לֵית', 'לֵית', 'Verneinte Existenzpartikel', 'es gibt nicht', 628, '102–104')
    add('לֵיכָּא', 'לֵיכָּא', 'Verneinte Existenzpartikel', 'es gibt nicht', 625, '102–104')
    add('קָא', 'קָא', 'Partikel vor einem Partizip', '', 976, '120–123')

    # Nominal forms. Avoid classifying a bare רב as title vs. personal name.
    add('גַּבְרָא', 'גברא', 'Substantiv m. Sg. · Status emphaticus', 'Mann, Mensch', 258, '')
    add('מִילְּתָא מִילְתָא', 'מילתא', 'Substantiv f. Sg. · Status emphaticus', 'Wort, Sache', 668, '')
    add('מִילֵּי', 'מילתא', 'Substantiv f. Pl.', 'Worte, Angelegenheiten', 668, '')
    add('עָלְמָא', 'עלמא', 'Substantiv m. Sg. · Status emphaticus', 'Welt', 867, '')
    add('טַעְמָא', 'טעמא', 'Substantiv m. Sg. · Status emphaticus', 'Grund, Geschmack', 510, '')
    add('רַבָּנַן', 'רבנן', 'Pluralische Gelehrtenbezeichnung · historisch mit Suffix der 1. Person Pl.',
        'die Gelehrten', 1053, '89–92')
    add('תַּנָּא', 'תנא', 'Substantiv m. Sg.', 'Tanna, Überlieferer', 1215, '')
    add('חַד', 'חַד', 'Zahlwort m. Sg.', 'ein, einer', 430, '')
    add('חֲדָא', 'חַד', 'Zahlwort f. Sg.', 'eine', 430, '')

    # Verb form, not an assignment of tense in the sentence.
    perfect = 'Verb · Peʿal · Suffixkonjugation · '
    active = 'Verb · Peʿal · Partizip Aktiv · '
    passive = 'Verb · Peʿal · Partizip Passiv · '
    add('אֲמַר', 'אמר', perfect+'3. Person m. Sg.', 'sagen', '140–141', '112–114')
    add('אָמַר', 'אמר', 'Verb · Peʿal · Suffixkonjugation oder aktives Partizip · m. Sg.',
        'sagen', '140–141', '112–114, 120–123', marked=True)
    add('אָמְרִי', 'אמר', active+'m. Pl.', 'sagen', 141, '120–123')
    add('קָאָמַר', 'אמר', 'Partikel קא · '+active+'m. Sg.', 'sagen', '141, 976', '120–123')
    add('קָאָמְרִי', 'אמר', 'Partikel קא · '+active+'m. Pl.', 'sagen', '141, 976', '120–123')
    add('קָאָמְרִינַן', 'אמר', 'Partikel קא · Verb · Peʿal · Partizipialkonjugation · 1. Person Pl.',
        'sagen', '141, 976', '122–123')
    add('לְמֵימַר לְמֵימְרָא', 'אמר', 'Vorsilbe ל · Verb · Peʿal · Infinitiv', 'sagen', 141, '119–120')
    add('אִיתְּמַר אִתְּמַר', 'אמר', 'Verb · Itpeʿel · Suffixkonjugation · 3. Person m. Sg.',
        'gesagt werden', 142, '112–114, 124–127')
    add('כְּתִיב', 'כתב', passive+'Sg. · meist m.', 'geschrieben', 607, '120–121')
    add('הֲוָה', 'הוי', perfect+'3. Person m. Sg.', 'sein, werden', 370, 159)
    add('הָוֵי', 'הוי', active+'m. Sg.', 'sein, werden', 370, 159, marked=True)
    add('אֲתָא', 'אתי', perfect+'3. Person m. Sg.', 'kommen', 176, '112–114, 152–155')
    add('בָּעֵי', 'בעי', active+'m. Sg.', 'fragen, benötigen, wollen', 224, '120–123', marked=True)
    add('סָבַר', 'סבר', 'Verb · Peʿal · Suffixkonjugation oder aktives Partizip · m. Sg.',
        'meinen, annehmen', 784, '112–114, 120–123', marked=True)
    add('קָסָבַר', 'סבר', 'Partikel קא · '+active+'m. Sg.', 'meinen, annehmen', '784, 976', '120–123')
    add('תְּנַן', 'תני', perfect+'1. Person Pl. · Zitierformel', 'wir haben gelernt', '1218–1219', '112–114')
    add('תָּנוּ', 'תני', perfect+'3. Person Pl. · mögliche Zitierformel', 'überliefern', '1218–1220', '112–114', marked=True)
    add('תַּנְיָא', 'תני', passive+'f. Sg. · Zitierformel', 'es wird gelehrt', 1220, '120–121')
    add('קָתָנֵי', 'תני', 'Partikel קא · '+active+'m. Sg.', 'lehren, überliefern', '976, 1220', '120–123')

    # Only these attested spellings may be segmented. No unrestricted stripping.
    for prefix, before, pairs in [
        ('ד', 'Vorsilbe ד', '''
        דְּאָמְרִי/אָמְרִי דִּכְתִיב/כְּתִיב דְּתַנְיָא/תַּנְיָא דִּתְנַן/תְּנַן
        דְּאִית/אִית דְּאִיכָּא/אִיכָּא דְּלֵית/לֵית דְּלֵיכָּא/לֵיכָּא דְּלָא/לָא
        דְּהָכִי/הָכִי דְּהָכָא/הָכָא דְּהָתָם/הָתָם דְּאִי/אִי דְּהֲוָה/הֲוָה
        דְּרַבָּנַן/רַבָּנַן דְּקָא/קָא דְּאָמַר/אָמַר דַּאֲמַר/אֲמַר'''),
        ('ו', 'Konjunktion ו', '''
        וְלָא/לָא וְאִי/אִי וּמַאי/מַאי וּמַאן/מַאן וְהָכִי/הָכִי וְהָכָא/הָכָא
        וְהָתָם/הָתָם וְהַשְׁתָּא/הַשְׁתָּא וְרַבָּנַן/רַבָּנַן וְאָמְרִי/אָמְרִי
        וְחַד/חַד וְתַנְיָא/תַּנְיָא וְהָתַנְיָא/תַּנְיָא וְאִיכָּא/אִיכָּא'''),
        ('ל', 'Präposition ל', 'לְמַאן/מַאן לְמַאי/מַאי'),
        ('ב', 'Präposition ב', 'בְּמַאי/מַאי'),
        ('כ', 'Präposition כ', 'כְּמַאן/מַאן'),
    ]:
        for pair in pairs.split():
            key, stem = pair.split('/')
            base, gram, gloss, page, ref, marked = forms[normalize('NFD', stem)]
            if prefix == 'ד':
                page += ', 307'
                ref = (ref + ', ' if ref else '') + '213–219'
            label = 'ו und Fragepartikel ה' if key == 'וְהָתַנְיָא' else before
            add(key, base, label+' · '+gram, gloss, page, ref, marked=marked and prefix != 'ד')
    return forms
