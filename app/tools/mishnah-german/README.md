# German Mishnah interlinear

Two translation lines under the unchanged Digital Mishnah Kaufmann word indices:

- **Mischnajot mit deutscher Übersetzung und Erklärung. Berlin 1887–1933 [de]**: 63 tractates, 4,181 nonempty source units, downloaded from the explicitly selected Sefaria edition. The full translation, HTML and footnotes are bundled separately. Source license metadata are preserved, including `unknown`; no uniform license is asserted for the edition.
- **Goldschmidt**: 61 tractates, 3,765 nonempty source units. The original 37 bundled tractates (2,220 units) are preserved. Ten additional Zeraim tractates (598 units), Shekalim in Moed (52 units), Eduyot and Pirkei Avot in Nezikin (171 units), Middot and Kinnim in Kodashim (49 units), and nine tractates in Tahorot (675 units) come directly from Sefaria’s edition **Talmud Bavli. German. Lazarus Goldschmidt. 1929 [de]**, marked Public Domain by Sefaria. The source HTML, footnotes, exact edition title, API URL, retrieval date and hashes are bundled; see `goldschmidt-zeraim-import.json`, `goldschmidt-moed-import.json`, `goldschmidt-nezikin-import.json`, `goldschmidt-kodashim-import.json` and `goldschmidt-tahorot-import.json`. No text is invented for unavailable tractates.

## Editorial state

**Zeraim, all 75 chapters.** Both editions have source-bound word reviews throughout the seder. There are 655 Mischnajot and 654 Goldschmidt source sections, with 84,643 German main-text tokens in total. The [tractate counts and register of open readings](word-review-zeraim.md) identify the sections with unresolved word correspondences.

**Moed, all 88 chapters.** The 681 Mischnajot and 638 Goldschmidt source sections contain 93,958 German main-text tokens. Each edition has its own word review and records both unresolved readings and omissions. [Tractate counts and register](word-review-moed.md)

**Nashim, all 71 chapters.** The 578 Mischnajot and 532 Goldschmidt sections contain 105,566 German main-text tokens. Each word review is bound to the corresponding edition and Kaufmann witness. [Chapters, source differences and open readings](word-review-nashim.md)

**Nezikin, all 73 chapters.** Both editions cover all ten tractates. The 674 Mischnajot and 644 Goldschmidt source sections contain 121,627 German main-text tokens. Pirkei Avot ends with chapter 5 in these sources. [Tractate counts, source differences and open readings](word-review-nezikin.md)

**Kodashim.** The 91 German chapters comprise 590 Mischnajot and 549 Goldschmidt sections. The image-pointed Kaufmann transcription has 90 chapters, with a gap spanning Keritot 4. Both German editions retain the whole passage with a finding at the boundary of the gap. [Tractate counts, source differences and open readings](word-review-kodashim.md)

**Tahorot, Berlin Mischnajot.** The 126 chapters in all twelve tractates contain 1,003 source sections and 83,010 German main-text tokens. [Tractate counts and open readings](word-review-tahorot-mischnajot.md)

**Tahorot, Goldschmidt.** The ten available digital texts cover 94 chapters, 748 sections and 55,775 German main-text tokens. Oholot and Negaim survive in the printed edition and still await transcription. [Tractate counts and open readings](word-review-tahorot-goldschmidt.md)

The machine-generated starting point is a **provisional automatic word-alignment dataset**, not a completed philological word-for-word edition. A sparse lexical model is trained on the available parallel units with a positional prior during training and decoding. Its starting candidates come from Safran’s existing Mishnah-specific word meanings and our own German lexical correspondences; candidate glosses are not treated as independently reviewed token translations. It does not consult biblical dictionaries. Unknown translations and missing Kaufmann units are retained as open, not declared omissions. Identical section numbers provide candidate parallel units; this release has not independently established every translation/manuscript numbering correspondence. Substantial differences and low lexical evidence require context review.

`reviewed-prefixes.json` records the initial bounded pilots. The earlier Zeraim context review covered the 711 German source sections then available. The ten additional Goldschmidt imports (598 source sections) subsequently received their own word reviews. Existing context reviews and the historical `zeraim-context-audit.json` snapshot are preserved. The Moed context snapshot records the 1,267 source sections and 90,013 tokens available before the Shekalim import. The 1,110 Nashim sections retain their original context reviews alongside the word reviews. The initial context findings for Avot 1:1 and 1:11 are preserved alongside the word reviews. See `context-review-zeraim.md`, `context-review-moed.md` and `context-review-nashim.md` for the earlier findings.

An explicit `heRef` handles established differences in section numbering. Groups stay in their original German source unit and reconstruct that source verbatim, but are displayed only at their intended Kaufmann reference. Every foreign target requires `crossUnitSources`, exact target word arrays and a SHA-256 binding checked against the authoritative Kaufmann witness. For example, Goldschmidt's final ship/raft passage in 4:5 is displayed at Kaufmann Berakhot 4:6; it is not falsely reported missing and is not copied into a new German source unit. UI highlighting uses the target unit's own word indices.

Context inspection preserves disagreements rather than overriding Kaufmann: Berakhot 1:1 has Kaufmann מותרין (permission) against German verpflichtet (obligation), so the German word remains explicitly unresolved with candidate context, never a normal Hebrew word link. The title Rabbi before Eliezer has no independent Kaufmann token here. Goldschmidt’s KÖNIGE in 1:2 is linked only to מלכין; בני is separately reported. The final העולם הבא in 1:5 is a **marginal addition** (`add`, `margin-right`) in the Digital Mishnah transcription, not silently treated as an untranslated main-text word. These are translation/context checks of the transcription, not a new inspection of manuscript images or their pointing.

For a reviewed translator addition, `displayAt` can specify the zero-based Kaufmann word where its clause begins. This controls the display and word-card note. The addition retains an empty `he` list. Set `displayAt` explicitly to `null` for a reviewed addition with no appropriate single-word location. Include a `note` explaining it. The reader shows the annotated German text below the word columns for its Kaufmann section, including when its German source section differs.

Run `node app/tools/mishnah-german/apply-context-reviews.cjs` to apply the pinned reviews without retraining. The command validates all review hashes before writing generated data. The main builder applies the same reviews during a full rebuild. Reviewed groups may still contain explicit unresolved variants; `context-reviewed` describes the examination of a unit, not blanket equivalence of every German and Hebrew word.

German groups remain in German source order in the dataset and reconstruct the complete main text after removing footnote markers and footnotes. The original HTML including notes remains in the bundled translation. In the interlinear view the existing Torah layout is the model: compact colored German lines sit below the participating Kaufmann words, with preserved manuscript comparison rows. Each German group appears once, at its recorded word or in the additions for its section. Separable expressions are assigned to their actual individual words; indivisible German lexemes and phrases can span their recorded Hebrew targets. A shared phrase anchor is not automatically an independently established single-word mapping. Additions (+) and unresolved references (?) remain at an explicitly contextual reading boundary without acquiring invented confirmed anchors. Click highlighting links the two German lines to their shared Hebrew indices.

The reader checks the German source's complete `textHash`, exact version title, Kaufmann witness hash, word count and consonants at each position. Changed translations or changed Hebrew tokenization do not inherit old alignments. Pointing alone may change without changing the anchored consonants. All German and Hebrew source text, word boundaries and manuscript evidence remain unchanged by context review. No Westminster or Strong indices are involved.

## Rebuild

From the repository root:

```sh
python3 app/tools/mishnah-german/fetch.py
node app/tools/mishnah-german/extract.cjs
node app/tools/mishnah-german/lexical-starts.cjs
python3 app/tools/mishnah-german/build.py
node app/tools/mishnah-german/apply-context-reviews.cjs
node app/tools/mishnah-german/audit-zeraim-context.cjs --require-word-reviewed --require-applied
node app/tools/mishnah-german/audit-moed-context.cjs --require-word-reviewed --require-applied
node app/tools/mishnah-german/audit-nashim-context.cjs --require-word-reviewed --require-applied
node app/tools/mishnah-german/audit-nezikin-context.cjs --require-word-reviewed --require-applied
node app/tools/mishnah-german/audit-kodashim-context.cjs --require-word-reviewed --require-applied
node app/tools/mishnah-german/audit-tahorot-context.cjs --require-word-reviewed --require-applied
node --test app/tests/mishnah-german-interlinear.test.js
```

The edition importer accepts `--seder Zeraim` (default), `--seder Moed`, `--seder Nezikin`, `--seder Kodashim`, or `--seder Tahorot`. To append a missing edition using the existing local trained model cache:

```sh
python3 app/tools/mishnah-german/fetch-goldschmidt-zeraim.py --seder Moed
node app/tools/mishnah-german/extract.cjs
python3 app/tools/mishnah-german/build.py --append-missing-versions
```

The append mode decodes only absent versions with the frozen model and asserts that all existing version records are unchanged. A full rebuild can instead train from the expanded corpus and reapply the pinned reviews.

Only Python's standard library and Node are needed. Temporary API snapshots, corpus exports and the model cache are ignored. The edition-specific API requests and retrieval date are preserved in the full bundled German documents. The model cache is bound to the corpus and seed hashes; remove it to train from scratch.

## Partial word reviews

`reviewed-spans-tahorot.json` preserves the individually checked phrases that preceded the full Tahorot section reviews. Each record pins the German edition, its main text, the Kaufmann witness and the section's Hebrew word sequence. Each span starts at a zero-based space-delimited word in the stored German main text. Its groups must reproduce that stretch of German exactly. After editing a span run `node app/tools/mishnah-german/apply-context-reviews.cjs`. For removal of a previously applied span, use the full rebuild from the source corpus.

In Niddah 5:9, both editions translate אלו with an explicit demonstrative. The added copula appears with כדברי. Hovering over either group shows its word-level review. Both editions now have full word reviews. On promotion, the builder verifies the earlier span against the full review or requires an explicit correction with its reason.

## Reader verification

With Electron and a display available, run the production reader check for all 88 Moed chapters:

```sh
cd app
SAFRAN_SMOKE_MISHNAH_GERMAN=1 SAFRAN_SMOKE_MISHNAH_GERMAN_SEDER=2 npm run test:smoke
```

Seder `1` selects the 75-chapter Zeraim check. Seder `3` selects the 71-chapter Nashim check, including source sections without an identically numbered Kaufmann unit. Seder `4` selects all 73 Nezikin chapters. Seder `5` checks the 90 extant Kaufmann chapters of Kodashim and the displayed German text for the gap in Keritot. Seder `6` checks all 126 Kaufmann chapters in Tahorot, including where Goldschmidt is unavailable. All checks also exercise the bounded Berakhot/Peah scenarios for independent German selection, shared highlighting, explicit differences and narrow layout. Book and chapter identifiers are checked before accepting each rendered result.

The historical Nashim audits document an independent second reading of selected context findings, the resulting corrections and the checksums of the corrected context files before the word reviews were added. [Context review audit records](semantic-qa-nashim/README.md)

## Current coverage

- hoffmann has 308,459/362,528 German tokens linked and 4,181 whole units with a source-bound word review. 358,485 tokens are in reviewed groups.
- goldschmidt has 257,228/295,483 German tokens linked and 3,765 whole units context-reviewed, including 3,765 with a separate word review. 291,810 tokens are in reviewed groups.
- Across the six sedarim, all 7,946 bundled German source sections have an edition-specific word review. The register excludes unresolved word correspondences from its translation counts.

The December 2026 placement review searched all 7,271 German source sections for misplaced German introductions and additions. It covered both available editions. Each lexical addition in Berakhot (484), Bava Kamma (1,684) and Kinnim (593) was read individually for placement. In the remaining tractates the review focused on attested patterns, clause boundaries, section changes and additions that belong to a whole passage. An omitted `displayAt` uses automatic placement in German source order.

| Seder | German source sections | Explicit word position | Section-level addition | Automatic position |
| --- | ---: | ---: | ---: | ---: |
| Zeraim | 1,309 | 1,813 | 379 | 4,687 |
| Moed | 1,319 | 1,909 | 109 | 4,104 |
| Nashim | 1,110 | 3,120 | 50 | 7,947 |
| Nezikin | 1,318 | 3,158 | 142 | 8,035 |
| Kodashim | 1,139 | 2,546 | 108 | 6,373 |
| Tahorot | 1,076 | 329 | 0 | 0 |

The three placement columns count reviewed German additions containing letters or digits and having no confirmed or candidate Hebrew link. At the time of that placement review, Tahorot had 396 locally reviewed spans in 192 edition-specific sections. The placement counts predate the full Tahorot reviews.

## Word placement and word-card findings

Yevamot 1:1 in both editions has been refined against the actual K word sequence: Goldschmidt BIS / ANS ENDE / DER WELT and the family genitives now have separate anchors. The original German texts, word arrays, IDs and hashes remain unchanged. FÜNFZEHN still corresponds to the two Hebrew number words; no space is invented inside the German source word. The freer Mischnajot idiom ins Unendliche remains a documented shared equivalent.

Uncertain readings and untranslated Hebrew components mark the affected source word. The existing morphology card and source metadata preview show a separate escaped German-interlinear section. Translation findings do not change morphology or source pointing. Known German additions and genuine shared equivalents are explained separately. Inline display placement never becomes a confirmed translation anchor. The morphology tokenizer excludes German lines and quoted interlinear notes from its Hebrew source projection.

Context review and word granularity remain distinct: existing phrase-level anchors elsewhere in the corpus are not silently reclassified as individually verified word links by this UI change. Every German main-text group is retained, including additions and unresolved passages. The complete-seder Electron check compares every rendered German group and its source identity with the stored projection.
