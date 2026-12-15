"""List gaps and conflicting evidence for first readings, without adjudicating them."""

import argparse
from collections import Counter
import csv
import json
from pathlib import Path

from build_bavli import TRACTATES
from build_lexicon import APP, reference
from gemara_analysis import sublemma
from gemara_berakhot import incomplete
from gemara_comparison import skeleton
from gemara_eruvin import Comparison
from gemara_evidence import book_slug, head, js_value
from gemara_sources import academy_check
from gemara_verb_review import at_unit


def findings(first, academy, grammar):
    if not first:
        return ['Ohne Analyse']
    lemma, morph, _, gloss, role, *_ = first
    issues = []
    if not lemma or incomplete(morph):
        issues.append('Formanalyse unvollständig')
    elif not gloss or not role:
        issues.append('Glosse oder Funktion fehlt')
    if morph.startswith('A') and any(part.startswith('VN') for part in morph[1:].split('/')):
        issues.append('Hebräisches Nifal mit aramäischer Sprachkennung')
    if gloss.endswith(('. Vergleiche', '-')):
        issues.append('Glosse möglicherweise abgeschnitten')
    if academy in ('Anderer Lemmaansatz', 'Verbmerkmale abweichend'):
        issues.append('Maʾagarim · ' + academy)
    if grammar in ('Abweichende Merkmale', 'Abweichender Lemmaansatz', 'Andere Sprachzuordnung'):
        issues.append('Formtabelle · ' + grammar)
    return issues


# A final letter takes its medial form before the emphatic ending, e.g. טעם / טעמא.
MEDIAL = str.maketrans('ךםןףץ', 'כמנפצ')


def comparison_focus(lemma, morph, academy, evidence, grammar, match):
    """Describe the contrast without suppressing a finding or deciding which reading wins."""
    focus = []
    pos = next((p for p in reversed(morph[1:].split('/')) if not p.startswith('S')), '')
    if academy in ('Anderer Lemmaansatz', 'Verbmerkmale abweichend'):
        base = sublemma(lemma)
        other = sublemma(head(evidence))
        if ' | ' in evidence:
            focus.append('Mehrere Akademieansätze')
        elif academy == 'Verbmerkmale abweichend':
            if 'בינוני' in evidence and pos.startswith(('N', 'Aa')):
                focus.append('Nomen und Partizip' if pos.startswith('N') else 'Adjektiv und Partizip')
            else:
                focus.append('Verbform' if pos.startswith('V') else 'Wortart und Verbansatz')
        elif pos.startswith('Ac') and {base, other} in (
                {'אחד', 'אחת'}, {'שנים', 'שתים'}, {'שלש', 'שלשה'}, {'ארבע', 'ארבעה'},
                {'חמש', 'חמשה'}, {'שש', 'ששה'}, {'שבע', 'שבעה'},
                {'תשע', 'תשעה'}, {'עשר', 'עשרה'}):
            focus.append('Grundform des Zahlworts')
        elif (base, other) in {('לפי', 'פה'), ('כדי', 'די'), ('מיד', 'יד'), ('בשביל', 'שביל'),
                              ('בלבד', 'בד'), ('משום', 'שום'), ('להלן', 'הלן')}:
            focus.append('Fester Ausdruck und Einzelbestandteil')
        else:
            focus.append('Grundform im Satz prüfen')
    if grammar == 'Andere Sprachzuordnung':
        focus.append('Hebräische Analyse und aramäische Vergleichsform')
    elif grammar == 'Abweichender Lemmaansatz' and match:
        expected, codes = match[:2]
        base = skeleton(lemma)
        if (pos.startswith('Nc') and pos.endswith('d') and morph in codes
                and base[:-1] + base[-1:].translate(MEDIAL) + 'א' == expected):
            focus.append('Grundform mit oder ohne finales א im Status emphaticus')
        elif expected.count('/') != lemma.count('/'):
            focus.append('Unterschiedliche Morphemgliederung')
        else:
            focus.append('Grundform der aramäischen Vergleichsform')
    elif grammar == 'Abweichende Merkmale':
        focus.append('Flexion oder Subjektklitikon')
    return ' | '.join(focus)


def context(words, i, size=5):
    """Stop at excluded words and segment boundaries, even for repeated forms."""
    start = end = i
    while start > max(0, i - size) and words[start - 1]:
        start -= 1
    while end < min(len(words) - 1, i + size) and words[end + 1]:
        end += 1
    return ' '.join([*words[start:i], '⟦' + words[i] + '⟧', *words[i + 1:end + 1]])


def scan(title, comparison, writer):
    slug = book_slug(title)
    cards = js_value(APP / 'gemara' / (slug + '.js'), '{"title":')
    book = js_value(APP / 'bavli-maagarim' / (slug + '.js'), '{"title":')
    if cards['title'] != title or book['title'] != title or cards['textHash'] != book['textHash']:
        raise ValueError(f'Source mismatch in {title}')
    stats = Counter()
    for addr in sorted(cards['units'], key=json.loads):
        ids = cards['units'][addr]
        reviewed = at_unit(cards, addr)
        data = book['units'][addr]
        if len(ids) != data[0]:
            raise ValueError(f'Length mismatch in {title} {addr}')
        records = {row[0]: book['readings'][row[1]] for row in data[2]}
        words = [cards['readings'][idx][0] if idx else '' for idx in ids]
        for i, idx in enumerate(ids):
            if not idx:
                continue
            word, status, options, _ = reviewed.get(str(i), cards['readings'][idx])
            first = options[0] if options else None
            lemma, morph, _, gloss, role, _, subject = first or ('',) * 7
            academy, evidence = academy_check(records.get(i), lemma, morph) if lemma else ('', '')
            grammar, refs, pages = comparison.compare_form(word, lemma, morph, subject)
            issues = findings(first, academy, grammar)
            stats['Stellen'] += 1
            stats['Lokaler Form- oder Paradigmentreffer'] += bool(refs or pages)
            stats['Maʾagarim · Grundform vergleichbar'] += academy.startswith('Grundform')
            if not issues:
                continue
            stats['Stellen mit Hinweis'] += 1
            stats.update(issues)
            ref = reference('bavli', addr) + '.' + str(i + 1)
            match = comparison.grammar.get(word)
            expected = ' '.join([match[0], ', '.join(match[1]), match[2], *match[3]]) if match else ''
            decision = ''
            if str(i) in reviewed:
                if status in ('verb-open', 'source-open'):
                    decision = 'offen'
                elif status in ('verb-fix', 'source-fix', 'source-uncertain'):
                    decision = 'korrigiert'
                else:
                    decision = 'beibehalten'
            verb = str(i) in cards.get('verbReviews', {}).get(addr, {})
            writer.writerow([title, ref, word, context(words, i), lemma, morph, subject, gloss,
                             role, cards['labels'][status], len(options), ' | '.join(issues),
                             evidence, expected, refs, pages,
                             comparison_focus(lemma, morph, academy, evidence, grammar, match),
                             decision if verb else '', '' if verb else decision])
    return stats


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    comparison = Comparison()
    total = Counter()
    with args.output.open('w', encoding='utf-8', newline='') as out:
        writer = csv.writer(out, delimiter='\t', lineterminator='\n')
        writer.writerow(['Traktat', 'Stelle', 'Wort', 'Kontext', 'Grundform', 'Code', 'Subjekt',
                         'Glosse', 'Funktion', 'Status', 'Lesarten', 'Hinweise', 'Maʾagarim',
                         'Aramäische Formtabelle', 'Formbeleg', 'Paradigma (Siegal S.)', 'Prüfschwerpunkt', 'KI-Verbvergleich',
                         'KI-Grundform- und Formvergleich'])
        for title in TRACTATES.values():
            stats = scan(title, comparison, writer)
            total.update(stats)
            print(title, dict(stats), flush=True)
    print('Gesamt', dict(total))


if __name__ == '__main__':
    main()
