# Kontextprüfung Naschim: Ketubot 7–10

Datum: 2026-12-02. Reviewer: Codex.

Alle 64 vorhandenen deutschen Haupteinheiten sind vollständig kontextuell geprüft: 33 Mischnajot-Abschnitte (`hoffmann`, keine Zuschreibung alleiniger Autorschaft) und 31 Goldschmidt-Abschnitte; insgesamt 6.535 deutsche Quellwörter. Die JSON-Datei enthält 2.114 eigene kleine Wort- und Idiomgruppen, darunter 16 ausdrücklich unsichere Gruppen und 6 begründete Einträge zu nicht selbständig wiedergegebenen K-Wörtern.

Grundlage sind die tatsächlichen Dateien `app/mishnah-textcrit/mishnah-ketubot.js` und `app/mishnah-german/mishnah-ketubot.js`. Aktive TEI-Rand-/Überzeilenergänzungen, Überschreibungen, implizite Korrekturen und Tilgungen wurden lokal berücksichtigt. Keine Faksimileprüfung; keine biblischen Wörterbücher. Deutsche Texte, hebräische Wortarrays, IDs und Wortgrenzen bleiben unverändert. Maschinenlinks wurden nicht umetikettiert.

Die abweichende deutsche Abschnittszählung und Übergänge sind ausdrücklich aufgelöst:

- Goldschmidt 8:3 enthält vollständig K 8:4.
- Goldschmidt 8:5 beginnt mit erneutem K-8:4-Lemma; die folgende Raba-Diskussion hat keine entsprechende K-Mischna-Aussage und bleibt mit konkreten Zusatzbegründungen erhalten.
- Goldschmidt 9:7 endet mitten im Satz. Die Anfangswörter von Deutsch 9:8 setzen die Schlussformel von K 9:7 fort; keine Auslassung an der Quellgrenze behauptet.
- Goldschmidt 10:2 enthält vollständig K 10:3.

Alle fremden Gruppen tragen `heRef`; die 4 fremden Quellen sind mit exaktem Wortarray und SHA-256 hinterlegt. Für beide Versionen wurden alle K-Referenzen dieses Blocks global über den ganzen gelieferten deutschen Auszug abgeglichen: Es gibt keine ganze fehlende K-Referenz. Innerhalb vorhandener Einheiten fehlende Aussagen stehen unter `unrenderedHebrew`, unter anderem der Ausgabenfall K 8:5 und der lange Schluss von K 9:9 bei Goldschmidt.

Relevante Befunde:

- 7:1–2: Der K-Priesterfrauenfall ובכוהנות wird deutsch über den priesterlichen Ehemann formuliert; kontextuelle Kategorieumschreibung, keine bewiesene andere Partei oder Rechtsfolge.
- 7:4: Beide deutschen Ausgaben nennen im auswärtigen Vaterfall drei Feste, K ושנים zwei.
- 7:6: Unpunktiertes ילדיו kann defektives יולדיו (seine Erzeuger) sein; deutsches Erzeuger ist deshalb keine sichere Aussageabweichung. Der Link bleibt mit beiden Lesemöglichkeiten ausdrücklich qualifiziert.
- 7:10: K למדו gegenüber deutschem entstanden/geworden bleibt unsicher, ohne Ersatz durch gewöhnliches נולדו.
- 8:1: Deutsch Akabja/Aqabja gegenüber K עקיבה ist ein abweichendes Patronym.
- 8:7: Die deutsche Mischnajot-Dublette des Frauen-Vorrang-/Anlagefalls ist als wiederholte Kandidatengruppe markiert; K wird nicht verdoppelt.
- 9:1: Beide deutschen Ausgaben präzisieren Jehudas פירות kontextuell als Früchte der Früchte; die folgende K-Verzichtsformel nennt die zweite Fruchtgeneration ausdrücklich. Goldschmidt lässt die zweite Fruchtgeneration im letzten Verzicht aus.
- 10:6: Erster deutscher Analogiefall Gläubiger gegenüber K אשה (Frau) bleibt unsicher. Die Schlussmarke הל׳ ו׳ wird als Gliederung, nicht als Hauptaussage dokumentiert.

Prüfung: exakte Wiederzusammensetzung jedes deutschen Haupttexts; alle 64 Vollständigkeitseinträge und 6.535 Quellwörter; alle lokalen/fremden Indizes und SHA-256; vollständige globale K-Wortabdeckung je Version einschließlich Kandidaten und begründeter Nichtwiedergaben. Keine Gruppe überschreitet zwölf deutsche Wörter oder neun K-Indizes. Keine Anwendung auf Interlinear-Daten, kein Commit, kein Push.

Unabhängige semantische Nachprüfung: Titelabkürzungen R./רבן, alternative Wiedergabe von היו in 7:8 und Priester-Eheumschreibung werden nicht als sichere Textvarianten behandelt. Goldschmidts GENIESSE in 9:1 ist aktiv an אוכל [48] gebunden; Mischnajots Gelübdebestätigung in 7:4 wird aus המדיר [0] erklärt und vom Frauenobjekt [1,2] getrennt.
