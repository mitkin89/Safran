# Midrasch Tehillim (Wünsche, Trier 1892/93) – Transkription

Basis: `/tmp/ocr/teh/`

Deine Seiten stehen im Auftrag (Liste wie `n100 n101 …`). Jede Seite liegt in `strips/` als drei überlappende Streifen `nNNN_1.jpg`, `nNNN_2.jpg`, `nNNN_3.jpg` (oben → unten; die Streifen überlappen um einige Zeilen – jede Zeile nur EINMAL ausgeben) und als `nNNN_ganz.jpg` (ganze Seite, zur Orientierung).

Lies jedes Bild mit dem Read-Tool und prüfe, dass es angezeigt wird („media removed“ = nicht gesehen → erneut lesen). Höchstens zwei Bilder pro Schritt. Nichts raten oder aus dem Gedächtnis (etwa aus dem hebräischen Midrasch-Tehillim-Text oder der Bibel) ergänzen: nur, was auf dem Bild steht.

Ausgabe je Seite: `ocr/nNNN.txt` (UTF-8). Regeln:
1. Erste Zeile: `KOPF: ` + Kolumnentitel ohne Seitenzahl (z. B. `KOPF: Psalm I.`). Hat die Seite keinen Kolumnentitel: `KOPF: -`.
2. Danach der Haupttext, **jede gedruckte Zeile als eigene Zeile**, genau wie gedruckt (Trennstriche am Zeilenende stehen lassen).
3. Zwischenüberschriften (z. B. „Psalm LIII.“, „Einleitung.“) als eigene Zeile mit `## ` davor.
4. Gesperrter Text (S p e r r s a t z) als `<g>…</g>` und normal geschrieben: `<g>Und wenn du es nicht lösest</g>`. Läuft die Sperrung über das Zeilenende, in jeder Zeile einzeln auszeichnen.
5. Fußnotenzeichen sind hier Sternchen und Kreuze: `*)`, `**)`, `***)`, `†)`. Im Text als `^*`, `^**`, `^***`, `^†` direkt am Wort bzw. Satzzeichen, wie gedruckt.
6. Kleine (tiefgestellte) Verszahlen wie „Kap. 13, ₁₃“ oder „(Ex. 34, ₂₀)“ als normale Ziffern: `Kap. 13, 13`, `(Ex. 34, 20)`.
7. Hebräisch in logischer Reihenfolge als hebräische Unicode-Buchstaben, genau wie gedruckt (Punkte/Vokale nur, wenn gedruckt; Endbuchstaben beachten; ו und י, ר und ד, ה und ח, ב und כ genau vergleichen).
8. Anführungszeichen wie gedruckt („ “ bzw. ,, ‘‘), ß, ä, ö, ü wie gedruckt.
9. Nach dem Haupttext eine Zeile `---FUSSNOTEN---`, dann die Fußnoten, jede gedruckte Zeile als eigene Zeile; jede Fußnote beginnt mit ihrem Zeichen in eckigen Klammern: `[*] `, `[**] `, `[***] `, `[†] `. Setzt sich oben eine Fußnote der Vorseite fort (Zeilen ohne Nummer), stehen diese Zeilen zuerst, mit `[+] ` vor der ersten. Hochgestelltes wie „12ª“ als `12a`. Keine Fußnoten: Zeile `---FUSSNOTEN---` trotzdem setzen.
10. Weglassen: Seitenzahl, „Digitized by Google“, Bibliotheksstempel.
11. Leere oder reine Bildseiten (Einband, leeres Blatt): Datei mit nur `LEER`.

Regeln: nie `rm`; nur in `ocr/` schreiben, nur deine Seiten. Schlussmeldung kurz: welche Seiten fertig, und Stellen, bei denen du unsicher warst (Seite, Zeile, Wort).

Zusatz für Tehillim: Die Absätze beginnen mit Wünsches Nummern wie `(5.)` oder `(1.) V. 1.`; genau so übernehmen (Ziffern als normale Ziffern, ein kleines ı als 1). Gesperrte Lemmata (z. B. „Heil dem Manne.“) als `<g>…</g>`. Griechisch in griechischen Unicode-Buchstaben mit Akzenten wie gedruckt. Die Psalmüberschrift („Psalm LIII.“) als `## Psalm LIII.`. Kursiv/eckige Klammern […] wie gedruckt stehen lassen.
