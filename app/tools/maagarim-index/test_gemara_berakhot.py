import unittest

from gemara_berakhot import Review, incomplete, specific
from gemara_analysis import reading
from gemara_evidence import clean


class Berakhot(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.review = Review()

    def test_positions_and_references(self):
        contexts = self.review.context
        self.assertEqual(len(contexts),60064)
        self.assertEqual(sum(a!=b for a,b in contexts.values()),842)
        self.assertNotIn('63b:19.22',contexts)
        self.assertIn('63b:19.21',contexts)
        self.assertNotIn('11a:1.2',contexts)
        self.assertEqual(self.review.references['64a:1.2'],clean('פְּעֻלְּתַי'))

    def test_segmentation_and_glosses(self):
        for key, row in self.review.forms.items():
            code = row['morph']
            self.assertTrue(row['lemma'] and row['gloss'],key)
            self.assertFalse(incomplete(code),key)
            self.assertEqual(len(row['lemma'].split('/')),
                             sum(not x.startswith('S') for x in code[1:].split('/')),key)

    def test_local_readings(self):
        self.assertEqual(specific('',clean('שמע'),(),(),'A'),None)
        self.assertEqual(specific('',clean('שְׁמַע'),('קְרִיאַת',),(),'H')[1],'HNp')
        self.assertEqual(specific('',clean('שְׁמַע'),(),('מִינַּהּ',),'A')[1],'AVqv2ms')
        self.assertEqual(specific('39a:10.22',clean('תּוֹךְ'),(),(),'A')[1],'ATj')
        self.assertEqual(specific('18a:7.2',clean('תּוֹךְ'),(),(),'H')[1],'HNcmsc')

    def test_no_context_vote_replaces_a_second_grammar_reading(self):
        review = Review()
        vote = (reading('א','HNp','A','a'),reading('ב','ANp','B','b'))
        self.assertEqual(review.apply('11a',1,2,clean('בִּשְׁלָמָא'),(),(),'ambiguous',vote,True),
                         ('ambiguous',vote))
        self.assertEqual(review.audit[-1][4:7],('','','double'))

    def test_homographs_in_fixed_expressions(self):
        self.assertEqual(specific('',clean('בַּר'),(),('מֵהָא',),'A')[1],'AR')
        self.assertIsNone(specific('',clean('בַּר'),(),('אַבָּא',),'A'))
        self.assertEqual(specific('',clean('אִי'),(),(clean('אֶפְשָׁר'),),'H')[1],'HTn')
        self.assertEqual(specific('',clean('רַבִּי'),(),(clean('יוֹחָנָן'),),'A')[3],'Rabbi')
