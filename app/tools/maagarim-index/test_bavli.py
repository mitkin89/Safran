import unittest
from unittest.mock import patch

from build_bavli import daf_index, daf_label, shared, source


class Bavli(unittest.TestCase):
    def test_daf_addresses(self):
        for marker, label in [("ב, עמ' א", '2a'), ("כה, עמ' ב", '25b'), ("קעה, עמ' א", '175a')]:
            self.assertEqual(daf_label(daf_index(f'<דף {marker}>')), label)
        self.assertIsNone(daf_index('<~>'))

    def test_marker_inside_paragraph_preserves_positions(self):
        mm = '001001002020 00'

        def rows(cache, work, on_marker):
            for pos, side in [(1,'א'), (13,'ב')]:
                on_marker(mm, f"<דף ב, עמ' {side}>")
                yield 'Oxford', (mm, pos+1, (), (), ())

        with patch.object(shared, 'academy_rows', rows):
            words, witnesses, pages = source(None, 80001)
        self.assertEqual(witnesses[mm], 'Oxford')
        self.assertEqual([words[j][1] for j in pages[2]], [2])
        self.assertEqual([words[j][1] for j in pages[3]], [14])


if __name__ == '__main__':
    unittest.main()
