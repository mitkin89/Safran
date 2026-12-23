# Mechilta Wort für Wort (Winter/Wünsche 1909)

Hebräisch: Beeri-Ausgabe (Koren, Jerusalem 2019) aus dem Sefaria-Export (`Mekhilta DeRabbi Yishmael/Hebrew/merged.json`). Deutsch: `bundled/own/Mekhilta DeRabbi Yishmael/de/`.

1. `propose.py <he.json>` – maschineller Vorschlag (eflomal) nach `vorschlag/` (nicht im Repo; `bauen.py --zurueck` stellt ihn aus den App-Dateien wieder her)
2. `gedaechtnis.py`, `und.py` – Wendungen aus gelesenen Seiten übertragen, freies „und“ anhängen
3. Lesen nach `LESEN.md`, Berichtigungen in `korrekturen/<Traktat>/<erstes Kapitel>.txt`
4. `anwenden.py <Traktat>` – prüft und schreibt `fertig/<Traktat>.txt`
5. `bauen.py` – schreibt `app/mekhilta-wuensche/<Traktat>.js`

`zeige.py` zeigt die fertige Zuordnung. `textfehler/` sammelt vermutete Lese- und Druckfehler der deutschen Transkription; die Bibelstellen sind berichtigt (nach dem Wortlaut des Zitats und der Stellenangabe im Hebräischen; Vermerk `| berichtigt`), alles Übrige ist unverändert.
Prüfung: `node --test tests/mekhilta-wuensche.test.js` und `SAFRAN_SMOKE_MEKHILTA=1 electron tests/electron/smoke.cjs`.
