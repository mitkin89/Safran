import unittest
from collections import Counter

from eruvin_lexica import YOMA, citations
from gemara_analysis import reading
from gemara_evidence import clean
from gemara_pesachim import Comparison, Model
from gemara_shabbat_context import analyze_segment


class YomaTests(unittest.TestCase):
    def test_readings_are_bound_to_positions_and_wording(self):
        model = Model('Yoma')
        self.assertEqual(Counter(ref.split(':')[0] for ref in model.passages),
                         {'2a': 183, '88a': 238})
        self.assertNotIn('2a:3.4', model.passages)
        self.assertEqual(model.passages['2a:3.27']['gloss'], 'und warum')
        self.assertEqual(model.passages['88a:9.17']['gloss'], 'schon am Vorabend')
        raw = ['תָּנֵי', 'תַּנָּא']
        rows = analyze_segment(model, '88a:10', raw, list(map(clean, raw)), set(),
                               [(None, 'open', ())] * 2)
        self.assertEqual(rows[0][0], 'yoma-terminal')
        self.assertEqual(rows[0][1][0][1], 'AVqrmsa')
        self.assertEqual(rows[1][1][0][1], 'ANcmsd')
        with self.assertRaisesRegex(ValueError, '88a:11.1'):
            analyze_segment(model, '88a:11', ['תנא'], ['תנא'], set(), [(None, 'open', ())])

    def test_forms_and_suffixes(self):
        model = Model('Yoma')
        self.assertEqual(model.local[clean('כִּיסַן')]['morph'], 'ANcmsc/Sp1cp')
        self.assertEqual(model.local[clean('כִּבְשָׂה')]['gloss'], 'Schaf')
        self.assertEqual(model.local[clean('לָסוּד')]['gloss'], 'zu verputzen')
        for row in [*model.local.values(), *model.passages.values()]:
            self.assertNotRegex(row['morph'], r'(?:R|To|T|D|N[cg][mfxb][sp]c)[123][mfc][sp]$')
            parts = row['morph'][1:].split('/')
            self.assertEqual(len(row['lemma'].split('/')), sum(not p.startswith('S') for p in parts), row)

    def test_no_missing_gloss(self):
        blank = reading('תני', 'AVqp1cp', 'Test', '', 'Redeverb')
        with self.assertRaisesRegex(ValueError, 'Incomplete Yoma'):
            Comparison('Yoma').check('2a', 3, 2, clean('תְּנַן'), None, 'yoma-match',
                                     (blank,), ('open', ()))

    def test_lexica(self):
        text = 'Yoma 2ᵃ. Jom. 35ᵇ. bJoma 88a. Y. Yoma 8a. Tosef. Jom. 10b. Pes. 3a.'
        self.assertEqual([page for page, _ in citations(text, YOMA)], ['2a', '35b', '88a'])
