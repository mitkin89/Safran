# Masora des Codex Leningradensis (eigene Lesung)

Die Noten sind von KI-Agenten von den Fotos des Leningradensis abgeschrieben (Vorgaben: `LESEN.md`), jede Seite von zwei Lesern unabhängig (`lesungen/A`, `lesungen/B`). Abweichungen sind am Bild entschieden oder als unsicher vermerkt. Keine gedruckte Ausgabe ist benutzt; die Lesung ist nicht fachlich geprüft.

- `lesungen/A|B/<Blatt>.tsv`: die beiden Rohlesungen
- `fertig/<Blatt>.json`: am Bild zusammengeführte Fassung (Vorgaben: `ZUSAMMENFUEHREN.md`); `unsicher` und `bemerkung` erscheinen in der App
- `mm.json`, `anmerkungen.json`: dasselbe für die zwei Probeblätter F221B und F235B
- `blaetter.json`: Blätter mit Versbereich und Bildadresse
- `node bauen.js` schreibt `app/masora-own.js`
- `layout.py`, `crop2.py` (Ausschnitte), `suche.py` (Zählung), `vergleich2.py`, `pruefen.py`: Hilfsskripte mit festen Pfaden auf den Arbeitsordner

Erfasst ist ganz Jesaja (Blatt 220 verso bis 245 verso). Auf dem ersten und letzten Blatt fehlen die Noten zu Könige und Jeremia. Akzentzahlen sind nicht nachgezählt. Fotos sind nicht enthalten.
