import unittest

from build_maagarim import (add_cross_work_examples, expanded_form, form_evidence, gap_rule, independent_phrases, nearby_matches,
                            passage_matches, same_spelling_or_variant, spelling_matches)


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

    def test_distinctive_reordered_phrase_never_uses_an_occupied_word(self):
        a = list('אבגדהוזחטכ')
        b = a[5:] + a[:5]
        local = [('a' if n < 5 else 'b', n, 1, w) for n, w in enumerate(a)]
        source = [('q' if n < 5 else 'p', n, n, [(w, 'entry', '1')]) for n, w in enumerate(b)]
        aligned = {i: i + 5 for i in range(5)}
        hits = list(independent_phrases(local, source, b, aligned))
        self.assertEqual([(i, j) for i, j, _ in hits], list(zip(range(5, 10), range(5))))
        self.assertFalse(list(independent_phrases(local, source, b, aligned | {5: 1})))

    def test_abbreviation_requires_full_academy_analysis(self):
        self.assertEqual(expanded_form("אמ'", [("אמ'", 'אמר [קל, עבר]', '1921')]), 'אמר')
        for analyses in [[("אמ'", 'ציטוט', '0')], [("אמ'", 'אמר [קל, בינוני]', '1921')],
                         [("אמ'", 'אמר [קל, עבר]', '1921'), ("אמ'", 'אחר', '2')]]:
            self.assertEqual(expanded_form("אמ'", analyses), "אמ'")

    def test_bounded_gap_does_not_skip_other_source_anchors(self):
        local = [('a', i, 1, w) for i, w in enumerate('אבגד')]
        source = [('p', i, i, [(w, 'entry', '1')]) for i, w in enumerate('אבג')]
        self.assertEqual(list(nearby_matches(local, source, list('אבג'), {0: 0, 2: 2})), [(1, 1, 'bounded')])
        self.assertFalse(list(nearby_matches(local, source, list('אבג'), {0: 0, 2: 2, 3: 1})))

    def test_other_occurrences_require_pointing_and_agreement_across_sections(self):
        form = 'דָבָר'
        target = [(str(i), 0, 1, 'דבר', form) for i in range(4)]
        target.append(('4', 0, 1, 'דבר', 'דבר'))
        book = {'units': {'0': [1, 0, [[0, 0, 0, 1, 10]]], '1': [1, 0, [[0, 0, 1, 1, 11]]]},
                'readings': [('דבר', (('דָּבָר', '1'),)), ('דבר', (('דבר [פיעל]', '2'),))]}
        form_evidence(book, target)
        self.assertEqual(book['formExamples'], {form: [0, 0, 1, 10, 2]})
        book['units']['1'][2][0][2] = 0
        form_evidence(book, target)
        self.assertFalse(book['formExamples'])
        book['units']['1'][2][0][2] = 1
        book['units']['2'] = [1, 0, [[0, 1, 2, 1, 12]]]
        form_evidence(book, target)
        self.assertFalse(book['formExamples'])

    def test_cross_work_candidate_requires_global_agreement(self):
        target = {'title': 'A', 'readings': [], 'passages': []}
        reading = ('דבר', (('דָּבָר', '1'),))
        source = {'title': 'B', 'readings': [reading], 'passages': [(123, 'paragraph')]}
        form = 'דָבָר'
        books = {'A': target, 'B': source}
        evidence = {'A': ({}, {}, {form}),
                    'B': ({form: {reading[1]}}, {form: [0, 0, 2, 45, 3]}, set())}
        add_cross_work_examples(books, evidence)
        self.assertEqual(target['crossWorkExamples'][form], [0, 0, 2, 45, 3, 'B'])
        evidence['A'][0][form] = {(('דבר [פיעל]', '2'),)}
        add_cross_work_examples(books, evidence)
        self.assertFalse(target['crossWorkExamples'])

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
