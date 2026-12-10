import unittest

from build_maagarim import gap_rule, passage_matches, same_spelling_or_variant, spelling_matches


class SpellingAlignment(unittest.TestCase):
    def matches(self, local, source, exact=None):
        rows = [('unit', i, 1, word) for i, word in enumerate(local)]
        return spelling_matches(rows, [('paragraph',)] * len(source), source, exact or {})

    def passage(self, words, source, known=None, paragraphs=None, empty_label=''):
        local = [('unit', i, 1, w) for i, w in enumerate(words)]
        paragraphs = paragraphs or ['paragraph'] * len(source)
        rows = [(p, i, i, [(w, 'lemma' if w else empty_label, '1' if w else '0')])
                for i, (p, w) in enumerate(zip(paragraphs, source))]
        return passage_matches(local, rows, source, known or {})

    def test_publication_reference_preserves_original_word_positions(self):
        words = ['א', 'ב', 'ג', 'ד']
        source = ['א', 'ב', '', 'ג', 'ד']
        anchors = {0: 0, 3: 4}
        self.assertEqual(self.passage(words, source, anchors, empty_label=' מראה המקום בפרסום '),
                         {1: 1, 2: 3})
        self.assertFalse(self.passage(words, source, anchors, empty_label='unknown'))

    def test_new_passage_requires_independent_evidence(self):
        words = ['א', 'ב', 'ג', 'ד', 'ה', 'ו']
        self.assertEqual(self.passage(words, words), dict(enumerate(range(6))))
        self.assertFalse(self.passage(words[:5], words[:5]))
        self.assertFalse(self.passage(words, words, paragraphs=['p'] * 3 + ['q'] * 3))
        self.assertFalse(self.passage(words, words * 2))

    def test_repeated_word_between_anchors_remains_open(self):
        self.assertFalse(self.passage(['א', 'ב', 'ג'], ['א', 'ב', 'ב', 'ג'], {0: 0, 2: 3}))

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
