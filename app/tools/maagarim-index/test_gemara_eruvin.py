import sqlite3
import unittest

from build_lexicon import GRAMMAR
from gemara_analysis import reading
from gemara_eruvin import Comparison
from gemara_evidence import clean, table
from gemara_opening import ERUVIN_PAGES
from gemara_shabbat_context import outside_quotes


class EruvinTests(unittest.TestCase):
    def setUp(self):
        self.audit = Comparison()

    def compare(self, w, lemma, morph, subject=''):
        return self.audit.compare_form(clean(w), lemma, morph, subject)

    def test_feature_table_and_suffix(self):
        self.assertEqual(self.audit.grammar.keys(), GRAMMAR.keys())
        status, refs, pages = self.compare('לֵיהּ', 'ל', 'AR/Sp3ms')
        self.assertEqual(status, 'Form vergleichbar')
        self.assertIn('Sokoloff 611', refs)
        self.assertIn('Siegal 92–93', refs)
        self.assertEqual(self.compare('לֵיהּ', 'ל', 'AR/Sp3fs')[1:], ('', ''))
        self.assertEqual(self.compare('לֵיהּ', 'ל', 'HR/Sp3ms')[0], 'Andere Sprachzuordnung')
        self.assertFalse(self.compare('לֵיהּ', 'על', 'AR/Sp3ms')[1])

    def test_conjugation_prefix_and_subject(self):
        self.assertIn('Siegal', self.compare('קָאָמַר', 'קא/אמר', 'AT/Vqrmsa')[1])
        self.assertFalse(self.compare('קָאָמַר', 'אמר', 'AVqrmsa')[1])
        self.assertFalse(self.compare('קָאָמַר', 'קא/אמר', 'AT/Vqp3ms')[1])
        for sub in ('', '2mp'):
            self.assertFalse(self.compare('קָאָמְרִינַן', 'קא/אמר', 'AT/Vqrmpa', sub)[1])
        self.assertIn('Siegal', self.compare('קָאָמְרִינַן', 'קא/אמר', 'AT/Vqrmpa', '1cp')[1])
        # A second registered form in frequent.tsv allows the feminine here.
        self.assertIn('Siegal 159, 320', self.compare('הֲוָה', 'הוי', 'AVqp3fs')[1])
        self.assertEqual(self.compare('הֲוָה', 'הוי', 'AVqp2ms')[0], 'Abweichende Merkmale')

    def test_source_on_first_reading_only_and_no_berakhot_quotes(self):
        chosen = reading('מאי', 'APi', 'Test')
        other = reading('מה', 'HPi', 'Alternative')
        status, options, pages = self.audit.check('6a', 1, 1, clean('מַאי'), None,
            'eruvin-match', (chosen,), ('multiple', (chosen, other)))
        self.assertEqual(status, 'eruvin-match')
        self.assertIn('Sokoloff', options[0][5])
        self.assertEqual(options[1], other)
        self.assertEqual(pages, '')
        with sqlite3.connect(':memory:') as db:
            self.audit.save(db)
            row = db.execute('SELECT maagarim,vorher,formvergleich FROM eruvin_abgleich').fetchone()
            self.assertEqual(row[0], '')
            self.assertIn('Alternative', row[1])
            self.assertEqual(row[2], 'Form vergleichbar')

    def test_quote_boundaries_are_position_bound(self):
        rows = {}
        for r in table('eruvin-quotes'):
            page, segment = r['ref'].split(':')
            address = f"[{(int(page[:-1])-1)*2 + (page[-1]=='b')},{int(segment)-1}]"
            raw = rows.setdefault(address, ([], set(), {}))[0]
            raw.extend(['x'] * (int(r['start']) - 1 - len(raw)))
            raw.extend(r['words'].split())
        filtered = outside_quotes(rows, 'Eruvin', ERUVIN_PAGES)
        self.assertEqual(sum(r[0].count('') for r in filtered.values()), 1700)
        self.assertEqual(filtered['[208,7]'][0][35], '')
        self.assertTrue(all(filtered['[208,7]'][0][3:35]))
        rows['[208,7]'][0][35] = 'x'
        with self.assertRaisesRegex(ValueError, '105a:8.36'):
            outside_quotes(rows, 'Eruvin', ERUVIN_PAGES)
