# Kontextprüfung Naschim: Ketubot 11–13

Datum: 2026-12-02. Reviewer: Codex.

Vollständig geprüft sind alle 41 vorhandenen deutschen Haupteinheiten: 21 Mischnajot-Abschnitte (`hoffmann`, keine Zuschreibung alleiniger Autorschaft) und 20 Goldschmidt-Abschnitte; insgesamt 3.424 deutsche Quellwörter. Die JSON-Datei enthält 1.286 eigene kleine Wort- und Idiomgruppen, darunter 8 ausdrücklich unsichere Gruppen und 13 Einträge zu nicht selbständig wiedergegebenen K-Wörtern beziehungsweise Schadens-/Gliederungsmarkierungen.

Grundlage sind die tatsächlichen Dateien `app/mishnah-textcrit/mishnah-ketubot.js` und `app/mishnah-german/mishnah-ketubot.js`, mit unveränderten deutschen Haupttexten und diplomatischen Kaufmann-Wortarrays. Die lokalen TEI-Rand-/Überzeilenergänzungen, Überschreibungen, Tilgungen und Schäden wurden berücksichtigt. Keine Faksimileprüfung, keine biblischen Wörterbücher, keine Umetikettierung von Maschinenlinks. Quelltexte, IDs und Wortgrenzen bleiben erhalten.

Goldschmidt 12:1 enthält vollständig K 12:2. Der fehlende eigene deutsche Schlüssel 12:2 ist deshalb kein Fehlbestand. Alle entsprechenden Gruppen haben ausdrücklich `heRef: "12:2"`; das fremde Wortarray und sein SHA-256 sind unter `crossUnitSources` hinterlegt. Für beide Versionen wurde die K-Abdeckung global über die vorhandenen deutschen Abschnitte geprüft: keine ganze fehlende K-Referenz in diesem Block.

Relevante Befunde:

- 11:4: K hat eine aktive überzeilige Gliederungsmarke ה׳ und ein korrigiertes רבן; die erste wird nicht als Aussage übersetzt, Goldschmidts R. ist eine Abkürzung und beweist keinen anderen Titel.
- 11:5: Beide deutschen Ausgaben formulieren bei Gamliel ausdrücklich die Gültigkeit des Verkaufs. K hat an dieser Stelle nur die Rückfrage nach der Gerichtsmacht; die deutsche Ausformulierung erhält eine konkrete Zusatzbegründung.
- 11:6: Aktiver Randzusatz הממאנת (Weigernde) ersetzt die getilgte היתומה (Waise). Beide Übersetzungen folgen der Weigernden.
- 12:3: Der aktive K-Randzusatz לה זנין אותה בבית בעלה gehört zur Versorgung im Haus des Ehemanns. Zwei lokale Empfängerformen לה werden deutsch mit einer Empfängerbezeichnung zusammengefasst; beide Indizes bleiben sichtbar.
- 12:4: Die tatsächliche Attribution משום רבן גמליא׳ nennt Rabban Gamliel. Beide deutschen Ausgaben nennen Schimon, Sohn Gamliels. In K werden keine Wörter שמעון בן ergänzt. Die Teilwörter כתובת ה und שא מ׳ sowie korrigiertes אביה bleiben erhalten.
- 13:1: K דייני גזילות nennt Richter für Raub-/Vermögensdelikte; deutscher Civil-Richter ist weiter, Goldschmidts Verordnungsrichter weicht vom lokalen Amtsbegriff ab. Keine Ersetzung durch gewöhnliches גזירות.
- 13:3, 13:4 und 13:10: Die tatsächlichen K-Schadensplatzhalter werden ausdrücklich dokumentiert und ohne Rekonstruktion nach deutschem oder gewöhnlichem Standardtext belassen.
- 13:5: Der große aktive Randzusatz mit Admons Gegenrede ist mitgelesen. Das zusätzliche ראשי nach randständigem ראש׳ wird im Deutschen nicht nochmals wiedergegeben; die englische TEI-Notiz ist kein Haupttext.
- 13:6: Tatsächliches ממני bleibt gegenüber deutschem „als er“ beziehungsweise „als dieser“ unsicher. Keine Emendation zu ממנו.
- 13:11: Mischnajot gibt die Sklaven als A.L. wieder; Goldschmidt lässt K ואחד עבדים aus. Vier Heirats-/Scheidungsortkombinationen und ihre Währungen sind getrennt verlinkt. Die ausdrückliche Frage-/Beispielregie כיצד fehlt als eigener deutscher Ausdruck. Aktive Randergänzungen und die Wortteilung בקפוד קיא bleiben erhalten.

Prüfung: exakte Wiederzusammensetzung jedes deutschen Haupttexts; alle 41 Vollständigkeitseinträge und 3.424 Quellwörter; sämtliche lokalen/fremden Indizes, Quellhashes und Fremdwortarrays; vollständige globale K-Wortabdeckung je Version einschließlich begründeter Nichtwiedergaben und Kandidaten. Keine Gruppe überschreitet zwölf deutsche Wörter oder neun K-Indizes. Keine Anwendung auf Interlinear-Daten, kein Commit, kein Push.
