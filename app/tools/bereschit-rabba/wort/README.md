# Bereschit Rabba Wort für Wort (Wünsche 1881)

Die Skripte liegen in `../../mechilta/wort/` und arbeiten im aktuellen Verzeichnis:
`propose.py <he.json> "Bereshit Rabbah"` (Sefaria-Export, merged.json) → `gedaechtnis.py` → `und.py` → Lesen nach `LESEN.md` → `anwenden.py Bereshit_Rabbah` → `bauen.py` (schreibt `app/midrasch-wuensche/`, je 25 Kapitel eine Datei).
`bauen.py --zurueck` stellt `vorschlag/` aus den App-Dateien wieder her. `textfehler/` sammelt vermutete Fehler im deutschen Text; berichtigt sind die Bibelstellen (nach dem zitierten Wortlaut und der Stellenangabe im Hebräischen; Vermerk `| berichtigt`), drei verirrte Zeichen „<“ und ein fremder englischer Einschub in 36:2.
Prüfung: `node --test tests/midrasch-rabba-wuensche.test.js` und `SAFRAN_SMOKE_MIDRASH="Bereshit Rabbah" electron tests/electron/smoke.cjs`.
