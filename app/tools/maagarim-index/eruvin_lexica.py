"""Reproducible search hints, kept separate from grammar references and readings."""
from collections import defaultdict
import gzip
import html
import json
import re

from build_lexicon import APP, DICTS, VOWELS, lexica
from gemara_analysis import sublemma
from gemara_evidence import clean
from gemara_shabbat_context import plain

AUTHORS = ('Jastrow', 'Levy', 'Krauss')
CITE = re.compile(r'\bb?Er(?:ub|uw|uv)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
PESACHIM = re.compile(r'\bb?Pes(?:ach)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
YOMA = re.compile(r'\bb?(?:Yoma|Jom(?:a)?)\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
SUKKAH = re.compile(r'\bb?Su(?:cc?|kk?)(?:ah?)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
BEITZAH = re.compile(r'\bb?Be(?:ts|za?|itzah)\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
ROSH_HASHANAH = re.compile(r'\bb?R(?:osh|\.)\s*(?:Hash(?:anah)?|hasch)\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
TAANIT = re.compile(r'\bb?Taan(?:it)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
MEGILLAH = re.compile(r'\bb?Meg(?:illah)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
MOED_KATAN = re.compile(r'\bb?M(?:oed|\.)\s*K(?:at(?:an)?)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
CHAGIGAH = re.compile(r'\bb?(?:Ch|Ḥ)ag(?:igah)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
YEVAMOT = re.compile(r'\bb?(?:Yevamot|[YJ]eb)\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
KETUBOT = re.compile(r'\bb?Ket(?:ubot|h(?:ub)?)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
NEDARIM = re.compile(r'\bb?Ned(?:ar(?:im)?)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
NAZIR = re.compile(r'\bb?Na[zs](?:ir)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
SOTAH = re.compile(r'\bb?Sot(?:ah?)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
GITTIN = re.compile(r'\bb?Git(?:t(?:in)?)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')
KIDDUSHIN = re.compile(r'\bb?Kid(?:d(?:ushin|uschin)?)?\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')


def tractate(abbreviation):
    return re.compile(r'\bb?(?:' + abbreviation + r')\.?\s*(\d{1,3})\s*([ᵃᵇab])(?![A-Za-z])')


BAVA_KAMMA = tractate(r'B(?:ava|\.)\s*[Kk]am(?:ma)?|B[kK]')
BAVA_METZIA = tractate(r'B(?:ava|\.)\s*[Mm]e(?:ts|tzia|z)|B[mM]')
BAVA_BATRA = tractate(r'B(?:ava|\.)\s*[Bb]at(?:h(?:ra?)?|ra)|B[bB]')
SANHEDRIN = tractate(r'Snh(?:dr)?|Sanh(?:edrin)?')
MAKKOT = tractate(r'Ma(?:cc?|kk?(?:ot)?)')
SHEVUOT = tractate(r'Shevuot|Sc?heb(?:u(?:oth)?)?')
AVODAH_ZARAH = tractate(r'Ab\.?\s*(?:Zar|sar)a?|Avodah Zarah|Az')
HORAYOT = tractate(r'Hor(?:aj(?:ot)?|ayot)?')
ZEVACHIM = tractate(r'(?:Zeb|Seb|Zev)(?:ach(?:im)?)?')
MENACHOT = tractate(r'Men(?:ach(?:oth?)?)?')
CHULLIN = tractate(r'(?:Ch|Ḥ)ull?(?:in)?')
BEKHOROT = tractate(r'Be(?:kh|ch)(?:or(?:oth?)?)?')
ARAKHIN = tractate(r'Ara(?:kh|ch)(?:in)?')
TEMURAH = tractate(r'Tem(?:urah?)?')
KERITOT = tractate(r'Ker(?:ith?|itot)?')
MEILAH = tractate(r'Me[iï]l(?:ah?)?')
TAMID = tractate(r'Tam(?:id)?')
NIDDAH = tractate(r'Nidd?(?:ah?)?')
OTHER = re.compile(r'(?:\b[YyJj]\.|\bTosef\w*\.?|\bTos\.)\s*$')


def citations(entry, pattern=CITE):
    text = html.unescape(re.sub('<[^>]*>', '', entry)).replace('\u200e', '')
    for m in pattern.finditer(text):
        if OTHER.search(text[max(0, m.start()-20):m.start()]):
            continue
        page = m[1] + {'ᵃ': 'a', 'ᵇ': 'b'}.get(m[2], m[2])
        snippet = re.split(r'[.;—]', text[m.end():m.end()+140], 1)[0]
        yield page, snippet


def triples(words):
    return zip(words, words[1:], words[2:])


class Lexica:
    def __init__(self, pattern=CITE):
        markers = {
            CITE: ('Er',), PESACHIM: ('Pes',), YOMA: ('Yoma', 'Jom'), SUKKAH: ('Suc', 'Suk'),
            BEITZAH: ('Bets', 'Bez', 'Beitz'), ROSH_HASHANAH: ('Hash', 'hasch'),
            TAANIT: ('Taan',), MEGILLAH: ('Meg',), MOED_KATAN: ('Kat', 'K.'), CHAGIGAH: ('Chag', 'Ḥag'),
            YEVAMOT: ('Yevamot', 'Yeb', 'Jeb'), KETUBOT: ('Ket',), NEDARIM: ('Ned',), NAZIR: ('Naz', 'Nas'),
            BAVA_KAMMA: ('Kam', 'kam', 'Bk', 'BK'), BAVA_METZIA: ('Met', 'met', 'Mez', 'mez', 'Bm', 'BM'),
            BAVA_BATRA: ('Bat', 'bat', 'Bb', 'BB'), SANHEDRIN: ('Snh', 'Sanh'), MAKKOT: ('Mac', 'Mak'),
            SHEVUOT: ('Sheb', 'Scheb', 'Shev'), AVODAH_ZARAH: ('Zar', 'sar', 'Az'), HORAYOT: ('Hor',),
            ZEVACHIM: ('Zeb', 'Seb', 'Zev'), MENACHOT: ('Men',), CHULLIN: ('Chul', 'Ḥul'),
            BEKHOROT: ('Bekh', 'Bech'), ARAKHIN: ('Arakh', 'Arach'), TEMURAH: ('Tem',),
            KERITOT: ('Ker',), MEILAH: ('Meïl', 'Meil'), TAMID: ('Tam',), NIDDAH: ('Nid',),
            SOTAH: ('Sot',), GITTIN: ('Git',), KIDDUSHIN: ('Kid',),
        }[pattern]
        _, self.heads = lexica()
        self.pages = defaultdict(set)
        self.phrases = defaultdict(set)
        for d, key in enumerate(DICTS):
            with gzip.open(APP / 'bundled' / 'dict' / (key + '.json.gz')) as stream:
                doc = json.load(stream)
            for i, entry in enumerate(doc['html']):
                if not any(marker in entry for marker in markers) or not doc['heads'][i]:
                    continue
                for page, snippet in citations(entry, pattern):
                    self.pages[d, i].add(page)
                    # No skipping English or German words, punctuation or abbreviations.
                    for group in triples(snippet.split()):
                        if all(re.fullmatch(r'[א-ת\u05b0-\u05bc\u05c1\u05c2\u05c7]+', w) for w in group):
                            phrase = tuple(map(plain, group))
                            self.phrases[page, phrase].add(AUTHORS[d] + ' · ' + doc['heads'][i][0])

    def lookup(self, page, words, i, lemma):
        word = clean(words[i])
        base = sublemma(lemma)
        pointed, cited, phrase = set(), set(), set()
        for d, index, head in self.heads.get(base, ()):
            label = AUTHORS[d] + ' · ' + head
            if VOWELS.search(word) and word == clean(head):
                pointed.add(label)
            if len(base) >= 3 and page in self.pages.get((d, index), ()):
                cited.add(label)
        for group in triples([plain(words.get(j, '')) for j in range(i-2, i+3)]):
            for source in self.phrases.get((page, group), ()):
                phrase.add(source + ' · ' + ' '.join(group))
        return tuple(' | '.join(sorted(found)) for found in (pointed, cited, phrase))
