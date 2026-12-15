"""Gemara word positions in the Sefaria merged Bavli, using original zero-based indices.

Section headings determine the text layer. Parallel wording alone is not
grounds to exclude a baraita. An optional index also detects explicit תנן
citations with a matching Mishnah witness. It cannot catch every paraphrase.
"""
from collections import defaultdict
from difflib import SequenceMatcher
import csv
import json
from pathlib import Path

from build_bavli import TRACTATES
from build_lexicon import shared
import build_maagarim as bm


# The only two ranges where the bundled Sefaria 'mishnah in talmud' links
# overlap a Gemara heading (including the bracketed heading in Sotah).
# Keep the introductory תנו רבנן outside the overlapping quotation.
OVERLAPS = {
    ('Pesachim', 110, 1): ('Pesachim 4:9', 3),
    ('Pesachim', 110, 2): ('Pesachim 4:9', 0),
    ('Sotah', 96, 16): ('Sotah 9:15', 3),
    ('Sotah', 96, 17): ('Sotah 9:15', 0),
    ('Sotah', 96, 18): ('Sotah 9:15', 0),
    ('Sotah', 97, 0): ('Sotah 9:15', 0),
    ('Sotah', 97, 1): ('Sotah 9:15', 0),
    ('Sotah', 97, 2): ('Sotah 9:15', 0),
}
INTRO = frozenset('תנן דתנן והתנן ותנן כדתנן מדתנן לכדתנן והדתנן דהתנן וכדתנן'.split())


def _layers(title, text):
    # Every tractate starts in Mishnah, including those without a מתני׳ heading.
    layer = 'mishnah'
    for page, lines in enumerate(text):
        for line, raw in enumerate(lines):
            words = tuple(shared.key(w).rstrip('"') for w in shared.words(raw))
            overlap = OVERLAPS.get((title, page, line))
            labels = []
            for i, word in enumerate(words):
                if word in ("גמ'", "מתני'"):
                    layer = 'gemara' if word == "גמ'" else 'mishnah'
                    labels.append('marker')
                elif word == 'הדרן' and (not i or words[i+1:i+2] in (('עלך',), ('עליך',))):
                    # הדרן also occurs as an ordinary verb in the Gemara.
                    layer = 'closing'
                    labels.append(layer)
                elif overlap and i >= overlap[1]:
                    labels.append('overlap')
                else:
                    labels.append(layer)
            yield (page, line), words, labels
            if layer == 'closing':
                # A new chapter can lack the מתני׳ heading, as in Tamid 32b.
                layer = 'mishnah'


def _index_witness(index, title, text):
    run = []

    def store():
        for i in range(len(run)-3):
            index[tuple(run[i:i+4])].append((run, i))

    for _, words, labels in _layers(title, text):
        for word, label in zip(words, labels):
            if label in ('mishnah', 'overlap'):
                run.append(word)
            elif run:
                store()
                run = []
    store()


def quote_index(cache):
    """Build once before scanning the 37 tractates. Uses only embedded Mishnah text."""
    index = defaultdict(list)
    for title in TRACTATES.values():
        doc = json.loads((Path(cache) / (title+'.json')).read_text(encoding='utf-8'))
        if doc['title'] != title:
            raise ValueError(title)
        _index_witness(index, title, doc['text'])
    return index


def _quote_size(words, index):
    # The first four words must match verbatim. Allow short internal variant
    # spans only between matching passages, never extend the end by guessing.
    best = 0
    for run, i in index.get(tuple(words[:4]), ()):
        witness = run[i:i+len(words)+10]
        end = 4
        while end < min(len(words), len(witness)) and words[end] == witness[end]:
            end += 1
        tail = SequenceMatcher(None, words[end:], witness[end:], autojunk=False)
        x = y = 0
        for a, b, n in tail.get_matching_blocks():
            if n < 2:
                continue
            if a-x > 4 or b-y > 5 or max(a-x, b-y) > n+1:
                break
            x, y = a+n, b+n
        best = max(best, end+x)
    return best


def _echoes(raw, words, witness):
    """Quoted lemma from the preceding Mishnah, often before a Gemara question."""
    if not witness or '״' not in raw:
        return
    line = ''.join(bm.visible_pieces(raw))
    tokens = list(bm.TOKEN.finditer(line))
    if len(tokens) != len(words):
        return
    start = None
    for i, match in enumerate(tokens):
        before = line[tokens[i-1].end() if i else 0:match.start()]
        if '״' in before:
            start = i
        if start is None or not match.group().endswith('״'):
            continue
        a, start = start, None
        prev = words[a-1] if a else ''
        if prev not in ('', "גמ'", 'דקתני', 'קתני', 'מאי', 'הי'):
            continue
        if a == i and prev not in ("גמ'",'דקתני','קתני'):
            continue
        chunk = words[a:i+1]
        if any(tuple(witness[j:j+len(chunk)]) == chunk for j in range(len(witness)-len(chunk)+1)):
            yield from range(a,i+1)


def ranges(title, text, quotes=None):
    """Map every (page, line) to the original token indices eligible for analysis."""
    result = {}
    run = []

    def exclude_citations():
        keys = [w for w, _, _ in run]
        for j, word in enumerate(keys):
            if word not in INTRO:
                continue
            start = j+1
            if start < len(keys) and keys[start] in ('התם', 'נמי', 'הכי'):
                start += 1
            size = _quote_size(keys[start:start+160], quotes)
            if title == 'Nazir':
                # Fuzzy matching can bridge adjacent quotations. Retain the
                # Gemara's ומפרש on 2a and its answer and next תנן on 5b.
                if (run[j][1:] == ((2, 7), 9) and
                        keys[start:start+8] == 'במה מדליקין ובמה אין מדליקין ומפרש אין מדליקין'.split()):
                    size = min(size, 5)
                if (run[j][1:] == ((9, 6), 0) and
                        keys[start+8:start+13] == 'לא יצא באומר שלימין תנן'.split()):
                    size = min(size, 10)
            for _, addr, i in run[start:start+size]:
                result[addr].discard(i)
        run.clear()

    witness, preceding = [], None
    for addr, words, labels in _layers(title, text):
        result[addr] = {i for i, label in enumerate(labels) if label == 'gemara'}
        for word, label in zip(words, labels):
            if label == 'mishnah':
                if preceding != label:
                    witness = []
                witness.append(word)
            if label != 'marker':
                preceding = label
        if result[addr]:
            result[addr].difference_update(_echoes(text[addr[0]][addr[1]], words, witness))
        if quotes is not None:
            for i, (word, label) in enumerate(zip(words, labels)):
                if label == 'gemara':
                    run.append((word, addr, i))
                elif run:
                    exclude_citations()
    if run:
        exclude_citations()
    # Explicit resumptions of Tamid 5:1, Berakhot 1:4 and 6:2 on 11b–12a.
    # These are too short or too far from the original citation for INTRO.
    # Berakhot 2:3 on 13a, the cited heading of 2:1, the quotation
    # after אימא סיפא and the expanded restatement on 13b–14a.
    # Retain חסורי מחסרא והכי קתני and the separate baraita on 14a.
    if title == 'Berakhot':
        # The short quotations were checked with the surrounding discussion.
        # One-based positions refer to the unchanged, tokenised Safran edition.
        with (Path(__file__).parent/'gemara'/'citations.tsv').open(encoding='utf-8') as f:
            for r in csv.DictReader(f, delimiter='\t'):
                daf = r['daf']
                page = (int(daf[:-1])-1)*2 + int(daf[-1]=='b')
                line = int(r['segment'])-1
                if (page,line) not in result:
                    continue
                start, end = int(r['start'])-1, int(r['end'])
                words = shared.words(text[page][line])
                if end <= len(words) and all(shared.key(words[j]) == shared.key(r[key])
                                               for j,key in ((start,'first'),(end-1,'last'))):
                    result[page,line].difference_update(range(start,end))
        for addr, skip in {
            (21,20): {1,2,17,18},
            (22,3): set(range(13)),
            (22,8): set(range(6)) | {7,8},
            (22,9): {0,1,2} | set(range(22,28)) | set(range(30,38)),
            (24,28): set(range(5,9)),
            (25,25): {0,1,2},
            (25,26): set(range(21,26)),
            (25,28): set(range(4,35)),
            (26,0): set(range(8)),
            (26,12): set(range(3,8)),
            (26,19): set(range(5)),
            (26,20): set(range(10,16)),
            (27,10): set(range(10)),
            (27,14): set(range(10,23)),
            (27,18): set(range(12,20)),
            (28,10): set(range(2,12)),  # Terumot 1:2
            (28,11): set(range(2,6)),
            (28,23): set(range(2,15)),  # Megillah 2:4
            (29,1): {4},
            (29,3): set(range(8,12)),
            (29,4): set(range(12,42)),
            (30,1): set(range(5)),  # Berakhot 2:3
            (30,19): set(range(4)),  # Berakhot 2:5
            (31,8): set(range(4)),  # Berakhot 2:7
            (32,7): set(range(37,45)),  # Menachot 13:11
            (33,6): set(range(16,47)),  # Pesachim 4:5
            (33,5): set(range(5)),  # Berakhot 2:8
            (33,15): {1,2},  # Berakhot 3:1
            (36,8): set(range(9,45)),  # Eduyot 5:6
            (56,12): set(range(6)),  # Berakhot 4:3
        }.items():
            if addr in result:
                result[addr].difference_update(skip)
        # The attribution in 15a:22 resembles a Mishnah formula, but
        # introduces the same baraita as דתניא on 15b:10.
        if (28,21) in result:
            line = shared.words(text[28][21])
            if [shared.key(w) for w in line[13:22]] == 'דתנן רבי יהודה אומר משום רבי אלעזר בן עזריה'.split():
                result[28,21].update(range(14,19))
    return result
