# Goldschmidt Wort für Wort

Deutsche Wörter der Goldschmidt-Übersetzung ↔ Wörter der William-Davidson-Ausgabe, für die Bavli-Traktate aus Seraim und Moed. In Safran steht das Deutsche im Lesefenster unter dem Text (Knopf für das Interlinear, wie in der Mischna).

1. `propose.py <Arbeitsordner> <Traktat>`: Vorschlag aus dem automatischen Lauf (eflomal auf allen Bavli-Segmenten) → `vorschlag/` (nicht im Repo; `bauen.py --zurueck` stellt ihn aus den App-Dateien wieder her).
2. `gedaechtnis.py <Traktat>`: überträgt Wendungen aus schon gelesenen Seiten auf den Vorschlag; ohne Traktat: Messung.
3. `show.py <Traktat> <Blatt> …`: Lesevorlage. Beim Lesen entstehen die Berichtigungen in `korrekturen/<Traktat>.txt` (Format im Kopf von `anwenden.py`).
4. `anwenden.py <Traktat> [-v]` → `fertig/<Traktat>.txt`.
5. `bauen.py` → `app/bavli-goldschmidt/*.js` und Berakhot 2a–10b in `../interlinear`; danach `python3 tools/bavli/interlinear/build.py`.

Nur Seiten mit `##` in `korrekturen/` gelten als gelesen und erscheinen als geprüft; alles andere ist in der App als maschineller Vorschlag gekennzeichnet. Gemessen an Berakhot 2a–10b (früher geprüfte Stellen): 87 % der Vorschläge richtig, 84 % der Wörter richtig zugeordnet.

Gelesen: alle zwölf Traktate aus Seraim und Moed, alle sieben aus Naschim, alle acht aus Nesikin, alle neun aus Kodaschim und Niddah (Dezember 2026), also der ganze Bavli. Berakhot 2a–3b in ../interlinear, 4a–6b von Hand, der Rest von Opus-Agenten nach LESEN.md; Stichproben nachgelesen. Textfehler der deutschen Vorlage: `textfehler/`.

## Berichtigter Text (23.12.2026)

Der deutsche Text ist seither nach dem Druck berichtigt. `fertig/` und die App-Dateien haben den neuen Wortlaut; `korrekturen/` und `textfehler/` beziehen sich noch auf den alten Sefaria-Text. `anwenden.py` und `uebernehmen.sh` deshalb nicht mehr über einen fertigen Traktat laufen lassen: Änderungen an der Zuordnung direkt in `fertig/<Traktat>.txt` eintragen, dann `bauen.py`. Denselben Wortlaut stellt `app/goldschmidt-korrektur.js` mit `app/goldschmidt-korrekturen.json` in der von Sefaria geladenen Fassung her.
