# Bereschit Rabba Wort für Wort (Wünsche 1881)

Die Skripte liegen in `../../mechilta/wort/` und arbeiten im aktuellen Verzeichnis:
`propose.py <he.json> "Bereshit Rabbah"` (Sefaria-Export, merged.json) → `gedaechtnis.py` → `und.py` → Lesen nach `LESEN.md` → `anwenden.py Bereshit_Rabbah` → `bauen.py` (schreibt `app/midrasch-wuensche/`, je 25 Kapitel eine Datei).
`bauen.py --zurueck` stellt `vorschlag/` aus den App-Dateien wieder her. `textfehler/` sammelt vermutete Fehler im deutschen Text; berichtigt sind bisher nur drei verirrte Zeichen „<“ (38:1, 42:5, 34:7), die in der Leseansicht Text verschluckten.
Prüfung: `node --test tests/bereschit-rabba-wuensche.test.js` und `SAFRAN_SMOKE_BERESHIT_RABBAH=1 electron tests/electron/smoke.cjs`.
