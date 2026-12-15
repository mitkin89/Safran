import unittest

from eruvin_lexica import YEVAMOT, citations
from gemara_analysis import reading
from gemara_evidence import APP, clean, js_value, table
from gemara_pesachim import Model
from gemara_shabbat_context import analyze_segment


class YevamotTests(unittest.TestCase):
    def test_domain_terms_are_proposals_and_respect_verse_evidence(self):
        model = Model('Yevamot')
        word = clean('אָח')
        proposal = model.choose(word, [], [], 'H', 'open', ())
        self.assertEqual((proposal[0], proposal[4]), ('extra', 'Bruder'))
        original = reading('אח', 'HNcmsa', 'Test', 'Vers')
        self.assertEqual(model.choose(word, [], [], 'H', 'verse', (original,))[4], 'Vers')
        self.assertNotEqual(model.choose(clean('אָחִי'), [], [], 'H', 'open', ()), proposal)

    def test_position_bound_readings_require_the_original_word(self):
        model = Model('Yevamot')
        self.assertEqual(model.choose(clean('צָרַת'), [], [], 'H', 'open', ())[4], 'Mitfrau von')
        self.assertEqual(model.passages['63b:15.3']['gloss'], 'um die Sorge')
        with self.assertRaisesRegex(ValueError, '2b:9.2'):
            analyze_segment(model, '2b:9', ['', 'מכדי'], ['', 'מכדי'], set(), [None, (None, 'open', ())])

    def test_local_forms_contribute_to_cards(self):
        cards = js_value(APP / 'gemara' / 'yevamot.js', '{"title":')
        used = {w for w, status, opts, _ in cards['readings'][1:]
                if status == 'yevamot-extra' or 'Jevamot-Liste' in opts[0][5]}
        self.assertEqual(set(Model('Yevamot').local), used)
        for r in table('yevamot-passages'):
            self.assertEqual(len(r['lemma'].split('/')),
                             sum(not part.startswith('S') for part in r['morph'][1:].split('/')), r)

    def test_bavli_dictionary_references_exclude_parallel_sources(self):
        text = 'Yeb. 2ᵇ. Jeb. 10ᵃ. bYevamot 122b. Y. Yeb. 8a. Tosef. Jeb. 9b.'
        self.assertEqual([page for page, _ in citations(text, YEVAMOT)], ['2b', '10a', '122b'])
