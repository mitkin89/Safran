import unittest

from build_lexicon import normalize, scan_book, suggestions, scope_for


class Lexicon(unittest.TestCase):
    def test_comparison_needs_repetition_and_a_dictionary(self):
        word = normalize('אוֹמְרִים')
        index = {'אמר': [(1, 1180, normalize('אָמַר'))]}
        gaps = [('bavli', 'quote', word), ('bavli', 'language', word)]
        def hits(n, distinct=True, dictionaries=index):
            obs = {word: ['אמר', '1921', n, ('Berakhot','[2,0]'), distinct]}
            return suggestions(gaps, obs, dictionaries, set())
        self.assertFalse(hits(2))
        self.assertFalse(hits(8, False))
        self.assertFalse(hits(8, True, {}))
        self.assertEqual(list(hits(4)), [('general', word)])
        self.assertEqual(hits(4)['general', word][0], 'אמר')

    def test_unpointed_homographs_and_abbreviations_remain_open(self):
        gaps = [('tosefta', 'open', w) for w in ['שבת','שב״ת','שב׳','שב[ת]']]
        heads = [(0, 0, 'שַׁבָּת'), (1, 0, 'שָׁבַת')]
        self.assertFalse(suggestions(gaps, {}, {'שבת':heads}, set()))
        heads[1] = (1, 0, heads[0][2])
        self.assertEqual(list(suggestions(gaps, {}, {'שבת':heads}, set())), [('general', 'שבת')])
        self.assertFalse(suggestions(gaps, {}, {'שבת':heads}, {'שבת'}))

    def test_bavli_table_is_not_a_global_suffix_rule(self):
        for kind in ('open', 'language'):
            self.assertEqual(scope_for('bavli', kind, normalize('לֵיהּ')), 'bavli')
            self.assertNotEqual(scope_for('yerushalmi', kind, normalize('לֵיהּ')), 'bavli')
        self.assertEqual(scope_for('bavli', 'quote', normalize('לֵיהּ')), 'general')
        self.assertEqual(scope_for('bavli', 'open', 'ליה'), 'general')

    def test_vienna_supplied_and_damaged_words_stay_out(self):
        book = {'units': {'1:1': [0, -1, -2]}}
        self.assertEqual(list(scan_book(book, [['א ב ג']], 'tosefta')), [('1:1',0,'א','open',None)])
