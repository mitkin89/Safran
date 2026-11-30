# Digital Mishnah: corpus interlinear and Berakhot review

Pinned source commit: `39389be30e93032d722e8dd3b7bcdfe15e76a421`,
https://github.com/umd-mith/mishnah-data .

Kaufmann `S07326`, Parma `S00483`, Cambridge `S01520` explicitly name
CC BY 4.0 in their individual TEI headers. Full original XML snapshots are in
`sources/*.xml.gz`, with SHA-256 recorded in the runtime data. All 63 standard tractates are exposed in Safran; see `CORPUS.md` for
coverage, gaps, the corpus build, and validation. The following detailed pilot
figures describe the preserved Berakhot review. `python3 tools/mishnah/build.py` rebuilds offline.

The reference uses the source's encoded `ab` references (57 Kaufmann, 57 Parma,
59 Cambridge), not the manuscripts' internal `MSMishnah` milestones and not a
verified mapping to every reader edition. It does not replace the reading text.
No reader word highlighting or manuscript morphology is inferred.

The extract shows the corrected reading state: `add` is retained, `del` is
excluded from the running extract, and original `abbr` is preferred to `expan`.
`choice` expansions are matching aids only. All annotations (including implied
editorial additions, deletions, filling material, damage, uncertainty and gaps)
remain individually accessible with exact source attributes and original TEI.
Whitespace/tokenization is mechanical; original XML remains authoritative.

Chapter-wide sequence comparison avoids forcing Cambridge's extra units onto
identically numbered Kaufmann units. Hints retain all participating source
references. They are automated comparison candidates, not a manually reviewed
apparatus or a classification of genealogical/semantic significance. Damaged
and uncertain material is never displayed as a secure omission. This is a pilot:
complete reference mapping and philological review are still required.

## Word/group alignment

`collate_project.py` executes Digital Mishnah's pinned XQuery word preparation
and CollateX Java 1.7.1 (Needleman–Wunsch, unjoined tokens). It concatenates
prepared units in chapter order before collation, so Cambridge's additional
units do not force incorrect same-number pairs. h1 and original transposition
copies are excluded to compare the corrected reading state. This reproduces
the project's preprocessing and algorithm, adapted to Safran's chapter scope;
it is not a downloaded or manually reviewed project apparatus.

`sources/project-collation.json.gz` contains the build-time result, normalized
project tokens, stable word IDs, input SHA-256 and provenance. The normal
`python3 tools/mishnah/build.py` rebuild remains offline and needs no Java.
`project_align.py` bridges complete surviving letter sequences to the original extract,
groups fragments by project word/expansion columns, and retains all original
text, offsets and annotations. Internal gap tokens stay in the same word group;
gap-only tokens outside project words are positioned at boundaries between
their actual source neighbours. They have no lexical counterpart and are not
classified as additions. Missing or reversed anchors still leave material open. No normalized comparison string replaces the diplomatic reading.

All 2,171 Parma tokens and 2,201 Cambridge tokens occur exactly once in linked
or unresolved material. Parma: 2,124 linked to base words, 47 insertions, 0 open.
Cambridge: 2,111 linked, 49 insertions, 41 positioned gap tokens, 0 open.
A positioned gap is not a reconstructed reading or a manually verified word
match. These counts describe automatic placement, not
philological certainty. Two hash-bound, previously reviewed Parma pairs retain
their reviewed status; new automatic placements do not acquire it.

Damaged/uncertain source words and identifiable truncated fragments stay muted
even when placed in a column. Complete words next to a gap keep their normal
variant colour; uncertain context does not imply damage to the word itself. An uncertain empty counterpart is shown as an ellipsis rather
than a secure omission. Original gap extents, additions and deletions remain
available in the source context. All 57 Kaufmann reference units remain visible.

To regenerate the project cache, run:

```
python3 tools/mishnah/collate_project.py --upstream-dir /path/to/build-inputs
```

The input directory must contain `w-sep-to-json-new.xqm` at application commit
`60792f6078128ba15a741d2ec3ac013784d07e0c`, the three `S*-w-sep.xml` files at
the data commit above, Saxon HE 10.9, CollateX tools 1.7.1, Nashorn core 15.4,
and ASM 7.3.1 (`asm`, `asm-commons`, `asm-tree`, `asm-util`, `asm-analysis`).
The tool checks the source and main dependency hashes against
`docs/audits/digital-mishnah-2026-11-26/provenance.json`. It downloads nothing
and uses no external collation server. Java dependencies are build-only and
not distributed with Safran. The script records its eXist/Saxon compatibility
edits and one extraction fix: recursively retaining nested `orig` text. The
upstream dispatcher skipped Cambridge's `לַעְזַר` in Berakhot 1:5 (project word
`S01520.1.1.1.5.00070`), which also disturbed the neighbouring abbreviation
`ר׳` in our character bridge. No characters were missing from either source;
the fix retains the original text rather than using the normalized `reg`
reading. The project's normalization and word-group rules are retained.

Run `python3 tools/mishnah/test_project_align.py` for gap/word/expansion bridge invariants;
`node --test tests/mishnah-textcrit.test.js tests/mishnah-reader.test.js`
checks complete source-token conservation, rendering, reviewed pairs and source
offsets. Source transcripts are Digital Mishnah, CC BY 4.0; the cache contains
adapted, normalized and collated excerpts with the original witness IDs.

## Mishnah–Tosefta passage links

`tosefta-links.json` retains 53 factual passage relationships from the nine
upstream `standoff/mtalignment/mtalignment-1.1.N.xml` files at the pinned commit.
It preserves original word IDs, file hashes, project references, and unresolved
IDs. Only unambiguous exact/group matches bridge the Mishnah reference to
Kaufmann. The original reference/Vienna transcriptions and alignment XML have no
explicit reuse licence in their headers; their transcription text is not bundled
here and is not labelled CC BY 4.0. These are passage links, not variant readings
or a word-for-word Mishnah–Tosefta collation.

The supplied Tosefta reference is flattened into six chapter units. Of 791 target
ID occurrences in the links, 758 do not resolve in that text version. Replacing
witness prefixes or assuming identical section numbering would invent anchors.
These remain visibly unresolved; original project IDs are available in details.

The separate reading preview uses only the Hebrew Public Domain edition
`Tosefta B'rachot` from Sefaria (version source:
http://mechon-mamre.org/b/f/f11.htm). `sources/tosefta-public-domain.json.gz`
contains only Hebrew and its edition metadata, not the API's English versions.
Its seven chapters/151 units differ from the project's six-chapter reference.
Only the first relation has been checked against reading-edition 1:1; all other
relations deliberately have no inferred reading-edition reference or preview.
No red textual-variant classification is applied to these longer parallels.
The build checks the reading payload hash and Kaufmann bridge source hash.

## Main reader

`library-mishnah-reader.js` exposes the three licensed transcriptions as local
reading versions without modifying the library files or source payload. Kaufmann
is the preferred reference. The normal Interlinear chooser controls Digital-Mishnah Kaufmann, Parma and
Cambridge beneath the vocalized reading edition, reusing the apparatus renderer and its original
source-token previews. Independently opened Parma/Cambridge versions retain
their own unit numbering (explicitly labelled), rather than pretending that
equal row numbers imply identical passages. The separate interlinear preference
is saved per reader frame/session; the apparatus filters remain independent.

Main-reader comparison lines repeat their witness names at each visual wrap,
recalculated when the grid is resized. Details opened by click or keyboard focus show only source
metadata, the mechanical transcription token number, alignment status and
annotations overlapping that token (including explicit source expansions). It
does not repeat the paragraph or invent morphology, manuscript dates, folio
locations or certainty percentages. The apparatus retains its separate full
source-context preview.


## Complete corpus and vocalized comparison

TEI line breaks between letter-level elements are often layout, not word boundaries
(overwrites, single `<c>` letters such as Parma ישרא+ל, del→add letter corrections).
`word_boundaries.py` judges each against the Be'eri word forms and writes
`sources/word-joins.json` (1,248 joined, 53 kept as boundaries, with fragments for review);
`build.extract` applies only that list. `MISHNAH_NO_JOIN=1` gives the raw segmentation.
Alternative letters (`<c>` choices in unclear/seg, e.g. ס/ם) put the first in the word and
all on the card. Pointing decisions, word locations, image reviews and review files were
remapped letter by letter.
Transposition and margin marks (`metamark`) are not line text: their content goes to the word
card only (Parma באחדא → באחד); digits or * between letters still separate words.
`MISHNAH_KEEP_METAMARK=1` restores the old stream. The transposition itself is not applied.

All 63 tractates use `project_align.py` with source-bound project caches.
`collate_corpus.py` prepares the pinned source words and the existing vocalized
reading projection, then runs chapter CollateX jobs in a local JVM batch.
It saves diplomatic caches in `sources/project-collation/` and four-witness
reading caches in `sources/project-vocalized-collation/`; Berakhot retains its
two established cache paths. `collate_project.py` and `collate_vocalized.py`
remain single-tractate rebuild helpers.

The vocalized view adds the actual Digital-Mishnah Kaufmann source as `D`
below the unchanged Be'eri reference `K`, followed by `P` and `C`. Comparison
IDs beginning `V00001` are synthetic reading-edition IDs; repeated source IDs
retain their original `sourceId` and receive an occurrence suffix only for
comparison. Source comments are separately preserved, not forced into a
Mishnah word column. See CORPUS.md for reference repairs and VOCALIZED.md
for complete counts and coverage. No Java binaries are shipped with the app.


Two source-hash-bound boundary reviews in `source-boundary-review.json` split
Cambridge Berakhot 1:3 `אד □ ורין` and `א □ הייתי` across the corresponding
base words. The project word file encodes each as one word spanning a gap;
its comparison column must not determine the lexical boundary. `ורין` is
placed under `קורין` and `הייתי` under `הייתי`, in both diplomatic and
vocalized comparisons. The gaps remain independent source boundaries. These
reviews certify the placement only; missing letters are never supplied and
full-reading philological review is not implied. Exact source tokens, project
IDs, source hashes and reference consonants are checked on rebuild.


Gap-aware refinement also checks damaged groups against adjacent empty base
cells. A split needs a unique prefix/suffix correspondence, sufficient surviving
letters and an exact match to the encoded gap length, including a word boundary.
A definite article present only in the reading edition can be treated as a
variant outside the gap. Ambiguous or physically unsupported matches retain
the original uncertain grouping. This places `מ □ ראה` at `מפני / היראה`,
`בתרו □ ד` at `בתרומתן / עד`, and `שפ □ כבת` at `שפלטה / שכבת` without
supplying missing letters. Such refinements stay automatic and uncertain.

## Source-preserving Accordance working editions

`build_zeraim_accordance.cjs` builds the additional working editions for the
remaining Seder Zeraim and Seder Moed from private user-supplied surface texts.
It keeps the original Digital Mishnah Kaufmann words, IDs, raw TEI,
annotations and punctuation. Only individually recorded pointing insertions
are added at strict unique matching anchors; other words stay open. Existing
analyses can cross a separately guarded interlinear link as candidates, without
copying Be'eri pointing. Mishnah dictionary actions remain restricted to
Jastrow, Levy and Krauss.

Original CR, CRLF and LF input is supported. Public audits contain hashes and
reference/span metadata; complete pasted reference files remain private.
The supplied final Pesachim 10:7 line spans three Kaufmann comparison units.
Its original division remains 10:7: the two synthetic comparison headings are
metadata, not new source units or new text. Original UTF-16 spans and hashes
document this mapping; word cards show the differing division. The nine source
commentary words in Pesachim 8:6 remain labelled as commentary in both plain
and interlinear views.

`build_accordance_images.cjs LOCATIONS INVENTORY REVIEW...` binds manuscript
evidence separately. Reproducible source-location maps are bundled as
`sources/kaufmann-{zeraim,moed}-word-locations.json.gz`; the inventories bind
their uncompressed hashes and the original image URLs, dimensions and hashes.
JPEG originals remain outside the repository. The resulting image modules
bind the exact edition hash and each original source word, and retain hashes
of the individual review reports.

The image reports distinguish page/column inspection, independently attempted
consonantal readings, individual observed point marks, and unresolved source
positions. **Neither page coverage nor a matching individual mark certifies
the complete pointing of a word.** The present new reports certify no complete
word vocalizations. Unmatched readings are not silently turned into variants.
Blind counterchecks can leave a formerly clear individual mark uncertain;
no image observation automatically corrects the running text.

Run `node --test tests/kaufmann-zeraim-accordance.test.js` in `app` for corpus
preservation and image-binding checks. Electron uses
`SAFRAN_SMOKE_KAUFMANN_ZERAIM_ACCORDANCE=1`; the optional
`SAFRAN_SMOKE_KAUFMANN_ACCORDANCE_TITLES` accepts `|`-separated titles for
focused checks. `accordance-independent-source-audit.json` documents the
independent comparison with the original private input spans; it is not a
claim of complete manuscript-pointing validation.

For Seder Nashim, `build_nashim_accordance.cjs PRIVATE_AUDIT_JSON` consumes an
independently checked projection of the four private source files. It requires
`approvedForBuild`, unchanged input/catalog hashes and exact UTF-16 body spans.
It maps 573 Kaufmann sections to 580 non-overlapping spans, including joined,
split and unlabelled continuations. Original labels remain in transfer/card
provenance. Arayot and subsequent material are excluded from the seven tractates.
`accordance-nashim-supplied-scope-audit.json` publishes metadata without local
private input paths; each transferred token also retains its original file hash,
span and token hash. No whole copied reference file is bundled.

`../mishnah-morph/build-nashim.cjs` builds form-level grammar and rabbinic lexical
candidates on the existing reading-edition alignment positions. These are neither
Accordance morphology tags nor confirmed Naschim context analyses. Source-bound
occurrence corrections from another tractate are not generalized. The separate
interlinear transfer guards still reject ambiguous or incompatible positions;
Be'eri pointing is never used for the working edition. Original pointing already
present in a Digital Mishnah source word remains untouched.

Nashim manuscript locations use `sources/kaufmann-nashim-word-locations.json.gz`.
The physical manuscript places Gittin before Nazir/Sotah. New image reports retain
actual page/column reading attempts, conservative anchors and unresolved readings,
without certifying complete word pointing. The independent Naschim source audit
checks the generated transfer against the unchanged private token spans and
original Kaufmann text; its final-artifact flag is set only after image metadata
has been incorporated and checked.

`compare_nashim_image_points.cjs PRIVATE_AUDIT_JSON REVIEW...` compares only
positive individual signs against the exact unchanged private reference token.
The aggregate distinguishes agreement, uncertain image features and unsafe
reference comparisons. It never infers absence in an image. Blind counterchecks
can leave an earlier sign uncertain while retaining its initial interpretation
and the independent positive reading separately. The first two Ketubot apparent
differences were not confirmed by the blind countercheck and an additional image
rereading; the running text was not edited to settle them. These sign-level
counts are not a corpus-wide vowel accuracy estimate.
