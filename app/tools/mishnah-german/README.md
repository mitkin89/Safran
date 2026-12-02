# German Mishnah interlinear

Two translation lines under the unchanged Digital Mishnah Kaufmann word indices:

- **Mischnajot mit deutscher Übersetzung und Erklärung. Berlin 1887–1933 [de]**: 63 tractates, 4,181 nonempty source units, downloaded from the explicitly selected Sefaria edition. The full translation, HTML and footnotes are bundled separately. Source license metadata are preserved, including `unknown`; no uniform license is asserted for the edition.
- **Goldschmidt**: the existing 37 bundled Mishnah tractates extracted from the Babylonian Talmud, 2,220 nonempty source units. No text is created for the other tractates.

## Editorial state

This is a **provisional automatic word-alignment dataset**, not a completed philological word-for-word edition. A sparse lexical model is trained on the available parallel units with a positional prior during training and decoding. Its starting candidates come from Safran’s existing Mishnah-specific word meanings and our own German lexical correspondences; candidate glosses are not treated as independently reviewed token translations. It does not consult biblical dictionaries. Unknown translations and missing Kaufmann units are retained as open, not declared omissions. Identical section numbers provide candidate parallel units; this release has not independently established every translation/manuscript numbering correspondence. Substantial differences and low lexical evidence require context review.

`reviewed-prefixes.json` records the initial bounded pilots. Source-bound `context-review-*.json` records now cover all existing German source units in **Zeraim (711 units, 47,387 words)**, **Moed (1,267 units, 90,013 words)** and **Nashim (1,110 units, 105,566 words)**: 30 tractates, 3,088 source units and 242,966 words altogether. Avot 1:1 and 1:11 are separate bounded reviews. Every German group in the completed scope is either context-reviewed or explicitly uncertain; other sedarim retain automatic candidates. Formal reconstruction and anchor tests do not establish semantic correctness. See `context-review-zeraim.md`, `context-review-moed.md` and `context-review-nashim.md` for precise scope and findings.

An explicit `heRef` handles established differences in section numbering. Groups stay in their original German source unit and reconstruct that source verbatim, but are displayed only at their intended Kaufmann reference. Every foreign target requires `crossUnitSources`, exact target word arrays and a SHA-256 binding checked against the authoritative Kaufmann witness. For example, Goldschmidt's final ship/raft passage in 4:5 is displayed at Kaufmann Berakhot 4:6; it is not falsely reported missing and is not copied into a new German source unit. UI highlighting uses the target unit's own word indices.

Context inspection preserves disagreements rather than overriding Kaufmann: Berakhot 1:1 has Kaufmann מותרין (permission) against German verpflichtet (obligation), so the German word remains explicitly unresolved with candidate context, never a normal Hebrew word link. The title Rabbi before Eliezer has no independent Kaufmann token here. Goldschmidt’s KÖNIGE in 1:2 is linked only to מלכין; בני is separately reported. The final העולם הבא in 1:5 is a **marginal addition** (`add`, `margin-right`) in the Digital Mishnah transcription, not silently treated as an untranslated main-text word. These are translation/context checks of the transcription, not a new inspection of manuscript images or their pointing.

Run `node app/tools/mishnah-german/apply-context-reviews.cjs` to apply the pinned reviews without retraining. The command validates all review hashes before writing generated data. The main builder applies the same reviews during a full rebuild. Reviewed groups may still contain explicit unresolved variants; `context-reviewed` describes the examination of a unit, not blanket equivalence of every German and Hebrew word.

German groups remain in German source order in the dataset and reconstruct the complete main text after removing footnote markers and footnotes. The original HTML including notes remains in the bundled translation. In the interlinear view groups are displayed at their first Kaufmann word; continuation markers indicate further words of a group. Unmapped words remain accessible under the comparison. Click highlighting links the two German lines to their shared Hebrew indices.

The reader checks the German source's complete `textHash`, exact version title, Kaufmann witness hash, word count and consonants at each position. Changed translations or changed Hebrew tokenization do not inherit old alignments. Pointing alone may change without changing the anchored consonants. All German and Hebrew source text, word boundaries and manuscript evidence remain unchanged by context review. No Westminster or Strong indices are involved.

## Rebuild

From the repository root:

```sh
python3 app/tools/mishnah-german/fetch.py
node app/tools/mishnah-german/extract.cjs
node app/tools/mishnah-german/lexical-starts.cjs
python3 app/tools/mishnah-german/build.py
node app/tools/mishnah-german/apply-context-reviews.cjs
node app/tools/mishnah-german/audit-zeraim-context.cjs --require-complete --require-applied
node app/tools/mishnah-german/audit-moed-context.cjs --require-complete --require-applied
node app/tools/mishnah-german/audit-nashim-context.cjs --require-complete --require-applied
node --test app/tests/mishnah-german-interlinear.test.js
```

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

- hoffmann: 231,602/362,528 German words linked; 1,916 whole units context-reviewed; 149,321 German words in reviewed groups.
- goldschmidt: 123,287/186,226 German words linked; 1,174 whole units context-reviewed; 89,830 German words in reviewed groups.
- Zeraim, Moed and Nashim: all 3,088 existing source units examined. Explicit uncertainties and missing counterparts remain documented. Other sedarim retain automatic candidates except the bounded Avot 1:1 and 1:11 reviews.
