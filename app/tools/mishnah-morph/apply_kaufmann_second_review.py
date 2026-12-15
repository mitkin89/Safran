"""Apply the second A50 morphology review to the first review (d644ad70).

Each row is a location in the pointed edition, using one-based coordinates.
Only the morphology changes. Shared forms must be split when their contexts differ.
"""

import argparse
import json
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory

RULE = "kaufmann-second-review"
TABLE = Path(__file__).with_name(RULE + ".tsv")
HEADER = "title ref word surface old new method reason group parts".split()


def read_table():
    changes = {}
    with TABLE.open(encoding="utf-8") as src:
        if next(src).rstrip("\n").split("\t") != HEADER:
            raise ValueError("Unexpected TSV header")
        for line in src:
            title, ref, word, surface, old, new, method, why, note, parts = line.rstrip(
                "\n"
            ).split("\t")
            key = title, ref, int(word)
            if key in changes or not why:
                raise ValueError(key)
            changes[key] = (
                surface,
                json.loads(old),
                json.loads(new),
                method,
                why,
                json.loads(parts),
                note,
            )
    return changes


def apply(f, key, change, words):
    surface, old, new, method, why, parts, note = change
    if (
        f["word"] != surface
        or old != [[a["lemma"], a["morph"]] for a in f["analyses"]]
        or not f.get("contextReview")
    ):
        raise ValueError(f"Unexpected source at {key}")
    f = dict(
        f,
        contextReview=why,
        secondReview=method,
        hints=[note or why] + [x for x in f.get("hints", []) if "zweite Hand" in x],
    )
    if method == "Gruppe":
        i = key[-1] - 1
        if (
            old
            or new
            or not note
            or len(parts) < 2
            or not any(
                words[j : j + len(parts)] == parts
                for j in range(max(0, i - len(parts) + 1), i + 1)
            )
        ):
            raise ValueError(f"Invalid word group at {key}")
        f["morphologyWordGroup"] = dict(f.get("morphologyWordGroup", {}), parts=parts)
        return f
    if (
        parts
        or note
        or len(new) != 1
        or not (
            (method == "Form" and not old and f.get("maagarim"))
            or (method == "Kontext" and len(old) > 1)
        )
    ):
        raise ValueError(f"Invalid decision at {key}")
    lemma, morph = new[0]
    if not lemma or not morph.startswith("H"):
        raise ValueError(f"Missing analysis at {key}")
    a = (
        f["analyses"][old.index(new[0])]
        if new[0] in old
        else dict(lemma=lemma, morph=morph, method=RULE)
    )
    f.update(status="candidate", analyses=[dict(a, rules=[*a.get("rules", []), RULE])])
    return f


def review(path, changes, out):
    text = path.read_text(encoding="utf-8")
    start, end = text.index('{"version"'), text.rindex("}") + 1
    d = json.loads(text[start:end])
    title = d["title"]
    stats = Counter(candidate=0, ambiguous=0, unresolved=0, checked=0)
    methods = Counter()
    forms, ids = [], {}
    for c, chapter in enumerate(d["sources"][title]["chapters"], 1):
        for m, line in enumerate(chapter or [], 1):
            words = [d["forms"][idx]["word"] for idx in line or []]
            for i, idx in enumerate(line or []):
                key = title, f"{c}:{m}", i + 1
                change = changes.pop(key, None)
                f = d["forms"][idx]
                if change:
                    f = apply(f, key, change, words)
                    methods[f["secondReview"]] += 1
                # A decision belongs only to this occurrence, even if the spelling repeats.
                identity = (idx, key if change else None)
                if identity not in ids:
                    ids[identity] = len(forms)
                    forms.append(dict(f, count=0))
                line[i] = ids[identity]
                forms[line[i]]["count"] += 1
                stats[f["status"]] += 1
                if f.get("contextReview"):
                    stats["checked"] += 1
    if (
        stats["checked"] != d["coverage"]["contextReview"]["checked"]
        or sum(f["count"] for f in forms) != d["coverage"]["tokens"]
    ):
        raise ValueError(f"Coverage mismatch for {title}")
    d["forms"] = forms
    d["coverage"].update(
        noAnalysis=stats["unresolved"], contextReview=stats, secondReview=methods
    )
    d["rules"][RULE] = dict(
        label="Zweitprüfung an der Wortstelle · Vorschlag",
        refs=[
            "Maʾagarim, Werk 31000, Kaufmann A 50, einschließlich zweiter Hand",
            "Segal, A Grammar of Mishnaic Hebrew, §§ 71, 112–118, 132–136, 380–383",
            "Pérez Fernández, An Introductory Grammar of Rabbinic Hebrew, Units 1, 10–11, 14–22",
            "Digital Mishnah, Kaufmann A 50, S07326 (Wortgrenzen)",
        ],
    )
    d["provenance"][
        "secondReview"
    ] = "Form: proposed inflection from passage evidence. Kontext: rules using the immediate context, pointing and alternatives. Gruppe: joint reading only. No changes to the witness or its pointing."
    out.write_text(
        text[:start]
        + json.dumps(d, ensure_ascii=False, separators=(",", ":"))
        + text[end:],
        encoding="utf-8",
    )
    return stats, methods


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    books = sorted(args.source.glob("*.js"))
    if len(books) != 63 or args.source.resolve() == args.out.resolve():
        parser.error("Expected 63 source files and a separate output directory")
    changes = read_table()
    totals = Counter()
    methods = Counter()
    args.out.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=args.out) as tmp:
        for path in books:
            stats, changed = review(path, changes, Path(tmp) / path.name)
            totals.update(stats)
            methods.update(changed)
        if changes:
            raise ValueError(f"Unmatched location {next(iter(changes))}")
        for path in books:
            (Path(tmp) / path.name).replace(args.out / path.name)
    print(dict(totals), dict(methods))


if __name__ == "__main__":
    main()
