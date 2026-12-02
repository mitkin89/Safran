# Moed-Kontextprüfung: Beitzah abgeschlossen

Stand 2. Dezember 2026. Diese Datei und das begleitende JSON enthalten bisher ausschließlich den vollständig geprüften Traktat Beitzah. Ta'anit und Megillah sind in diesem Arbeitsblock noch nicht bearbeitet und werden keinesfalls als abgeschlossen gezählt.

| Version | Geprüfte Quellabschnitte | Deutsche Quellwörter | Gruppen | Unsichere Gruppen | Abschnitte mit Crossrefs |
|---|---:|---:|---:|---:|---:|
| Hoffmann | 42/42 | 2.529 | 838 | 11 | 0 |
| Goldschmidt | 39/39 | 2.185 | 801 | 10 | 5 |
| Beitzah insgesamt | 81/81 | 4.714 | 1.639 | 21 | 5 |

Alle deutschen Quelltexte wurden vollständig gegen ihre wirkliche K-Wortfolge gelesen. Die Gruppen wurden nach Gegenstand, Sprecher, Bedingungen, Zahlen, Negation und Rechtsfolge gesetzt, nicht durch Umbenennung maschineller Vorschläge. Wörter/Interpunktionsfehler/Quellziffern bleiben erhalten; keine neue Bildprüfung behauptet und keine biblischen Wörterbücher verwendet.

## Tatsächlich aufgelöste Abschnittsverschiebungen

Bei Goldschmidt enthalten fünf Quellabschnitte nachweisbare Überhänge. Sie tragen ausdrücklich `heRef` sowie vollständige, separat gehashte `crossUnitSources`:

- Deutsch1:1 enthält auch die Schlachtungsregel K1:2.
- Deutsch2:2 enthält auch Kontaktwasser-/Tauchregeln K2:3.
- Deutsch4:6 enthält die Feuererzeugungs-/Ziegelregeln aus K4:7.
- Deutsch5:3 enthält Leihgerät-/Zutatenregeln aus K5:4.
- Deutsch5:6 enthält Gast-/Portionsregeln aus K5:7.

Diese Regeln fehlen somit nicht bloß deshalb, weil ein eigener deutscher Abschnitt1:2,2:3 oder5:4 nicht vorhanden ist. Die jeweils späteren deutschen Abschnitte4:7 und5:7 beginnen innerhalb der lokalen K-Einheit.

## Offene Lesart-/Aussagedifferenzen

Wesentliche Befunde, in den Gruppen jeweils konkret begründet:

- K2:6 endet im Fragment וחري; volle deutsche Kuchenbezeichnungen bleiben Kandidaten.
- K3:8 nennt im ersten Satz den Krämer, Goldschmidt den Nächsten; im Schluss Hoffmann den Krämer, K den Freund/Nächsten. Hoffmanns Genauigkeit der Maße entspricht zudem nicht eindeutig K מיצוי (Neige/Auslaufen).
- Hoffmann4:4 beschreibt mittels zweier Lampen statt K für zwei Lampen.
- Die Elazar-ben-R.-Simon-Erlaubnis am Schluss Deutsch4:5 fehlt in K4:5, auch im tatsächlichen TEI. Sie wird nicht an den anderen Sprecher Eliezer4:6 gehängt.
- K4:6 nennt bei den Weisen אף (auch/sogar), Deutsch Nur. Die zusätzliche Vor-ihm-Bedingung in Eliezers erster Regel steht lokal nicht in K.
- Goldschmidt4:1 nennt Bündel, wo K einen Korb nennt; zusätzlicher Backstein als Feuerquelle in Deutsch4:6 fehlt in K4:7.
- Hoffmann5:2 ersetzt die Schlag-/Klatschhandlung מטפחים durch musizieren.
- Die deutsche Transfer-/Strafregel zur Kohle/Flamme5:5 fehlt im gesamten K-Beitzah-Wortbestand und bleibt ungeklärt; der nicht vergleichbare Veruntreuungsfall ist separat verknüpft.
- Deutsch5:6 nennt Früchte zu jemandem bringen, während K im Erub-Zweck zu ihm kommen formuliert. Keine sichere Lexemgleichung behauptet.

Andere deutsche Auslassungen werden in `unrenderedHebrew` dokumentiert, unter Berücksichtigung der benachbarten Quellabschnitte und belegten Überhänge. Darunter sind im Goldschmidt-Haupttext ganze zweite Regelkomplexe bei1:3,1:5,3:6,3:7,3:8,4:2,4:3 und die Zisternenregel5:5. Echte Übersetzungserläuterungen, etwa eckig ergänzte implizite Gegenstände, haben dagegen erklärende leere Anker.

## Validierung und Rest

Beitzah: exakter deutscher Textjoin aller81 Quellabschnitte; beide SHA-256-Hashes; alle lokalen und Crossref-Indizes; Crossref-Hashes; `.he` identisch mit tatsächlichen K-Worttexten; vollständige Referenzabdeckung beider Versionen. Sämtliche K-Indizes sind entweder verknüpft, Kandidaten oder als objektförmige `unrenderedHebrew`-Einträge dokumentiert.

Noch vollständig offen in diesem Auftrag: Ta'anit66 Quellabschnitte (34 Hoffmann,32 Goldschmidt;5.934 Wörter) und Megillah64 (33 Hoffmann,31 Goldschmidt;4.460 Wörter), insgesamt130 Abschnitte/10.394 deutsche Wörter.
