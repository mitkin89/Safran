import unittest

from eruvin_lexica import NEDARIM, citations
from gemara_analysis import reading
from gemara_evidence import APP, clean, js_value, table
from gemara_pesachim import Model


class NedarimTests(unittest.TestCase):
    def test_domain_proposals_remain_distinct_from_individual_and_verse_readings(self):
        model = Model('Nedarim')
        for word, lemma, gloss in (
            ('שְׁאֵלָה', 'שאלה', 'Bitte um Entbindung'),
            ('מֵפֵר', 'פרר', 'hebt auf'),
            ('נִשְׁאַל', 'שאל', 'ließ sich entbinden'),
        ):
            with self.subTest(word=word):
                proposal = model.choose(clean(word), [], [], 'H', 'open', ())
                self.assertEqual((proposal[0], proposal[1], proposal[4]), ('extra', lemma, gloss))
        self.assertEqual(model.passages['81a:4.22']['gloss'], 'wurde gestellt')
        original = reading('שאל', 'HVNp3ms', 'Test', 'Vers')
        self.assertEqual(model.choose(clean('נִשְׁאַל'), [], [], 'H', 'verse', (original,))[4], 'Vers')

    def test_local_forms_contribute_to_cards(self):
        cards = js_value(APP / 'gemara' / 'nedarim.js', '{"title":')
        used = {w for w, status, opts, _ in cards['readings'][1:]
                if status == 'nedarim-extra' or 'Nedarim-Liste' in opts[0][5]}
        self.assertEqual(set(Model('Nedarim').local), used)
        for r in table('nedarim-passages'):
            self.assertEqual(len(r['lemma'].split('/')),
                             sum(not part.startswith('S') for part in r['morph'][1:].split('/')), r)

    def test_bavli_dictionary_references_exclude_parallel_sources(self):
        text = 'Ned. 91ᵇ. Nedar. 10ᵃ. bNed 7a. Nedarim 25b. Y. Ned. 8a. Tosef. Ned. 9b.'
        self.assertEqual([page for page, _ in citations(text, NEDARIM)], ['91b', '10a', '7a', '25b'])
