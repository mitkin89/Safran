# Schemot Rabba Wort für Wort (Wünsche 1882)

Die Skripte liegen in `../../mechilta/wort/` und arbeiten im aktuellen Verzeichnis:
`propose.py <he.json> "Shemot Rabbah"` (Sefaria-Export, merged.json) → `gedaechtnis.py` → `und.py` → Lesen nach `LESEN.md` → `anwenden.py Shemot_Rabbah` → `bauen.py` (schreibt `app/midrasch-wuensche/`, je 25 Kapitel eine Datei).
`bauen.py --zurueck` stellt `vorschlag/` aus den App-Dateien wieder her. `textfehler/` sammelt vermutete Fehler im deutschen Text. Berichtigt sind nur die Bibelstellen (Vermerk `| berichtigt`; `| belassen` = Angabe paßt oder Fall unsicher).
Prüfung: `node --test tests/midrasch-rabba-wuensche.test.js` und `SAFRAN_SMOKE_MIDRASH="Shemot Rabbah" electron tests/electron/smoke.cjs`.
