import json
import unittest

from build_supplements import excluded, scroll_matches, scroll_words, section, signature


class Supplements(unittest.TestCase):
    def test_scroll_words(self):
        text = '<b>קטע א</b><span class="wq">ה</span><span class="wq">מלחמה</span> [בני אור] ובני־חושך'
        self.assertEqual(scroll_words(text), ['המלחמה', '[בני', 'אור]', 'ובני', 'חושך'])
        self.assertEqual(excluded(text), {1, 2})
        self.assertEqual(excluded('בני אור] ובני [חושך'), {0, 1, 3})

    def test_manuscripts(self):
        for sig, expected in [('28', '1QS'), ('28a', '1QSa'), ('28b', '1QSb'), ('33', '1QM')]:
            self.assertEqual(signature('Qumran, 1Q, ' + sig), expected)
        self.assertEqual(signature('Qumran, 4Q, 491'), '4Q491')
        self.assertIsNone(signature('unidentified'))

    def test_unique_phrase_in_adjacent_lines(self):
        words = ['א', 'ב', 'ג', 'ד']
        rows = [(None, None, None, [(w,)]) for w in words]

        def local(second):
            return [(json.dumps([0, 0] if i < 2 else second), i, None, w) for i, w in enumerate(words)]

        self.assertEqual(scroll_matches(local([0, 1]), rows), [(i, i) for i in range(4)])
        self.assertEqual(scroll_matches(local([0, 1]), rows * 2), [])
        self.assertEqual(scroll_matches(local([0, 1]) * 2, rows), [])
        self.assertEqual(scroll_matches(local([0, 2]), rows), [])
        self.assertEqual(scroll_matches(local([1, 0]), rows), [])

    def test_haggadah_sections(self):
        for i, work in [(16, 572002), (17, 572003)]:
            self.assertEqual(section('Pesach Haggadah', ['Magid', 'The Ten Plagues', i]), work)
        self.assertIsNone(section('Pesach Haggadah', ['Korech', 0]))
