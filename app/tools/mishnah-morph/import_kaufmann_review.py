"""Apply the occurrence review TSV to the image-pointed Kaufmann edition only."""

import argparse
import csv
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlencode

DIRECTORY = Path(__file__).resolve().parents[2] / "mishnah-kaufmann-image"
RULE = "kaufmann-context"
SOURCE = "https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?"
REFERENCES = [
    "Maʾagarim, Werk 31000, Handschrift Kaufmann A 50, einschließlich zweiter Hand",
    "Segal, A Grammar of Mishnaic Hebrew, §§ 71, 112–118, 322–338, 380–383",
    "Pérez Fernández, An Introductory Grammar of Rabbinic Hebrew, Units 1, 10–11, 14–19, 22",
    "Bibelzitate mit Stellenangabe: Westminster Leningrad Codex, Open Scriptures Hebrew Bible (CC BY 4.0)",
]


def pack(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def surface(word):
    return re.sub(
        "[^א-ת'\"]", "", word.replace("׳", "'").replace("’", "'").replace("״", '"')
    )


def changed_form(form, row, ref, words, index):
    before = [[a["lemma"], a["morph"]] for a in form["analyses"]]
    after = json.loads(row["after"])
    if (
        row["surface"] != form["word"]
        or json.loads(row["before"]) != before
        or len(before) == 1
    ):
        raise ValueError(f"Unexpected baseline at {ref} word {index+1}")
    reason = row["reason"]
    group = json.loads(row["group"])
    evidence = json.loads(row["evidence"])
    updated = dict(form, count=1)
    if group:
        if (
            after
            or not evidence
            or not any(
                words[start : start + len(group)] == group
                for start in range(max(0, index - len(group) + 1), index + 1)
            )
        ):
            raise ValueError("Invalid split word at " + ref)
        updated["morphologyWordGroup"] = {"parts": group}
    if evidence:
        spelling, mm, pos, wid, descriptions = evidence
        if (
            surface(spelling) != surface("".join(group) or form["word"])
            or not re.fullmatch(r"\d{12} (?:00|10)", mm)
            or int(mm[6:9]) != int(row["chapter"])
        ):
            raise ValueError("Academy witness or spelling mismatch at " + ref)
        link = SOURCE + urlencode(dict(mishibbur=31000, mm15=mm, mismilla=int(pos)))
        updated["maagarim"] = dict(
            source="Ma’agarim",
            scope="passage",
            analyses=descriptions,
            links=[dict(wordId=int(wid), url=link, title=row["title"], ref=ref)],
        )
    if not after and before:
        raise ValueError("Removal of all candidates at " + ref)
    analyses = []
    for lemma, morph in after:
        old = next(
            (
                x
                for x in form["analyses"]
                if x["lemma"] == lemma and x["morph"] == morph
            ),
            None,
        )
        if old is None:
            if (
                not re.fullmatch(r"H[A-Za-z0-9]+(?:/[A-Za-z0-9]+)*", morph)
                or len(lemma.split("/")) != len(morph.split("/")) - morph.count("/S")
                or not re.fullmatch("[א-ת]+(?:/[א-ת]+)*", lemma)
            ):
                raise ValueError(f"Invalid candidate {lemma} {morph} at {ref}")
            analysis = dict(lemma=lemma, morph=morph, method=RULE, rules=[RULE])
        else:
            analysis = dict(old)
            if evidence:
                analysis.pop("maagarim", None)
            if before != after:
                analysis["rules"] = list(dict.fromkeys([*analysis["rules"], RULE]))
        analyses.append(analysis)
    updated["analyses"] = analyses
    updated["status"] = (
        "unresolved" if not after else "candidate" if len(after) == 1 else "ambiguous"
    )
    updated["contextReview"] = reason
    if evidence or before != after:
        updated["hints"] = []
    if reason not in (
        "mehrdeutig",
        "offen",
        "Doppelte Schreibweise",
        "Schreibvarianten reduziert",
    ):
        updated["hints"].insert(
            0,
            (
                reason
                if reason != "abweichender Beleg"
                else "Der Maʾagarim-Beleg weicht von den Vorschlägen ab."
            ),
        )
    if evidence and evidence[1].endswith(" 10"):
        updated["hints"].append("Maʾagarim · Kaufmann A 50, zweite Hand")
    return updated


def apply(book, rows):
    if RULE in book["rules"]:
        raise ValueError("Use the original, unprocessed file for " + book["title"])
    forms = book["forms"]
    newforms = []
    ids = {}
    stats = Counter()
    for c, chapter in enumerate(book["sources"][book["title"]]["chapters"], 1):
        for m, indices in enumerate(chapter or [], 1):
            if not indices:
                continue
            words = [forms[k]["word"] for k in indices]
            for i, k in enumerate(indices):
                form = forms[k]
                row = rows.pop((c, m, i + 1), None)
                if row:
                    if row["hash"] != book["source"]["textHash"]:
                        raise ValueError("Text hash mismatch for " + book["title"])
                    form = changed_form(form, row, f"{c}:{m}", words, i)
                    sig = (k, pack(form))
                    stats["checked"] += 1
                else:
                    if form["status"] != "candidate":
                        raise ValueError(f"Missing review at {c}:{m} word {i+1}")
                    sig = (k, None)
                if sig not in ids:
                    ids[sig] = len(newforms)
                    newforms.append(dict(form, count=0))
                indices[i] = ids[sig]
                newforms[indices[i]]["count"] += 1
                stats[form["status"]] += 1
    if rows or sum(f["count"] for f in newforms) != book["coverage"]["tokens"]:
        raise ValueError("Coverage drift for " + book["title"])
    book["forms"] = newforms
    book["rules"][RULE] = dict(
        label="Maschinelle Nachprüfung an der Wortstelle", refs=REFERENCES
    )
    book["coverage"]["contextReview"] = dict(stats)
    book["coverage"]["noAnalysis"] = stats["unresolved"]
    book["provenance"][
        "contextReview"
    ] = "Automated review of previously open or ambiguous positions. Academy passages identify the lexical entry and, for verbs, stem and conjugation. Other features are proposals. No change to the manuscript text."
    return stats


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tsv", type=Path)
    parser.add_argument(
        "--out", type=Path, required=True, help="Separate output directory"
    )
    args = parser.parse_args()
    if args.out.resolve() == DIRECTORY:
        parser.error("Check the separate output before installing it.")
    todo = defaultdict(dict)
    with args.tsv.open(encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream, delimiter="\t"):
            key = tuple(int(row[k]) for k in ("chapter", "mishnah", "token"))
            batch = todo[row["title"]]
            if key in batch:
                raise ValueError(f"Duplicate row {key}")
            batch[key] = row
    args.out.mkdir(exist_ok=True, parents=True)
    stats = Counter()
    for path in sorted(DIRECTORY.glob("*.js")):
        text = path.read_text(encoding="utf-8")
        start = text.index('{"version"')
        end = text.rindex("}") + 1
        book = json.loads(text[start:end])
        stats.update(apply(book, todo.pop(book["title"])))
        (args.out / path.name).write_text(
            text[:start] + pack(book) + text[end:], encoding="utf-8"
        )
    if todo:
        raise ValueError("Unknown tractates")
    print(stats)


if __name__ == "__main__":
    main()
