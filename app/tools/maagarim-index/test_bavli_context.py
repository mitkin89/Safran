import unittest

from bavli_context import analyse, forms
from build_bavli_context import segment, shared


def parse(raw, gemara=True):
    words = shared.words(raw)
    unit = [len(words), shared.fingerprint(map(shared.key, words)), []]
    return segment(raw, unit, [], gemara)


class Context(unittest.TestCase):
    def test_same_preposition_different_roles(self):
        said = parse('אֲמַר לֵיהּ:')[5]
        owns = parse('אִית לֵיהּ')[5]
        self.assertEqual(said[1][0], owns[1][0])
        self.assertIn('Adressat', said[1][1])
        self.assertIn('Besitzer', owns[1][1])
        self.assertEqual(parse('הֲוָה לֵיהּ')[5], {})

    def test_different_functions_of_heikha(self):
        self.assertIn('Frageadverb', parse('הֵיכָא קָאֵי')[5][0][1])
        self.assertIn('Konjunktion', parse('הֵיכָא דְּלָא')[5][0][1])
        self.assertFalse(parse('היכא קאי')[5])

    def test_constructions_and_boundaries(self):
        self.assertIn('Afʿel', parse('מַאי קָא מַשְׁמַע לַן?')[5][2][1])
        self.assertIn('Schriftbeleg', parse('דִּכְתִיב: ״בְּרֵאשִׁית״')[5][0][1])
        self.assertFalse(parse('מַאי? טַעְמָא')[5])
        self.assertFalse(parse('מַאי, טַעְמָא')[5])
        self.assertFalse(parse('״מַאי טַעְמָא״')[5])
        self.assertFalse(parse('מַאי ״טַעְמָא״')[5])
        self.assertEqual(set(parse('״אֲמַר לֵיהּ״ אֲמַר לֵיהּ')[5]), {2, 3})

    def test_primary_analyses_are_evidence_only(self):
        self.assertEqual(set(analyse(forms('אֲמַר לֵיהּ'), {1})), {1})
        self.assertEqual(set(analyse(forms('אָמַר רַב יְהוּדָה'), {0})), {0})
        self.assertFalse(parse('רַבִּי לֹא הִתִּיר')[5])
        self.assertFalse(parse('רַבִּי לָא')[5])

    def test_mishnah_and_chapter_boundaries(self):
        self.assertFalse(parse('אֲמַר לֵיהּ', False)[5])
        self.assertFalse(parse('מַתְנִי׳ אֲמַר לֵיהּ')[0])
        self.assertFalse(parse('הֲדַרַן אֲמַר לֵיהּ')[0])
        self.assertEqual(set(parse('<big>גְּמָ׳</big> אֲמַר לֵיהּ', False)[5]), {1, 2})
