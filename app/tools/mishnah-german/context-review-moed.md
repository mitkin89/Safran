# Kontextprüfung Seder Moed

Dieser Bericht dokumentiert die Kontextprüfung vom 2. Dezember. Die anschließende [Wortprüfung für beide deutschen Ausgaben](word-review-moed.md) führt auch die später hinzugekommenen 52 Goldschmidt-Abschnitte in Schekalim auf.

Abgeschlossen am 2. Dezember 2026 durch Codex. **Alle zwölf Traktate: 1.267/1.267 vorhandene deutsche Quellabschnitte, 90.013 deutsche Wörter, 35.414 Wort-/Idiomgruppen**. Davon 681 Quellabschnitte aus *Mischnajot mit deutscher Übersetzung und Erklärung* und 586 aus den vorhandenen Goldschmidt-Mischna-Auszügen. Die interne Kennung `hoffmann` bezeichnet die ganze Mischnajot-Ausgabe, keine alleinige Autorschaft.

| Traktat | Deutsche Quellabschnitte | Deutsche Wörter | Wörter in unsicheren Gruppen |
|---|---:|---:|---:|
| Shabbat | 271 | 18.232 | 292 |
| Eruvin | 186 | 12.885 | 204 |
| Pesachim | 176 | 13.045 | 302 |
| Shekalim | 52 | 4.258 | 39 |
| Yoma | 116 | 9.725 | 431 |
| Sukkah | 100 | 6.550 | 117 |
| Beitzah | 81 | 4.714 | 105 |
| Rosh Hashanah | 68 | 4.748 | 31 |
| Ta'anit | 66 | 5.934 | 184 |
| Megillah | 64 | 4.460 | 23 |
| Moed Katan | 44 | 2.458 | 29 |
| Chagigah | 43 | 3.004 | 17 |

**84.590 deutsche Wörter** haben bestätigte Kaufmann-Anker. **1.774 Wörter in 444 Gruppen** bleiben ausdrücklich unsicher und bekommen keine normalen Wortverknüpfungen. Weitere **3.649 Wörter** sind im Kontext geprüfte Ergänzungen, implizite Satzbestandteile oder andere deutsche Formulierungen ohne eigene hebräische Einzelentsprechung. Abgeschlossen bedeutet: der gesamte vorliegende Umfang ist geprüft, nicht jede Lesart aufgelöst oder jedes deutsche Wort mit einem isolierten hebräischen Wort gleichgesetzt.

## Zählung und vorhandener Text

Deutsche Quellabschnitte sind keine identisch gezählten Kaufmann-Einheiten. 66 Review-Datensätze binden zusätzlich andere tatsächliche K-Zielfelder. Echte Überhänge werden mit `heRef` am richtigen Kaufmann-Abschnitt gezeigt; die deutschen Worte bleiben in ihrer originalen Quelle und werden nicht kopiert. Ganze Kaufmann-Abschnitte ohne deutschen Text im gelieferten Auszug erhalten ebenfalls ein gehashtes Zielfeld und eine begründete Fehlbestandsnotiz, ohne erfundene deutsche Wörter.

Beispiele: GoldYoma 1:4 enthält K 1:3; Gold 1:5 enthält K 1:6. GoldMoedKatan 1:7 enthält K 1:8. GoldPesachim 7:1 enthält den Anfang von K 7:2; Gold 10:5 enthält den Anfang von K 10:6. Fehlende GoldRoshHashanah 2:9-Erzählung, GoldEruvin 10:5 und GoldSukkah 5:2–4/5:8 sind als konkrete Fehlbestände des **gelieferten Haupttexts** dokumentiert. Das ist keine Behauptung über den gesamten historischen Goldschmidt-Druck.

## Reale Unterschiede und Quellschichten

- Schabbat 6:8: deutsche erste Erlaubnisregel gegenüber den tatsächlich ungetilgten K-Negationen bleibt offen.6:10 und 21:3 enthalten Sprecher-/Schulunterschiede, nicht automatisch korrigierte Standardnamen.
- Eruvin 8:4 und 8:10: Verneinungen gegenüber deutschen positiven Regeln bleiben offen. Lange Höhen-/Abstandsbedingungen sind in kleinere Gruppen gegliedert; die Knecht-/Magd-/Begründungsteile 7:6 nicht auf ein einziges Wort geheftet.
- Pesachim 7:5: Der zunächst vermutete Rechtswiderspruch wurde beim unabhängigen TEI-Gegencheck korrigiert: direkt hinter dem letzten אינו steht die editorische Notiz `deleted`. Der Token bleibt erhalten, die positive deutsche Regel bindet nur das folgende זורק; die Lesestufe ist ausdrücklich dokumentiert.
- Pesachim 8:6: Randwiederholung von 8:7 und Schreiberkommentar bleiben Quellbestand, ohne zweite deutsche Wiedergabe.10:4 hat K-Negation nicht einmal statt deutscher positiver Einmaligkeit.10:5 zusätzliche Generationen-/Erzählpassage ist nicht als Kaufmann-Text ausgegeben.
- Yoma 6:2: K bricht im tatsächlich gebundenen Haupttext bei der Anrufung ab; die langen deutschen Fortsetzungen werden nicht frei an die vorhandenen Worte gehängt. Shekalim-Datums-/Geld-/Personenabweichungen bleiben offen.
- Sukkah: tatsächliche Blatt-/Weidenurteile und Randvarianten werden von den deutschen Gegenaussagen getrennt. Eingedrungene deutsche Editionsanweisung bleibt Quellartefakt, kein normaler Mischnasatz.
- RoshHashanah 4:3: Provinz gegenüber K-Tempel;4:5 Tagesheiligung gegenüber K-Heiligung des Namens bleiben offen. Ta'anit 2:5 hat K positive Amen-Antwort gegenüber deutscher Negation. Megillah 4:10 unterscheidet deutsche Vorleseerlaubnis und K-Verbot.

Die traktatweisen `context-review-moed-*.md`-Berichte und JSON-Gruppennotizen nennen die einzelnen Entscheidungen. Keine biblischen Wörterbücher wurden verwendet. Dies ist eine Übersetzungs-/Kontextprüfung der vorhandenen Transkription, **kein neuer vollständiger Manuskriptbild-, Punktierungs-, Accordance- oder Maagarim-Abgleich**.

## Unveränderte Quellen und Validierung

Kaufmann-Konsonanten, Wortgrenzen, Wort-IDs und deutsche Originaltexte einschließlich HTML und Fußnoten bleiben unverändert. Jede Gruppenfolge rekonstruiert den deutschen Haupttext exakt. Alle primären und fremden Wortfolgen und deutschen Haupttexte sind durch SHA-256 gebunden. Jede deutsche Gruppe erscheint in der Projektion genau einmal. Jeder tatsächliche K-Abschnitt je vorhandener deutscher Version und jeder lokale/fremde K-Index ist als Anker, Kandidat oder konkret begründete fehlende deutsche Wiedergabe dokumentiert.

`node app/tools/mishnah-german/audit-moed-context.cjs --require-complete --require-applied` prüft Scope, Hashes, tatsächliche K-Wortfolge, Rekonstruktion, Indexgrenzen, vollständige K-Referenz-/Worterfassung und Übernahme der geprüften Gruppen in die erzeugten Buchdaten. `moed-context-audit.json` enthält die vollständige Prüfübersicht. Zeraim wird mit demselben gemeinsamen Prüfer weiterhin separat vollständig validiert.
