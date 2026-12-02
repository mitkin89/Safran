# German Mishnah interlinear

Two translation lines under the unchanged Digital Mishnah Kaufmann word indices:

- **Mischnajot mit deutscher Übersetzung und Erklärung. Berlin 1887–1933 [de]**: 63 tractates, 4,181 nonempty source units, downloaded from the explicitly selected Sefaria edition. The full translation, HTML and footnotes are bundled separately. Source license metadata are preserved, including `unknown`; no uniform license is asserted for the edition.
- **Goldschmidt**: the existing 37 bundled Mishnah tractates extracted from the Babylonian Talmud, 2,220 nonempty source units. No text is created for the other tractates.

## Editorial state

This is a **provisional automatic word-alignment dataset**, not a completed philological word-for-word edition. A sparse lexical model is trained on the available parallel units with a positional prior during training and decoding. Its starting candidates come from Safran’s existing Mishnah-specific word meanings and our own German lexical correspondences; candidate glosses are not treated as independently reviewed token translations. It does not consult biblical dictionaries. Unknown translations and missing Kaufmann units are retained as open, not declared omissions. Identical section numbers provide candidate parallel units; this release has not independently established every translation/manuscript numbering correspondence. Substantial differences and low lexical evidence require context review.

`reviewed-prefixes.json` contains the exact limited passages reviewed in context (the opening question and first time limit in Berakhot 1:1 for each translation, plus the complete Mischnajot units Peah 1:1 and Avot 1:1). Every other mapped group remains `machine`; unmapped words remain `uncertain`. Formal source reconstruction and anchor tests do not establish semantic correctness. In particular, different senses and recurrent words need further review. `coverage.json` records actual automatic coverage rather than claiming that all German words are mapped.

German groups remain in German source order in the dataset and reconstruct the complete main text after removing footnote markers and footnotes. The original HTML including notes remains in the bundled translation. In the interlinear view groups are displayed at their first Kaufmann word; continuation markers indicate further words of a group. Unmapped words remain accessible under the comparison. Click highlighting links the two German lines to their shared Hebrew indices.

The reader checks the German source's complete `textHash`, exact version title, Kaufmann witness hash, word count and consonants at each position. Changed translations or changed Hebrew tokenization do not inherit old alignments. Pointing alone may change without changing the anchored consonants. No Westminster or Strong indices are involved.

## Rebuild

From the repository root:

```sh
python3 app/tools/mishnah-german/fetch.py
node app/tools/mishnah-german/extract.cjs
node app/tools/mishnah-german/lexical-starts.cjs
python3 app/tools/mishnah-german/build.py
node --test app/tests/mishnah-german-interlinear.test.js
```

Only Python's standard library and Node are needed. Temporary API snapshots, corpus exports and the model cache are ignored. The edition-specific API requests and retrieval date are preserved in the full bundled German documents. The model cache is bound to the corpus and seed hashes; remove it to train from scratch.

## Current coverage

- hoffmann: 148,948/362,528 German words with a link (41.1%); 145 words in explicitly reviewed groups. All other linked words remain automatic candidates.
- goldschmidt: 71,578/186,226 German words with a link (38.4%); 30 words in explicitly reviewed groups. All other linked words remain automatic candidates.
