"""Small TEI fixtures for the Vienna reader. Run with unittest discover."""
import unittest

from build_vienna import parse, span_aliases


def unit(body, number=1):
    return f'<ab xml:id="ref-t.2.1.1.{number}">{body}</ab>'


def word(body, number=1):
    return f'<w xml:id="ref-t.2.1.1.1.{number}" corresp="S00040.xml">{body}</w>'


def readings(xml):
    return [row[2] for row in parse(xml)['2.1']]


class ViennaSpans(unittest.TestCase):
    def test_both_prefix_directions_and_all_types(self):
        for start, end in [('wit', 'S00040'), ('S00040', 'wit')]:
            for tag, kind, expected in [('del', 'del', 'א⟦ב⟧ג'), ('add', 'add', 'א⸂ב⸃ג'),
                                        ('damage', 'gap', 'א[ב]ג')]:
                with self.subTest(start=start, tag=tag):
                    body = f'א<{tag}Span spanTo="#{start}.tt4"/>ב<anchor type="{kind}" xml:id="{end}.tt4"/>ג'
                    xml = unit(word(body) + word('דה', 2))
                    self.assertEqual(readings(xml), [expected, 'דה'])

    def test_multiword_span_and_exact_target_take_precedence(self):
        start = word('<delSpan spanTo="#wit.tt1"/>א')
        middle = word('ב<anchor xml:id="S00040.tt1" type="del"/>ג', 2)
        end = word('ד<anchor xml:id="wit.tt1" type="del"/>ה', 3)
        self.assertEqual(readings(unit(start + middle + end)), ['⟦א⟧', '⟦בג⟧', '⟦ד⟧ה'])
        self.assertEqual(readings(unit(start + middle)), ['⟦א⟧', '⟦ב⟧ג'])

    def test_uncertain_endpoints_never_aliased(self):
        start = '<addSpan spanTo="#S00040.tt2"/>'
        end = '<anchor type="add" xml:id="wit.tt2"/>'
        for xml in [unit(start + end + end), unit(start + start + end), unit(end + start),
                    unit(start) + unit(end, 2), unit(start + end.replace('add', 'del')),
                    unit(start + start.replace('S00040', 'wit') + end),
                    unit((start + end).replace('tt2', 'other'))]:
            with self.subTest(xml=xml):
                self.assertEqual(span_aliases(xml), {})

    def test_damage_ends_at_directly_referenced_punctuation(self):
        body = '<damageSpan spanTo="#S00040.fghijk"/><pc type="unitEnd" xml:id="S00040.fghijk"/>'
        self.assertEqual(readings(unit(body + word('ליו'))), ['ליו'])


if __name__ == '__main__':
    unittest.main()
