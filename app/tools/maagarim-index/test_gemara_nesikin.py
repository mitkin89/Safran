import unittest

import eruvin_lexica as lex
from gemara_analysis import reading
from gemara_evidence import APP, book_slug, clean, js_value, table
from gemara_pesachim import Comparison, Model, WITH_PENDING


class PendingTractateTests(unittest.TestCase):
    def test_dictionary_abbreviations_keep_parallel_sources_separate(self):
        for pattern, first, second, third in (
            (lex.BAVA_KAMMA, 'B. Kam.', 'B. kam.', 'bBk'),
            (lex.BAVA_METZIA, 'B. Mets.', 'B. mez.', 'bBm'),
            (lex.BAVA_BATRA, 'B. Bath.', 'B. bath.', 'bBb'),
            (lex.SANHEDRIN, 'Snh.', 'Sanhedrin', 'bSanh'),
            (lex.MAKKOT, 'Macc.', 'Mac.', 'bMakk'),
            (lex.SHEVUOT, 'Shebu.', 'Schebu.', 'bSchebuoth'),
            (lex.AVODAH_ZARAH, 'Ab. Zar.', 'Ab. sar.', 'bAz'),
            (lex.HORAYOT, 'Hor.', 'Horaj.', 'bHoraj'),
            (lex.ZEVACHIM, 'Zeb.', 'Seb.', 'bZebach'),
            (lex.MENACHOT, 'Men.', 'Menachot', 'bMenach'),
            (lex.CHULLIN, 'Ḥull.', 'Chull.', 'bChull'),
            (lex.BEKHOROT, 'Bekh.', 'Bech.', 'bBechor'),
            (lex.ARAKHIN, 'Arakh.', 'Arach.', 'bArach'),
            (lex.TEMURAH, 'Tem.', 'Temurah', 'bTemura'),
            (lex.KERITOT, 'Ker.', 'Kerith.', 'bKerith'),
            (lex.MEILAH, 'Meïl.', 'Meïla', 'bMeila'),
            (lex.TAMID, 'Tam.', 'Tamid', 'bTamid'),
            (lex.NIDDAH, 'Nidd.', 'Nid.', 'bNidda'),
        ):
            with self.subTest(first=first):
                text = f'{first} 2ᵃ. {second} 3ᵇ. {third} 4a. Y. {first} 5b. Tosef. {second} 6a.'
                self.assertEqual([p for p, _ in lex.citations(text, pattern)], ['2a', '3b', '4a'])

    def test_pending_positions_must_match_word_and_missing_information(self):
        audit = Comparison('Bava Batra')
        word = clean('מִכְּנֶגְדָּן')
        # Exercise the pending guard even when the real backlog is empty.
        audit.pending = {f'2b:15.{i}': (word, 'open') for i in (9, 24, 27)}
        args = ('2b', 15, 9, word, None)
        self.assertEqual(audit.check(*args, 'open', (), ('open', ()))[0], 'bava-batra-open')
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            audit.check(*args, 'open', (), ('open', ()))
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            audit.check('2b', 15, 10, word, None, 'open', (), ('open', ()))
        with self.assertRaisesRegex(ValueError, 'Remove resolved'):
            audit.check('2b', 15, 24, word, None, 'bava-batra-rule',
                        (reading('מן/כנגד', 'HR/R/Sp3fp', 'Test', 'ihnen gegenüber', 'Präposition'),),
                        ('open', ()))
        with self.assertRaisesRegex(ValueError, 'Unused'):
            audit.save(None)

    def test_domain_proposal_does_not_override_a_verse(self):
        model = Model('Shevuot')
        word = clean('מַשְׁבִּיעַ')
        self.assertEqual(model.choose(word, [], [], 'H', 'open', ())[4], 'nimmt einen Eid ab')
        original = reading('שבע', 'HVhrmsa', 'Test', 'Vers')
        self.assertEqual(model.choose(word, [], [], 'H', 'verse', (original,))[4], 'Vers')

    def test_menachot_domain_gloss_respects_verse_priority(self):
        model = Model('Menachot')
        word = clean('הַמִּנְחָה')
        self.assertEqual(model.choose(word, [], [], 'H', 'open', ())[4], 'das Speiseopfer')
        original = reading('ה/מנחה', 'HTd/Ncfsa', 'Test', 'Vers')
        self.assertEqual(model.choose(word, [], [], 'H', 'verse', (original,))[4], 'Vers')

    def test_contributions_and_morpheme_boundaries(self):
        for title, label in WITH_PENDING.items():
            with self.subTest(title=title):
                slug = book_slug(title)
                cards = js_value(APP / 'gemara' / (slug + '.js'), '{"title":')
                used = {w for w, status, opts, _ in cards['readings'][1:]
                        if status == slug + '-extra' or opts and label + '-Liste' in opts[0][5]}
                forms = list(table(slug + '-forms'))
                self.assertEqual({clean(row['word']) for row in forms}, used)
                self.assertEqual(len(forms), len(used))
                for row in [*forms, *table(slug + '-passages')]:
                    if row['lemma'] == '-':
                        continue
                    self.assertEqual(len(row['lemma'].split('/')),
                                     sum(not part.startswith('S') for part in row['morph'][1:].split('/')), row)
