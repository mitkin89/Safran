from collections import Counter
import unittest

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
        self.rows['[6,0]'] = (['כָּאן'],set(),{})
        filtered,cards = review(self.rows)
        self.assertEqual(len(cards),593)
        self.assertEqual(sum(bool(w) for raw,_,_ in self.rows.values() for w in raw)-1,616)
        self.assertEqual(filtered['[6,0]'],self.rows['[6,0]'])
        self.assertFalse(any(filtered['[3,2]'][0]))
        self.assertTrue(self.rows['[3,2]'][0][0])
        self.assertEqual(filtered['[4,4]'][0][:2],['',''])
        self.assertEqual(cards['[3,10]',8][-1],'1cp')
        self.assertEqual(cards['[4,1]',14][:2],('בר','AR'))
        self.assertEqual(cards['[4,4]',32][:2],('בר','ANcmsc'))
        self.assertEqual(Counter(k[1] for k,i in cards),{'2':2,'3':162,'4':152,'5':277})

    def test_reject_text_drift(self):
        self.rows['[2,6]'][0][1] = 'תנן'
        with self.assertRaisesRegex(ValueError,'2a:7.2'):
            review(self.rows)
