import unittest
from collections import Counter

from eruvin_lexica import YOMA, citations
from gemara_analysis import reading
from gemara_evidence import clean
from gemara_pesachim import Comparison, Model
from gemara_shabbat_context import analyze_segment


class YomaTests(unittest.TestCase):
    def test_readings_are_bound_to_positions_and_wording(self):
        model = Model('Yoma')
        self.assertEqual(Counter(ref.split(':')[0] for ref in model.passages),
                         {'2a': 183, '9b': 1, '13b': 2, '22b': 1, '23a': 1, '23b': 1,
                          '26a': 1, '26b': 1, '69b': 2, '72a': 1, '72b': 1, '86b': 2,
                          '87a': 1, '88a': 238})
        self.assertNotIn('2a:3.4', model.passages)
        self.assertEqual(model.passages['2a:3.27']['gloss'], 'und warum')
        self.assertEqual(model.passages['88a:9.17']['gloss'], 'schon am Vorabend')
        raw = ['תָּנֵי', 'תַּנָּא']
        rows = analyze_segment(model, '88a:10', raw, list(map(clean, raw)), set(),
                               [(None, 'open', ())] * 2)
        self.assertEqual(rows[0][0], 'yoma-terminal')
        self.assertEqual(rows[0][1][0][1], 'AVqrmsa')
        self.assertEqual(rows[1][1][0][1], 'ANcmsd')
        with self.assertRaisesRegex(ValueError, '88a:11.1'):
            analyze_segment(model, '88a:11', ['תנא'], ['תנא'], set(), [(None, 'open', ())])

    def test_forms_and_suffixes(self):
        model = Model('Yoma')
        self.assertEqual(model.local[clean('כִּיסַן')]['morph'], 'ANcmsc/Sp1cp')
        self.assertEqual(model.local[clean('כִּבְשָׂה')]['gloss'], 'Schaf')
        self.assertEqual(model.local[clean('לָסוּד')]['gloss'], 'zu verputzen')
        for row in [*model.local.values(), *model.passages.values()]:
            self.assertNotRegex(row['morph'], r'(?:R|To|T|D|N[cg][mfxb][sp]c)[123][mfc][sp]$')
            parts = row['morph'][1:].split('/')
            self.assertEqual(len(row['lemma'].split('/')), sum(not p.startswith('S') for p in parts), row)

    def test_no_missing_gloss(self):
        blank = reading('תני', 'AVqp1cp', 'Test', '', 'Redeverb')
        with self.assertRaisesRegex(ValueError, 'Incomplete Yoma'):
            Comparison('Yoma').check('2a', 3, 2, clean('תְּנַן'), None, 'yoma-match',
                                     (blank,), ('open', ()))

    def test_lexica(self):
        text = 'Yoma 2ᵃ. Jom. 35ᵇ. bJoma 88a. Y. Yoma 8a. Tosef. Jom. 10b. Pes. 3a.'
        self.assertEqual([page for page, _ in citations(text, YOMA)], ['2a', '35b', '88a'])

    def test_review_uses_only_the_bound_yoma_candidates(self):
        import json
        import sqlite3
        from gemara_eruvin_review import YomaReview, fingerprint
        from gemara_pesachim import CARD_LABELS

        key = '79b', 1, 57
        row = YomaReview().pending['79b:1.57']
        opts = (reading('ו/סרח', 'AC/Vqsmsa', 'Test', 'übel riechen'),
                reading('ו/סרח', 'AC/Vqp3ms', 'Alternative'))
        old = 'yoma-extra'
        row['sha256'] = fingerprint(old, opts)
        for word, status, options in [(row['word'], old, opts[:1]), ('וסריח', old, opts),
                                      (row['word'], 'eruvin-extra', opts)]:
            with self.assertRaisesRegex(ValueError, '79b:1.57'):
                YomaReview([row]).apply(key, word, status, options)
        review = YomaReview([row])
        status, new = review.apply(key, row['word'], old, opts)
        self.assertIn(status, CARD_LABELS['Yoma'])
        self.assertNotIn(status, CARD_LABELS['Pesachim'])
        self.assertNotIn(status, CARD_LABELS['Sukkah'])
        self.assertEqual(new[0][3], 'und noch etwas darüber')
        self.assertEqual(new[1:], opts[1:])
        with sqlite3.connect(':memory:') as db:
            review.save(db)
            history, source = db.execute('SELECT vorher,quelle FROM yoma_einzelpruefung').fetchone()
            self.assertEqual(json.loads(history), list(map(list, opts)))
            self.assertIn('Raschi', source)

    def test_review_cards_match_each_address_and_decision(self):
        import json
        from build_lexicon import APP
        from gemara_eruvin_review import YomaReview
        from gemara_evidence import js_value
        from gemara_shabbat_context import ROLES

        data = js_value(APP / 'gemara' / 'yoma.js', '{"title":')
        review = YomaReview()
        self.assertEqual(len(review.pending), 7962)
        visited = 0
        for address, line in data['units'].items():
            page, segment = json.loads(address)
            for i, rid in enumerate(line, 1):
                if not rid:
                    continue
                visited += 1
                word, status, options, _ = data['readings'][rid]
                self.assertNotIn(status, review.eligible)
                if status not in (review.reviewed, review.unresolved):
                    continue
                ref = f"{page//2+1}{'ab'[page%2]}:{segment+1}.{i}"
                row = review.pending.pop(ref)
                self.assertEqual(row['word'], word, ref)
                self.assertEqual(status == review.unresolved, row['certainty'] == 'unsicher', ref)
                first = options[0]
                for col, field in [(0, 'lemma'), (1, 'morph'), (3, 'gloss'), (6, 'subject')]:
                    if row[field] != '-':
                        self.assertEqual(first[col], '' if row[field] == '0' else row[field], ref)
                if row['role'] != '-':
                    self.assertEqual(first[4], ROLES[row['role']], ref)
                self.assertIn(row['note'], first[5], ref)
                self.assertEqual('Satzkontext' if row['source'] == '-' else row['source'], first[2], ref)
        self.assertEqual(len(review.pending), 0)
        self.assertEqual(visited, 51770)
