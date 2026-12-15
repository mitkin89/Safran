"""Blind morphological comparison for a Gemara database.

The second tagger takes only pointed tokens and position gaps as input.
Training labels are silver data. Sources overlap with the original analysis,
so agreement is neither independent linguistic review nor proof of correctness.
"""

import argparse
from collections import Counter, defaultdict
from contextlib import closing
import csv
from functools import lru_cache
import io
from itertools import groupby
from math import log
from pathlib import Path
import re
import sqlite3
from zipfile import ZipFile, ZIP_DEFLATED

from gemara_berakhot import incomplete
from gemara_comparison import skeleton
from gemara_evidence import book_slug, clean, table
from gemara_pesachim import TITLES

TARGETS = ('Shabbat', 'Eruvin', *TITLES)


@lru_cache(maxsize=90000)
def features(w):
    letters = re.findall('[א-ת][^א-ת]*', w)
    vowels = ''.join(re.sub('[א-תּׁׂ]', '', letter) + '.' for letter in letters)
    shape = ''.join(ch for ch in w if ch not in 'ּׁׂ')
    return (
        shape,
        vowels,
        ''.join(letters[:1]) + vowels,
        vowels + ''.join(letters[-1:]),
        ''.join(letters[-2:]),
        ''.join(letters[:2]),
    )


def pos(code):
    stem = next((p for p in reversed(code[1:].split('/')) if not p.startswith('S')), '')
    return code[0] + stem[:1]


class Comparison:
    def __init__(self):
        self.forms = defaultdict(Counter)
        self.heads = defaultdict(Counter)
        self.patterns = defaultdict(Counter)
        self.transitions = defaultdict(Counter)
        self.prior = Counter()
        self.books = set()

    def training_description(self):
        return f'KI-Einzellesungen aus {len(self.books)} anderen Traktaten'

    def train(self, target):
        # No unprocessed book remains. Learn only from address-bound individual
        # readings in other tractates, never from the generated JS proposals.
        if target not in TARGETS or self.books:
            raise ValueError(f'Invalid target or already trained: {target}')
        for title in TARGETS:
            if title == target:
                continue
            slug = book_slug(title)
            previous = None
            for row in table(slug + '-passages'):
                segment, index = row['ref'].split('.')
                i = int(index)
                code = row['morph']
                if not row['lemma'] or row['lemma'] == '-' or code == '-' or incomplete(code):
                    previous = None
                    continue
                self.books.add(slug)
                w = clean(row['word'])
                self.forms[w][code] += 1
                self.heads[w, code][skeleton(row['lemma'])] += 1
                tag = pos(code)
                if previous and previous[:2] == (segment, i - 1):
                    self.transitions[previous[2]][tag] += 1
                self.prior[tag] += 1
                previous = segment, i, tag
        if not self.books:
            raise ValueError('No individual readings available for comparison')
        # Each distinct surface form gets one vote, so frequent function words
        # cannot swamp a productive morphological pattern.
        for w, counts in self.forms.items():
            best = counts.most_common(1)[0][0]
            for k, item in enumerate(features(w)):
                self.patterns[k, item][best] += 1

    @lru_cache(maxsize=50000)
    def proposals(self, w):
        if w in self.forms:
            return self.forms[w].most_common(5)
        scores = Counter()
        for k, (item, weight) in enumerate(zip(features(w), (40, 3, 7, 9, 2, 1))):
            counts = self.patterns.get((k, item))
            if counts:
                for code, n in counts.most_common(6):
                    scores[code] += weight * n / (counts.total() + 1)
        return scores.most_common(5)

    @lru_cache(maxsize=5000)
    def transition(self, prev, nxt):
        if not prev or not nxt:
            return 0
        row = self.transitions[prev]
        chance = self.prior[nxt] / self.prior.total()
        return 0.47 * log((row[nxt] + 20 * chance) / ((row.total() + 20) * chance))

    def predict(self, words):
        # Viterbi on adjacent language/part-of-speech pairs. An unknown
        # form without usable analogies interrupts the chain.
        scores = {'': 0}
        back = []
        for w in words:
            step = {}
            links = {}
            for code, weight in self.proposals(w) or [('', 1)]:
                tag = pos(code) if code else ''
                value, link = max(
                    (val + self.transition(prev, tag), prev) for prev, val in scores.items()
                )
                value += log(weight)
                if tag not in step or value > step[tag]:
                    step[tag] = value
                    links[tag] = (code, link)
            scores = step
            back.append(links)
        key = max(scores, key=scores.get)
        result = []
        for w, links in reversed(list(zip(words, back))):
            code, key = links[key]
            heads = self.heads.get((w, code), {})
            lemma = next(iter(heads)) if len(heads) == 1 else ''
            mode = 'Wortform' if w in self.forms else 'Formmuster' if code else 'offen'
            result.append((lemma, code, mode))
        return result[::-1]


def segments(db, title):
    query = """SELECT s.blatt,s.segment,s.wort_nr,s.wort FROM stelle s
    JOIN traktat t ON t.id=s.traktat_id WHERE t.titel=? ORDER BY s.id"""
    for _, rows in groupby(db.execute(query, (title,)), lambda r: r[:2]):
        span = []
        for row in rows:
            if span and row[2] != span[-1][2] + 1:
                yield span
                span = []
            span.append(row)
        if span:
            yield span


def compare(db, model, title, output):
    predictions = {}
    for span in segments(db, title):
        result = model.predict([clean(r[3]) for r in span])
        predictions.update(zip(span, result, strict=True))
    if not predictions:
        raise ValueError(f'No data for {title}')
    summary = Counter()
    query = """SELECT s.blatt,s.segment,s.wort_nr,s.wort,a.status,l.lemma,l.morph,l.bedeutung
    FROM stelle s JOIN traktat t ON t.id=s.traktat_id JOIN analyse a ON s.analyse_id=a.id
    LEFT JOIN lesart l ON a.id=l.analyse_id AND l.alternative=1 WHERE t.titel=? ORDER BY s.id"""
    writer = csv.writer(output, delimiter=';')
    writer.writerow(
        [
            'Blatt',
            'Segment',
            'Wort Nr.',
            'Wort',
            'Prüfstand',
            'Grundform',
            'Code',
            'Bedeutung',
            'Vergleichslemma',
            'Vergleichscode',
            'Basis',
            'Morphologie',
            'Grundformvergleich',
        ]
    )
    for r in db.execute(query, (title,)):
        head, code, mode = predictions.pop(r[:4])
        a = r[6]
        verdict = (
            'offen'
            if not code or not a
            else (
                'gleicher Code'
                if a == code
                else 'andere Merkmale' if pos(a) == pos(code) else 'andere Sprache oder Wortart'
            )
        )
        lex = 'offen' if not head or not r[5] else 'gleich' if skeleton(r[5]) == head else 'abweichend'
        writer.writerow((*r, head, code, mode, verdict, lex))
        summary[mode, verdict] += 1
    if predictions:
        raise ValueError('Missing database rows')
    return summary


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('database', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--title', choices=TARGETS, default='Shabbat')
    args = parser.parse_args()
    model = Comparison()
    model.train(args.title)
    with closing(sqlite3.connect(args.database.resolve().as_uri() + '?mode=ro', uri=True)) as db:
        with ZipFile(args.output, 'w', compression=ZIP_DEFLATED) as z:
            with z.open(args.title + '.csv', 'w') as stream, io.TextIOWrapper(
                stream, encoding='utf-8-sig', newline=''
            ) as text:
                print(compare(db, model, args.title, text))
