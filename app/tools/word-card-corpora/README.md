# Word-card corpus index

Rebuild from the repository root with `node scripts/build-word-card-corpora.cjs`.
The generated `app/word-card-corpora-data.js` adds the 35 bundled Greek Josephus/Philo editions and all 63 Mishnah tractates. Tanakh and Septuagint cards use their existing indexes at runtime.

Greek records use the source-bound lemma and morphology in the reading editions. Manual Gorman overrides use the same word-stream and token-boundary checks as `GreekCorpus.at`. Reading-text hashes are verified before indexing. Attribution and licenses remain those in `tools/greek-corpus/README.md` and `bundled/greek-corpus-LICENSES.md` (automatic OGA data CC BY-SA 4.0; manual Gorman data CC BY-NC-SA 4.0). The combined index includes the separately attributed manual layer and is not relicensed as BY-SA.

Mishnah records come from the Kaufmann A50 manuscript-image editions listed in `mishnah-kaufmann-image-catalog.js`, with source edition paths retained. These are candidate analyses; tokens with no assigned lemma are omitted and does not assert lexical identity with identically spelled Tanakh entries. Multiple analyses of one token are counted once in totals and once per matching facet. Facet totals can overlap for ambiguous analyses. Each reference retains its source edition, section path, row label and token index.

The Mishnah overview groups tractates by their Kaufmann seder coordinates. Relative frequencies use the number of diplomatic words in each tractate. Root families use explicit roots in the Mishnah analyses. German rendering counts come from the bundled Mischnajot and Goldschmidt editions. The builder checks their text hashes, resolves cross-unit references and matches the original word and its source offsets. Counts include reviewed single-word links. Open links, multiword Hebrew groups and translator additions do not supply a rendering for an individual word. Edition comparisons pair readings at the same Kaufmann token.


Tests: `node --test app/tests/word-card-corpora.test.js` and the Electron smoke scenario `SAFRAN_SMOKE_CORPUS_CARDS=1`.

The index also includes the five Tal–Florentin Samaritan reading books. Only
actual reading tokens carrying source morphology are indexed; changed readings
without analysis are omitted. Prefix segments retain their own lexemes and
source tokens are deduplicated in combined counts.

Aquila, Symmachus and Theodotion use the validated Field reading selection from
`hexapla-word-index.js` (single Hebrew anchors, excluding editorial references).
Greek tokens use `hexapla-morph.js`; ambiguous analyses remain alternatives,
counting each source token once. These are fragment counts, not full-translation
coverage. Each hit retains the original reading, attribution and Field page,
with access to original text and footnotes. Verse links open the Hebrew anchor.

The Vienna Tosefta (61 tractates, Digital Mishnah transcription) is added by
`scripts/build-tosefta-card-corpus.cjs` from `tosefta-maagarim/`. Only words
with a Maʾagarim entry at the passage are indexed. Lemma, homonym number and
gloss come from the Academy; verbs also carry its stem and tense. Several
entries for one word are counted once and marked as candidates. Text hashes of
the shipped editions are checked.

Categories for Mishnah and Tosefta lemmas: `node app/tools/word-card-categories/build.cjs`
(after this index) writes `word-card-categories.js`. Sources: the SDBH categories of the
Tanakh noun with the same consonants (nouns only), Löw's plant profiles and plant-name register
(family with most references; doubtful names omitted), and Krauss's Hebrew-Aramaic word register
of the Talmudische Archäologie (chapter › part › paragraph).
