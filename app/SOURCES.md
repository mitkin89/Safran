# Sources and licenses

**English** · [Deutsch](SOURCES.de.md)

## Mishnaic morphology pilot: Berakhot

Original automatic candidate analyses for the pointed Be’eri edition based on
Kaufmann A50, limited to Berakhot 1–9 (57 mishnah units, 2,159 running-word
positions). Grammatical sources: M. H. Segal, *A Grammar of Mishnaic Hebrew*
(Oxford 1927), and Miguel Pérez Fernández, *An Introductory Grammar of Rabbinic
Hebrew*, trans. John Elwolde (Brill 1997). Verified citations, original rules,
lexical candidates and tests: `tools/mishnah-morph/`. The books and uploaded PDFs
are not redistributed. Hebrew surface forms from Safran's Bavli lexicon are
additional lexical hints, not transferred contextually reviewed Mishnah tags.

Source text and vowels remain unchanged, with alternative candidates retained.
Coverage is not an accuracy measure. Readable user-provided Accordance MISH-T
4.3 screenshots were compared across all 57 Berakhot units (chapters 1–9):
2,159 source positions examined, 2,153 grammatically comparable, 1,885
compatible candidates, 268 strict feature or convention differences,
five wording variants and one source-only word. This is not an accuracy score
and the differences are not automatically errors. A separate assessment accounts for 47 through documented class/headword conventions; The subsequent review covers all 226 residual positions: 167 conventions, 46 retained with support, twelve corrected and one unresolved (after a second grammar-based pass on 29 November 2026). Four suffix positions were
confirmed by word details; 205 lack separately visible suffix tags, including
three מצותן occurrences with form-level 3mp evidence. No Accordance module or
private reference transcription is distributed. Card meanings are original
editorial glosses or visibly labelled biblical glosses from `oshb-lemmas.js`,
not validated contextual translations.

## Kaufmann A50 Berakhot: pointing read from the manuscript images

*Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images* is a
separate Berakhot edition. Its letters are the unchanged Digital Mishnah
transcription (CC BY 4.0). All vowel signs were read from the Kaufmann page
images (archive.org): 470 letters decided by eye on enlarged crops (330 by Igor
Mendel Itkin, 140 by Claude) and 2,367 automatic mark readings accepted only
where a comparison edition, used solely as a check, has the same vowel on the
same letter; 2,781 vowel signs on 8,457 letters. No reference edition supplied
any vowel. Dagesh, shin/sin dots, holam and all undecided letters stay
unpointed. Decisions and build: `tools/mishnah/kaufmann-image-pointing/`.
Word cards for this edition carry Safran’s own Be’eri-based candidate analyses
over to the same diplomatic word positions (2,073 of 2,171 tokens; spelling or
abbreviation differences are aligned by consonants). The Kaufmann pointing can
differ from Be’eri’s; the analyses remain candidates. Build:
`tools/mishnah/build_kaufmann_image_morph.cjs`.

Mishnah Peah has the same kind of edition (fol. 5r–9v): so far only the 2,417
automatic readings confirmed in the same way; the visual review of the remaining
positions is in progress (`tools/mishnah/kaufmann-image-pointing/peah/`).
The same procedure covers the other nine tractates of Seder Zeraim (Demai to
Bikkurim, fol. 10r–42v): 20,454 automatic readings confirmed by comparison;
visual review of the remaining positions is in progress.
Seder Moed (Shabbat to Moed Katan, fol. 42v–84r) follows the same procedure:
29,222 automatic readings confirmed by comparison. Folio 63v (Yoma 4:2–5:2) is
missing from the archive.org scan set, so those positions have no image
reading.
The abbreviation ר׳ (רבי) is pointed with segol throughout these editions, an
editorial rule confirmed by the reviewer after all 44 image decisions on this
abbreviation showed segol. Likewise the final letters ם ן ף ץ and ה at the end of a word are left without a vowel by editorial rule (decidedBy "rule"), confirmed by the reviewer after a sample of image decisions without a counter-example. The abbreviations חכמ׳ and וחכמ׳ (and the short forms חכ׳ / וחכ׳) are pointed חֲכָמ׳ / וַחֲכָמ׳ by the same kind of rule, following the reviewer's image decisions (one exception each for ו and כ, which are kept). Further rules of this kind: אמ׳ / ואמ׳ as אָמַ׳, אומ׳ / ואומ׳ as (וְ)אוֹמֵ׳, and a holam read on the letter before ו is placed on the ו (holam male), as the reviewer directed. Sixteen frequent words (e.g. יהושע, עקיבה, אבל, הרי, אין, אפילו, גמליא׳, שנ׳) are pointed uniformly at the remaining open positions where all earlier decisions agreed, with at most one exception. The final or quiescent letters of על, את, אלא, עליה, חייב, אין, מפני and עד stay without a vowel by rule, after a reviewer sample of 48 positions that all showed none. A patah that the image shows just before a word-final ח or ע counts as agreeing with the comparison edition when that edition has the patah furtivum under the guttural; it is placed under the guttural. For words the earlier transfer could not place (different spelling or word division in the manuscript), the comparison is a letter-by-letter alignment with the Accordance text supplied by the reviewer; there an automatic reading is accepted only when the image classifier agrees as well (739 positions). The Accordance text itself is not part of this repository. Holam and shureq, which the first detector did not look for (it searched below the letters only), come from a second detector for dots above the letter and inside the vav; they are accepted only where the comparison text has the same sign on the same letter (8,394 holam, 4,632 shureq; dotDetector: true).

A further 1,549 positions in Zeraim and Moed come from an image classifier trained on
the reviewer's decisions. They are accepted only where the comparison edition has the
same vowel on the same letter (decidedBy "model"; about 98–99% correct for patah and qamats in cross-validation; schwa, segol, hatef patah and hiriq were adopted after a reviewer sample of 44 positions with no error, tsere and “no vowel” were not).

## Kaufmann A50: manuscript evidence on the word

In the Digital-Mishnah-based Kaufmann editions (pointing read from the images,
vocalized after Be’eri, diplomatic scaffold) words with an entry in the
Digital Mishnah transcription carry a subtle colour; their card lists it:
corrections and additions with place and hand (the second hand of Kaufmann is
the pointer), letters implied by the pointer, deleted letters, abbreviations
with their expansion, line fillers (not words), damage, gaps, uncertain
readings, the editors’ notes (in English, as transcribed), ligatures and other
letter forms, blank spaces and numerals. The reading text keeps the corrected
version. Words that the TEI split by mere line layout (אד ם, ישרא ל) are joined
(1,248 places, each checked against the Be’eri word forms; 53 stay word
boundaries); transposition marks and alternative letters (ס/ם) appear on the
card only. All vowel decisions moved with their letters. Colours: brown correction, grey damage, blue abbreviation, violet
note, green script feature. The same labels appear in the Kaufmann, Parma and
Cambridge comparison rows. Builder: `tools/mishnah/build_kaufmann_notes.cjs`.

## Kaufmann A50: interlinear reading and word cards in Zeraim and Moed

The image-pointing Kaufmann edition is the reading line of the interlinear view in all 23 Zeraim and Moed
tractates: Kaufmann (Digital Mishnah), Parma and Cambridge stand word by word beneath it. Its words
carry word cards with Safran’s own candidate analyses at 39,570 of 50,884 word positions (78 %),
carried to each aligned position; the Moed analyses were extended with Safran’s rule and dictionary
engine (4,395 further forms). Candidates only, not reviewed. Builder:
`tools/mishnah/build_kaufmann_image_reading.cjs`, `tools/mishnah-morph/supplement-moed.cjs`. Grammar rules after Segal and Pérez Fernández: no singular in -י with a 3rd-plural suffix for words ending in -ים/-ין (Segal §§71–72; PF Unit 4.4–9); construct state for an article-less masculine noun before a noun (Segal §§379–381; PF Unit 11.2–5).

Ma’agarim (Historical Dictionary Project, Academy of the Hebrew Language): for 4,277 Moed word positions the reviewer looked up Ma’agarim’s analysis of the Kaufmann Mishnah at that passage (`tools/mishnah-morph/maagarim-moed-evidence.json`, built by `maagarim-evidence.py`; only lemma, homonym, gloss, stem/tense and the passage link are kept). In the image-pointing reading editions, Safran candidates that agree with Ma’agarim’s lemma (and stem/tense) are kept, others give way to forms built from Ma’agarim’s lemma; person, gender, number, state and prefixes are read from the word form (`tools/mishnah-morph/maagarim.cjs`). The word card shows the Ma’agarim lemma with a link to the passage. A word form that the reviewer looked up at two or more passages with one and the same result is also filled at its other passages where Safran has no candidate (other spellings are not pooled, since ו/י often mark a different form). Words still without analysis are taken from Krauss, *Griechische und lateinische Lehnwörter* II, where the article for that headword cites the very passage (`tools/mishnah-morph/krauss-loanwords.cjs`); the card then shows the Greek form Krauss gives.

## Vocalized Kaufmann-based Mishnah

**No longer in the library since 30 Nov 2026:** the Be’eri edition (63 tractates) and the Berakhot edition “vocalized after Be’eri” are no longer shown or shipped with the app; copies already imported are removed at the next start. Be’eri remains only an internal basis for the word analyses and the word-boundary check. The Kaufmann editions (image pointing, diplomatic scaffold) stay.

All 63 tractates (525 chapters, 4,192 mishnah segments) of *Mishnah based on the
Kaufmann manuscript, edited by Dan Be’eri* are bundled as a separate Hebrew
edition. Digital text: [Sefaria](https://www.sefaria.org/digitized-by-sefaria).
The [original edition by Rabbi Dan Be’eri](https://archive.org/details/MishnaCorrectedKaufman00WHOLE)
is licensed **CC BY-SA 3.0**. This is an edited reading based on Kaufmann A50,
including corrections, supplements and conventional numbering, rather than a
diplomatic transcription. Its supplemental sixth chapter of Avot is retained.
The separate Digital Mishnah Berakhot transcription is unaffected.

Text, vowels, editorial marks and notes are retained unchanged from explicitly
named exports, without merging editions or generating vocalization. License
metadata are normalized to the original edition's CC BY-SA 3.0; Sefaria's
original metadata (61 PD; Ta’anit and Avot `unknown`) are also retained. Source
URLs, hashes, importer and coverage report: `tools/kaufmann/`.

## Sefaria source and licenses

Greek **Testaments of the Twelve Patriarchs, Pseudo-Phocylides, 3 Baruch and eight Enoch witnesses**: [Online Critical Pseudepigrapha](https://github.com/OnlineCriticalPseudepigrapha/Online-Critical-Pseudepigrapha), **CC BY 4.0**; the Testaments additionally retain the Greek Wikisource **CC BY-SA 4.0** notice and its provisional, uncollated text status. Stanza 1.11.0 / Stanford NLP Group supplies a separately distributed automatic analysis layer (Perseus POS, PROIEL lemmas) under **CC BY-NC-SA 4.0**; the matching OGA 0.2.0 entries retain **CC BY-SA 4.0**. No model weights are bundled. Original word forms, fragments, native numbering and witness alternatives remain; no German text changes. Full bibliography, model/training-data notices and modifications: [LICENSE-PSEUDEPIGRAPHA.md](LICENSE-PSEUDEPIGRAPHA.md); exact revisions and per-passage coverage: [tools/pseudepigrapha/README.md](tools/pseudepigrapha/README.md).

The Greek **Letter of Aristeas** is bundled from H. St. J. Thackeray (1914) via [Online Critical Pseudepigrapha](https://github.com/OnlineCriticalPseudepigrapha/Online-Critical-Pseudepigrapha/blob/master/static/docs/LetAris.xml), **CC BY 4.0** (printed edition public domain). Editors: Ian W. Scott and Ken M. Penner; edition editor David M. Miller, initial electronic Greek text Craig A. Evans. Matched automatic lemma/morphology: [GLAUx](https://github.com/alekkeersmaekers/glaux), Alek Keersmaekers and contributors, **CC BY-SA 4.0**; its Wikisource source text is listed as **CC BY-SA 3.0**. Safran preserves the OCP wording and all 322 section numbers, normalizes Unicode and compacts only safely matched analyses. No syntax or inferred gap filling. Exact source revisions, attribution, coverage and discrepancies: [tools/aristeas/README.md](tools/aristeas/README.md).

All texts, the catalog and the link data come from the public **Sefaria export** ([Sefaria/Sefaria-Export](https://github.com/Sefaria/Sefaria-Export), files hosted in Google Cloud Storage). Sefaria itself is an open-source project: <https://github.com/Sefaria/Sefaria-Project> · <https://www.sefaria.org>.

The texts are **not** covered by this project's license. Each text version has its own license (mostly Creative Commons, some public domain, some restricted); it is listed in the version information on Sefaria and in the exported files. If you reuse or redistribute texts, please follow those licenses and credit Sefaria and the original sources. Texts you import yourself stay on your computer.

The Bible cross-references in `xref.json` (Tanakh only, shown among the Sefaria links) come from [OpenBible.info](https://www.openbible.info/labs/cross-references/) (mostly the Treasury of Scripture Knowledge), licensed CC BY 4.0. Converter: `tools/xref/`.

The Josephus links (Antiquities, Jewish War ↔ Bible, Maccabees and each other) come from the parallel-passage index of B. Niese's edition (Berlin 1885–1895, public domain); Niese's § numbers are mapped to Whiston's chapters and sections (Sefaria's structure) with the Perseus texts ([PerseusDL/canonical-greekLit](https://github.com/PerseusDL/canonical-greekLit), CC BY-SA 4.0). Converter: `tools/josephus/`. Winter/Wünsche, *Mechiltha* (Leipzig 1909): text transcribed from the page images on [archive.org](https://archive.org/details/MechilthaEinTannaitischerMidraschZuExodusVonAugustWnsche) (public domain) with Claude Opus and aligned sentence by sentence to the Sefaria segments of *Mekhilta DeRabbi Yishmael*. Graetz, *Geschichte der Juden*: text from [zeno.org](http://www.zeno.org/Geschichte/M/Graetz,+Heinrich/Geschichte+der+Juden) (public domain); the reversed Hebrew was turned around by `tools/graetz/build.py`. The links from Safran's own texts (`tools/ownlinks/`) are taken from the passage references in those texts. The Mishnah ↔ Talmud table (`bundled/mishnah_talmud.json`) is derived from Sefaria's links of the type *mishnah in talmud* (converter: `tools/mishnah_talmud/`).

## SEDRA Syriac lexicon

The offline SEDRA dictionary contains 35,892 verified lexical entries with multilingual glosses, explicit root relations and recorded vocalizations from **Sedra 5.0 (2026-10-24)**, edited by George A. Kiraz and James Bennett, **Beth Mardutho: The Syriac Institute**. Data: **CC BY-NC 4.0**, https://creativecommons.org/licenses/by-nc/4.0/ . Source: https://sedra.bethmardutho.org/releases/v5.0/ . Original resource partners and per-entry references remain credited; see [LICENSE-SEDRA.md](LICENSE-SEDRA.md).

Changes: conversion to Safran's bundled dictionary format, plain-text gloss cleanup, recorded non-theoretical word forms as search aliases, recorded spelling lookup from Peshitta word popups in the selected dictionaries. Homonyms stay separate and ETCBC's contextual morphology is retained independently. No scans, library texts or generated forms are imported. Reproducible converter and pinned checksums: `tools/sedra/`.

Syriac word cards additionally expose explicit root families and recorded forms grouped by SEDRA grammatical labels, with Western and Eastern vocalizations. The lazy structured index preserves original ids and sources; word-form counts are not passage frequencies.

The etymology extension imports the 3,078 verified SEDRA origin records with language, source word, notes, bracket status and permanent etymology id; no missing source citations are invented. Original transliterations and the five published mapping schemes are preserved.

## Hebrew Tanakh with morphology (OSHB)

All 39 books are included as an additional Hebrew version “Westminster Leningrad Codex (OSHB, with morphology)” under `bundled/own/…/he/`. Every word carries a lemma (Strong number) and a morphology code; a click in the reader shows stem, tense/form, person, gender and number and looks the lemma up in the dictionary.

Source and license: Original work of the Open Scriptures Hebrew Bible, <https://github.com/openscriptures/morphhb> – text (WLC) public domain, lemma and morphology CC BY 4.0. Lemma table from <https://github.com/openscriptures/HebrewLexicon> (`oshb-lemmas.js`). Converter: `tools/oshb/`.

## Aleppo Codex, Targumim and parallels (ETCBC / CACCHT)

- **Aleppo Codex** – all 39 books as the Hebrew version “Aleppo Codex (מקרא על פי המסורה, ETCBC-CACCHT)”. Text: “מקרא על פי המסורה”, he.wikisource.org, dataset by Martijn Naaijer ([MartijnNaaijer/aleppo](https://github.com/MartijnNaaijer/aleppo)), license **CC BY-SA 4.0** (<https://creativecommons.org/licenses/by-sa/4.0/>). Changes: converted to chapters/verses; the reading text shows the Qere instead of the Ketiv. This text stays under CC BY-SA. Converter: `tools/aleppo/`.
- **Targum Onkelos (Sperber edition), Targum Pseudo-Jonathan and Targum Neofiti 1** (Genesis–Deuteronomy) with word morphology (`targum-lex.js`) – [ETCBC Targum Corpus](https://github.com/ETCBC/targum), release of 2026-10-28, license **CC BY-NC 4.0** (<https://creativecommons.org/licenses/by-nc/4.0/>) – non-commercial use only. For Onkelos, Sperber's variants and editorial deletions are left out of the reading text. Converter: `tools/targum/`. The word alignment for the interlinear (`targum-il.js`) is computed by machine (`tools/targum/align.py`).
- **Qumran scrolls** – biblical manuscripts from the Dead Sea as the Hebrew version “Qumran scrolls (ETCBC DSS)” for 36 books; per verse all scrolls with their sigla. Source: [ETCBC/dss](https://github.com/ETCBC/dss) (CACCHT Dead Sea Scrolls dataset), data by Martin G. Abegg Jr., James E. Bowley and Edward M. Cook, conversion by Jarod Jacobs, Martijn Naaijer and Dirk Roorda; license **CC BY-NC 4.0** (<https://creativecommons.org/licenses/by-nc/4.0/>) – non-commercial use only. Changes: grouped by book, chapter and verse, simplified characters. Converter: `tools/dss/`.
- **Qumran scrolls, non-biblical** – 735 non-biblical scrolls from the same dataset: the 40 largest (Community Rule, Damascus Document, War Scroll, Hodayot, Temple Scroll, Pesher Habakkuk, Genesis Apocryphon, Instruction, Jubilees and others) as separate Hebrew books, all others collected by find site (caves 1–11, other sites); fragment → line, reconstructions in [ ]. Every word carries lemma and morphological tags (click a word: part of speech, stem, form, person, gender, number, state, lemma; jump to the dictionary). Parallels: line similarity ≥ 70 % (ETCBC `sim`) between the scrolls and to Bible verses, as links. Same source and license as above (**CC BY-NC 4.0**, non-commercial use only). Converter: `tools/dss/nonbib.py`.
- **Pape, Griechisch-deutsches Handwörterbuch** – user-supplied StarDict files corresponding to the [Zeno-based offline edition by tovotu](https://tovotu.de/blog/520-Kostenlose-Griechisch-und-Lateinwrterbcher-fr-die-Offlinenutzung/4). Printed source identified by [Zeno](http://www.zeno.org/Pape-1880): third edition, revised by Max Sengebusch, sixth impression, Braunschweig 1914; marked public domain there. At the user’s request, 60 foreign Latin entries and Latin search aliases were removed, and joining hyphens removed from Greek headwords and article headings; 98,833 articles remain. Explanations and citations are unchanged, with 17 inline images embedded for offline use. No missing entries were added from Zeno. Converter, complete removal list and SHA256: `tools/pape/`.
- **Liddell & Scott, Greek-English Lexicon** – 115,617 articles under 115,628 Greek headwords. User-supplied `Grc-Eng_L&S_Greek-English Lexicon_or_1.dsl`; its companion annotation identifies Perseus (`Perseus:text:1999.04.0057`) as the text source and O.Rest, version 1.0 (02.2010), as the DSL compiler. The general abbreviation list in the `.ann` file supplies hover explanations. Identical articles share their headwords; wording is preserved. The files contain no explicit license statement. Provenance and SHA256: `tools/lsj/source.json`; converter: `tools/lsj/build.js`.
- **BDB (Brown-Driver-Briggs, unabridged)** – dictionary with 10,022 entries, also searchable by Strong number (H3) and BDB number. Public domain (1906); text base by Tim Morton (Bible Analyzer), Bible references by Stephen Ku et al., processing by Eliran Wong: [eliranwong/unabridged-BDB-Hebrew-lexicon](https://github.com/eliranwong/unabridged-BDB-Hebrew-lexicon). Converter: `tools/bdb/`.
- **Phonetic transcription** – version “Umschrift (ETCBC phono)” in all 39 books, the interlinear line “Umschrift (Aussprache)” and the pronunciation in the word popup. Source: [ETCBC/phono](https://github.com/ETCBC/phono) by Dirk Roorda (program and data under the **MIT** license), computed from the BHSA 2021 (Constantijn Sikkel, ETCBC; the BHSA itself is **CC BY-NC 4.0**, so the derived transcription is treated as non-commercial too). Changes: word parts joined to written words and matched to the words of the Westminster text by machine; the vocalised Qere carries the pronunciation (“*” marks it), the Ketiv stays empty. Converter: `tools/phono/`.
- **Ancient Hebrew inscriptions** – Mesha Stele, Siloam Inscription, Lachish Letters (3–6), Arad Ostraca (1, 2, 40), Ketef Hinnom Amulets, Deir Alla (Balaam) Inscription, Kuntillet Ajrud and Mesad Hashavyahu as separate Hebrew books under *Ancient Inscriptions*, every word with lemma and morphology, linked to the related Bible passages (e.g. Ketef Hinnom ↔ Numbers 6:24–26, Mesha ↔ 2 Kings 3:4–5, Siloam ↔ 2 Kings 20:20). Source: [ETCBC/extrabiblical](https://github.com/ETCBC/extrabiblical), version 0.2 (Constantijn Sikkel, Martijn Naaijer, Dirk Roorda), license **CC BY-NC 4.0** – non-commercial use only. Changes: arranged by piece and line (Mesha) or sentence; the Bible links were added by Safran. Converter: `tools/inscriptions/`.
- **Parallel passages** (`parallels.js`) – [ETCBC/parallels](https://github.com/ETCBC/parallels), MIT license, based on the BHSA (CC BY-NC 4.0, only as the starting data of the similarity computation). Converter: `tools/parallels/`.
- **Septuagint (CATSS)** – Greek version with the Hebrew counterpart per word group (interlinear switchable), 40 versions (Tanakh; Judges as Codex A and B, Daniel additionally after Theodotion); plus, minus and alignment tags are marked. Source: CATSS (Tov/Kraft), [Oxford Text Archive 1111](https://ota.bodleian.ox.ac.uk/repository/xmlui/handle/20.500.12024/1111), **CC BY-NC-SA 3.0**, non-commercial only – see `LICENSE-CATSS.md`. Converter: `tools/catss/`. The word card's list of Septuagint renderings (`oshb-lxx.js`, built with `tools/catss/lxx-lemma.js`) is derived from this alignment, the OSHB lemmas and the lxx-morph lemmas (below) and falls under the same licence. The CATSS file for Esther does not contain the book of Esther (it repeats Ezra) and carries no morphology; use the Rahlfs version of Esther listed below.
- **Septuagint morphology (lxx-morph)** – lemma (LSJ headword), part of speech and parsing for every Greek word of the bundled Septuagint versions (`lxx-morph.js`, about 620,000 words, 14,080 lemmas; word popup, Greek word card and forms table, lemma search). Source: [OpenScriptorium/lxx-morph](https://github.com/OpenScriptorium/lxx-morph) (mirror [git.sr.ht/~sethkush/lxx-morph](https://git.sr.ht/~sethkush/lxx-morph), state 2026-08-27), data **CC BY 4.0**: *LXX morphology data by Seth Kushniryk, CC BY 4.0, derived from Rahlfs Septuagint (Eliran Wong digital edition).* Changes: converted to a compact index; in the books of the Tanakh the words are aligned to the word order and verse numbering of the CATSS text (99.9 % of its words matched in context; the remaining 0.08 % take the most frequent parsing of their word form and are marked, 40 words have none). Converter: `tools/lxxmorph/build.js`; `tools/lxxmorph/compare-crosswire.js` only counts agreement with the CrossWire LXX module (nothing of that module is included).
- **Septuagint after Rahlfs** – Greek text of the books that have no CATSS version, taken from the same lxx-morph data (Rahlfs, *Septuaginta*, 1935, public domain; digital edition Eliran Wong), 21 files under `bundled/own/…/other/Septuaginta (Rahlfs….json`: as an additional version of Hosea, Esther (with the additions, marked by verse letters), *Das dritte Buch der Makkabäer*, *Das Buch Baruch*, *Der Brief Jeremias*, *Die Psalmen Salomos* and *Prayer of Manasseh* (= Ode 12), where chapters and verses match the existing versions; as separate titles "… (Septuaginta)" where the numbering of Rahlfs differs from the Sefaria/Kautzsch numbering: 1, 2 and 4 Maccabees, Sirach (the prologue as chapter 52), Wisdom of Solomon, Tobit (BA and Sinaiticus), Judith, Susanna and Bel and the Dragon (Old Greek and Theodotion), 1 Esdras and the Odes.
- **Greek glosses (STEPBible)** – short English meanings of the Greek lemmas in `lxx-morph.js`, from *TBESG – Translators Brief lexicon of Extended Strongs for Greek* and the gloss column of *TFLSJ*: [STEPBible-Data](https://github.com/STEPBible/STEPBible-Data), created by Tyndale House, Cambridge / STEPBible.org, **CC BY 4.0**. Matched by lemma (60 % of the lemmas, 97 % of the words; mostly proper names have none).
- **Verse numbering traditions (TVTMS)** – table for converting verse references between the Hebrew (Masoretic, = Sefaria), English (KJV/NRSV), Latin (Vulgate) and Greek (Septuagint) numbering of the 39 books of the Tanakh (`versemap-data.js`, 655 rows, 32 KB; library `versemap.js`). Source: *TVTMS – Translators Versification Traditions with Methodology for Standardisation* in [STEPBible-Data](https://github.com/STEPBible/STEPBible-Data) (`Versification/`), data created by STEPBible.org based on work at Tyndale House, Cambridge, **CC BY 4.0**. Built with `tools/tvtms/build.js` from the “condensed version” of the file. Changes against the source, as its licence asks to be noted: only the four main traditions and only the Tanakh are taken over; Hebrew verses that Sefaria does not count are dropped (Num 25:19); for the Greek tradition the tool picks, section by section, the column that the Rahlfs edition (lxx-morph) actually follows – the tests given in TVTMS plus a comparison of the wording with the bundled, Hebrew-numbered CATSS text – which is another Greek column or the Hebrew numbering in 40 of 297 sections, and 40 single verses (mostly Jer 49 = Rahlfs 30) are corrected by wording. TVTMS has no German (Luther) tradition.

## Textual apparatus and ancient versions

- **Samaritan Pentateuch (Tal–Florentin)** – Hebrew and English (*The Samaritan Pentateuch*, A. Tal and M. Florentin, 2024) from the CACCHT / DT-UCPH dataset 7.5.0 ([doi:10.5281/zenodo.7734632](https://doi.org/10.5281/zenodo.7734632)), **CC BY-NC 4.0** – non-commercial use only; the 1,074 Tal readings are applied to the Hebrew main text, notes and endnotes are kept. Build: `tools/samaritan/`.
- **Peshitta** – the 39 books of the Tanakh from [ETCBC/peshitta](https://github.com/ETCBC/peshitta) (Text-Fabric 0.2; W. Th. van Peursen, G. J. Veldman, C. Sikkel, H. Vlaardingerbroek, D. Roorda / Eep Talstra Centre for Bible and Computer, Peshitta Institute), morphology from [ETCBC/syriac](https://github.com/ETCBC/syriac) (M. Naaijer) where the word streams match exactly; **CC BY-NC 4.0** – non-commercial use only. The word alignment with the MT (`peshitta-alignment/`) and the classified readings (`peshitta-readings/`) are Safran's own work; the printed apparatus of the Leiden edition is not used. Converter and pinned source hashes: `tools/peshitta/`.
- **Hexapla** – Frederick Field, *Origenis Hexaplorum quae supersunt* (Oxford 1875, 2 vols.), public domain, transcribed from the archive.org scans (`origenhexapla01unknuoft`, `origenhexapla02unknuoft`) with Claude; all 39 books, with Field's footnotes. Greek morphology: the LXX lemmas (lxx-morph, CC BY 4.0) and, for the remaining forms, [Morpheus](https://github.com/perseids-tools/morpheus) (Perseus, **CC BY-SA 3.0 US**), plus a manual list (`tools/hexapla/manual-morph.json`). Short meanings for lemmas outside the LXX from LSJ ([PerseusDL/lexica](https://github.com/PerseusDL/lexica), **CC BY-SA**). Build: `tools/hexapla/`. The transcription, the English footnotes, the structured data and the morphology are also published as a dataset of their own: [mitkin89/field-hexapla](https://github.com/mitkin89/field-hexapla), DOI [10.5281/zenodo.24464811](https://doi.org/10.5281/zenodo.24464811) (CC BY 4.0; morphology CC BY-SA).
- **Aleppo witness (MA)** – the differences between the Aleppo text (see above, **CC BY-SA 4.0**) and the Westminster Leningrad Codex, computed chapter by chapter (`aleppo-diff/`, `tools/aleppo/compare.py`); passages where the Aleppo Codex itself is lost are marked *. The derived data stay under CC BY-SA 4.0.
- **Assessments** – the classification of LXX, Peshitta and Hexapla readings, the inferred Hebrew Vorlagen (`tools/hexapla/vorlage.json`, `lxx-readings/`, `peshitta-readings/`) and the manual Greek morphology were made with Claude (2026) and reviewed. They are an aid, not a critical edition, and carry the license of the data they are derived from. The LXX and Peshitta readings and the MT–Peshitta word alignment are also published as a dataset of their own: [mitkin89/lxx-peshitta-apparatus](https://github.com/mitkin89/lxx-peshitta-apparatus), DOI [10.5281/zenodo.24465785](https://doi.org/10.5281/zenodo.24465785) (CC BY-NC-SA 4.0).
- **Biblical DSS text-critical adapter** — same ETCBC/Abegg source and **CC BY-NC 4.0** license as the Qumran texts above, with original character-level reconstruction/uncertainty/correction flags and fragment/line provenance. Source version 2.0.2, commit `0b7774a72b6d0e91712aa2156d2a1d354f1f5e6d`. Separate compressed extracts for 36 books, 262 manuscript sigla and source/OSHB fingerprints are documented in [tools/dss/README.md](tools/dss/README.md). Automatic MT grouping is an adaptation; source readings and existing bundled reading editions are not silently corrected.
- **Digital Kennicott, apparatus for all 39 books** — *The Digital Kennicott. A Digital Edition of Benjamin Kennicott's Vetus Testamentum Hebraicum*, ed. Sebastiano Crestani and Alberto Legnaioli, Universities of Turin and Florence. [Original TEI](https://www.edition-digitalkennicott.unito.it/), explicitly **CC BY-NC-SA 4.0** in its header. Safran preserves the original archive and derives a separate offline apparatus with source glossary, witness metadata and conservative MT positions. See `LICENSE-KENNICOTT.md` and `tools/kennicott/README.md`.
- **Similar chapters** (`similar-chapters.js`) – computed from the OSHB lemmas (CC BY 4.0) by `tools/oshb/similar_chapters.py`.

- **Levy's dictionaries** – Jacob Levy, *Neuhebräisches und chaldäisches Wörterbuch über die Talmudim und Midraschim* (vols. 1–4, 2nd ed. Berlin/Vienna 1924, with the supplements of Fleischer and Goldschmidt) and *Chaldäisches Wörterbuch über die Targumim* (vols. 1–2), public domain; own transcription from page images in eScriptorium with Claude (2026), abbreviations and references marked by script (`tools/levy-talmud/`, `tools/levy-targum/`). Also published as a dataset of its own: [mitkin89/levy-dictionaries](https://github.com/mitkin89/levy-dictionaries), DOI [10.5281/zenodo.24465108](https://doi.org/10.5281/zenodo.24465108) (CC BY 4.0).
- **Krauss** – Samuel Krauss, *Griechische und lateinische Lehnwörter im Talmud, Midrasch und Targum*, part II (Berlin 1899, with notes by Immanuel Löw) and *Talmudische Archäologie* (vols. I–III, Leipzig 1910–1912, scans of the Getty Research Institute on the Internet Archive), public domain; own transcription from page images in eScriptorium with Claude (2026), abbreviations and references marked by script. Also published as a dataset of its own: [mitkin89/krauss-works](https://github.com/mitkin89/krauss-works), DOI [10.5281/zenodo.24465261](https://doi.org/10.5281/zenodo.24465261) (CC BY 4.0).
- **Löw** – Immanuel Löw, *Die Flora der Juden*, vol. I: Kryptogamae, Acanthaceae–Graminaceae (Veröffentlichungen der Alexander Kohut Memorial Foundation IV, Vienna and Leipzig 1926/1928) and vol. II: Iridaceae–Papilionaceae (ibid. vol. II, 1924; scan of the Universitätsbibliothek J. C. Senckenberg, Frankfurt a. M.), public domain; own transcription from page images in eScriptorium with Claude (2026), not proofread (uncertain readings marked [?], Syriac unchecked). Abbreviations resolved on hover, citations linked; the citations appear under “Everything on this passage” in the box “Flora of the Jews (Löw)”.
- **Hamburger** – Jacob Hamburger, *Real-Encyclopädie für Bibel und Talmud* (Abtheilung I, 2nd ed. 1884; Abtheilung II, 1883; supplement volumes I–VI, 1886–1901), public domain; own transcription from the BSB scans (supplement volumes V–VI from the Internet Archive) in eScriptorium with Claude (2026), abbreviations and references marked by script. Also published as a dataset of its own: [mitkin89/hamburger-realencyclopaedie](https://github.com/mitkin89/hamburger-realencyclopaedie), DOI [10.5281/zenodo.24465434](https://doi.org/10.5281/zenodo.24465434) (CC BY 4.0).
- **Hoffmann, word explanations** – footnotes of David Hoffmann's German Mishnah translation (*Mischnajot mit deutscher Übersetzung und Erklärung*, Berlin 1887–1933), public domain; Seder Zeraim, taken from Sefaria; the footnotes that explain a Hebrew headword are extracted by `tools/mishnah-commentary/build-hoffmann-glosses.cjs` and shipped as a small dictionary.
- **German Talmud translations** – Lazarus Goldschmidt's complete translation of the Babylonian Talmud (Berlin 1929–1936; public domain, digitized for Sefaria in 2021) and the 19th-century translations of Pinner (1842), Sammter (1876), Rawicz (1883–1908) and Straschun (1883), public domain; the 19th-century texts are own transcriptions from page images with Claude (2026). Also published as a dataset of its own: [mitkin89/german-talmud-translations](https://github.com/mitkin89/german-talmud-translations), DOI [10.5281/zenodo.24466136](https://doi.org/10.5281/zenodo.24466136) (Goldschmidt CC0, otherwise CC BY 4.0).
- **Mendelssohn** – Moses Mendelssohn's Pentateuch: the Biur and the Taitsch (*Netivot ha-Shalom*, Vienna 1795) and the German translation in Latin script (Dessau 1815), public domain; own transcription from page images in eScriptorium with Claude (2026), with a word alignment of the Dessau text. Also published as a dataset of its own: [mitkin89/mendelssohn-pentateuch](https://github.com/mitkin89/mendelssohn-pentateuch), DOI [10.5281/zenodo.24466528](https://doi.org/10.5281/zenodo.24466528) (CC BY 4.0).

## Bible map

Map of the places of a chapter (🗺 in the reading bar, also from the outline), with distance measurement, elevation profile, notes on places and routes. Sources:
- Places, references, location confidence: [OpenBible.info Bible Geocoding Data](https://github.com/openbibleinfo/Bible-Geocoding-Data) (CC BY 4.0).
- Terrain: Copernicus DEM GLO-30 (© DLR/ESA/Copernicus, free to use with attribution); coasts, rivers, lakes and current borders: Natural Earth (public domain). Converter: `tools/map/`.
- Finer terrain for the Land of Israel and its surroundings (33.8–36.95° E, 29.25–33.7° N; tiles in `map/hi/`, loaded when zooming in): Copernicus DEM GLO-30 with its water body mask (© DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA; all rights reserved), same colours and shading as the base relief.
- Streams and wadis (`map/water.js`) and modern towns (`map/towns.js`): © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), via the country exports of the [Humanitarian OpenStreetMap Team](https://data.humdata.org/organization/hot) and the extracts of download.openstreetmap.fr; modern towns also from Natural Earth populated places (public domain).
- Roman roads (`map/roads.js`): [Itiner-e](https://itiner-e.org) – P. de Soto, A. Pažout, T. Brughmans et al., *A High-Resolution Dataset of Roads of the Roman Empire: Itiner-e static version 2024*, Zenodo, [doi:10.5281/zenodo.17122148](https://doi.org/10.5281/zenodo.17122148) (CC BY 4.0); clipped to the map area and simplified.
- Routes: [UBS Bible Routes](https://github.com/ubsicap/ubs-open-license) (MARBLE, after Leen Ritmeyer, © United Bible Societies 2023, **CC BY-SA 4.0**) – `map/routes.js` is therefore under the same license; Bible references and German titles are our own assignment.
- Places in Josephus (Jewish War, Antiquities 11–20) and in the books of the Maccabees: [ToposText](https://topostext.org) (Brady Kiesling, Aikaterini Laskaridis Foundation; Open Data Commons Attribution). The assignment to Sefaria chapters is derived from the Whiston text (`tools/map/extract_topostext.py`, `tools/map/build_josephus.py`) and stored in `map/josephus.js`.
- Places in rabbinic literature (Talmud Bavli and Yerushalmi, Mishnah, Tosefta, Midrash Rabbah, Sifre and others): ALMA – Ancient Locations in rabbinic literature, compiled by Ido Wachtel (Hebrew University of Jerusalem, GIS), [online map](https://experience.arcgis.com/experience/5ebdd921862447daa05118ad17b118a1). The references were mapped to Sefaria's sections with Sefaria's API (`tools/map/build_alma.py`).
- Jerusalem in detail (🏛 button in the map, at high zoom): [Ordnance Survey of Jerusalem](https://commons.wikimedia.org/wiki/File:1865_Ordnance_Survey_of_Jerusalem_Old_City_full_map.jpg) (Charles W. Wilson, 1864/65, public domain, Wikimedia Commons), hillshade from Copernicus DEM GLO-30, today's streets and wall from [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap contributors, ODbL). Build: `tools/map/build_jerusalem.py`, `tools/map/build_jer_meta.py`.

## Audio and outlines

- **Audio:** Hebrew reading of the Tanakh by Abraham Schmueloff, source: [archive.org](https://archive.org/details/HebrewOldTestamentReadByAbrahamSchmueloff) (Talking Bibles International). Split into chapters; verse markers in `audio-markers/`. The audio files are not part of the repository but of the GitHub release `audio` (one `Audio_<Book>.zip` per book). The licence information is being clarified with Talking Bibles International.
- **Outlines (`outlines/`):** outlines of 39 books transcribed from a printed edition; German and English translations are machine-generated and not proofread. Tools: `tools/assemble_outline_photos.py`, `tools/merge_outline_tr.py`.
- **Talmud outlines (`outlines/Berakhot.json` … `Niddah.json`, 38 tractates):** sugya sections and argument steps from [talmud.dev](https://talmud.dev) (Shaun Regenbaum), AI-generated there; English, Hebrew where talmud.dev has the same division. Pages that talmud.dev has not generated yet (e.g. most of Tamid) are missing. Tools: `tools/talmud_dev/`.

## Interface language

The interface is available in German, English and Hebrew (⋯ menu → Sprache / Language). Hebrew strings live in `i18n-he.js`. The English strings live in `i18n.js`: German original on the left, translation on the right; `{}` and `{#}` (number) are placeholders. New interface strings in the code stay German and get an entry there. `tests/integration/interface-languages.cjs` checks the table.

## License of this project

The source code of this app is released under the [MIT License](../LICENSE).

Mishnah–Tosefta parallels (all tractates except the reviewed Berakhot pilot): link references from Digital Mishnah `standoff/mtalignment` (umd-mith/mishnah-data, commit 39389be, CC BY 4.0; 7,837 links), placed on the Kaufmann words and, automatically, in the public-domain Tosefta (mechon-mamre via Sefaria, `tools/mishnah/sources/tosefta-public-domain-all.json.gz`; 7,722 passages found, with match score and highlighted words). Built by `tools/mishnah/build_tosefta.py`; no Digital Mishnah reference-text transcription is redistributed.
