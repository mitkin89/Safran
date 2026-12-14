import sqlite3
import unittest

from gemara_analysis import reading
from gemara_evidence import table
from gemara_followup import FollowUp, review_required, signature


class FollowUpTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.roles = {r['code']:r['role'] for r in table('roles')}

    def test_exact_case_list(self):
        cases = FollowUp(self.roles).pending
        self.assertEqual(len(cases),1743)
        self.assertTrue(all(r['role']=='-' or r['role'] in self.roles for r in cases.values()))
        self.assertNotIn('63b:19.22',cases)
        self.assertEqual({k for k,r in cases.items() if r['decision']=='unsure'},
                         {'62a:22.18','62a:22.20'})

    def test_new_role_needs_a_new_decision(self):
        source = (reading('גופא','ANcmsd','A','Körper','Satzfunktion unsicher'),)
        revised = (reading('גופא','ANcmsd','A','Körper','Subjekt'),)
        self.assertTrue(review_required('pair-same',source))
        self.assertFalse(review_required('pair-same',revised))
        self.assertNotEqual(signature(source),signature(revised))
        review = FollowUp(self.roles)
        with self.assertRaisesRegex(ValueError,'Original readings differ'):
            review.apply(('35b',22,1),'גּוּפָא','pair-same',source)

    def test_keep_alternative_and_require_full_replay(self):
        review = FollowUp(self.roles)
        original = (reading('שמע','AVarmsa','A','lässt sich erkennen','Prädikat'),
                    reading('משמע','ANcmsa','B'))
        status,opts = review.apply(('11a',5,2),'מַשְׁמַע','ambiguous',original)
        self.assertEqual(status,'ambiguous')
        self.assertEqual(opts[1],original[1])
        self.assertIn('משמע',opts[0][5])
        with sqlite3.connect(':memory:') as db:
            with self.assertRaisesRegex(ValueError,'Unused follow-up'):
                review.save(db)
