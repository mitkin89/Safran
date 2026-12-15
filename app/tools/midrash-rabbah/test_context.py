import csv
import unittest

from build_context import OUTPUT, SOURCE, academy, build, render


class BereshitContext(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.book = academy()
        with SOURCE.open(encoding='utf-8', newline='') as f:
            cls.rows = list(csv.DictReader(f, delimiter='\t'))

    def test_published_readings_and_addresses(self):
        data = build(self.rows, self.book)
        self.assertEqual(len(data['units']), 15)
        self.assertEqual(sum(map(len, data['units'].values())), 2446)
        self.assertEqual(render(data), OUTPUT.read_text(encoding='utf-8'))

    def test_rejects_moved_or_malformed_readings(self):
        for field, value in [('ref', '1:1.2'), ('word', 'אחר'), ('role', '?'),
                             ('subject', 'XYZ'), ('morph', 'HC/Ncmsa'), ('note', '')]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                build([dict(self.rows[0], **{field: value}), *self.rows[1:]], self.book)
        for rows in (self.rows[:-1], self.rows + self.rows[:1]):
            with self.assertRaises(ValueError):
                build(rows, self.book)

    def test_rejects_another_edition(self):
        with self.assertRaisesRegex(ValueError, 'edition'):
            build(self.rows, self.book, [['רבי']])
