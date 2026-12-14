import unittest

from build_midrashim import references, source_group, target_group


class Midrashim(unittest.TestCase):
    def test_only_visible_citations_take_word_positions(self):
        text = 'בראשית <small>(בראשית א א)</small> ברא (בראשית א א) אלהים'
        self.assertEqual(references(text), {2, 3, 4})
        self.assertEqual(references('בראשית <sup>א</sup> ברא <i class="footnote">(בראשית א א)</i> אלהים'), set())

    def test_zuta_uses_only_three_identified_additions(self):
        heading = 'Additions to Seder Eliyahu Zuta'
        self.assertEqual(target_group(17000, ['', 14, 0]), 15)
        self.assertEqual(target_group(17000, [heading, 'Pirkei Derech Eretz', 0]), 16)
        self.assertIsNone(target_group(17000, [heading, 'Pirkei Derech Eretz', 3]))
        self.assertIsNone(target_group(17000, [heading, 'Mavo', 0]))

    def test_supplements_do_not_replace_the_main_text(self):
        self.assertEqual(target_group(637000, ['Supplement A', 0, 0]), source_group(637000, '018002001010 00'))
        self.assertNotEqual(target_group(637000, ['', 43, 0]), source_group(637000, '044002001010 00'))
        self.assertIsNone(target_group(637000, ['Supplement B', 0]))
        self.assertEqual(target_group(712000, ['Appendix to Chukat', 0, 0]), source_group(712000, '000039101010 04'))
        self.assertNotEqual(target_group(712000, ['Chukat', 0, 0]), source_group(712000, '000039101010 04'))
        self.assertEqual(target_group(773000, ["Ha'Azinu", 0, 0]), (53, False))


if __name__ == '__main__':
    unittest.main()
