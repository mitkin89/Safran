# Masora des Codex Leningradensis (eigene Lesung)

Die Noten sind von KI-Agenten von den Fotos des Leningradensis abgeschrieben (Vorgaben: `LESEN.md`), jede Seite von zwei Lesern unabhängig (`lesungen/A`, `lesungen/B`). Abweichungen sind am Bild entschieden oder als unsicher vermerkt. Keine gedruckte Ausgabe ist benutzt; die Lesung ist nicht fachlich geprüft.

- `lesungen/A|B/<Blatt>.tsv`: die beiden Rohlesungen
- `mm.json`: Masora magna, in Stichworte mit Bibelstellen zerlegt
- `anmerkungen.json`: Vermerke und Unsicherheiten zur Masora parva
- `blaetter.json`: Blätter mit Versbereich und Bildadresse
- `node bauen.js` schreibt `app/masora-own.js`

Erfasst sind bisher zwei Blätter: F221B (Jes 3,1–4,5) und F235B (Jes 40,12–41,10). Fotos sind nicht enthalten.
