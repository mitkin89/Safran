"""Align additional Hebrew collections. Run with CACHE_DIR [--xlsx FILE], then node build.cjs."""
import argparse
from collections import Counter
from functools import partial
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'halakhic-midrash'))
import build as h

COLLECTIONS = {
    'minor-tractates': {
        622000: 'Avot DeRabbi Natan', 623000: 'Avot DeRabbi Natan, Recension B',
        608000: 'Tractate Soferim', 614000: 'Tractate Semachot',
        644000: 'Tractate Kallah Rabbati', 605000: 'Tractate Kallah',
        620000: 'Tractate Derekh Eretz Rabbah', 621000: 'Tractate Derekh Eretz Zuta',
    },
    'other-hebrew': {3000: 'Ben Sira', 280000: 'Kuzari'},
    'aggadic-midrash': {
        75000: 'Pesikta DeRav Kahana', 743000: 'Midrash Shmuel',
        701000: 'Midrash Mishlei', 91000: 'Midrash Tehillim',
    },
}
NOTES = [
    'Kleine Traktate, Ben Sira, Kusari und aggadische Midraschim · Automatischer Wortvergleich mit Maʾagarim',
    'Stellen und Wortnummern folgen dem hebräischen Sefaria-Haupttext (merged). Beide Fassungen von Avot de-Rabbi Natan sind getrennt.',
    'Wortbeleg · Gleiche Konsonanten im Kontext. Schreibvarianten und aufgelöste Abkürzungen sind gesonderte Vorschläge.',
    'Sprachhinweis und Zitat · Maʾagarim gibt keine Grundform an. Offen · Keine eindeutige Zuordnung oder keine Parallelstelle.',
    'Midrasch Tehillim · Der verwendete Maʾagarim-Text reicht bis Psalm 119. Spätere Psalmen bleiben offen.',
    'Bei Ben Sira und Kalla Rabbati weichen die Kapitelzählungen voneinander ab. Der Link führt zum jeweiligen Quellabsatz.',
    'Mehrere Analysen und Belegnummern stehen in der Reihenfolge der Quelle. Die letzte Spalte nennt den Textzeugen des Absatzes.',
]


def source_group(work, mm):
    offset = {701000: 0, 91000: 3, 743000: 3, 75000: 3, 644000: 3, 280000: 3}.get(work, 6)
    return int(mm[offset:offset+3])


def target_group(work, path):
    if work == 621000 and path[0] == 'Section on Peace':
        return 11
    if isinstance(path[0], str):
        # Exclude introductions and separately transmitted additions.
        return path[1] + 1 if path[0] == '' else None
    chapter = path[0] + 1
    if work == 605000:
        return 0  # Kallah has no chapter divisions in the Academy text.
    if work == 644000:
        return (1, 2, 3, 4, 4, 6, 7, 5, 8, 9)[path[0]]
    if work == 3000:
        # The displaced block in Ben Sira begins/ends mid-verse at 35:9.
        # Leave that verse open instead of assigning it to either chapter.
        if chapter == 35:
            return 33 if path[1] < 8 else 36 if path[1] > 8 else None
        return {31: 34, 32: 35, 33: 36, 34: 32}.get(chapter, chapter)
    if work == 91000 and chapter > 119:
        return None
    return chapter


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    parser.add_argument('--app', type=Path, default=HERE.parents[1])
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    export = h.Spreadsheet(args.xlsx, notes=NOTES) if args.xlsx else None
    total = Counter()
    matcher = partial(h.match_sections, source=source_group, target=target_group)
    for corpus, works in COLLECTIONS.items():
        total.update(h.build_works(args.cache, args.app / (corpus + '-maagarim'), works, export, corpus, matcher))
    if export:
        export.finish(total)
    print('Total', total.total(), dict(total))


if __name__ == '__main__':
    main()
