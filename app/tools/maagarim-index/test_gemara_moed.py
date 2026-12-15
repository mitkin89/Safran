import sqlite3
import unittest
from contextlib import closing

import eruvin_lexica as lex
from gemara_evidence import APP, book_slug, js_value, table
from gemara_pesachim import Comparison, Model, TITLES, comparison_table


class MoedTests(unittest.TestCase):
    def test_multiword_titles_keep_separate_comparisons(self):
        with closing(sqlite3.connect(':memory:')) as db:
            for title in ('Rosh Hashanah', 'Moed Katan'):
                Comparison(title).save(db)
            names = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
            self.assertEqual(names, {'rosh_hashanah_abgleich', 'moed_katan_abgleich'})
        with self.assertRaises(ValueError):
            comparison_table('Moed-Katan')

    def test_local_forms_contribute_to_cards(self):
        for title in ('Beitzah', 'Rosh Hashanah', 'Taanit', 'Megillah', 'Moed Katan', 'Chagigah'):
            with self.subTest(title=title):
                slug = book_slug(title)
                model = Model(title)
                cards = js_value(APP / 'gemara' / (slug + '.js'), '{"title":')
                used = {w for w, status, opts, _ in cards['readings'][1:]
                        if status == slug + '-extra' or TITLES[title] + '-Liste' in opts[0][5]}
                self.assertEqual(set(model.local), used)
                for r in table(slug + '-passages'):
                    self.assertEqual(len(r['lemma'].split('/')),
                                     sum(not part.startswith('S') for part in r['morph'][1:].split('/')), r)

    def test_bavli_dictionary_references_exclude_parallel_sources(self):
        for pattern, short, long in (
            (lex.BEITZAH, 'Bets.', 'Beitzah'),
            (lex.ROSH_HASHANAH, 'R. hasch.', 'Rosh Hashanah'),
            (lex.TAANIT, 'Taan.', 'Taanit'),
            (lex.MEGILLAH, 'Meg.', 'Megillah'),
            (lex.MOED_KATAN, 'M. K.', 'Moed Katan'),
            (lex.CHAGIGAH, 'Ḥag.', 'Chagigah'),
        ):
            with self.subTest(title=long):
                text = f'{short} 9ᵃ. b{long} 22b. Y. {short} 8a. Tosef. {long} 9b.'
                self.assertEqual([page for page, _ in lex.citations(text, pattern)], ['9a', '22b'])
