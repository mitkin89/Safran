# Wilhelm Bacher – digitale Transkriptionen (Agada-Werke, Exegetische Terminologie, Tradition und Tradenten)

<img src="portraits/bacher.jpg" alt="Porträt Wilhelm Bachers" width="180" align="right">

[English](README.md)

Version {{VERSION}} ({{DATE}}). Volltext-Transkriptionen der Hauptwerke **Wilhelm Bachers** (1850–1913) zur rabbinischen
Agada und ihren Tradenten, angefertigt aus öffentlichen Digitalisaten auf archive.org und aufbereitet für die
Offline-Bibliothek [Safran](https://github.com/mitkin89/Safran):

| Datei (`data/texts/…`) | Werk |
|---|---|
| `agada-der-tannaiten` | Die Agada der Tannaiten, Bd. I (2. Aufl. 1903) und II (1890) |
| `agada-der-palaestinensischen-amoraeer` | Die Agada der palästinensischen Amoräer, Bd. I–III (1892–1899) |
| `agada-der-babylonischen-amoraeer` | Die Agada der babylonischen Amoräer (1878, mit den Ergänzungen von 1913) |
| `agada-der-gelehrten` | Rabbanan. Die Gelehrten der Tradition – Die Agada der Gelehrten (1914) |
| `bibelstellenregister` | Die Agada der Tannaiten und Amoräer. Bibelstellenregister (1902) |
| `exegetische-terminologie` | Die exegetische Terminologie der jüdischen Traditionsliteratur, Teil I–II (1899, 1905) |
| `tradition-und-tradenten` | Tradition und Tradenten in den Schulen Palästinas und Babyloniens (1914) |
| `register-zu-den-agada-werken` | Für Safran aus Bachers Werken zusammengestelltes Register (keine Arbeit Bachers, s. dessen Hinweise) |

Ausgabe, Digitalisat-Kennungen und Editionshinweise stehen in `versionTitle`, `versionSource` und `versionNotes`
jeder JSON-Datei und in `data/index.json`.

## Dateien

- `data/texts/<Werk>.json` – der Text wie in Safran: `text[Abschnitt][Absatz]` (HTML; Fußnoten beim Zeichen,
  Druckseiten als `[S. n]`, `[II, S. n]`, Sperrdruck kursiv, Stellenangaben über `data-sref` verlinkt).
- `data/texts/<Werk>.txt` – Klartext, jeder Absatz mit `[Abschnitt:Absatz]`, Fußnoten als `[Anm. n: …]`.
- `data/citations/<Werk>.tsv` – Verweise der Absätze auf Bibel, Mischna, Talmud, Midrasch usw.
  (`passage` = Abschnitt:Absatz, `target` = Stelle in Sefaria-Schreibweise, `type`, `category`).
- `data/rabbis.json`, `data/rabbis.tsv` – die Gelehrten, denen Bacher ein Kapitel widmet, mit hebräischen
  Namensformen und Verweisen (`Abschnitt:Absatz`) auf ihre Kapitel.
- `data/terminology-dictionary.json` – die Exegetische Terminologie als Wörterbuch (Stichwörter → Artikel).
- `data/index.json` – Katalog mit Zählungen; `manifest.json` – SHA-256 aller Dateien und der Safran-Eingaben.
- `portraits/bacher.jpg` – Porträt Wilhelm Bachers, unverändert aus Safran (Herkunft in `portraits/README.md`).
- `reports/check-report.md` – automatische Prüfungen (unmögliche Bibelverse, Lücken in der Seitenzählung);
  `scripts/` – die Safran-Werkzeuge, mit denen die Daten gebaut und geprüft wurden, und `validate.cjs`.

Prüfen: `node scripts/validate.cjs` (Node.js 18+).

## Stand und Einschränkungen

Die Transkriptionen wurden mit Claude (Anthropic, Opus) aus den Seitenbildern angefertigt und sind **nicht
korrekturgelesen**. Unsichere Lesungen tragen ein `[?]`; Druckfehler sind in der Regel wie gedruckt belassen;
Bachers Berichtigungen und Nachträge sind nicht in den Text eingearbeitet. Verknüpfungen und Register sind
halbautomatisch erzeugt und können Fehler enthalten – maßgeblich ist der gedruckte Text. Fehler bitte als Issue melden.

## Lizenz

Bachers Texte sind gemeinfrei. Transkription, Auszeichnung, Verknüpfungen, Register und Datendateien stehen unter
**CC BY 4.0**, die Skripte unter MIT. Siehe [LICENSE.md](LICENSE.md). Zitierweise: [CITATION.cff](CITATION.cff).
