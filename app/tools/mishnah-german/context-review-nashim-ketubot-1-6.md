# Kontextprüfung Naschim: Ketubot 1–6

Datum: 2026-12-02. Reviewer: Codex.

Vollständig geprüft sind alle 110 vorhandenen deutschen Haupteinheiten: 57 Abschnitte der Mischnajot-Ausgabe (`hoffmann`, keine Zuschreibung alleiniger Autorschaft) und 53 Abschnitte des vorhandenen Goldschmidt-Auszugs. Insgesamt 8.446 deutsche Quellwörter. Kapitel 7–13 sind nicht Gegenstand dieses Blocks.

Jede ganze deutsche Einheit wurde mit der tatsächlichen diplomatischen Kaufmann-Wortfolge gelesen und in eigene kleine Wort- und Idiomgruppen zerlegt. Die lokalen TEI-Annotationen zu Ergänzungen, Überschreibungen, Tilgungen und Schäden wurden berücksichtigt; keine Faksimileprüfung, keine biblischen Wörterbücher. Die Quelltexte und Wortgrenzen bleiben erhalten.

Die JSON-Datei enthält 2.945 Gruppen, darunter 44 ausdrücklich unsichere Gruppen; 15 Einträge begründen nicht selbstständig übersetzte K-Wörter. Deutsche Ergänzungen haben konkrete kontextuelle Begründungen.

Die abweichende Abschnittszählung des Goldschmidt-Auszugs ist vollständig aufgelöst:

- Deutsch 2:1 enthält K 2:2.
- Deutsch 2:7 enthält K 2:8.
- Deutsch 3:4 enthält K 3:5.
- Deutsch 6:2 enthält K 6:3.

Diese vier K-Abschnitte sind keine Fehlbestände. Die Gruppen benutzen ausdrücklich `heRef`; jede fremde Quelle ist mit unverändertem Wortarray und dessen SHA-256 hinterlegt. In diesem Block gibt es keine ganze fehlende K-Referenz. Kürzungen innerhalb vorhandener Einheiten werden unter `unrenderedHebrew` dokumentiert. Die Aussagen über Auslassungen betreffen ausschließlich den gelieferten Auszug.

Besonders relevante Befunde:

- K 1:6 hat vor Josuas Begründung ausdrücklich אינה נאמנת; die deutschen Fassungen geben diese Aussage nicht gesondert wieder.
- K 2:4 hat durch den Randzusatz zweimal אלא; die deutsche einmalige Wiedergabe lässt das zweite Vorkommen unübersetzt.
- Mischnajot 2:9: „sie ... fortgezogen“ gegenüber K שיצאנו („wir hinausgingen“): Personendifferenz.
- Goldschmidt 3:1: zweimal „Schwester“ gegenüber K אשת („Frau“): Verwandtschaftsdifferenz.
- K 3:3 enthält eine Schadenslücke □; keine Lesung wurde dafür erfunden. K 3:3 und 3:6: alternatives או gegenüber deutschem „und“.
- K 3:4: Der aktive Randzusatz sagt והמפתה נותן הצער ohne Negation. Beide deutschen Verneinungen bleiben unsicher. Das dortige randständige מיד ist gestrichen; das folgende מיד im Haupttext bleibt aktiv.
- K 3:5: tatsächliches ולא תהיה לאשה gegenüber positivem deutschem Zitat; keine stille Emendation zu ולו.
- Mischnajot 4:1 enthält als A. L. eine zusätzliche vorgezogene Simon-Regel und eine alternative Mannbarkeitsgrenze; die tatsächliche K-Folge wird dafür nicht verdoppelt.
- 4:5 ergänzt den persönlich mitgehenden Vater, den K in diesem Abschnitt nicht hat. 5:3 ergänzt die umgekehrte Wartezeitkombination; 5:5 ergänzt Wollarbeitsbefreiung bei drei Mägden.
- K-Sprecherformen in 5:1, 5:5 und 5:6 werden nicht still nach einem Standardtext normalisiert. Deutsches R. ist gegenüber K רבן bloß abgekürzt und beweist keine Titelvariante.
- Mischnajot 5:8: Log gegenüber K Kab bei Dörrfeigen. Goldschmidt macht die ersatzweise Matte zu zusätzlicher Ausstattung.
- Die korrigierte K-Form ויורשתה in 6:1 ist morphologisch uneindeutig gegenüber dem deutschen nominalen Anschluss; keine sichere alternative Beerbungsaussage wird daraus behauptet.
- K 6:3 hat 31 Denar gegenüber deutsch 31 Sela und einem Denar; korrigiertes הוא נותן gegenüber deutschem Einbringen durch sie. Beide Unterschiede bleiben unsicher.
- K 6:6 hat מאה וחמשים (150), beide deutschen Fassungen „100 oder 50“. Die Einwilligungsvoraussetzung ist deutsch ergänzt.

Validierung erfolgreich: exakte Inventarabdeckung aller 110 Einheiten, exakter deutscher Gruppen-Join, beide Quellhashes je Einheit, Gleichheit der lokalen deutschen `he`-Arrays mit den tatsächlichen K-Wortarrays, vollständige Abdeckung aller lokalen und aller vier fremden K-Wortfolgen durch Links/Kandidaten/begründete Auslassungen, gültige Indizes, vollständige Cross-Source-Arrays und Cross-Source-Hashes. Keine `machine`-Gruppen übernommen.

Es wurden ausschließlich diese Review-JSON-Datei und dieses Begleitdokument geschrieben. Keine Anwendung auf Quelldaten, kein Commit und kein Push.
