import unittest

from eruvin_lexica import KIDDUSHIN, citations
from gemara_analysis import reading
from gemara_evidence import APP, clean, js_value, table
from gemara_pesachim import Model


class KiddushinTests(unittest.TestCase):
    def test_domain_proposals_remain_distinct_from_individual_and_verse_readings(self):
        model = Model('Kiddushin')
        for word, lemma, gloss in (
            ('קִידּוּשִׁין', 'קידושין', 'Verlobung'),
            ('הִתְקַדְּשִׁי', 'קדש', 'verlobe dich'),
            ('בְּבִיאָה', 'ב/ביאה', 'durch Geschlechtsverkehr'),
            ('בִּשְׁטָר', 'ב/שטר', 'durch eine Urkunde'),
        ):
            with self.subTest(word=word):
                proposal = model.choose(clean(word), [], [], 'H', 'open', ())
                self.assertEqual((proposal[0], proposal[1], proposal[4]), ('extra', lemma, gloss))
        self.assertEqual(model.passages['14a:13.8']['gloss'], 'weihte')
        self.assertEqual(model.passages['9a:1.17']['subject'], '2fs')
        original = reading('קדש', 'HVpp3ms', 'Test', 'Vers')
        self.assertEqual(model.choose(clean('קִידֵּשׁ'), [], [], 'H', 'verse', (original,))[4], 'Vers')

    def test_local_forms_contribute_to_cards(self):
        cards = js_value(APP / 'gemara' / 'kiddushin.js', '{"title":')
        used = {w for w, status, opts, _ in cards['readings'][1:]
                if status == 'kiddushin-extra' or 'Kidduschin-Liste' in opts[0][5]}
        self.assertEqual(set(Model('Kiddushin').local), used)
        for r in table('kiddushin-passages'):
            self.assertEqual(len(r['lemma'].split('/')),
                             sum(not part.startswith('S') for part in r['morph'][1:].split('/')), r)

    def test_bavli_dictionary_references_exclude_parallel_sources(self):
        text = 'Kidd. 82ᵇ. bKid 2ᵃ. bKidd 7a. Kiddushin 25b. Kidduschin 16a. Y. Kidd. 8a. Tosef. Kidd. 9b. Kiddusch 2a.'
        self.assertEqual([page for page, _ in citations(text, KIDDUSHIN)], ['82b', '2a', '7a', '25b', '16a'])
