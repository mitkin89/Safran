import unittest

from eruvin_lexica import KETUBOT, citations
from gemara_analysis import reading
from gemara_evidence import APP, clean, js_value, table
from gemara_pesachim import Model


class KetubotTests(unittest.TestCase):
    def test_domain_terms_are_proposals_and_respect_verse_evidence(self):
        model = Model('Ketubot')
        for word, lemma, gloss in (
            ('כְּתוּבָּה', 'כתובה', 'Ketubba (Eheurkunde oder Eheforderung)'),
            ('הַבַּעַל', 'ה/בעל', 'der Ehemann'),
            ('עֵדִים', 'עד', 'Zeugen'),
        ):
            with self.subTest(word=word):
                proposal = model.choose(clean(word), [], [], 'H', 'open', ())
                self.assertEqual((proposal[0], proposal[1], proposal[4]), ('extra', lemma, gloss))
        original = reading('ה/בעל', 'HTd/Ncmsa', 'Test', 'Vers')
        self.assertEqual(model.choose(clean('הַבַּעַל'), [], [], 'H', 'verse', (original,))[4], 'Vers')

    def test_local_forms_contribute_to_cards(self):
        cards = js_value(APP / 'gemara' / 'ketubot.js', '{"title":')
        used = {w for w, status, opts, _ in cards['readings'][1:]
                if status == 'ketubot-extra' or 'Ketubot-Liste' in opts[0][5]}
        self.assertEqual(set(Model('Ketubot').local), used)
        for r in table('ketubot-passages'):
            self.assertEqual(len(r['lemma'].split('/')),
                             sum(not part.startswith('S') for part in r['morph'][1:].split('/')), r)

    def test_bavli_dictionary_references_exclude_parallel_sources(self):
        text = 'Keth. 104ᵇ. Ket. 10ᵃ. Kethub. 8b. bKetubot 112b. Y. Keth. 8a. Tosef. Ket. 9b.'
        self.assertEqual([page for page, _ in citations(text, KETUBOT)], ['104b', '10a', '8b', '112b'])
