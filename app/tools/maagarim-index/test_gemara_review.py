import unittest

from gemara_analysis import reading
from gemara_evidence import table
from gemara_review import SentenceReview, fingerprint, priority, form
from gemara_sources import academy_check, matches_pattern


class SentenceAudit(unittest.TestCase):
    def test_ballots_and_quotes(self):
        review = SentenceReview()
        self.assertEqual(len(review.votes),60064)
        self.assertTrue(all(r['role'] in review.roles for r in review.votes.values()))
        self.assertTrue(all(key in review.votes for key in review.sources.quotes))
        self.assertNotIn('63b:19.22',review.votes)
        self.assertNotIn('11a:1.2',review.votes)
        self.assertTrue(all(review.votes[r]['word'] for r in ('3b:29.76','22a:8.26','64a:1.2')))

    def test_changed_proposals_fail_closed(self):
        review = SentenceReview()
        opts = (reading('אמר','AVqp3ms','A','sagte'),reading('אמר','HVqp3ms','B','sagte'))
        self.assertNotEqual(fingerprint(opts),fingerprint(opts[::-1]))
        self.assertNotEqual(form(opts[0]),form(opts[1]))
        with self.assertRaisesRegex(ValueError,'Proposals differ'):
            review.apply(('64a',1,2),review.votes['64a:1.2']['word'],None,'ber-single',opts,('H','H'))

    def test_priorities(self):
        self.assertEqual([priority(n,'A',lang) for lang in 'HA' for n in (2,1)],[1,2,3,4])

    def test_source_controls(self):
        pronoun = next(r for r in table('suffix') if r['pattern']=='אנא' and r['class']=='personal')
        self.assertTrue(matches_pattern(pronoun,'אנא','APp1cs',''))
        self.assertFalse(matches_pattern(pronoun,'אנא','APp3ms',''))
        self.assertFalse(matches_pattern(pronoun,'אנא','HPp1cs',''))
        hit = ['לך',[['הלך [קל, ציווי]',1,'הלך']],'','']
        self.assertEqual(academy_check(hit,'הלך','HVqv2mp')[0],'Grundform und Verbmerkmale vergleichbar')
        self.assertEqual(academy_check(hit,'הלך','HVqp3ms')[0],'Verbmerkmale abweichend')
        self.assertEqual(academy_check(hit,'ל','AR/Sp2mp')[0],'Anderer Lemmaansatz')
