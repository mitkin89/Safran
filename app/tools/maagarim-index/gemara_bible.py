"""Conservative OSHB comparisons for an already isolated Gemara segment.

A hit describes the biblical witness, not a decision about the Bavli syntax.
"""
from functools import lru_cache
import json
from pathlib import Path
import re
import unicodedata

APP = Path(__file__).resolve().parents[2]
SPAN = re.compile(r'<span class="w" data-l="([^"]*)" data-m="([^"]*)">([^<]*)</span>')
PREFIX = dict(c='ו', d='ה', l='ל', b='ב', k='כ', m='מן', i='ה', s='ש')
CLEAN = re.compile(r'[^א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7]')
VOWEL = re.compile('[\u05b0-\u05bb\u05c7]|וּ')
INITIAL = re.compile('^([בגדכפת][\u05b0-\u05bb]*)\u05bc')


@lru_cache(maxsize=160000)
def _key(word):
    # Only initial bgdkpt may lose a dagesh lene after a vowel.
    text = CLEAN.sub('', unicodedata.normalize('NFD', word))
    return INITIAL.sub(r'\1', text) if VOWEL.search(text) else ''


def _lemma(lex, code, entries):
    if not code.startswith('H'):
        return None
    ids = lex.split('/')
    if len(ids) != sum(not c.startswith('S') for c in code[1:].split('/')):
        return None
    parts = []
    for key in ids:
        if key in PREFIX:
            parts.append(PREFIX[key])
        elif key in entries:
            head = re.sub('[\u0591-\u05c7]', '', entries[key][0])
            if not re.fullmatch('[א-ת]+', head):
                return None
            parts.append(head)
        else:
            return None
    return '/'.join(parts)


@lru_cache(maxsize=1)
def _index():
    js = (APP / 'oshb-lemmas.js').read_text(encoding='utf-8')
    entries = json.JSONDecoder().raw_decode(js.split('window.OSHB_LEMMAS=', 1)[1])[0]
    paths = sorted((APP / 'bundled' / 'own').glob('*/he/Westminster*OSHB*.json'))
    if len(paths) != 39:
        raise ValueError('All 39 OSHB books are needed to check uniqueness')
    index, verses, lexicon, exact = {}, [], {}, {}
    for path in paths:
        book = json.loads(path.read_text(encoding='utf-8'))
        for ch, chapter in enumerate(book['text'], 1):
            for num, verse in enumerate(chapter, 1):
                if not verse or not isinstance(verse, str) or re.search('[א-ת]', SPAN.sub('', verse)):
                    continue
                source = []
                ref = f"{book['title']} {ch}:{num}"
                for lex, code, word in SPAN.findall(verse):
                    pair = (lex, code)
                    if pair not in lexicon:
                        head = _lemma(lex, code, entries)
                        lexicon[pair] = (head, code) if head else None
                    source.append((_key(word), lexicon[pair]))
                    if lexicon[pair]:
                        w = CLEAN.sub('', unicodedata.normalize('NFD', word))
                        if VOWEL.search(w):
                            exact.setdefault(w,{}).setdefault(lexicon[pair], 'OSHB · '+ref)
                verses.append((ref, source))
                for i in range(len(source)-3):
                    keys = tuple(a for a, _ in source[i:i+4])
                    if all(keys):
                        index[keys] = None if keys in index else (len(verses)-1, i)
    return index, verses, exact


def pointed_forms():
    return _index()[2]


def matches(words):
    """Return token index -> (segmented lemma, OSHB code, source verse)."""
    if len(words) < 4:
        return {}
    index, verses, _ = _index()
    keys = tuple(map(_key, words))
    result = {}
    for i in range(len(keys)-3):
        hit = index.get(keys[i:i+4])
        if hit is None:
            continue
        verse, j = hit
        ref, source = verses[verse]
        readings = [analysis for _, analysis in source[j:j+4]]
        if all(readings):
            for k, reading in enumerate(readings, i):
                value = (*reading, ref)
                if result.setdefault(k, value) != value:
                    result[k] = None
    return {i: value for i, value in result.items() if value is not None}
