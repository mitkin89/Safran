import json
import unittest
from collections import Counter

import gemara_verb_review as verbs
from gemara_evidence import APP, book_slug, js_value


class VerbReviewTests(unittest.TestCase):
    def test_all_reviews_match_their_sources_and_display(self):
        counts = Counter()
        for title, rows in verbs.reviews().items():
            filename = book_slug(title) + '.js'
            cards = js_value(APP / 'gemara' / filename, '{"title":')
            book = js_value(APP / 'bavli-maagarim' / filename, '{"title":')
            changes = verbs.apply(cards, book, rows)
            self.assertEqual(len(rows), sum(map(len, changes.values())))
            self.assertTrue(json.loads(json.dumps(changes)) == cards['verbReviews'], title)
            for addr, items in changes.items():
                for index, (word, status, options, _) in items.items():
                    raw = cards['readings'][cards['units'][addr][int(index)]]
                    self.assertEqual(raw[0], word)
                    self.assertIn(status, cards['labels'])
                    self.assertEqual(raw[2][1:], list(map(list, options[1:])))
                    self.assertIn(raw[2][0][5], options[0][5])
                    if status != 'verb-fix':
                        self.assertEqual(raw[2][0][:5], list(options[0][:5]))
            counts.update(row['decision'] for row in rows.values())
        self.assertEqual(len(verbs.reviews()), 37)
        self.assertEqual(counts, {'keep': 2614, 'fix': 3409, 'open': 14})

    def test_changed_evidence_rejected(self):
        title = 'Berakhot'
        row = verbs.reviews()[title]['10a:25.10']
        cards = js_value(APP / 'gemara/berakhot.js', '{"title":')
        book = js_value(APP / 'bavli-maagarim/berakhot.js', '{"title":')
        for change in ({'word': 'מלאה'}, {'sha256': '0'*64}):
            with self.assertRaisesRegex(ValueError, 'Changed verb comparison'):
                verbs.apply(cards, book, {row['ref']: {**row, **change}})
        cards['units']['[18,24]'][9] = 0
        with self.assertRaisesRegex(ValueError, 'Excluded'):
            verbs.apply(cards, book, {row['ref']: row})

    def test_decisions_are_unique_and_complete(self):
        row = verbs.reviews()['Berakhot']['10a:25.10']
        for invalid in ([row, row], [dict(row, role='?')], [dict(row, decision='keep')],
                        [dict(row, reason='')], [dict(row, decision='open')], [dict(row, ref='0a:1.2')]):
            with self.assertRaises(ValueError):
                verbs.index(invalid)


class SourceReviewTests(unittest.TestCase):
    def test_entire_batch_matches_bound_evidence_and_effective_cards(self):
        counts = Counter()
        decisions = Counter()
        for title, rows in verbs.source_reviews().items():
            filename = book_slug(title) + '.js'
            cards = js_value(APP / 'gemara' / filename, '{"title":')
            book = js_value(APP / 'bavli-maagarim' / filename, '{"title":')
            self.assertFalse(rows.keys() & verbs.reviews()[title].keys())
            expected = verbs.apply(cards, book, rows)
            self.assertEqual(len(rows), sum(map(len, expected.values())))
            self.assertTrue(json.loads(json.dumps(verbs.pack(expected))) == cards['sourceReviews'], title)
            for addr, items in expected.items():
                actual = verbs.at_unit(cards, addr)
                for i, (word, status, options, _) in items.items():
                    raw = cards['readings'][cards['units'][addr][int(i)]]
                    self.assertEqual(word, raw[0])
                    self.assertIn(status, cards['labels'])
                    self.assertEqual(actual[i][2][0], list(options[0]))
                    self.assertIn(raw[2][0][5], options[0][5])
                    if status not in ('source-fix', 'source-uncertain'):
                        self.assertEqual(raw[2][0][:5], list(options[0][:5]))
                        self.assertEqual(raw[2][1:], list(map(list, options[1:])))
                    else:
                        self.assertTrue(options[0][3] and options[0][4])
                        selected = options[0][0], options[0][1], options[0][6]
                        self.assertNotIn(selected, [(a[0], a[1], a[6]) for a in options[1:]])
                        # Only the selected analysis may leave the alternatives list.
                        for alt in raw[2][1:]:
                            if tuple(alt) not in options[1:]:
                                self.assertEqual(alt[:2], list(options[0][:2]))
                                self.assertEqual(alt[6], options[0][6])
                                self.assertIn(alt[2], options[0][2])
            counts.update(row['kind'] for row in rows.values())
            decisions.update(row['decision'] for row in rows.values())
        self.assertEqual(len(verbs.source_reviews()), 37)
        self.assertEqual(counts, {'lemma': 16136, 'form': 34822})
        self.assertEqual(decisions, {'keep': 33208, 'fix': 6147, 'open': 11603})

    def test_grammar_table_and_discrepancy_type_are_bound(self):
        from unittest.mock import patch
        row = verbs.source_reviews()['Berakhot']['2a:11.11']
        cards = js_value(APP / 'gemara/berakhot.js', '{"title":')
        book = js_value(APP / 'bavli-maagarim/berakhot.js', '{"title":')
        with self.assertRaisesRegex(ValueError, 'Changed lemma comparison'):
            verbs.apply(cards, book, {row['ref']: dict(row, kind='lemma')})
        with patch.dict(verbs.comparison().grammar, {row['word']: ('מיל', [], '', [])}):
            with self.assertRaisesRegex(ValueError, 'Changed form comparison'):
                verbs.apply(cards, book, {row['ref']: row})

    def test_overlapping_decisions_are_rejected(self):
        duplicate = {'verbReviews': {'a': {'0': []}},
                     'sourceReviews': {'units': {'a': {'0': 0}}, 'readings': [[]]}}
        with self.assertRaisesRegex(ValueError, 'Duplicate'):
            verbs.at_unit(duplicate, 'a')
