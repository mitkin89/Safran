# Masora des Codex Leningradensis abschreiben (Probe)

Bilder je Seite in `<Arbeitsordner>/<Seite>/`: `spalte1_1.jpg` … (Spalte 1 = rechte Spalte, von oben nach unten 1–5, Ausschnitte überlappen etwas) mit den Randnoten (Masora parva, „mp") rechts und links der Spalte; `mm_oben_1..4`, `mm_unten_1..4` = Masora magna am oberen/unteren Rand (1 = ganz rechts, nach links weiter, überlappend; Zeilen laufen über alle Ausschnitte, aber jede Textspalten-Breite kann ein eigener Block sein – siehe Gesamtbild `<Arbeitsordner>/<Seite>.jpg`). Bei Bedarf eigene, größere Ausschnitte mit Python/PIL aus `<Arbeitsordner>/<Seite>.jpg` schneiden und ansehen (in den eigenen Ordner speichern).
`text.txt`: Bibeltext der Seite (Westminster), Wörter je Vers numeriert.

## Vorgehen
1. **Erst lesen, dann prüfen.** Schreib jede Note so ab, wie sie dasteht (hebräische Buchstaben, Abkürzungspunkte als ̇ weglassen, Trennzeichen „:o:" weglassen). Nichts aus Gedächtnis an gedruckte Ausgaben (BHS, BHQ, Weil) ergänzen; keine Websuche.
2. **Wort bestimmen.** Ein kleiner Kringel (circellus) über einem Wort – oder zwischen zwei/mehreren Wörtern bei Wortgruppen – zeigt, wozu die Note gehört. Die mp-Note steht auf gleicher Höhe am Rand; mehrere Noten einer Zeile stehen in der Reihenfolge der Kringel (rechts → links). Auch Zeichen wie Ketiv/Qere (ק) und Seder-ס sind Noten.
3. **Erst danach** die Zahl prüfen: `python3 <Arbeitsordner>/suche.py "Wort"` zählt im ganzen Tanach (Konsonanten; 2. Argument `punkte` = genau punktiert, `teil` = Wortteil). Paßt die Zahl nicht, sieh das Bild noch einmal an; bleibt die Lesung eindeutig, laß sie stehen und schreib „Zahl paßt nicht" in die Bemerkung. Lesung nie der Zählung anpassen.
4. Masora magna: ganzer Wortlaut, eine Zeile je Note; Stichwort, Zahl, dann die Simanim (Zitatanfänge) mit Bibelstelle.

## Ausgabe
TSV, Spalten durch Tab, eine Note je Zeile, Reihenfolge des Textes:
`art` (mp/mm) · `spalte` (1–3; bei mm oben/unten) · `stelle` (z. B. 40:12) · `wörter` (Nummern aus text.txt, z. B. `3` oder `5,6`; `?` wenn unklar) · `stichwort` · `note` (wie geschrieben) · `aufgelöst` (hebräisch/aramäisch ausgeschrieben) · `deutsch` (kurz) · `belege` (bei mm und wo ermittelt: Stellen, deutsch abgekürzt, durch `;`) · `sicherheit` (sicher/unsicher/unlesbar) · `bemerkung`
Keine Note auslassen: unlesbare mit `?` für jeden fehlenden Buchstaben eintragen. Reste von durchscheinender Schrift der Rückseite und Noten der Nachbarseite nicht aufnehmen.
