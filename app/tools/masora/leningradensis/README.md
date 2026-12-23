# Masora des Codex Leningradensis (eigene Lesung)

Die Noten sind von KI-Agenten von den Fotos des Leningradensis abgeschrieben (Vorgaben: `LESEN.md`), jede Seite von zwei Lesern unabhängig (`lesungen/A`, `lesungen/B`). Abweichungen sind am Bild entschieden oder als unsicher vermerkt. Keine gedruckte Ausgabe ist benutzt; die Lesung ist nicht fachlich geprüft.

- `lesungen/A|B/<Blatt>.tsv`: die beiden Rohlesungen
- `fertig/<Blatt>.json`: am Bild zusammengeführte Fassung (Vorgaben: `ZUSAMMENFUEHREN.md`); `unsicher` und `bemerkung` erscheinen in der App
- `mm.json`, `anmerkungen.json`: dasselbe für die zwei Probeblätter F221B und F235B
- `blaetter.json`: Blätter mit Versbereich und Bildadresse
- `node bauen.js` schreibt `app/masora-own.js` (Verzeichnis) und je Buch eine Datei in `app/masora-own/`
- `layout.py`, `crop2.py` (Ausschnitte), `suche.py` (Zählung), `vergleich2.py`, `pruefen.py`: Hilfsskripte mit festen Pfaden auf den Arbeitsordner

Erfasst sind Josua bis Samuel (Blatt 121 verso bis 184 recto) und Jesaja bis Maleachi (Blatt 220 verso bis 326 recto). Auf Blatt 220 verso fehlen die Noten zu Könige; auf dem letzten die Liste der Verse und Sedarim der Propheten nach Maleachi. Blätter mit zwei Büchern sind geteilt (`F276B` Jeremia, `F276B-Ez` Ezechiel); bei den Zwölf Propheten verteilt `aufteilen.py <Arbeitsordner>` die Lesungen auf die Bücher. Sechs Fotos sind bei Sefaria abgeschnitten (146 verso, 164 verso, 305 recto, 306 verso, 311 verso, 324 recto), dafür dienen die vollen Aufnahmen bei archive.org. Akzentzahlen sind ab Jeremia und bei Josua bis Samuel nachgezählt. Fotos sind nicht enthalten, nur Links (Sefaria, archive.org).

Gegenprobe (`abgleich.js`): Wo die Heidelberger Handschriften (BIMA) am selben Wort eine Zahl haben, stimmt sie in Josua bis Samuel und Jesaja bis Maleachi in 277 von 320 Fällen mit der eigenen Lesung überein. Abweichungen können an der anderen Handschrift liegen und sind nicht geändert.
