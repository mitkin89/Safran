# Guggenheimer Wort für Wort (Jeruschalmi)

Englische Wörter der Übersetzung von Heinrich W. Guggenheimer ↔ hebräisch-aramäische Wörter seiner Ausgabe (beide nach Sefaria, dort CC BY). Bisher Seder Seraim: 11 Traktate, 3.412 Abschnitte, 330.988 englische Wörter. Anzeige im Lesefenster über `bavli-il-view.js`, Daten in `app/yerushalmi-guggenheimer/`.

1. Arbeitsordner: je Traktat `<Traktat>_he.json` und `_en.json` (Feld `text` der Sefaria-Dateien), `lemma.json` (Grundformen aus `app/yerushalmi-context/`), `bavli.tsv` (nur zum Trainieren: Bavli-Abschnitte und die wörtlichen, dort fett gesetzten Teile der William-Davidson-Übersetzung; nichts davon steht in den Daten).
2. `vorlauf.py <Ordner>` → `ein.txt`, `meta.jsonl`; dann `eflomal-align -i ein.txt -f fwd.txt -r rev.txt --model 3`.
3. `verbessern.py <Ordner> [Traktat …]` → `vorschlag/` (nicht im Repo; `bauen.py --zurueck` stellt ihn wieder her).
4. `show.py <Traktat> <Kap:Hal>`: Lesevorlage; Berichtigungen in `korrekturen/<Traktat>.txt`; `anwenden.py <Traktat> [-v]` → `fertig/`.
5. `bauen.py` → `app/yerushalmi-guggenheimer/*.js`.

Von Hand gelesen: Berakhot 1:3, 1:4, 2:2 (1.023 Wörter). An ihnen gemessen sind im Vorschlag 75,5 % der Wörter genau richtig, 6,6 % teilweise, 15,9 % falsch, 2,0 % offen (`messen.py`). Alles andere ist in der App als maschineller Vorschlag gekennzeichnet.
Stellenangaben in Klammern, die der Übersetzer zusetzt, haben kein Gegenstück („-“).
