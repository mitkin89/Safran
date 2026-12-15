from collections import Counter
import sqlite3
import unittest
from unittest.mock import patch

from compare_gemara import Comparison, segments
from gemara_analysis import reading
from gemara_evidence import table
from gemara_opening import ERUVIN_PAGES, review
from gemara_shabbat import Followup, Revisions


class FollowupTests(unittest.TestCase):
    def test_followup_expects_original_word_and_preserves_clitics(self):
        cases = Followup()
        self.assertEqual(len(cases.pending), 6903)
        original = (reading('נקיטנא', 'ANcxsd', 'Vergleich'),)
        (revised,) = cases.apply('10b:6.72', 'נָקֵיטְנָא', 'shabbat-extra', original)
        self.assertEqual(revised[:2], ('נקט', 'AVqrmsa'))
        self.assertEqual(revised[-1], '1cs')
        with self.assertRaisesRegex(ValueError, 'follow-up mismatch'):
            cases.apply('7a:2.6', 'עולא', 'shabbat-extra', original)
        with self.assertRaisesRegex(ValueError, 'Unused'):
            cases.finish()

    def test_gloss_only_never_overwrites_a_reading(self):
        data = Followup()
        cases = [row for row in data.pending.values() if row['lemma'] == '-']
        self.assertEqual(len(cases), 5780)
        a, b = cases[:2]
        original = reading('תני', 'AVqrmsa', 'Vergleich', '', 'Prädikat', 'Hinweis', '1cs')
        (result,) = data.apply(a['ref'], a['word'], 'shabbat-extra', (original,))
        self.assertEqual(result[:3], original[:3])
        self.assertEqual(result[3], a['gloss'])
        self.assertEqual(result[4], original[4])
        self.assertTrue(result[5].startswith('Hinweis'))
        self.assertEqual(result[6], original[6])
        with self.assertRaisesRegex(ValueError, 'already present'):
            data.apply(b['ref'], b['word'], 'shabbat-extra', (result,))

    def test_shabbat_revision_checks_evidence_and_prior_analysis(self):
        revisions = Revisions()
        prior = (reading('שכח', 'AVvp3ms', 'Vergleich', 'vergessen'),)
        (result,) = revisions.apply('92a:7.38', 'אִישְׁתְּכַח', 'shabbat-extra', prior)
        self.assertEqual(result[:2], ('שכח', 'AVip3ms'))
        self.assertEqual(result[3], 'es ergibt sich')
        self.assertIn('Sokoloff S. 1144', result[5])
        with self.assertRaisesRegex(ValueError, 'revision mismatch'):
            revisions.apply('95a:3.37', 'קְנֵי', 'shabbat-tentative', prior)
        with self.assertRaisesRegex(ValueError, 'Unused'):
            revisions.finish()

    def test_eruvin_citations_are_position_checked(self):
        rows = {}
        for record in table('eruvin'):
            daf, position = record['ref'].split(':')
            segment, index = map(int, position.split('.'))
            page = (int(daf[:-1]) - 1) * 2 + (daf[-1] == 'b')
            addr = f'[{page},{segment-1}]'
            words = rows.setdefault(addr, ([], set(), {}))[0]
            words.extend([''] * (index - len(words)))
            words[index - 1] = record['word']
        filtered, analyses = review(rows, 'Eruvin', ERUVIN_PAGES)
        self.assertEqual(len(analyses), 2079)
        self.assertEqual(sum(sum(map(bool, raw)) for raw, _, _ in rows.values()), 2289)
        self.assertEqual(analyses['[5,15]', 0][0], 'ד/תני')
        self.assertFalse(any(filtered['[5,15]'][0][1:]))
        self.assertFalse(any(filtered['[5,16]'][0]))
        self.assertFalse(any(filtered['[5,17]'][0]))
        self.assertEqual(analyses['[8,9]', 3][-1], '2ms')
        self.assertTrue(rows['[2,6]'][0][1])
        self.assertFalse(any(filtered['[2,6]'][0][1:]))
        self.assertEqual(analyses['[2,10]', 7][-1], '2ms')
        rows['[9,10]'][0].append('אחר')
        with self.assertRaisesRegex(ValueError, r'5b:11\.10'):
            review(rows, 'Eruvin', ERUVIN_PAGES)
        rows['[9,10]'][0].pop()
        rows['[2,6]'][0][1] = 'אחר'
        with self.assertRaisesRegex(ValueError, '2a:7.2'):
            review(rows, 'Eruvin', ERUVIN_PAGES)

    def test_training_excludes_target_proposals_gaps_and_other_segments(self):
        def row(ref, word='א', code='HNcmsa'):
            return dict(ref=ref, word=word, lemma=word, morph=code)

        samples = {
            'eruvin-passages': [row('2a:1.1'), row('2a:1.3'), row('2a:2.4'), row('2a:2.5', 'ב', 'AR')],
            'tamid-passages': [row('2a:2.6'), row('2a:2.7', 'ג', '-'), row('2a:2.8')],
        }
        model = Comparison()
        with patch('compare_gemara.table', side_effect=lambda name: samples.get(name, [])) as load:
            model.train('Niddah')
            self.assertNotIn('niddah-passages', [call.args[0] for call in load.call_args_list])
        self.assertEqual(model.books, {'eruvin', 'tamid'})
        self.assertEqual(model.forms, {'א': Counter({'HNcmsa': 5}), 'ב': Counter({'AR': 1})})
        self.assertEqual(model.transitions, {'HN': Counter({'AR': 1})})
        self.assertEqual(model.predict(['א'])[0], ('א', 'HNcmsa', 'Wortform'))
        with self.assertRaises(ValueError):
            model.train('Tamid')

    def test_real_comparison_has_other_books_for_every_target(self):
        from compare_gemara import TARGETS
        from gemara_evidence import book_slug

        self.assertEqual(len(TARGETS), 36)
        for target in ('Eruvin', 'Niddah'):
            model = Comparison()
            model.train(target)
            self.assertEqual(model.books, {book_slug(t) for t in TARGETS if t != target})

    def test_comparison_respects_omissions_and_segment_breaks(self):
        db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        db.executescript("""
          CREATE TABLE traktat(id INTEGER,titel TEXT);
          CREATE TABLE stelle(id INTEGER,traktat_id INTEGER,blatt TEXT,segment INTEGER,wort_nr INTEGER,wort TEXT);
          INSERT INTO traktat VALUES(1,'Shabbat');
          INSERT INTO stelle VALUES(1,1,'7a',1,1,'א'),(2,1,'7a',1,3,'ב'),(3,1,'7a',1,4,'ג'),(4,1,'7a',2,1,'ד');
        """)
        self.assertEqual([len(s) for s in segments(db, 'Shabbat')], [1, 2, 1])
