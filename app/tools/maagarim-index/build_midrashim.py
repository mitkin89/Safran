"""Align eight more Hebrew editions. Run with CACHE_DIR [--xlsx FILE], then node build.cjs."""
import argparse
from collections import Counter
from functools import partial
from pathlib import Path
import re

from build_collections import h, HERE
from build_maagarim import visible_pieces, TOKEN

COLLECTIONS = {
    'other-hebrew': {46000: 'Sefer Yetzirah'},
    'aggadic-midrash': {
        19000: 'Seder Olam Rabbah', 17000: 'Tanna DeBei Eliyahu Zuta',
        16000: 'Tanna DeBei Eliyahu Rabbah', 640000: 'Pirkei DeRabbi Eliezer',
        637000: 'Pesikta Rabbati', 712000: 'Midrash Tanchuma Buber', 773000: 'Midrash Tanchuma',
    },
}
EXTRA_SOURCES = {17000: (429000,)}
NOTES = [
    'Weitere Midraschim und Sefer Jezira · Automatischer Wortvergleich zwischen Sefaria und Maʾagarim',
    'Stellen und Wortnummern folgen dem hebräischen Sefaria-Haupttext (merged). Die letzte Spalte nennt den Textzeugen.',
    'Wortbeleg · Gleiche Konsonanten im Kontext. Schreibvarianten und aufgelöste Abkürzungen sind gesonderte Vorschläge.',
    'Sprachhinweis und Zitat · Maʾagarim gibt keine Grundform an. Offen · Keine eindeutige Zuordnung oder keine Parallelstelle.',
    'Elijahu Suta · Kapitel 1–15 unter Werk 17000. Kapitel 16–18 unter 429000 entsprechen Pirkei Derech Eretz im Anhang.',
    'Tanchuma und Tanchuma Buber sind getrennte Ausgaben. Für Buber sind nur Teile des Textes bei Maʾagarim nachgewiesen.',
    'Die Zählung in Sefer Jezira und Pessikta Rabbati weicht ab. Die Links führen zum jeweiligen Quellabsatz bei Maʾagarim.',
]
PARASHOT = {name: n for n, name in enumerate((
    "Bereshit|Noach|Lech Lecha|Vayera|Chayei Sara|Toldot|Vayetzei|Vayishlach|Vayeshev|Miketz|Vayigash|Vayechi|"
    "Shemot|Vaera|Bo|Beshalach|Yitro|Mishpatim|Terumah|Tetzaveh|Ki Tisa|Vayakhel|Pekudei|Vayikra|Tzav|Shmini|"
    "Tazria|Metzora|Achrei Mot|Kedoshim|Emor|Behar|Bechukotai|Bamidbar|Nasso|Beha'alotcha|Sh'lach|Korach|Chukat|"
    "Balak|Pinchas|Matot|Masei|Devarim|Vaetchanan|Eikev|Re'eh|Shoftim|Ki Teitzei|Ki Tavo|Nitzavim|Vayeilech|"
    "Ha'Azinu|V'Zot HaBerachah").split('|'), 1)}

# Academy paragraph numbers in the order of the Sefaria mishnayot.
# Keep split or combined readings together, e.g. 4:5–11 in paragraph 41.
YETZIRAH = (
    (1, 2, 3, 4, 7, 8, 6, 5, 10, 12, 13, 14, 15, 16),
    (9, 19, 17, 18, 19, 20),
    (23, 24, 28, 29, 31, 32, 33, 34),
    (37, 38, 38, 39, 41, 41, 41, 41, 41, 41, 41, 40),
    (45, 49, 50, 51),
    (25, 59, 48, 61),
)
JOIN = {22: 20, 27: 24, 30: 29, 42: 40, 43: 40, 47: 45, 52: 49, 58: 25, 60: 59}


def source_group(work, mm):
    a, b, c = (int(mm[i:i+3]) for i in (0, 3, 6))
    if work == 46000:
        return JOIN.get(b, b)
    if work in (712000, 773000):
        return b, work == 712000 and c >= 100
    if work == 637000:
        return a, a in (17, 18, 44) and b == 2
    return c if work in (19000, 640000) else a


def target_group(work, path):
    if work == 46000:
        return YETZIRAH[path[0]][path[1]]
    if work in (712000, 773000):
        return PARASHOT[path[0].removeprefix('Appendix to ')], path[0].startswith('Appendix to ')
    if work == 637000:
        if path[0] == '':
            return path[1]+1, False
        if path[0] == 'Supplement A' and path[1] < 3:
            return (18, 17, 44)[path[1]], True
        return None
    if work == 17000 and path[0]:
        if path[:2] == ['Additions to Seder Eliyahu Zuta', 'Pirkei Derech Eretz'] and path[2] < 3:
            return 16 + path[2]
        return None
    return path[1]+1 if path[0] == '' else path[0]+1


REFERENCE = re.compile(h.CITATION.pattern + r'|\([א-ת]{1,2}\)')


def references(text):
    # References inside <small> are absent from the reader's word positions.
    # Work on visible text only so we don't exclude the words that follow.
    visible = ' '.join(visible_pieces(text))
    excluded = set()
    offset = count = 0
    for m in REFERENCE.finditer(visible):
        count += len(TOKEN.findall(visible, offset, m.start()))
        end = count + len(TOKEN.findall(m[0]))
        excluded.update(range(count, end))
        offset, count = m.end(), end
    return excluded


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    parser.add_argument('--app', type=Path, default=HERE.parents[1])
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    export = h.Spreadsheet(args.xlsx, notes=NOTES) if args.xlsx else None
    matcher = partial(h.match_sections, source=source_group, target=target_group)
    total = Counter()
    for corpus, works in COLLECTIONS.items():
        total.update(h.build_works(args.cache, args.app / (corpus + '-maagarim'), works, export, corpus,
                                   matcher, extra_sources=EXTRA_SOURCES, exclude=references))
    if export:
        export.finish(total)
    print('Total', total.total(), dict(total))


if __name__ == '__main__':
    main()
