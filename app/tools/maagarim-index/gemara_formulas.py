"""Decode the existing context evidence without selecting among homographs."""
from gemara_evidence import clean

# Only applied after the context layer has identified the relevant formula.
# Match both the fully pointed word and the lexical base of the context card.
FORMS = {clean(w): (lemma, tuple(codes.split()), function) for w,lemma,codes,function in [
    ('אָמַר','אמר','HVqp3ms AVqp3ms AVqrmsa','Redeformel'),
    ('וְאָמַר','ו/אמר','HC/Vqp3ms AC/Vqp3ms AC/Vqrmsa','Redeformel'),
    ('דְּאָמַר','ד/אמר','ATr/Vqp3ms ATr/Vqrmsa','Redeformel'),
    ('קָאָמַר','קא/אמר','AT/Vqrmsa','Prädikat'),
    ('סָבַר','סבר','AVqp3ms AVqrmsa','Suffixkonjugation oder aktives Partizip'),
    ('קַשְׁיָא','קשי','AAafsa AVqrfsa','Adjektiv oder Partizip'),
    ('לְמַאן','ל/מאן','AR/Pi','Bezugswort'),
    ('וְהָתַנְיָא','ו/ה/תני','AC/Ti/Vqsfsa','Zitierformel'),
    ('אִיבַּעְיָא','בעי','AVip3fs','Frageformel'),
    ('הֲוָה','הוי','AVqp3ms','3. Person m. Sg.'),
    ('מִילֵּי','מילתא','ANcfpa','Bezugswort von הני'),
    ('לָאו','לאו','ATn','Negationspartikel'),
    ('הָנֵי','הני','APdxcp','Demonstrativum'),
    ('לֵיהּ','ל','AR/Sp3ms','Pronominalsuffix 3. Person m. Sg.'),
    ('לְהוּ','ל','AR/Sp3mp','Pronominalsuffix 3. Person Pl.'),
    ('לַן','ל','AR/Sp1cp','Pronominalsuffix 1. Person Pl.'),
    ('דִּכְתִיב','ד/כתב','ATr/Vqsmsa','Partizip Passiv'),
    ('דְּתַנְיָא','ד/תני','ATr/Vqsfsa','Zitierformel'),
    ('דִּתְנַן','ד/תני','ATr/Vqp1cp','Zitierformel'),
    ('אָמֵינָא','אמר','AVqrmsa','Partizipialkonjugation'),
    ('כְּרַבִּי','כ/רבי','HR/Ncmsa AR/Ncmsa','Gelehrtentitel'),
    ('לְרַבִּי','ל/רבי','HR/Ncmsa AR/Ncmsa','Gelehrtentitel'),
    ('לְרַב','ל/רב','HR/Ncmsa AR/Ncmsa','Gelehrtentitel'),
    ('וְרַב','ו/רב','HC/Ncmsa AC/Ncmsa','Gelehrtentitel'),
]}


def formula(word, context, head, ref):
    source, _, _, grammar, gloss, _, _, why = context
    spec = FORMS.get(word)
    if not spec or clean(source) != word:
        return ()
    lemma, codes, anchor = spec
    if head != lemma.split('/')[-1] or anchor not in grammar:
        return ()
    if word == clean('דְּאָמַר') and 'Peʿal' in grammar and 'oder' not in grammar:
        return ()
    subject = '1cs' if word == clean('אָמֵינָא') else ''
    role = grammar.split(' · ')[-1]
    if role in ('Hebräisch oder Aramäisch','Suffixkonjugation oder aktives Partizip','Adjektiv oder Partizip'):
        role = 'Redeformel' if 'Redeformel' in grammar else 'Prädikat'
    if 'Gelehrtentitel' in grammar:
        role = 'Gelehrtentitel'
    return tuple((lemma,code,ref,gloss,role,why,subject) for code in codes)
