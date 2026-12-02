# Kontextprüfung Seder Zeraim

**Scope note (Sefaria Goldschmidt expansion):** this completed review covers the previously available 711 source units. The subsequently imported 598 Goldschmidt units in Peah–Bikkurim are not included; their word links remain automatic proposals pending context review. See `goldschmidt-zeraim-import.json` and the current audit output.

Abgeschlossen am 2. Dezember 2026 durch Codex. Geprüft sind alle elf Traktate anhand der vorhandenen deutschen Haupttexte und der unveränderten Digital-Mishnah-Kaufmann-Wortfolge: **711/711 deutsche Quellabschnitte, 47.387 deutsche Wörter, 18.308 Wort-/Idiomgruppen**. Die interne Kennung `hoffmann` bezeichnet die ganze Mischnajot-Ausgabe, nicht alleinige Autorschaft.

| Traktat | Deutsche Quellabschnitte | Deutsche Wörter | Wörter in unsicheren Gruppen |
|---|---:|---:|---:|
| Berakhot | 113 | 7469 | 71 |
| Peah | 69 | 4610 | 21 |
| Demai | 53 | 3598 | 57 |
| Kilayim | 77 | 4923 | 17 |
| Sheviit | 89 | 5808 | 64 |
| Terumot | 101 | 6657 | 59 |
| Maasrot | 40 | 3068 | 25 |
| Maaser Sheni | 57 | 4338 | 24 |
| Challah | 38 | 2455 | 37 |
| Orlah | 35 | 1905 | 21 |
| Bikkurim | 39 | 2556 | 211 |

Die Abschnitte zählen Übersetzungsquellen: 655 aus *Mischnajot mit deutscher Übersetzung und Erklärung* und 56 aus Goldschmidts Mischna-Auszügen zu Berakhot. Unterschiedliche Abschnittszählungen sind berücksichtigt; es wird kein fehlender deutscher Abschnitt erfunden. Goldschmidts bei4:5 angehängte Schiffspassage erscheint interlinear bei Kaufmann4:6. Weitere explizite Abschnittsverknüpfungen betreffen Berakhot3:2→3:3 und5:4→5:3 sowie Bikkurim4:2→4:4. Auch unsichere Kandidaten können ausdrücklich einen anderen Abschnitt benennen.

**43.902 deutsche Wörter** haben bestätigte Kaufmann-Anker. **607 Wörter in 158 Gruppen** bleiben ausdrücklich unsicher; sie bekommen keine normalen Wortverknüpfungen. Weitere **2.878 Wörter** sind im Kontext geprüfte Übersetzererläuterungen, implizite Satzbestandteile oder andere Zusätze ohne einzelne hebräische Entsprechung. Somit bedeutet abgeschlossen: der gesamte vorliegende Umfang ist geprüft, nicht jede Lesart aufgelöst oder jedes Wort einem isolierten hebräischen Wort gleichgesetzt.

## Konkrete Befunde

- Berakhot1:1: מותרין bezeichnet Erlaubnis, die deutschen Texte sagen „verpflichtet“. Kein falscher normaler Wortlink.
- Berakhot1:5: העולם הבא ist im TEI als rechter Randnachtrag markiert; keine deutsche Entsprechung erfunden.
- Sheviit1:3: `שלש` + `שים` ergeben mit dem dokumentierten überzeiligen ש-Nachtrag **של ששים**, „von sechzig“. Die getrennten Quellwörter bleiben getrennt; kein vermeintlicher Dreißig/Sechzig-Konflikt.
- Kilayim4:8: deutsche16 Ellen gegen Kaufmann12 bleiben als Zahlenunterschied offen.
- Terumot1:5: deutsche positive Voraussetzungen gegen Kaufmanns Verneinungen bleiben offen.
- Orlah1:7: Verbot/Erlaubnis des Blättersafts und abweichender Sprecher werden nicht gleichgesetzt.
- Bikkurim4: K-Text ist tatsächlich vorhanden (S07326 bis42rB); seine Textbasis wird nicht verworfen. Umgestellte Passagen sind gesondert verbunden. „Kein Nazir“ gegenüber deutschem „Nazir“ in4:5 bleibt unsicher.

Weitere Entscheidungen stehen in den traktatweisen `context-review-*.md`-Berichten und den JSON-Gruppennotizen. Die Prüfung betrifft Übersetzung und Kontext der Transkription. Sie ist **kein neuer vollständiger Bild-/Vokalisationsabgleich des Manuskripts** und kein neuer Accordance- oder Maagarim-Abgleich. Biblische Wörterbücher wurden nicht verwendet.

## Unveränderte Quellen und Prüfung

Kaufmann-Konsonanten, Wortgrenzen, Wort-IDs und deutsche Originaltexte einschließlich HTML und Fußnoten bleiben unverändert. Gruppen rekonstruieren den deutschen Haupttext exakt. Alle Quellwortfolgen und Haupttexte sind durch SHA-256 gebunden. Abschnittsübergreifende Ziele erfordern zusätzlich genaue Kaufmann-Wortarrays und Hashes. Kontextstatus wird nicht aus formaler Kompatibilität hergeleitet.

`node app/tools/mishnah-german/audit-zeraim-context.cjs --require-complete --require-applied` prüft die711 erwarteten Quellabschnitte, Hashes, tatsächliche K-Wortfolge, Rekonstruktion, Indexgrenzen vollständigen dokumentierten Verbleib der Kaufmann-Wörter (Anker, Kandidat oder begründete fehlende deutsche Wiedergabe) und Übernahme der geprüften Gruppen in die erzeugten Buchdaten. Die vollständige Prüfübersicht steht in `zeraim-context-audit.json`.
