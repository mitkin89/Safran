"""Align the Hebrew Sefaria Mishneh Torah to Maʾagarim, one section at a time.

python build_rambam.py CACHE_DIR [--xlsx FILE]
Requires Python 3.10+, lxml and (for Excel export) XlsxWriter.
"""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'yerushalmi'))
import build_jerusalem as shared

PREFIX = 'Mishneh Torah, '
# In the order of the first address selector at Maʾagarim (not alphabetical).
SECTIONS = """Transmission of the Oral Law|Positive Mitzvot|Negative Mitzvot|Overview of Mishneh Torah Contents
Foundations of the Torah|Human Dispositions|Torah Study|Foreign Worship and Customs of the Nations|Repentance
Reading the Shema|Prayer and the Priestly Blessing|Tefillin, Mezuzah and the Torah Scroll|Fringes|Blessings|Circumcision|The Order of Prayer
Sabbath|Eruvin|Rest on the Tenth of Tishrei|Rest on a Holiday|Leavened and Unleavened Bread|Shofar, Sukkah and Lulav|Sheqel Dues|Sanctification of the New Month|Fasts|Scroll of Esther and Hanukkah
Marriage|Divorce|Levirate Marriage and Release|Virgin Maiden|Woman Suspected of Infidelity
Forbidden Intercourse|Forbidden Foods|Ritual Slaughter
Oaths|Vows|Nazariteship|Appraisals and Devoted Property
Diverse Species|Gifts to the Poor|Heave Offerings|Tithes|Second Tithes and Fourth Year's Fruit|First Fruits and other Gifts to Priests Outside the Sanctuary|Sabbatical Year and the Jubilee
The Chosen Temple|Vessels of the Sanctuary and Those Who Serve Therein|Admission into the Sanctuary|Things Forbidden on the Altar|Sacrificial Procedure|Daily Offerings and Additional Offerings|Sacrifices Rendered Unfit|Service on the Day of Atonement|Trespass
Paschal Offering|Festival Offering|Firstlings|Offerings for Unintentional Transgressions|Offerings for Those with Incomplete Atonement|Substitution
Defilement by a Corpse|Red Heifer|Defilement by Leprosy|Those Who Defile Bed or Seat|Other Sources of Defilement|Defilement of Foods|Vessels|Immersion Pools
Damages to Property|Theft|Robbery and Lost Property|One Who Injures a Person or Property|Murderer and the Preservation of Life
Sales|Ownerless Property and Gifts|Neighbors|Agents and Partners|Slaves
Hiring|Borrowing and Deposit|Creditor and Debtor|Plaintiff and Defendant|Inheritances
The Sanhedrin and the Penalties within Their Jurisdiction|Testimony|Rebels|Mourning|Kings and Wars""".splitlines()


def comparison_key(word):
    # Sefaria often attaches the closing quote to the last word of a verse.
    # Preserve internal gershayim, and the original token for display and hashing.
    return shared.key(word.removesuffix('"'))


def source_sections(cache, work):
    groups = defaultdict(list)
    witnesses = {}
    for witness, row in shared.academy_rows(cache, work):
        mm = row[0]
        if not witness or not re.fullmatch(r'\d{12} \d{2}', mm):
            raise ValueError(f'Unexpected witness or address at {work}/{mm}')
        if witnesses.setdefault(mm, witness) != witness:
            raise ValueError(f'Conflicting witnesses at {work}/{mm}')
        group = int(mm[:3])
        if work == 270000:
            # Sefaria includes the opening and the additional commandments
            # in its first and third sections, respectively.
            group = {0: 1, 4: 3, 5: 4}.get(group, group)
        if group:
            groups[group].append(row)
    return groups, witnesses


class Spreadsheet(shared.Spreadsheet):
    def __init__(self, path):
        super().__init__(path, section='Sefaria-Abschnitt', statuses=shared.STATUSES[:-1], notes=[
            'Mischne Tora des Rambam · Sefaria (Hebrew, merged) und Maʾagarim · Automatischer Wortvergleich',
            'Jedes Blatt enthält einen Sefaria-Abschnitt. Die ersten beiden Ziffern bezeichnen das Buch, 00 die Einleitung.',
            'Die Stelle folgt der Nummerierung bei Sefaria. Die Wortnummer zählt die hebräisch geschriebenen Wörter der Stelle ab 1.',
            'Wortbeleg · Gleiche Konsonanten im Kontext. Schreibvarianten und aufgelöste Abkürzungen sind gesonderte Vorschläge.',
            'Sprachhinweis und Zitat · Maʾagarim gibt hier keine Grundform an. Offen · Keine eindeutige Zuordnung.',
            'Mehrere Analysen und Belegnummern stehen in der Reihenfolge der Quelle. Der Link öffnet die konkrete Wortstelle.',
            'Die letzte Spalte nennt den Textzeugen des jeweiligen Maʾagarim-Absatzes. Die Zuordnungen sind maschinell erstellt.',
        ])
        self.overview.set_column(0, 0, 70)

    def begin_section(self, name, witnesses):
        super().begin(name[:31].rstrip("' "))
        self.witnesses = witnesses
        self.sheet.set_column(13, 13, 65)
        self.sheet.write(0, 13, 'Textzeuge', self.header)

    def word(self, ref, number, word, status, work, row):
        super().word(ref, number, word, status, work, row)
        if row:
            self.sheet.write(self.row, 13, self.witnesses[row[0]])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--xlsx', type=Path)
    parser.add_argument('--output', type=Path, default=HERE.parents[1] / 'mishneh-torah-maagarim')
    args = parser.parse_args()
    args.cache.mkdir(parents=True, exist_ok=True)
    files = {PREFIX + name: args.cache / (PREFIX + name + '.json')
             for sections in SECTIONS for name in sections.split('|')}
    shared.fetch_missing({k: p for k, p in files.items() if not p.exists()})
    args.output.mkdir(parents=True, exist_ok=True)
    export = Spreadsheet(args.xlsx) if args.xlsx else None
    total = Counter()
    for work, sections in enumerate(SECTIONS, 270000):
        groups, witnesses = source_sections(args.cache, work)
        names = sections.split('|')
        if set(groups) != set(range(1, len(names) + 1)):
            raise ValueError(f'Unexpected sections in {work}: {list(groups)}')
        for index, name in enumerate(names, 1):
            title = PREFIX + name
            doc = json.loads(files[title].read_text(encoding='utf-8'))
            if doc['title'] != title or doc['language'] != 'he' or doc['versionTitle'] != 'merged':
                raise ValueError(f'Unexpected edition for {title}')
            label = f'{work - 270000:02}.{index:02} {name}'
            if export:
                export.begin_section(label, witnesses)
            book, counts = shared.build_edition(
                doc, work, groups[index], export, witnesses=witnesses,
                compare_passages=True, comparison_key=comparison_key)
            if export:
                export.summarize(label, counts)
            slug = re.sub('[^a-z]+', '-', name.lower()).strip('-')
            target = args.output / (slug + '.js')
            target.write_text('window.MISHNEH_TORAH_BOOKS ??= {};\nwindow.MISHNEH_TORAH_BOOKS['
                              + shared.compact(title) + '] = ' + shared.compact(book) + ';\n', encoding='utf-8')
            total.update(counts)
            print(label, counts.total(), dict(counts), flush=True)
    if export:
        export.finish(total)
    print('Total', total.total(), dict(total))


if __name__ == '__main__':
    main()
