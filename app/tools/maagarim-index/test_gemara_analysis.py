import unittest
from collections import Counter

from gemara_analysis import checked, frequent, prefixed, primary, root_of, templates, academy
from gemara_evidence import clean, neighborhoods, table, windows


class Gemara(unittest.TestCase):
    def test_independent_readings_match_reviewed_positions(self):
        decisions = checked()
        counts = Counter()
        for row in table('audit'):
            daf = row['daf']
            page = 2*(int(daf[:-1])-1)+int(daf[-1]=='b')
            loc = (f"[{page},{int(row['segment'])-1}]",int(row['index'])-1)
            word,status,options = decisions.pop(loc)
            self.assertEqual((row['word'],row['decision']),(word,status))
            self.assertEqual(len(options), 2 if status=='ambiguous' else 1)
            if status=='agree':
                self.assertEqual((row['lemmaA'],row['morphA']), (row['lemmaB'],row['morphB']))
            counts[daf]+=1
        self.assertFalse(decisions)
        self.assertEqual(counts['11a']+counts['11b'],766)
        self.assertEqual(counts['12a']+counts['12b'],970)
        self.assertEqual([counts[f'{n}{side}'] for n in range(13,18) for side in 'ab'],
                         [388,596,396,488,424,557,397,563,663,315])

    def test_verb_or_preposition(self):
        self.assertEqual(primary('עַל',(),(clean('לְגַבֵּיהּ'),))[:2],('עלל','AVqp3ms'))
        self.assertEqual(primary('עַל',(),('דָּא',))[:2],('על','AR'))
        self.assertIsNone(primary('עַל',(),()))

    def test_context_never_crosses_masks_and_punctuation(self):
        w = ('א','ב','','ג','ד','ה','ו')
        self.assertEqual(neighborhoods(w,{5},3),((),('ד',)))
        self.assertEqual(neighborhoods(w,{5},4),(('ג',),()))
        self.assertEqual(list(windows((),'ג',('ד',))),[])

    def test_conjugation_is_not_inferred_from_lemma_alone(self):
        entry = list(academy([('אמר 1 [קל, עבר]', '1921','')]))[0]
        self.assertEqual(entry[1],'HVqp')
        self.assertEqual(root_of('ד/כתב','ATr/Vqsmsa'),'כתב')
        self.assertFalse(root_of('בית','HNcmsc'))
        self.assertFalse(root_of('ד/רב','ATr/Np'))

    def test_prefixes_and_model_alternatives(self):
        rules = prefixed({},frequent())
        self.assertIn(clean('וְרָבִינָא'),rules)
        self.assertNotIn('ורבינא',rules)
        self.assertNotIn(clean('וְוְרָבִינָא'),rules)
        self.assertGreater(len(templates()['כתב']),1)
        self.assertTrue(all('genitive' not in row for rows in templates().values() for row in rows))

    def test_academy_form_must_match_local_reading(self):
        from gemara_comparison import compatible
        verb = next(academy([('ראי [קל, בינוני]', '1','')]))
        self.assertTrue(compatible(verb,'ה/ראה','HTd/Vqrmsa'))
        self.assertFalse(compatible(verb,'ראה','HVqp3ms'))
        self.assertFalse(compatible(verb,'ראה','AVqrmsa'))
        self.assertFalse(compatible(verb,'ה/ברך','HTd/Vqrmsa'))
        negative = next(academy([('לֹא (מילת שלילה)', '2','')]))
        self.assertTrue(compatible(negative,'ו/לא','HC/Tn'))
        self.assertFalse(compatible(negative,'לא','HNcmsa'))

    def test_form_comparison_is_not_a_context_gloss(self):
        from gemara_comparison import Comparisons
        from unittest.mock import patch
        with patch('gemara_comparison.pointed_forms',return_value={}):
            c = Comparisons({},checked())
        word = clean('חֲזַאי')
        self.assertEqual(c.supplement(word,True,'Berakhot 56a:15')[0][3],'ich sah')
        self.assertFalse(c.supplement(word,True,'')[0][3])
        self.assertFalse(c.supplement(clean('שֶׁנָּתַן'),True,''))

    def test_subject_clitic_does_not_transfer_to_finite_alternative(self):
        word,status,options = checked()['[25,18]',41]
        self.assertEqual(status,'ambiguous')
        self.assertEqual([o[6] for o in options],['2ms',''])
        self.assertEqual([o[1] for o in options],['ATr/Vqrmsa','ATr/Vqp2ms'])

    def test_pilot_additions_remain_single_readings(self):
        from gemara_analysis import pilot_additions
        from collections import defaultdict
        entries = pilot_additions(defaultdict(lambda:{'status':'unresolved'}))
        self.assertEqual(len(entries),6)
        self.assertTrue(all(v[1].startswith('pilot-') for v in entries.values()))

    def test_formula_requires_matching_context_and_lemma(self):
        from gemara_formulas import formula
        word = clean('וְאָמַר')
        ctx = (word,'open','אמר','Verb · Redeformel · Hebräisch oder Aramäisch','sagte','','','')
        alts = formula(word,ctx,'אמר','test')
        self.assertEqual({a[1] for a in alts},{'HC/Vqp3ms','AC/Vqp3ms','AC/Vqrmsa'})
        self.assertTrue(all(root_of(*a[:2])=='אמר' for a in alts))
        self.assertFalse(formula(word,ctx,'אכל','test'))
        self.assertFalse(formula(clean('אֲמַר'),ctx,'אמר','test'))
        self.assertFalse(formula(word,(*ctx[:3],'Nomen',*ctx[4:]),'אמר','test'))

    def test_berakhot_14b_suffix_or_subject(self):
        readings = checked()
        first = readings['[27,12]',12][2][0]
        second = readings['[27,12]',27][2][0]
        self.assertEqual(first[:2],('ו/קשר','HC/Vqq2ms/Sp3mp'))
        self.assertEqual(second[:2],('ו/קשר','HC/Vqq2mp'))
        self.assertIn('Dtn 6,8', first[5])
        self.assertIn('Dtn 11,18', second[5])

    def test_review_has_grammatical_and_semantic_content(self):
        for loc, (word,status,choices) in checked().items():
            primary_reading = choices[0]
            self.assertTrue(primary_reading[3] and primary_reading[4], (loc,word))
            self.assertEqual(len(choices),len({o[:2] for o in choices}), (loc,word))
            for lemma, morph, source, *_ in choices:
                self.assertRegex(morph,r'^[HA][A-Za-z0-9/]+$',(loc,word))
                self.assertEqual(len(lemma.split('/')),
                                 sum(not p.startswith('S') for p in morph[1:].split('/')), (loc,word))
                self.assertTrue(source)

    def test_explicit_mishnah_echoes_excluded_from_review(self):
        words = checked()
        for address, first, last in [('[32,7]',38,45),('[33,6]',17,47),('[33,15]',2,3)]:
            for n in range(first,last+1):
                self.assertNotIn((address,n-1),words)
        self.assertIn(('[32,7]',36),words)
        self.assertIn(('[33,6]',15),words)
        self.assertIn(('[33,15]',3),words)
