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
                    self.assertEqual(raw[2][1:], list(options[1:]))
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
