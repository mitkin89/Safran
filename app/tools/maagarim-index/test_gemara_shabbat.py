from collections import Counter
import unittest
from unittest.mock import patch

import gemara_shabbat_context as sc

from gemara_evidence import table
from gemara_shabbat import review


class ShabbatTests(unittest.TestCase):
    def setUp(self):
        self.rows = {}
        for r in table('shabbat'):
            daf,part = r['ref'].split(':')
            line,index = map(int,part.split('.'))
            addr = f'[{2*(int(daf[0])-1)+(daf[1]=="b")},{line-1}]'
            words = self.rows.setdefault(addr,([],set(),{}))[0]
            words.extend(['']*(index-len(words)))
            words[index-1] = r['word']

    def test_coverage_and_quotations(self):
        self.rows['[10,0]'] = (['כָּאן'],set(),{})
        filtered,cards = review(self.rows)
        self.assertEqual(len(cards),1685)
        self.assertEqual(sum(bool(w) for raw,_,_ in self.rows.values() for w in raw)-1,1762)
        self.assertEqual(filtered['[10,0]'],self.rows['[10,0]'])
        self.assertFalse(any(filtered['[3,2]'][0]))
        self.assertTrue(self.rows['[3,2]'][0][0])
        self.assertEqual(filtered['[4,4]'][0][:2],['',''])
        self.assertEqual(cards['[3,10]',8][-1],'1cp')
        self.assertEqual(cards['[4,1]',14][:2],('בר','AR'))
        self.assertEqual(cards['[4,4]',32][:2],('בר','ANcmsc'))
        self.assertEqual(Counter(k[1] for k,i in cards),{'2':2,'3':162,'4':152,'5':277,'6':199,'7':206,'8':453,'9':234})

    def test_shabbat_4_and_5_context(self):
        filtered,cards = review(self.rows)
        self.assertEqual(cards['[6,4]',5][:2],('חוב','AVPrmsa'))
        self.assertEqual(cards['[7,5]',14][:2],('חייב','HVprmsa'))
        self.assertEqual(cards['[8,1]',12][:2],('מי','ATi'))
        self.assertEqual(cards['[8,16]',12][:2],('מים','HNcmpc'))
        self.assertEqual(cards['[8,12]',40][:2],('ד/חשב','ATr/Vap3ms/Sp3fs'))
        self.assertEqual(cards['[9,3]',29][-1],'1cp')
        for addr,lead,start,end in (('[6,4]',6,17,18),('[6,10]',13,18,27),('[8,7]',4,5,16),
                               ('[9,0]',32,33,36),('[9,4]',11,12,35)):
            with self.subTest(addr=addr):
                self.assertTrue(all(self.rows[addr][0][start:end]))
                self.assertFalse(any(filtered[addr][0][start:end]))
                self.assertIn((addr,lead),cards)

    def test_later_quotes_keep_alignment_and_check_boundaries(self):
        raw = ['ומדבריהם','למדנו','עולא']
        rows = {'[313,1]':(raw,{2},{})}
        quote = {'ref':'157b:2','start':'1','words':'ומדבריהם למדנו'}
        with patch.object(sc, 'table', return_value=[quote]):
            filtered = sc.outside_quotes(rows)
            self.assertEqual(filtered['[313,1]'],(['','','עולא'],{2},{}))
            self.assertEqual(raw[0],'ומדבריהם')
            with self.assertRaisesRegex(ValueError, '157b:2'):
                sc.outside_quotes({'[313,1]':(['ומדבריהם','עולא'],set(),{})})
            with self.assertRaisesRegex(ValueError, '157b:2'):
                sc.outside_quotes({})

    def test_context_and_inflection(self):
        with patch.object(sc, 'training', return_value=[]):
            model = sc.Model({})
        self.assertEqual(model.choose('מָנָא', ['רַב'], [], 'A','open',())[1:3],('מנא','ANp'))
        self.assertEqual(model.choose('מָנָא', [], ['הוּא'], 'A','open',())[1:3],('מנא','ANcmsd'))
        self.assertEqual(sc.alphabet('אָלֶ״ף')[4],'Buchstabe Alef')
        self.assertIsNone(sc.alphabet('אֶלֶף'))
        self.assertEqual(sc.hebrew_verb('מְטַלְטְלִין','טלטל','HVpr',''),('טלטל','HVprmpa'))
        self.assertEqual(sc.hebrew_verb('שֶׁכָּתַבְתִּי','כתב','HVqp',''),('ש/כתב','HTr/Vqp1cs'))
        self.assertEqual(sc.hebrew_verb('לִכְתּוֹב','כתב','HVqc',''),('ל/כתב','HR/Vqc'))

    def test_later_positions_require_consistent_data(self):
        self.assertEqual(len(list(table('shabbat-passages'))),142)
        self.assertEqual(sum(len(x['words'].split()) for x in table('shabbat-quotes')),3689)
        for name in ('shabbat-forms','shabbat-extra','shabbat-passages'):
            for r in table(name):
                self.assertTrue(r['lemma'] and r['word'])
                self.assertRegex(r['morph'],r'^[HA][a-zA-Z0-9/]+$')
                self.assertEqual(len(r['lemma'].split('/')),
                                 sum(not p.startswith('S') for p in r['morph'][1:].split('/')), r)
                if r.get('subject','-')!='-':
                    self.assertRegex(r['morph'],r'V.r|Aa|V.s')
                    self.assertRegex(r['subject'],r'^[12][mfc][sp]$')

    def test_reject_text_drift(self):
        self.rows['[2,6]'][0][1] = 'תנן'
        with self.assertRaisesRegex(ValueError,'2a:7.2'):
            review(self.rows)
