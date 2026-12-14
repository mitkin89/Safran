import unittest

from gemara_analysis import reading
from gemara_blind import BlindReview, sample
from gemara_evidence import table


class BlindTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.roles = {r['code']:r['role'] for r in table('roles')}

    def test_sample(self):
        review = BlindReview(self.roles)
        pool = set(review.votes)
        population = set(row['ref'] for row in table('ballots'))
        population.update(f"{row['daf']}:{row['segment']}.{row['index']}" for row in table('audit'))
        self.assertEqual(len(population),66587)
        self.assertEqual(sample(population),sorted(pool,key=lambda key:int(review.votes[key]['id'])))
        self.assertEqual(len(pool.intersection(review.patches)),62)
        self.assertEqual(len(review.patches)-62,339)
        self.assertNotIn('63b:19.22',pool | set(review.patches))

    def test_reject_modified_baseline(self):
        review = BlindReview(self.roles)
        with self.assertRaisesRegex(ValueError,'Blind review input changed'):
            review.apply(('33a',35,43),'לַהּ','pair-judged',(reading('ל','AR/Sp3fs','new','es'),))

    def test_unchanged_control(self):
        review = BlindReview(self.roles)
        original = (reading('שמאי','HNp','A','Schammai','Genitivische Ergänzung'),)
        self.assertEqual(review.apply(('53a',24,8),'שַׁמַּאי','pair-same',original),('pair-same',original))
        self.assertEqual(review.audit[0][0],1)
        self.assertFalse(review.edits)

    def test_followup_scope(self):
        review = BlindReview(self.roles)
        cases = review.decisions
        self.assertEqual(len(cases),34)
        self.assertEqual(sum(r['outcome']=='Mehrdeutig' for r in cases.values()),6)
        self.assertFalse(set(cases) & set(review.patches))
        for ref,row in cases.items():
            vote = review.votes[ref]
            self.assertEqual((row['word'],row['id'],'U'),(vote['word'],vote['id'],vote['verdict']))
            self.assertIn(row['role'],self.roles)
            self.assertTrue(row['reason'])
