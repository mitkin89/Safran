# Kontextprüfung Seder Naschim

Abgeschlossen am 2. Dezember 2026 durch Codex. **Alle sieben Traktate: 1.110/1.110 vorhandene deutsche Quellabschnitte, 105.566 deutsche Wörter, 31.482 Wort-/Idiomgruppen**. Davon 578 Quellabschnitte aus *Mischnajot mit deutscher Übersetzung und Erklärung* und 532 aus den vorhandenen Goldschmidt-Mischna-Auszügen. Die interne Kennung `hoffmann` bezeichnet die ganze Mischnajot-Ausgabe, keine alleinige Autorschaft.

| Traktat | Deutsche Quellabschnitte | Deutsche Wörter | Wörter in unsicheren Gruppen |
|---|---:|---:|---:|
| Yevamot | 239 | 25.457 | 224 |
| Ketubot | 215 | 18.405 | 287 |
| Nedarim | 174 | 16.149 | 391 |
| Nazir | 116 | 11.101 | 136 |
| Sotah | 128 | 13.186 | 104 |
| Gittin | 147 | 13.262 | 242 |
| Kiddushin | 91 | 8.006 | 149 |

**99.887 deutsche Wörter** haben bestätigte Kaufmann-Anker. **1.533 Wörter in 397 Gruppen** bleiben ausdrücklich unsicher und erhalten keine normalen Wortverknüpfungen. Weitere **4.146 Wörter** sind geprüfte deutsche Ergänzungen oder Formulierungen ohne eigene hebräische Einzelentsprechung. Vollständig geprüft bedeutet nicht, dass jede Lesart aufgelöst oder jedes deutsche Wort mit einem isolierten hebräischen Wort gleichgesetzt ist.

## Abschnittsgrenzen und Quellenbindung

89 Review-Datensätze binden zusätzlich andere tatsächliche K-Zielfelder. Die ursprünglichen deutschen Fundstellen bleiben erhalten; `heRef` und gehashte `crossUnitSources` verankern die Gruppen am passenden Kaufmann-Abschnitt. Jede deutsche Gruppe erscheint genau einmal in der Projektion.

Elf deutsche Quellabschnitte haben keinen gleich nummerierten K-Abschnitt: Jewamot 14:5–9 in beiden Versionen und Sota 9:4 in der Mischnajot-Ausgabe. Ihre ursprünglichen leeren primären Wortarrays und Hashes bleiben unverändert. Die sechs deutschen Fallgruppen Jewamot 14:4–9 stehen im tatsächlichen K-Abschnitt 14:4. Die Messungsmeinungen aus Sota 9:4 stehen am Ende von K 9:2. Alle zugehörigen Gruppen, einschließlich deutscher Ergänzungen, verweisen ausdrücklich auf das tatsächliche Ziel. Die Leseansicht zeigt dabei keine leere Warnung für bereits vollständig anderswo zugeordneten Text; tatsächlich unaufgelöster deutscher Text bleibt sichtbar.

Andere verschobene Grenzen werden ebenfalls einzeln behandelt: Goldschmidt Jewamot 5:3 enthält K 5:4, Goldschmidt 6:1 enthält K 6:2. Goldschmidt Nedarim 11:1 enthält K 11:2. Fehlende eigene Abschnittsnummern werden deshalb nicht automatisch zu Textlücken erklärt. Echte Lücken werden konkret am gebundenen K-Text dokumentiert. Solche Befunde betreffen ausschließlich die gelieferten Haupttexte, nicht die gesamte historische Goldschmidt-Druckausgabe.

## Kontext und Leseschichten

- Unvokalisierte Schreibungen werden nicht vorschnell zu Gegenaussagen erklärt: Ketubot 7:6 `ילדיו` kann auch eine defektive Schreibung von `יולדיו` sein und damit zur deutschen Lesung „Erzeuger“ passen. Gittin 6:1 `אפשי` bleibt eine Lesefrage im Kontext, keine behauptete sichere gegenteilige Rechtsregel.
- Sota 8:6: Die deutsche Umkehrung der beiden Seiten einer Gleichsetzung ist kein gegenteiliger Satz. Die Bestimmungen wurden entsprechend korrigiert; „usw.“ steht als gekennzeichnete Abkürzung ohne erfundenen Ortsnamen-Anker.
- Sota 1:4 verlagert die Negation zwischen Handlung und Zweck. Beide Fassungen wollen das Auslöschen des Namens verhindern; das ist als syntaktische Umstellung behandelt, nicht als gegensätzliche Regel.
- Tatsächliche Personen-, Zahlen-, Richtungs- und Negationsunterschiede bleiben als Kandidaten oder begründete Nichtwiedergaben dokumentiert. Transkriptionsschichten, Randzusätze und getilgte Ausdrücke werden vom aktiven Wortlaut unterschieden. Sie werden nicht nach einem erwarteten Standardtext korrigiert.
- Doppelungen im gelieferten deutschen Text, etwa Goldschmidt Nedarim 6:1/6:2, bleiben erhalten. Weder der deutsche Wortlaut noch die Kaufmann-Wörter werden stillschweigend bereinigt.

Die traktatweisen `context-review-nashim-*.md` und JSON-Gruppennotizen enthalten die genauen Einzelbefunde. Keine biblischen Wörterbücher wurden verwendet. Dies ist eine Übersetzungs-/Kontextprüfung der vorhandenen Transkription, **kein neuer vollständiger Manuskriptbild-, Punktierungs-, Accordance- oder Maagarim-Abgleich**.

Gezielte unabhängige semantische Gegenprüfungen und die eingearbeiteten Korrekturen sind unter [semantic-qa-nashim](semantic-qa-nashim/README.md) dokumentiert. Die Protokolle bewahren auch ihren früheren Prüfstand; das dortige Hash-Manifest bindet die endgültigen Review-Dateien nach den Korrekturen. Das ist keine zweite vollständige Begutachtung jedes bestätigten Links.

## Unveränderte Quellen und Prüfung

Kaufmann-Konsonanten, Wortgrenzen, Wort-IDs und deutsche Originaltexte einschließlich HTML und Fußnoten bleiben unverändert. Die Gruppen rekonstruieren jeden deutschen Haupttext exakt. SHA-256 bindet primäre und fremde Wortarrays sowie deutsche Haupttexte. Jeder tatsächliche K-Abschnitt und jeder lokale oder fremde K-Index je deutscher Version ist als bestätigter Anker, unsicherer Kandidat oder konkret begründete Nichtwiedergabe erfasst.

`node app/tools/mishnah-german/audit-nashim-context.cjs --require-complete --require-applied` prüft alle 1.110 vorhandenen Quellabschnitte, tatsächliche K-Wortfolgen, Hashes, Rekonstruktion, Indexgrenzen, vollständige K-Referenz-/Worterfassung und die Übernahme in die erzeugten Buchdaten. `nashim-context-audit.json` enthält die Prüfübersicht. Zeraim und Moed werden weiterhin separat vollständig validiert. Die produktive Electron-Leseansicht bestand die Prüfung aller 71 Naschim-Kapitel, einschließlich der verschobenen Jewamot- und Sota-Fundstellen, gemeinsamer Hervorhebung, unabhängiger deutscher Auswahl und schmaler Darstellung.

Abschließender Testlauf: `npm test` erfolgreich mit 730 bestandenen und 7 übersprungenen Tests, ohne Fehler. Alle 17 gezielten Quellen-/Kontext-/Lesertests und die produktive Leseprüfung aller 71 Naschim-Kapitel bestanden. Die angewandten vollständigen Audits aller drei bisher abgeschlossenen Ordnungen bestanden ebenfalls.

Wortgranularität und Oberfläche nachgeschärft: Jewamot 1:1 beider Ausgaben ist in einzeln verankerte Präpositionen, Verwandtschaftswörter und Genitive aufgeteilt. Deutsche Zusätze und offene Referenzen bleiben direkt inline (+ / ?) sichtbar. Abweichungen stehen am betreffenden Wort und in dessen bestehender Wortkarte. Die übrigen vorhandenen Gruppenanker werden durch die neue Oberfläche nicht automatisch zu gesondert geprüften Einzelwortbezügen erklärt.
