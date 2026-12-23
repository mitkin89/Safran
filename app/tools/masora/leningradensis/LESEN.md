# Masora des Codex Leningradensis abschreiben – Jeremia

Bilder je Blatt in `<Arbeitsordner>/seiten/<Blatt>/`: `spalte1_1.jpg` … `spalte3_5.jpg` (Spalte 1 = rechte Spalte; 1–5 von oben nach unten, überlappend) mit den Randnoten (Masora parva, „mp") beiderseits der Spalte; `mm_oben_1..4`, `mm_unten_1..4` = Masora magna am oberen/unteren Rand (1 = ganz rechts, nach links weiter, überlappend; oft zwei oder drei Blöcke nebeneinander, jeder Block mit eigenen Zeilen). Ganzes Blatt: `<Arbeitsordner>/voll/<Blatt>.jpg`; für Schwieriges daraus mit Python/PIL vergrößerte Ausschnitte schneiden (in den eigenen Ordner).
`text.txt`: Bibeltext des Blattes (Westminster), Wörter je Vers numeriert. Das Blatt beginnt und endet oft mitten im Vers.

## Vorgehen
1. **Erst lesen, dann prüfen.** Jede Note so abschreiben, wie sie dasteht (hebräische Buchstaben, Punkte über den Buchstaben und Trennzeichen „:o:" weglassen). Nichts aus Gedächtnis an gedruckte Ausgaben (BHS, BHQ, Weil, Ginsburg) ergänzen; keine Websuche.
2. **Wort bestimmen.** Ein kleiner Kringel (circellus) über einem Wort – oder zwischen den Wörtern einer Wortgruppe – zeigt, wozu die Note gehört. Die mp-Note steht auf gleicher Höhe am Rand, rechts oder links; zwischen zwei Spalten kann sie zu jeder der beiden gehören (Höhe und Kringel entscheiden; jede Note nur einmal eintragen). Mehrere Noten einer Zeile stehen in der Reihenfolge der Kringel (rechts → links). Telischa sieht dem Kringel ähnlich, Zierhaken am Zeilenende sind keine Noten. Qere (ק), Seder-ס und פ/ס-Zeichen am Rand sind Noten; Bleistiftzahlen und durchscheinende Schrift nicht.
3. **Danach** die Zahl prüfen: `python3 <Arbeitsordner>/suche.py "Wort"` zählt im ganzen Tanach (Konsonanten; 2. Argument `punkte` = genau punktiert, `teil` = Wortteil, `akzent` = zeigt jede Stelle mit Akzenten, Versanfang/Versende – für Noten mit בט(ע), זקף, רא פסוק usw.; danach wahlweise Buch, `tora`, `proph` oder `ketuv`). Paßt die Zahl nicht: Bild und Zuordnung zum Wort noch einmal ansehen; bleibt es eindeutig, stehen lassen und vermerken. **Lesung nie der Zählung anpassen.** Eine Zahl kann verwandte Formen, eine Schreibung (מל/חס), einen Sinn oder nur ein Buch (בסיפ) zählen.
4. Zahlzeichen, die leicht verwechselt werden: ד/ר, ה/ח, ו/ז/י, ב/כ, יו/יז, ל/ג (verbessert). 15 schreibt dieser Schreiber oft הי (ה wie ח), 16 יו. Vokalzeichen unter dem Zahlbuchstaben (Qamets, Patach, Tsere) gehören zur Note: in `bemerkung` nennen.
5. Masora magna: jede Note vollständig, in Stichworte (Simanim) zerlegt, zu jedem die Bibelstelle; Stellen immer mit `suche.py` belegen, nicht raten. Bezugswort kann auch auf dem Blatt ohne mp stehen.
6. Nur Noten zu Jeremia (nicht zu Jesaja oder Ezechiel auf dem ersten/letzten Blatt).

## Ausgabe der Leser: `<Arbeitsordner>/<A|B>2/<Blatt>.tsv`
Tab-getrennt, eine Note je Zeile, Reihenfolge des Textes:
`art` (mp/mm) · `spalte` (1–3, bei mm oben/unten) · `stelle` (40:12) · `wörter` (Nummern aus text.txt, `3` oder `5,6`; `?` wenn unklar) · `stichwort` · `note` (wie geschrieben; unlesbare Buchstaben je `?`) · `aufgelöst` (nur wenn nicht offensichtlich) · `belege` (mp: Stellen, deutsch abgekürzt, `;`-getrennt, nur bei Zahlen 2–16; mm: Stichworte mit Stellen in der Form `ואל מי ד | ויאמרו אנשי בית שמש = 1 Sam 6,20 | ואל מי תדמיון אל = Jes 40,18; Jes 40,25`) · `sicherheit` (sicher/unsicher/unlesbar) · `bemerkung` (kurz)
Keine Note auslassen.

Eigene Ausschnitte und Skripte **nur** in einen eigenen Unterordner `<Arbeitsordner>/<A|B>2/arbeit_<erstes Blatt>/`; nichts direkt in `<Arbeitsordner>/` ändern.
