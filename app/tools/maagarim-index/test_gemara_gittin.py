import unittest

from eruvin_lexica import GITTIN, citations
from gemara_analysis import reading
from gemara_evidence import APP, clean, js_value, table
from gemara_pesachim import Model


class GittinTests(unittest.TestCase):
    def test_domain_proposals_remain_distinct_from_individual_and_verse_readings(self):
        model = Model('Gittin')
        for word, lemma, gloss in (
            ('גֵּט', 'גט', 'Scheidebrief'),
            ('טוֹפֶס', 'טופס', 'Formulartext'),
            ('תּוֹרֶף', 'תורף', 'individueller Urkundentext'),
            ('שְׁלִיחָא', 'שליח', 'der Beauftragte'),
        ):
            with self.subTest(word=word):
                proposal = model.choose(clean(word), [], [], 'H', 'open', ())
                self.assertEqual((proposal[0], proposal[1], proposal[4]), ('extra', lemma, gloss))
        self.assertEqual(model.passages['90b:5.8']['morph'], 'HVqp2ms/Sp3fs')
        self.assertEqual(model.passages['30a:3.7']['subject'], '1cs')
        original = reading('גט', 'HNcmsa', 'Test', 'Vers')
        self.assertEqual(model.choose(clean('גֵּט'), [], [], 'H', 'verse', (original,))[4], 'Vers')

    def test_local_forms_contribute_to_cards(self):
        cards = js_value(APP / 'gemara' / 'gittin.js', '{"title":')
        used = {w for w, status, opts, _ in cards['readings'][1:]
                if status == 'gittin-extra' or 'Gittin-Liste' in opts[0][5]}
        self.assertEqual(set(Model('Gittin').local), used)
        for r in table('gittin-passages'):
            self.assertEqual(len(r['lemma'].split('/')),
                             sum(not part.startswith('S') for part in r['morph'][1:].split('/')), r)

    def test_bavli_dictionary_references_exclude_parallel_sources(self):
        text = 'Git. 90ᵇ. Gitt. 2ᵃ. bGitt 7a. Gittin 25b. bGittin 16a. Y. Git. 8a. Tosef. Gitt. 9b. Gitter 2a.'
        self.assertEqual([page for page, _ in citations(text, GITTIN)], ['90b', '2a', '7a', '25b', '16a'])
