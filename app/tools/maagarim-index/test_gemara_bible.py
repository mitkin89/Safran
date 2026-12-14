import unittest
from unittest.mock import patch

import gemara_bible as bible


class GemaraBible(unittest.TestCase):
    def test_vowels_are_evidence(self):
        key = bible._key
        self.assertEqual(key('בְּרֵאשִׁ֖ית'), key('״בְרֵאשִׁית״'))
        self.assertNotEqual(key('כָּתַב'), key('כְּתַב'))
        self.assertNotEqual(key('הַמֶּלֶךְ'), key('הַמֶלֶךְ'))
        self.assertNotEqual(key('לוּ'), key('לו'))
        self.assertFalse(key('כתב'))

    def test_no_unknown_or_aramaic_readings(self):
        self.assertIsNone(bible._lemma('b/123', 'HR/Ncmsa', {}))
        self.assertIsNone(bible._lemma('b', 'AR', {}))

    def test_four_word_anchor_and_repeated_sequences(self):
        words = 'בְּרֵאשִׁית בָּרָא אֱלֹהִים אֵת'.split()
        keys = tuple(map(bible._key, words))
        index = {keys: (0, 0)}
        verses = [('Genesis 1:1', [(w, ('שם', 'HNcmsa')) for w in keys])]
        with patch.object(bible, '_index', return_value=(index, verses, {})):
            self.assertEqual(list(bible.matches(words)), [0, 1, 2, 3])
            self.assertFalse(bible.matches(words[:3]))
            self.assertFalse(bible.matches(['בראשית', *words[1:]]))
            index[keys] = None
            self.assertFalse(bible.matches(words))
