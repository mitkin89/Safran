# German Mishnah interlinear

Two translation lines under the unchanged Digital Mishnah Kaufmann word indices:

- **Mischnajot mit deutscher Übersetzung und Erklärung. Berlin 1887–1933 [de]**: 63 tractates, 4,181 nonempty source units, downloaded from the explicitly selected Sefaria edition. The full translation, HTML and footnotes are bundled separately. Source license metadata are preserved, including `unknown`; no uniform license is asserted for the edition.
- **Goldschmidt**: 47 tractates, 2,818 nonempty source units. The original 37 bundled tractates (2,220 units) are preserved. Ten additional Zeraim tractates (598 units) come directly from Sefaria’s edition **Talmud Bavli. German. Lazarus Goldschmidt. 1929 [de]**, marked Public Domain by Sefaria. The source HTML, footnotes, exact edition title, API URL, retrieval date and hashes are bundled; see `goldschmidt-zeraim-import.json`. No text is invented for unavailable tractates.

## Editorial state

**Berakhot, chapters 1–9.** Both editions now have a separate source-bound word review. All 57 Mischnajot and 56 Goldschmidt source sections were checked word by word. The 49 open groups have explanations at their Kaufmann indices. The earlier context records remain alongside each word review. See the [chapter counts and register of open readings](word-review-berakhot.md).

This is a **provisional automatic word-alignment dataset**, not a completed philological word-for-word edition. A sparse lexical model is trained on the available parallel units with a positional prior during training and decoding. Its starting candidates come from Safran’s existing Mishnah-specific word meanings and our own German lexical correspondences; candidate glosses are not treated as independently reviewed token translations. It does not consult biblical dictionaries. Unknown translations and missing Kaufmann units are retained as open, not declared omissions. Identical section numbers provide candidate parallel units; this release has not independently established every translation/manuscript numbering correspondence. Substantial differences and low lexical evidence require context review.

`reviewed-prefixes.json` records the initial bounded pilots. Source-bound `context-review-*.json` records now cover all existing German source units in **Zeraim (711 units, 47,387 words)**, **Moed (1,267 units, 90,013 words)** and **Nashim (1,110 units, 105,566 words)**: 30 tractates, 3,088 source units and 242,966 words altogether. Avot 1:1 and 1:11 are separate bounded reviews. Every German group in the completed scope is either context-reviewed or explicitly uncertain; other sedarim retain automatic candidates. Formal reconstruction and anchor tests do not establish semantic correctness. See `context-review-zeraim.md`, `context-review-moed.md` and `context-review-nashim.md` for precise scope and findings.

**New Zeraim scope:** the 598 additional Sefaria Goldschmidt units are automatic proposals, not context-reviewed. The preceding 711-unit Zeraim review total describes the previously available editions (Mischnajot and Goldschmidt Berakhot), not these new units. `zeraim-context-audit.json` remains the historical completed review snapshot. A fresh audit reports the additional units as missing reviews; `--require-complete` correctly fails until those reviews are done. The reader retains every German main-text group, with unresolved links explicitly marked. Matching section numbers are provisional, especially where editions divide the text differently.

An explicit `heRef` handles established differences in section numbering. Groups stay in their original German source unit and reconstruct that source verbatim, but are displayed only at their intended Kaufmann reference. Every foreign target requires `crossUnitSources`, exact target word arrays and a SHA-256 binding checked against the authoritative Kaufmann witness. For example, Goldschmidt's final ship/raft passage in 4:5 is displayed at Kaufmann Berakhot 4:6; it is not falsely reported missing and is not copied into a new German source unit. UI highlighting uses the target unit's own word indices.

Context inspection preserves disagreements rather than overriding Kaufmann: Berakhot 1:1 has Kaufmann מותרין (permission) against German verpflichtet (obligation), so the German word remains explicitly unresolved with candidate context, never a normal Hebrew word link. The title Rabbi before Eliezer has no independent Kaufmann token here. Goldschmidt’s KÖNIGE in 1:2 is linked only to מלכין; בני is separately reported. The final העולם הבא in 1:5 is a **marginal addition** (`add`, `margin-right`) in the Digital Mishnah transcription, not silently treated as an untranslated main-text word. These are translation/context checks of the transcription, not a new inspection of manuscript images or their pointing.

Run `node app/tools/mishnah-german/apply-context-reviews.cjs` to apply the pinned reviews without retraining. The command validates all review hashes before writing generated data. The main builder applies the same reviews during a full rebuild. Reviewed groups may still contain explicit unresolved variants; `context-reviewed` describes the examination of a unit, not blanket equivalence of every German and Hebrew word.

German groups remain in German source order in the dataset and reconstruct the complete main text after removing footnote markers and footnotes. The original HTML including notes remains in the bundled translation. In the interlinear view the existing Torah layout is the model: compact colored German lines sit below the participating Kaufmann words, with preserved manuscript comparison rows. All German groups appear inline exactly once. Separable expressions are assigned to their actual individual words; indivisible German lexemes and phrases can span their recorded Hebrew targets. A shared phrase anchor is not automatically an independently established single-word mapping. Continuation arrows and leftover German-text footers are not used. Additions (+) and unresolved references (?) remain at an explicitly contextual reading boundary without acquiring invented confirmed anchors. Click highlighting links the two German lines to their shared Hebrew indices.

The reader checks the German source's complete `textHash`, exact version title, Kaufmann witness hash, word count and consonants at each position. Changed translations or changed Hebrew tokenization do not inherit old alignments. Pointing alone may change without changing the anchored consonants. All German and Hebrew source text, word boundaries and manuscript evidence remain unchanged by context review. No Westminster or Strong indices are involved.

## Rebuild

From the repository root:

```sh
python3 app/tools/mishnah-german/fetch.py
node app/tools/mishnah-german/extract.cjs
node app/tools/mishnah-german/lexical-starts.cjs
python3 app/tools/mishnah-german/build.py
node app/tools/mishnah-german/apply-context-reviews.cjs
node app/tools/mishnah-german/audit-zeraim-context.cjs --require-applied # new Goldschmidt reviews are pending
node app/tools/mishnah-german/audit-moed-context.cjs --require-complete --require-applied
node app/tools/mishnah-german/audit-nashim-context.cjs --require-complete --require-applied
node --test app/tests/mishnah-german-interlinear.test.js
```

To append the new Zeraim edition while preserving every existing alignment (requires the existing local trained model cache):

```sh
python3 app/tools/mishnah-german/fetch-goldschmidt-zeraim.py
node app/tools/mishnah-german/extract.cjs
python3 app/tools/mishnah-german/build.py --append-missing-versions
```

The append mode decodes only absent versions with the frozen model and asserts that all existing version records are unchanged. A full rebuild can instead train from the expanded corpus and reapply the pinned reviews.

Only Python's standard library and Node are needed. Temporary API snapshots, corpus exports and the model cache are ignored. The edition-specific API requests and retrieval date are preserved in the full bundled German documents. The model cache is bound to the corpus and seed hashes; remove it to train from scratch.

## Reader verification

With Electron and a display available, run the production reader check for all 88 Moed chapters:

```sh
cd app
SAFRAN_SMOKE_MISHNAH_GERMAN=1 SAFRAN_SMOKE_MISHNAH_GERMAN_SEDER=2 npm run test:smoke
```

Seder `1` selects the 75-chapter Zeraim check. Seder `3` selects the 71-chapter Nashim check, including source sections without an identically numbered Kaufmann unit. All checks also exercise the bounded Berakhot/Peah scenarios for independent German selection, shared highlighting, explicit differences and narrow layout. Book and chapter identifiers are checked before accepting each rendered result.

Targeted independent semantic audits for Nashim and a manifest of the final review hashes are preserved in [semantic-qa-nashim](semantic-qa-nashim/README.md). They record pre-correction findings as well as their resolution; they are not an exhaustive second review of every confirmed link.

## Current coverage

- hoffmann: 231,495/362,528 German tokens linked; 1,916 whole units context-reviewed, including 57 word-reviewed; 149,321 tokens in reviewed groups.
- goldschmidt: 138,611/223,482 German tokens linked; 1,174 whole units context-reviewed, including 56 word-reviewed; 89,828 tokens in reviewed groups.
- Zeraim, Moed and Nashim: all 3,088 existing source units examined. Explicit uncertainties and missing counterparts remain documented. Other sedarim retain automatic candidates except the bounded Avot 1:1 and 1:11 reviews.

## Word placement and word-card findings

Yevamot 1:1 in both editions has been refined against the actual K word sequence: Goldschmidt BIS / ANS ENDE / DER WELT and the family genitives now have separate anchors. The original German texts, word arrays, IDs and hashes remain unchanged. FÜNFZEHN still corresponds to the two Hebrew number words; no space is invented inside the German source word. The freer Mischnajot idiom ins Unendliche remains a documented shared equivalent.

Uncertain readings and untranslated Hebrew components mark the affected source word. The existing morphology card and source metadata preview show a separate escaped German-interlinear section. Translation findings do not change morphology or source pointing. Known German additions and genuine shared equivalents are explained separately. Inline display placement never becomes a confirmed translation anchor. The morphology tokenizer excludes German lines and quoted interlinear notes from its Hebrew source projection.

Context review and word granularity remain distinct: existing phrase-level anchors elsewhere in the corpus are not silently reclassified as individually verified word links by this UI change. Every German main-text group is retained, including additions and unresolved passages. The complete-seder Electron check compares every rendered German group and its source identity with the stored projection.
