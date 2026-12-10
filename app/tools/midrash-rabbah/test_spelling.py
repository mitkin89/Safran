import unittest

from build_maagarim import gap_rule, same_spelling_or_variant, spelling_matches


class SpellingAlignment(unittest.TestCase):
    def matches(self, local, source, exact=None):
        rows = [('unit', i, 1, word) for i, word in enumerate(local)]
        return spelling_matches(rows, [('paragraph',)] * len(source), source, exact or {})

    def test_only_one_internal_letter(self):
        for other in ['ופדגוג', 'פדגוגי', 'פידגיוג', 'פתגוג']:
            self.assertFalse(same_spelling_or_variant('פדגוג', other))

    def test_gap_requires_lexical_support(self):
        for pointed, surface, label in [
            ('שֶׁמָּא', 'שמה', 'שָׁם'),
            ('בּוֹ', 'בה', 'בוא'),
            ('וָרָד', 'רד', 'ירד'),
            ('יָמִין', 'ימים', 'יָמִין'),
        ]:
            with self.subTest(pointed=pointed):
                self.assertIsNone(gap_rule(pointed, surface, [(surface, label, '1')]))

    def test_single_variant_between_exact_neighbors(self):
        self.assertEqual(self.matches(['אמון', 'פדגוג', 'הוא'], ['אמון', 'פידגוג', 'הוא'],
                                      {0: 0, 2: 2}), {1: 1})

    def test_duplicate_phrase_has_no_unique_position(self):
        phrase = ['אמון', 'פדגוג', 'אמון', 'מכסה', 'הוא']
        parallel = ['אמון', 'פידגוג', 'אמון', 'מכוסה', 'הוא']
        self.assertFalse(self.matches(phrase, parallel * 2))
        self.assertFalse(self.matches(phrase * 2, parallel))


if __name__ == '__main__':
    unittest.main()
