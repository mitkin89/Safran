import json
import sqlite3
import unittest
from contextlib import closing

from eruvin_lexica import PESACHIM, citations
from gemara_analysis import reading
from gemara_evidence import clean, table
from gemara_pesachim import Comparison, Model, proposal_role, training_segments
from gemara_shabbat_context import analyze_segment, outside_quotes


class PesachimTests(unittest.TestCase):
    def test_training_keeps_eruvin_gaps(self):
        training = training_segments()
        self.assertEqual(sum(bool(w) for row in training.values() for w, _ in row), 2079)
        self.assertEqual(training['2a:3'][3:13], [('', None)] * 10)
        self.assertEqual(training['2a:3'][20][1][3], 'Zugangsgasse')

    def test_quote_boundaries_and_original_indices(self):
        rows = {}
        for r in table('pesachim-quotes'):
            page, segment = r['ref'].split(':')
            address = f"[{(int(page[:-1])-1)*2 + (page[-1]=='b')},{int(segment)-1}]"
            raw = rows.setdefault(address, ([], set(), {}))[0]
            raw.extend(['x'] * (int(r['start']) - 1 - len(raw)))
            raw.extend(r['words'].split())
        rows['[22,4]'][0].append('וְתַנְיָא')
        filtered = outside_quotes(rows, 'Pesachim', set())
        self.assertEqual(sum(r[0].count('') for r in filtered.values()), 1562)
        self.assertEqual(filtered['[22,4]'][0], ['x'] + [''] * 19 + ['וְתַנְיָא'])
        rows['[22,4]'][0][1] = 'היו'
        with self.assertRaisesRegex(ValueError, '12a:5.2'):
            outside_quotes(rows, 'Pesachim', set())

    def test_forms_respect_verses_and_individual_readings(self):
        model = Model()
        self.assertEqual(len(model.passages), 379)
        w = clean('יָבִיא')
        original = reading('בוא', 'HVhi3ms', 'Test', 'Vers')
        self.assertEqual(model.choose(w, [], [], 'H', 'verse', (original,))[4], 'Vers')
        with self.assertRaisesRegex(ValueError, '121b:2.1'):
            analyze_segment(model, '121b:2', ['כהן'], ['כהן'], set(), [(None, 'open', ())])
        self.assertEqual(model.finalize('form', clean('אוֹר'), 'אור', 'HNcbsa', 's', 'Licht', '')[1], 'Licht')
        self.assertEqual(proposal_role('קא/אכל', 'AT/Vqrmsa', 'v'), 'p')
        self.assertEqual(proposal_role('ד/אמר', 'ATr/Vqp3ms', 'v'), 'v')

    def test_original_evidence_survives_comparison(self):
        audit = Comparison()
        word = clean('מַאי')
        chosen = reading('מאי', 'APi', 'Test', 'was', 'Frageausdruck')
        other = reading('מה', 'HPi', 'Alternative')
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            audit.check('2a', 2, 2, word, None, 'open', (), ('open', ()))
        _, options, _ = audit.check('2a', 2, 2, word, None, 'pesachim-terminal',
                                    (chosen,), ('multiple', (chosen, other)))
        self.assertEqual(options[1], other)
        self.assertIn('Sokoloff', options[0][5])
        with closing(sqlite3.connect(':memory:')) as db:
            audit.save(db)
            row = db.execute('SELECT vorher FROM pesachim_abgleich WHERE blatt="2a" AND wort_nr=2').fetchone()
            self.assertEqual(json.loads(row[0]), [list(chosen), list(other)])

    def test_lexica_distinguish_pesachim_from_pesikta_and_parallels(self):
        text = 'Pes. 2ᵃ אור. bPesach 121b סוף. Pesikta 3a. Y. Pes. 8a. Tosef. Pes. 9b. Er. 4a.'
        self.assertEqual([page for page, _ in citations(text, PESACHIM)], ['2a', '121b'])
        self.assertEqual([page for page, _ in citations(text)], ['4a'])
