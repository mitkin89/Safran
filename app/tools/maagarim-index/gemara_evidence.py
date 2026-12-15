"""Build comparison indices using only eligible Gemara positions and biblical anchors."""
from collections import Counter, defaultdict
from functools import lru_cache
import csv
import json
from pathlib import Path
import re

from build_lexicon import APP, books, normalize, reference, shared
import build_maagarim as bm
from gemara_boundaries import quote_index, ranges
from gemara_bible import matches

HERE = Path(__file__).parent / 'gemara'


def book_slug(title):
    return re.sub('[^a-z0-9]+', '-', title.lower()).strip('-')


def table(name):
    with (HERE / (name+'.tsv')).open(encoding='utf-8') as file:
        yield from csv.DictReader(file, delimiter='\t')


def js_value(path, start):
    text = path.read_text(encoding='utf-8')
    return json.JSONDecoder().raw_decode(text[text.index(start):])[0]


@lru_cache(maxsize=250000)
def clean(word):
    return normalize(word).rstrip('״"')


def prepare(cache):
    """Emit every address with a mask, so omitted positions can never shift an analysis."""
    quotes = quote_index(cache)
    for _, book, text in books(cache, 'bavli'):
        title = book['title']
        allowed = ranges(title, text, quotes)
        rows = {}
        for address, unit in book['units'].items():
            page, line = json.loads(address)
            safe = allowed[page, line]
            if not safe:
                continue
            raw = text[page][line]
            visible = ''.join(bm.visible_pieces(raw))
            tokens = list(bm.TOKEN.finditer(visible))
            words = [m.group() for m in tokens]
            if words != shared.words(raw) or len(words) != unit[0] or shared.fingerprint(map(shared.key, words)) != unit[1]:
                raise ValueError((title, address))
            # The blank token breaks biblical and context windows at each excluded position.
            masked = [w if i in safe else '' for i, w in enumerate(words)]
            stops = {i for i in range(1, len(tokens))
                     if visible[tokens[i-1].end():tokens[i].start()].strip(' \t\r\n\u00a0־')
                     or words[i-1].endswith(('״','"'))}
            rows[address] = (masked, stops, matches(masked))
        yield book, rows


def pilot(rows):
    data = js_value(APP/'bavli-morph.js', '{"version":')
    by_ref = defaultdict(list)
    for occ in data['occurrences']:
        by_ref[occ['ref']].append(occ)
    result = {}
    for address, (words, _, _) in rows.items():
        ref = 'Berakhot '+reference('bavli', address)
        if ref not in by_ref:
            continue
        occ = by_ref[ref]
        if len(occ) != len(words):
            raise ValueError(ref)
        for i, (word, entry) in enumerate(zip(words, occ)):
            if not word:
                continue
            parts = bm.TOKEN.findall(entry['word'])
            if len(parts) != 1 or normalize(parts[0]) != normalize(word):
                raise ValueError((ref, i))
            e = data['lexicon'][entry['id']]
            result[address, i] = e
    return result


def neighborhoods(words, stops, i):
    """Return up to three pointed forms on each side, stopping at punctuation."""
    a = b = i
    while a > max(i-3, 0) and a not in stops and words[a-1]:
        a -= 1
    while b < min(i+3, len(words)-1) and b+1 not in stops and words[b+1]:
        b += 1
    return words[a:i], words[i+1:b+1]


def windows(left, word, right):
    for a, b in ((2,2),(1,2),(2,1),(1,1),(0,2),(2,0)):
        if len(left) >= a and len(right) >= b:
            yield left[len(left)-a:], word, right[:b]


def head(label):
    if '[צירוף מילים]' in label:
        return ''
    match = re.match(r"[א-ת][א-ת\u0591-\u05c7׳״'’]*", label)
    return match[0] if match else ''


def evidence(books_rows):
    """Use only the actual lemma at direct Academy positions, never guesses from other runs."""
    distinct, examples = defaultdict(Counter), {}
    phrases = {}
    pilot_forms = defaultdict(dict)
    direct = {}
    for book, rows in books_rows:
        title = book['title']
        if title == 'Berakhot':
            direct = pilot(rows)
        for address, (raw, stops, bible) in rows.items():
            ref = title+' '+reference('bavli', address)
            words = tuple(map(clean, raw))
            for i, rid, *_ in book['units'][address][2]:
                w = words[i]
                _, items, variant, rule = book['readings'][rid]
                if not w or variant or rule or len(items) != 1 or not int(items[0][1]):
                    continue
                label, code, root = items[0]
                lemma = head(label)
                if not lemma or not re.search('[\u05b0-\u05bc\u05c7]', w):
                    continue
                pair = (lemma, code)
                distinct[w][pair] += 1
                examples.setdefault((w, pair), ref)
            if title != 'Berakhot':
                continue
            for i, w in enumerate(words):
                entry = direct.get((address,i))
                if not entry or entry['status'] != 'reviewed' or not entry.get('morph') or not entry.get('lemma'):
                    continue
                pair = entry['lemma'], entry['morph']
                pilot_forms[w].setdefault(pair, ref)
                left, right = neighborhoods(words, stops, i)
                for key in windows(left, w, right):
                    old = phrases.get(key, (pair, ref))
                    phrases[key] = old if old and old[0] == pair else None
    comparisons = {}
    for w, counts in distinct.items():
        if len(counts) != 1:
            continue
        pair, n = counts.most_common(1)[0]
        if n >= 3:
            comparisons[w] = (pair[0], pair[1], n, examples[w, pair])
    return direct, dict(pilot_forms), phrases, comparisons
