import unittest

from eruvin_lexica import NAZIR, citations
from gemara_analysis import reading
from gemara_evidence import APP, clean, js_value, table
from gemara_pesachim import Model


class NazirTests(unittest.TestCase):
    def test_domain_proposals_remain_distinct_from_individual_and_verse_readings(self):
        model = Model('Nazir')
        for word, lemma, gloss in (
            ('נְזִירוּת', 'נזירות', 'Nasiräat'),
            ('תַּעַר', 'תער', 'Rasiermesser'),
            ('מִיטַּמֵּא', 'טמא', 'wird unrein'),
        ):
            with self.subTest(word=word):
                proposal = model.choose(clean(word), [], [], 'H', 'open', ())
                self.assertEqual((proposal[0], proposal[1], proposal[4]), ('extra', lemma, gloss))
        self.assertEqual(model.passages['39a:5.5']['gloss'], 'das geweihte Haar')
        original = reading('נזירות', 'HNcfsc', 'Test', 'Vers')
        self.assertEqual(model.choose(clean('נְזִירוּת'), [], [], 'H', 'verse', (original,))[4], 'Vers')

    def test_local_forms_contribute_to_cards(self):
        cards = js_value(APP / 'gemara' / 'nazir.js', '{"title":')
        used = {w for w, status, opts, _ in cards['readings'][1:]
                if status == 'nazir-extra' or 'Nazir-Liste' in opts[0][5]}
        self.assertEqual(set(Model('Nazir').local), used)
        for r in table('nazir-passages'):
            self.assertEqual(len(r['lemma'].split('/')),
                             sum(not part.startswith('S') for part in r['morph'][1:].split('/')), r)

    def test_bavli_dictionary_references_exclude_parallel_sources(self):
        text = 'Naz. 66ᵇ. Nas. 10ᵃ. bNaz 7a. Nazir 25b. Y. Naz. 8a. Tosef. Nas. 9b. Naso 2a.'
        self.assertEqual([page for page, _ in citations(text, NAZIR)], ['66b', '10a', '7a', '25b'])
