# Wilhelm Bacher – digital transcriptions (Agada works, Exegetical Terminology, Tradition und Tradenten)

<img src="portraits/bacher.jpg" alt="Portrait of Wilhelm Bacher" width="180" align="right">

[Deutsch](README.de.md)

Version {{VERSION}} ({{DATE}}). Full-text transcriptions of the major works of **Wilhelm Bacher** (1850–1913) on rabbinic
aggadah and its transmitters, made from public scans on archive.org and prepared for the offline library
[Safran](https://github.com/mitkin89/Safran):

| File (`data/texts/…`) | Work |
|---|---|
| `agada-der-tannaiten` | Die Agada der Tannaiten, vol. I (2nd ed. 1903) and II (1890) |
| `agada-der-palaestinensischen-amoraeer` | Die Agada der palästinensischen Amoräer, vols. I–III (1892–1899) |
| `agada-der-babylonischen-amoraeer` | Die Agada der babylonischen Amoräer (1878, with the additions of 1913) |
| `agada-der-gelehrten` | Rabbanan. Die Gelehrten der Tradition – Die Agada der Gelehrten (1914) |
| `bibelstellenregister` | Die Agada der Tannaiten und Amoräer. Bibelstellenregister (1902) |
| `exegetische-terminologie` | Die exegetische Terminologie der jüdischen Traditionsliteratur, parts I–II (1899, 1905) |
| `tradition-und-tradenten` | Tradition und Tradenten in den Schulen Palästinas und Babyloniens (1914) |
| `register-zu-den-agada-werken` | An index compiled for Safran from Bacher's works (not by Bacher; see its notes) |

The exact edition, scan identifiers and editorial notes are in `versionTitle`, `versionSource` and `versionNotes`
of each JSON file and in `data/index.json`.

## Files

- `data/texts/<work>.json` – the text as used in Safran: `text[section][passage]` (HTML: footnotes at their marker,
  printed page numbers as `[S. n]`, `[II, S. n]`, letter-spaced print as italics, references linked via `data-sref`).
- `data/texts/<work>.txt` – plain text, each passage headed `[section:passage]`, footnotes inline as `[Anm. n: …]`.
- `data/citations/<work>.tsv` – references from passages to Bible, Mishnah, Talmud, Midrash etc.
  (`passage` = section:passage, `target` = reference in Sefaria notation, `type`, `category`).
- `data/rabbis.json`, `data/rabbis.tsv` – the sages to whom Bacher devotes a chapter, with Hebrew name forms and
  links (`section:passage`) to their chapters.
- `data/terminology-dictionary.json` – the Exegetical Terminology as a dictionary (headwords → article).
- `data/index.json` – catalogue with counts; `manifest.json` – SHA-256 of every file and of the Safran inputs.
- `portraits/bacher.jpg` – portrait of Wilhelm Bacher, unchanged from Safran (provenance in `portraits/README.md`).
- `reports/check-report.md` – automatic checks (impossible Bible verses, page-number gaps); `scripts/` – the Safran
  tools that built and checked the data, plus `validate.cjs`.

Check the files: `node scripts/validate.cjs` (Node.js 18+).

## Status and caveats

The transcriptions were made with Claude (Anthropic, Opus) from the page images and **have not been proofread**.
Uncertain readings are marked `[?]`; misprints are generally kept as printed; Bacher's own corrections and additions
are not worked into the text. Reference links and the index were generated semi-automatically and may contain
errors – the printed text is authoritative. Please report errors as issues.

## License

Bacher's texts are in the public domain. The transcription, markup, links, index and data files are released under
**CC BY 4.0**; the scripts under MIT. See [LICENSE.md](LICENSE.md). Please cite as in [CITATION.cff](CITATION.cff).
