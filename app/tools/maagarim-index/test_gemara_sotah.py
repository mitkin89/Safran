import unittest

from eruvin_lexica import SOTAH, citations
from gemara_analysis import reading
from gemara_evidence import APP, clean, js_value, table
from gemara_pesachim import Model


class SotahTests(unittest.TestCase):
    def test_domain_proposals_remain_distinct_from_individual_and_verse_readings(self):
        model = Model('Sotah')
        for word, lemma, gloss in (
            ('עֵד', 'עד', 'Zeuge'),
            ('מִנְחָתָהּ', 'מנחה', 'ihr Speiseopfer'),
            ('שָׁתְיָא', 'שתי', 'sie trinkt'),
        ):
            with self.subTest(word=word):
                proposal = model.choose(clean(word), [], [], 'H', 'open', ())
                self.assertEqual((proposal[0], proposal[1], proposal[4]), ('extra', lemma, gloss))
        self.assertEqual(model.passages['18a:10.15']['morph'], 'HVNp2fs')
        self.assertEqual(model.passages['18a:10.12']['subject'], '1cs')
        original = reading('עד', 'HNcmsa', 'Test', 'Vers')
        self.assertEqual(model.choose(clean('עֵד'), [], [], 'H', 'verse', (original,))[4], 'Vers')

    def test_local_forms_contribute_to_cards(self):
        cards = js_value(APP / 'gemara' / 'sotah.js', '{"title":')
        used = {w for w, status, opts, _ in cards['readings'][1:]
                if status == 'sotah-extra' or 'Sota-Liste' in opts[0][5]}
        self.assertEqual(set(Model('Sotah').local), used)
        for r in table('sotah-passages'):
            self.assertEqual(len(r['lemma'].split('/')),
                             sum(not part.startswith('S') for part in r['morph'][1:].split('/')), r)

    def test_bavli_dictionary_references_exclude_parallel_sources(self):
        text = 'Sot. 49ᵇ. Sota 10ᵃ. bSot 7a. Sotah 25b. Y. Sot. 8a. Tosef. Sot. 9b. Soter 2a.'
        self.assertEqual([page for page, _ in citations(text, SOTAH)], ['49b', '10a', '7a', '25b'])
