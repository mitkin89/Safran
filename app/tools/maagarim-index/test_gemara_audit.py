import unittest

from audit_gemara import comparison_focus, context, findings
from gemara_analysis import reading
from build_lexicon import reference
from gemara_evidence import APP, book_slug, clean, js_value, table
from gemara_pesachim import Comparison
from gemara_shabbat_context import ROLES, prefix_analysis


class AuditTests(unittest.TestCase):
    def test_second_readings_are_bound_to_retained_pointed_words(self):
        by_title = {}
        for row in table('source-second-readings'):
            refs = by_title.setdefault(row['title'], {})
            self.assertNotIn(row['ref'], refs)
            self.assertIn(row['role'], ROLES)
            self.assertTrue(row['note'].strip() and row['gloss'].strip())
            self.assertEqual(len(row['lemma'].split('/')),
                             sum(not x.startswith('S') for x in row['morph'][1:].split('/')))
            refs[row['ref']] = row['word']
        self.assertEqual(sum(map(len, by_title.values())), 213)
        for title, refs in by_title.items():
            cards = js_value(APP / 'gemara' / (book_slug(title) + '.js'), '{"title":')
            for addr, ids in cards['units'].items():
                segment = reference('bavli', addr)
                for i, idx in enumerate(ids, 1):
                    ref = f'{segment}.{i}'
                    if ref in refs:
                        self.assertTrue(idx, (title, ref))
                        self.assertEqual(cards['readings'][idx][0], refs.pop(ref), (title, ref))
            self.assertFalse(refs, title)

    def test_context_is_bound_to_the_position_and_does_not_cross_a_quote(self):
        words = ['א', '', 'ב', 'ג', 'ב', 'ד', '', 'ה']
        self.assertEqual(context(words, 4), 'ב ג ⟦ב⟧ ד')
        self.assertEqual(context(words, 2, 1), '⟦ב⟧ ג')

    def test_form_disagreement_is_independent_of_completeness(self):
        self.assertEqual(findings(None, '', ''), ['Ohne Analyse'])
        first = reading('אמר', 'ANcmsa', 'Test', '„amar“', 'Zitat')
        self.assertEqual(findings(first, '', 'Abweichende Merkmale'),
                         ['Formtabelle · Abweichende Merkmale'])
        self.assertFalse(findings(first, 'Grundform vergleichbar', 'Kein Formbeleg'))

    def test_nifal_keeps_its_stem_language_after_aramaic_particle(self):
        self.assertEqual(prefix_analysis('נתן', 'HVNp3fs', 'ד'), ('ד/נתן', 'HTr/VNp3fs'))
        self.assertEqual(prefix_analysis('אמר', 'AVqp3ms', 'ד'), ('ד/אמר', 'ATr/Vqp3ms'))
        first = reading('ד/נתן', 'ATr/VNp3fs', 'Test', 'wurde gegeben', 'Prädikat')
        self.assertEqual(findings(first, '', ''), ['Hebräisches Nifal mit aramäischer Sprachkennung'])

    def test_gap_requires_the_same_pointing_and_prior_proposal(self):
        word = clean('אוֹקֵימְנָא')
        previous = reading('אוקימנא', 'ANcxsd', 'Test')
        for surface, first in [
            ('אוקימנא', previous), (word, reading('קום', 'AVap1cp', 'Test')),
            (word, reading('אוקימנא', 'ANcxsd', 'Test', 'bereits bestimmt')),
        ]:
            with self.assertRaisesRegex(ValueError, 'Changed Bava Kamma gap'):
                Comparison('Bava Kamma').check('3a', 7, 26, surface, None,
                                               'bava-kamma-tentative', (first,), ('open', ()))
        other = reading('קום', 'AVap1cs', 'Test', 'ich erklärte')
        status, opts, _ = Comparison('Bava Kamma').check(
            '3a', 7, 26, word, None, 'bava-kamma-tentative', (previous, other), ('open', ()))
        self.assertEqual(status, 'bava-kamma-tentative')
        self.assertEqual(opts[0][:2], ('קום', 'AVap1cp'))
        self.assertIn('אוקימנא', opts[0][5])
        self.assertEqual(opts[1:], (other,))

    def test_new_proposal_is_not_a_context_review(self):
        status, options, _ = Comparison('Bava Kamma').check(
            '3b', 2, 6, clean('עֲשִׂיָּיתוֹ'), None, 'open', (), ('open', ()))
        self.assertEqual(status, 'bava-kamma-tentative')
        self.assertEqual(options[0][:2], ('עשייה', 'HNcfsc/Sp3ms'))
        self.assertIn('vorläufig', options[0][5])

    def test_comparison_focus_keeps_independent_contrasts(self):
        conflict = 'Verbmerkmale abweichend'
        self.assertEqual(comparison_focus('טמא', 'HAamsa', conflict, 'טמא [קל, בינוני פָּעֵל]',
                                          'Andere Sprachzuordnung', None),
                         'Adjektiv und Partizip | Hebräische Analyse und aramäische Vergleichsform')
        self.assertEqual(comparison_focus('ו/אחד', 'HC/Acfsa', 'Anderer Lemmaansatz',
                                          'אַחַת 1 (שם המספר לנקבה)', '', None),
                         'Grundform des Zahlworts')
        self.assertEqual(comparison_focus('אחד', 'HAcmsa', 'Anderer Lemmaansatz',
                                          'אַחַת | אַחֵר', '', None), 'Mehrere Akademieansätze')
        self.assertEqual(comparison_focus('אחד', 'HAcmsa', 'Abweichende Textform',
                                          'אַחַת', '', None), '')

    def test_emphatic_form_requires_the_same_morphology(self):
        match = ('גברא', ('ANcmsd',), '', ())
        def focus(morph):
            return comparison_focus('גבר', morph, '', '', 'Abweichender Lemmaansatz', match)
        self.assertIn('Status emphaticus', focus('ANcmsd'))
        self.assertNotIn('Status emphaticus', focus('ANcmsa'))
        self.assertNotIn('Status emphaticus', focus('ANcmpd'))
        self.assertIn('Status emphaticus', comparison_focus(
            'טעם', 'ANcmsd', '', '', 'Abweichender Lemmaansatz', ('טעמא', ('ANcmsd',), '', ())))
