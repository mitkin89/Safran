# Masora des Codex Leningradensis (eigene Lesung)

Die Noten sind von KI-Agenten von den Fotos des Leningradensis abgeschrieben (Vorgaben: `LESEN.md`), jede Seite von zwei Lesern unabhängig (`lesungen/A`, `lesungen/B`). Abweichungen sind am Bild entschieden oder als unsicher vermerkt. Keine gedruckte Ausgabe ist benutzt; die Lesung ist nicht fachlich geprüft.

- `lesungen/A|B/<Blatt>.tsv`: die beiden Rohlesungen
- `fertig/<Blatt>.json`: am Bild zusammengeführte Fassung (Vorgaben: `ZUSAMMENFUEHREN.md`); `unsicher` und `bemerkung` erscheinen in der App
- `mm.json`, `anmerkungen.json`: dasselbe für die zwei Probeblätter F221B und F235B
- `blaetter.json`: Blätter mit Versbereich und Bildadresse
- `node bauen.js` schreibt `app/masora-own.js` (Verzeichnis) und je Buch eine Datei in `app/masora-own/`
- `layout.py`, `crop2.py` (Ausschnitte), `suche.py` (Zählung), `vergleich2.py`, `pruefen.py`: Hilfsskripte mit festen Pfaden auf den Arbeitsordner

Erfasst sind Jesaja, Jeremia und Ezechiel (Blatt 220 verso bis 304 recto). Auf dem ersten und letzten Blatt fehlen die Noten zu Könige und Hosea; Blatt 245 verso und 276 verso sind zweigeteilt (`F245B` Jesaja, `F245B-Jer` Jeremia; `F276B` Jeremia, `F276B-Ez` Ezechiel). Akzentzahlen sind nur bei Jeremia und Ezechiel nachgezählt. Fotos sind nicht enthalten, nur Links (Sefaria).

Gegenprobe (`abgleich.js`): Wo die Heidelberger Handschriften (BIMA) am selben Wort eine Zahl haben, stimmt sie bei Jesaja, Jeremia und Ezechiel in 106 von 118 Fällen mit der eigenen Lesung überein. Abweichungen können an der anderen Handschrift liegen und sind nicht geändert.
