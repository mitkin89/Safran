# Das Buch Kusari (Jehuda ha-Levi, deutsch von David Cassel, 2. Aufl. Leipzig 1869) – Transkription der deutschen Spalte

Basis: `/tmp/kus/`

Deine Seiten stehen im Auftrag (Liste wie `n100 n101 …`). Jede Seite liegt in `strips/` als drei überlappende Streifen `nNNN_1.jpg`, `nNNN_2.jpg`, `nNNN_3.jpg` (oben → unten; die Streifen überlappen um einige Zeilen – jede Zeile nur EINMAL ausgeben) und als `nNNN_ganz.jpg` (ganze Seite, verkleinert, zur Orientierung).

Die Seiten sind zweispaltig: **links der deutsche Text in Fraktur, rechts der hebräische Text** (Ibn Tibbon). Unten stehen Fußnoten über die ganze Breite. Transkribiere **nur die deutsche Spalte und Cassels deutsche Fußnoten**. Den hebräischen Spaltentext lässt du ganz weg.

Lies jedes Bild mit dem Read-Tool und prüfe, dass es angezeigt wird („media removed“ = nicht gesehen → erneut lesen). Höchstens zwei Bilder pro Schritt. Für kleine Stellen darfst du Ausschnitte vergrößern (Python/PIL), aber nur unter `/tmp/kus/tmp_crops/`. Nichts raten oder aus dem Gedächtnis (etwa aus einer anderen Kusari-Übersetzung) ergänzen: nur, was auf dem Bild steht.

Ausgabe je Seite: `ocr/nNNN.txt` (UTF-8). Regeln:
1. Erste Zeile: `KOPF: ` + deutscher Kolumnentitel ohne Seitenzahl (z. B. `KOPF: Kusari I, 65—67.`). Ohne Kolumnentitel: `KOPF: -`.
2. Danach die deutsche Spalte, **jede gedruckte Zeile als eigene Zeile**, genau wie gedruckt (Trennstriche am Zeilenende stehen lassen). Fraktur in normale Buchstaben: langes ſ als s, Ligaturen aufgelöst; ä/ö/ü, ß wie gedruckt; Antiqua-Einschübe normal.
3. Überschriften (z. B. „Erster Abschnitt.“, „Zweiter Theil.“) als eigene Zeile mit `## ` davor.
4. Gesperrter Text (S p e r r s a t z, z. B. die Sprecher „Kusari.“, „Meister.“) als `<g>…</g>`, normal geschrieben. Fetter Druck ebenfalls als `<g>…</g>`.
5. Die Paragraphen beginnen mit ihrer Nummer: `66. <g>Kusari.</g> Giebt es …`. Nummer genau übernehmen.
6. Fußnotenzeichen als `^1`, `^2` … (Zahl ohne Klammer). Cassel setzt die Zeichen meist **nur in die hebräische Spalte**. Setze das Zeichen jeder behaltenen Fußnote in den deutschen Text an die entsprechende Stelle: an das deutsche Wort bzw. Satzende, das dem im Hebräischen markierten Wort entspricht (vergleiche das Stichwort der Fußnote). Ist die Stelle nicht sicher zu bestimmen, ans Ende des deutschen Satzes, der dem markierten hebräischen Satz entspricht; steht die Entsprechung auf einer Nachbarseite, ans Ende der ersten bzw. letzten deutschen Zeile dieser Seite. Steht das Zeichen auch im deutschen Text, gilt das gedruckte.
7. Hebräische Wörter **innerhalb des deutschen Textes oder der Fußnoten** in logischer Reihenfolge als hebräische Unicode-Buchstaben, genau wie gedruckt (Punkte nur, wenn gedruckt; Endbuchstaben beachten; ו/י, ר/ד, ה/ח, ב/כ genau vergleichen). Griechisch/Arabisch/Lateinisch wie gedruckt.
8. Anführungszeichen wie gedruckt („ “ bzw. ,, ‘‘).
9. Nach dem Text eine Zeile `---FUSSNOTEN---`, dann **nur Cassels deutsche Fußnoten** (Erläuterungen), jede gedruckte Zeile als eigene Zeile; jede Fußnote beginnt mit `[n] ` (n = gedruckte Nummer). **Fußnoten, die nur Lesarten zum hebräischen Text angeben** (z. B. „3) כגון fehlt in Var.“, „1) Var. מחקק“), lässt du weg. Setzt sich oben eine Fußnote der Vorseite fort (Zeilen ohne Nummer), stehen diese Zeilen zuerst, mit `[+] ` vor der ersten. Keine Fußnoten: Zeile `---FUSSNOTEN---` trotzdem setzen.
10. Weglassen: Seitenzahl, „Digitized by Google“, Bibliotheksstempel, Bogensignaturen am Seitenfuß.
11. Seiten ohne deutschen Kusari-Text (leer, nur hebräischer Titel, Register, Nachträge, Verlagsanzeigen): Datei mit nur `LEER` bzw. bei Register/Nachträgen nur `REGISTER`.

Regeln: nie `rm`; nur in `ocr/` (und `tmp_crops/`) schreiben, nur deine Seiten. Schlussmeldung kurz: welche Seiten fertig, und Stellen, bei denen du unsicher warst (Seite, Zeile, Wort).
