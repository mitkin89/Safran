# Kontextprüfung: Yevamot 9–12

Geprüft am 2. Dezember 2026 durch Codex. Die 50 vorhandenen deutschen Quellabschnitte mit 6.627 durch Leerraum getrennten Wörtern wurden vollständig gegen die tatsächlichen K-Wörter und die zugehörigen TEI-Annotationen gelesen. `hoffmann` bezeichnet hier die Mischnajot-Ausgabe, nicht einen behaupteten alleinigen Übersetzungsautor. `goldschmidt` bezeichnet den gelieferten Auszug. Keine Faksimileprüfung und keine biblischen Wörterbücher wurden verwendet.

| Version | Quellabschnitte | Eigene Wort-/Idiomgruppen | Unsichere Gruppen | Unrendered-Einträge |
| --- | ---: | ---: | ---: | ---: |
| Mischnajot (`hoffmann`) | 28 | 692 | 11 | 8 |
| Goldschmidt | 22 | 675 | 7 | 10 |
| Gesamt | 50 | 1.367 | 18 | 18 |

Die JSON-Datei enthält neue manuell erarbeitete Gruppen. Es wurden keine vorhandenen Maschinenanker in geprüfte Anker umgestempelt. Deutsche Quelltexte und K-Wortgrenzen bleiben erhalten. Jede unbeankerte deutsche Erklärung hat einen konkreten Kommentar. Echte Bedeutungs-, Zahlen- oder Sprecherabweichungen haben `status: uncertain`, leere aktive Anker und explizite Kandidaten.

## Abschnittsverschiebungen

Vollständige unveränderte fremde K-Wortarrays mit eigenen SHA-256-Hashes stehen in `crossUnitSources`; die Gruppen tragen `heRef`:

- Beide deutschen 9:2 enthalten K 9:3,0–45; die jeweiligen deutschen 9:3 beginnen erst bei K 9:3,46.
- Goldschmidt 9:5 enthält vollständig K 9:6.
- Goldschmidt 10:1 enthält vollständig K 10:2.
- Goldschmidt 10:5 enthält K 10:6; die doppelte K-Bruderhandlungsreihe wird dabei nur einmal übersetzt.
- Goldschmidt 10:7 enthält K 10:8,0–21. Goldschmidt 10:8 beginnt bei K 10:8,22 und enthält anschliessend vollständig K 10:9.
- Goldschmidt 11:4 enthält vollständig K 11:5, Goldschmidt 11:6 vollständig K 11:7.
- Goldschmidt 12:1 enthält K 12:2,0–27; der deutsche 12:2 setzt erst bei K 12:2,28 ein.

Die fehlenden eigenen Goldschmidt-Abschnittsnummern 9:6, 10:2, 10:6, 10:9, 11:5 und 11:7 sind daher keine inhaltlichen Fehlbestände des gelieferten Auszugs. Keine Aussage über den historischen Gesamtumfang einer Ausgabe wird daraus abgeleitet.

## Konkrete Befunde

- 9:1: Beide deutschen Fassungen vertauschen in der zweiten Fallgruppe die Rollen von K `כשר` und `חלל`. Diese Personen bleiben unsicher. Beim letzten Bruder folgt Deutsch der expliziten K-Randvariante `יש׳` statt des Haupttextes `ממזר`; das Variantenzeichen wird gesondert dokumentiert.
- 9:4: Verlobung, Schwangerschaft und Leviratswarten werden je Statusgruppe getrennt; die durch `וכן` aufgenommenen deutschen Wiederholungen sind als Kontextauslegung erklärt.
- 9:5: Der ausdrücklich wiederholte Todes-/Kindesfall nach der Israelitenehe steht nicht ausgeschrieben in K. Er erhält keinen erfundenen K-Anker.
- 10:1: Goldschmidts einzelne Brüder stehen gegen die beiden K-Brüderplurale. Die drei Rabbinenmeinungen und die verschiedenen Ansprüche sind getrennt zugeordnet.
- 10:3: Das deutsche Scheidungsgebot des dritten Falles ist in K an dieser Stelle nicht wiederholt; es bleibt eine erläuterte deutsche Ergänzung.
- 10:6: K hat vor `כיצד` eine zusätzliche Bruderhandlungsreihe (22–34), die beide deutschen Fassungen nur nach der Beispieleinleitung übersetzen. Die zusätzliche Reihe wird ausdrücklich dokumentiert. Das marginale `יד׳` ist ein Zählzeichen.
- 11:2: Mischnajot wiederholt „empfangen wurde“ bei K `ולידתו` (seine Geburt). Dieser Gegensatz bleibt unsicher.
- 11:4 und 11:7: Die erhaltenen K-Zusätze, darunter die Alternative `או` und die Negation `אינן`, werden tatsächlich berücksichtigt. Gestrichene Vorstufen werden nicht als aktive Lesung eingesetzt.
- 11:5: Mischnajots Singular „sein erstgeborenes“ steht gegen den pluralischen Bezug von K `ובכורן` und bleibt unsicher.
- 12:1: Mischnajots „Sohle“ für K `עקב` (Hacke/Ferse) bleibt terminologisch unsicher.
- 12:2: Mischnajots Elieser im Nachtfall steht gegen K `אלזער`; Goldschmidts zweiter Eleazar im Linksfall gegen K `אליעזר`. Beide Sprecherdifferenzen bleiben unsicher. Die unmittelbar annotierte gestrichene Lesung `פסולה` ersetzt nicht den vorhandenen K-Zusatz `כשרה` des Nachtfalls.
- 12:3: Mischnajot sagt im dritten Fall erneut „den Schuh nicht ausgezogen“, während K `לא רקקה` (nicht ausgespien) liest. Dies bleibt ein echter unsicherer Gegensatz. Die im TEI überschriebene erhaltene Lesung `רקקה` wird nicht durch den deutschen Wiederholungsfehler ersetzt.
- 12:4: Die abschliessende Ungültigkeit folgt K-Randzusatz `פסולה` gegen das gestrichene `כשירה`.
- 12:6: Beide deutschen Fassungen schreiben das in K nur durch `וגו׳` abgekürzte Versende aus. Etam steht gegen K `אבוס`; Vorlese-/Veranlassungskonstruktionen bleiben ausdrücklich unsicher. Mischnajot hat drei Schlussrufe, Goldschmidt einen, K zweimal `חלוץ הנעל`; die Zahlendifferenzen werden nicht in gewöhnliche Wortlinks aufgelöst.

## Validierung

Lokal geprüft: exakte Inventarabdeckung aller 50 Quellabschnitte; sämtliche deutschen Textjoins; beide Quellhashes je Review; Gleichheit der lokalen `.he`-Arrays mit den tatsächlichen K-Worttexten; sämtliche aktiven und Kandidatenindizes sowie alle Unrendered-Indizes lokal und mit Fremdbezug; alle zehn Crosssource-Arrays und ihre Hashes. Jeder tatsächliche K-Wortindex der Kapitel 9–12 ist pro Version global als Link, unsicherer Kandidat oder konkret begründeter Unrendered-Befund erfasst. Verschobene Inhalte werden ausdrücklich als vorhanden bezeichnet.

Nur diese Review-JSON und diese Dokumentation wurden als Arbeitsergebnis geschrieben. Kein Apply, Commit oder Push; keine Änderung an den deutschen oder hebräischen Quelldateien. Kapitel 13–16 sind nicht Bestandteil dieses Blocks.
