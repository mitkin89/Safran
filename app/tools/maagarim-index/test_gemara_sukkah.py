import unittest
from collections import Counter

from eruvin_lexica import SUKKAH, citations
from gemara_analysis import reading
from gemara_evidence import clean, table
from gemara_pesachim import Comparison, Model
from gemara_shabbat_context import analyze_segment, outside_quotes


class SukkahTests(unittest.TestCase):
    def test_exact_quotation_boundaries(self):
        rows = {}
        for r in table('sukkah-quotes'):
            daf, segment = r['ref'].split(':')
            page = 2 * (int(daf[:-1]) - 1) + (daf[-1] == 'b')
            raw = rows.setdefault(f'[{page},{int(segment)-1}]', ([], set(), {}))[0]
            start = int(r['start']) - 1
            self.assertGreaterEqual(start, len(raw))
            raw.extend(['x'] * (start - len(raw)))
            raw.extend(r['words'].split())
        rows['[2,2]'][0][:3] = ['', 'תְּנַן', 'הָתָם']
        filtered = outside_quotes(rows, 'Sukkah', set())
        self.assertEqual(filtered['[2,2]'][0], ['', 'תְּנַן', 'הָתָם'] + [''] * 11)
        self.assertEqual(sum(r[0].count('') for r in filtered.values()), 907 + 1)
        rows['[2,2]'][0][3] = 'אחר'
        with self.assertRaisesRegex(ValueError, '2a:3.4'):
            outside_quotes(rows, 'Sukkah', set())

    def test_position_bound_readings(self):
        model = Model('Sukkah')
        pages = Counter(ref.split(':')[0] for ref in model.passages)
        self.assertEqual((len(pages), pages['2a'], pages['56b']), (56, 225, 256))
        self.assertEqual(len(model.passages), 724)
        self.assertNotIn('2a:3.4', model.passages)
        self.assertNotIn('56b:4.3', model.passages)
        for row in [*model.local.values(), *model.passages.values()]:
            parts = row['morph'][1:].split('/')
            self.assertEqual(len(row['lemma'].split('/')), sum(not p.startswith('S') for p in parts), row)
            self.assertTrue(row['gloss'].strip())
        for ref, word, expected in [('51b:5.6', 'שֵׁישָׁא', 'Marmor'), ('53a:5.11', 'שִׁישָׁא', 'Schischa')]:
            self.assertEqual((model.passages[ref]['word'], model.passages[ref]['gloss']), (word, expected))
        raw = ['תְּנַן']
        with self.assertRaisesRegex(ValueError, '2a:4.1'):
            analyze_segment(model, '2a:4', raw, list(map(clean, raw)), set(), [(None, 'open', ())])

    def test_no_missing_gloss(self):
        blank = reading('סוכה', 'HNcfsa', 'Test', '', 'Subjekt')
        with self.assertRaisesRegex(ValueError, 'Incomplete Sukkah'):
            Comparison('Sukkah').check('2a', 5, 1, clean('סוּכָּה'), None, 'sukkah-form',
                                       (blank,), ('open', ()))

    def test_lexica(self):
        text = 'Sukkah 2ᵃ. Succ. 35ᵇ. bSuk. 43a. Suc. 4b. Y. Sukkah 8a. Tosef. Succ. 10b. Pes. 3a.'
        self.assertEqual([page for page, _ in citations(text, SUKKAH)], ['2a', '35b', '43a', '4b'])
