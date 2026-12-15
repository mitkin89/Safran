import unittest
from collections import defaultdict

from gemara_boundaries import _index_witness, ranges


class GemaraBoundaries(unittest.TestCase):
    def test_initial_mishnah_inline_transitions_and_page_continuation(self):
        text = [['דברי רבי', 'הלל <big>גְּמָ׳</big> תנו רבנן'],
                ['א אמר <strong>מַתְנִי׳</strong> ב', "גמ' אמר ליה"]]
        self.assertEqual(ranges('Berakhot', text), {
            (0, 0): set(), (0, 1): {2, 3}, (1, 0): {0, 1}, (1, 1): {1, 2}
        })

    def test_chapter_end_and_noneditorial_hadran(self):
        text = [["גמ׳ ואמר הדרן התם", 'הדרן עלך פרק', 'אמר להם הממונה',
                 '<big>גמ׳</big> אמר מר הדרן עלך פרק']]
        positions = ranges('Tamid', text)
        self.assertEqual(positions[0, 0], {1, 2, 3})
        self.assertEqual(positions[0, 1], set())
        self.assertEqual(positions[0, 2], set())
        self.assertEqual(positions[0, 3], {1, 2})

    def test_preserve_baraita_and_speech_omit_explicit_mishnah_quote(self):
        index = defaultdict(list)
        _index_witness(index, 'Sukkah', [['מי שהיה ראשו ורובו בסוכה', 'ושולחנו בתוך הבית']])
        text = [['גמ׳ תנו רבנן מי שהיה ראשו ורובו בסוכה',
                 'אמר ליה ״מי שהיה ראשו ורובו״',
                 'אמר דתנן מי שהיה ראשו ורובו בסוכה', 'ושלחנו בתוך הבית מאי טעמא']]
        positions = ranges('Berakhot', text, index)
        self.assertEqual(positions[0, 0], set(range(1, 8)))
        self.assertEqual(positions[0, 1], set(range(6)))
        self.assertEqual(positions[0, 2], {0, 1})
        self.assertEqual(positions[0, 3], {3, 4})

    def test_mishnah_link_overlapping_baraita(self):
        text = [[] for _ in range(110)]
        text.append(['מתני׳ א', 'גמ׳ תנו רבנן ששה דברים', 'ועל שלשה', 'מרכיבין דקלים'])
        result = ranges('Pesachim', text)
        self.assertEqual(result[110, 1], {1, 2})
        self.assertFalse(result[110, 2])
        self.assertEqual(result[110, 3], {0, 1})

    def test_unmatched_citation_never_excludes_arbitrary_prose(self):
        index = defaultdict(list)
        _index_witness(index, 'Tamid', [['אמר להם הממונה ברכו ברכה אחת']])
        text = [["גמ' תנן התם אמר להם הממונה מי היה כאן"]]
        self.assertEqual(ranges('Berakhot', text, index)[0, 0], set(range(1, 9)))

    def test_short_echo_of_immediate_mishnah_is_excluded(self):
        text = [['הכל מעריכין ונערכין', 'גמ׳ ״הכל מעריכין״ לאתויי מאי', 'אמר ליה ״הכל מעריכין״']]
        positions = ranges('Arakhin', text)
        self.assertEqual(positions[0, 1], {3,4})
        self.assertEqual(positions[0, 2], set(range(4)))

    def test_nazir_keeps_gemara_between_related_citations(self):
        index = defaultdict(list)
        _index_witness(index, 'Shabbat', [['במה מדליקין ובמה אין מדליקין אין מדליקין']])
        _index_witness(index, 'Nazir', [['הריני נזיר שלשים יום אם גילח יום שלשים לא יצא',
                                          'מי שנזר שתי נזירות מגלח את הראשונה']])
        text = [[] for _ in range(10)]
        text[2] = ['גמ׳'] + ['']*6 + [
            'ולפרוש כינויי ברישא תנא מההוא דסליק ההוא מפרש ברישא כדתנן '
            'במה מדליקין ובמה אין מדליקין ומפרש אין מדליקין ברישא']
        text[9] = ['']*6 + [
            'תנן הריני נזיר שלשים יום אם גילח יום שלשים לא יצא באומר שלימין',
            'תנן מי שנזר שתי נזירות מגלח את הראשונה בשלמא']
        mask = ranges('Nazir', text, index)
        # The second short echo on 2a is excluded separately by nazir-quotes.tsv.
        self.assertEqual(mask[2, 7], set(range(10)) | {15, 16, 17, 18})
        self.assertEqual(mask[9, 6], {0, 11, 12})
        self.assertEqual(mask[9, 7], {0, 8})

    def test_berakhot_second_chapter_citations(self):
        text = [[] for _ in range(27)]
        text[24] = ['גמ׳'] + ['']*27 + ['ורבנן סברי לה כמאן דאמר לא השמיע לאזנו יצא']
        text[25] = ['']*25 + ['בפרקים שואל וכו׳', 'א '*21+'ובאמצע שואל מפני היראה ומשיב',
                              '', 'חסורי מחסרא והכי קתני '+'א '*31]
        text[26] = ['ובפרקים שואל מפני הכבוד ומשיב שלום לכל אדם', 'תניא נמי הכי']
        mask = ranges('Berakhot', text)
        self.assertEqual(mask[24,28],set(range(5)))
        self.assertFalse(mask[25,25])
        self.assertEqual(mask[25,26],set(range(21)))
        self.assertEqual(mask[25,28],set(range(4)))
        self.assertFalse(mask[26,0])
        self.assertEqual(mask[26,1],{0,1,2})

    def test_berakhot_15a_baraita_keeps_the_attribution(self):
        text = [[] for _ in range(29)]
        text[28] = ['גמ׳']+['']*20+['א '*13+'דתנן רבי יהודה אומר משום רבי אלעזר בן עזריה הקורא את שמע']
        index = defaultdict(list)
        _index_witness(index, 'Megillah', [['רבי יהודה אומר משום רבי אחרים']])
        self.assertEqual(ranges('Berakhot',text,index)[28,21],set(range(25)))
