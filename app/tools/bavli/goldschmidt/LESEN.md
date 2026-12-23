# Eine Seite lesen

Arbeitsverzeichnis: `app/tools/bavli/goldschmidt`. Es geht um die Wortzuordnung Goldschmidt ↔ hebräisch-aramäischer Text. Der Vorschlag stimmt zu etwa 85 %; du liest jede Zeile beider Sprachen und berichtigst den Rest.

1. `python3 show.py <Traktat> 7a` zeigt die Seite: hebräische Wörter mit Nummern, darunter Deutsch in Gruppen `Nummer›Text`; `0›` = nicht zugeordnet. Lange Seiten in Teilen: `7a:1-15`, `7a:16-40`. Eine abgeschnittene Ausgabe nochmals in Teilen holen.
2. Berichtigungen in DEINE Datei schreiben (Pfad im Auftrag), Seite für Seite anhängen:

```
## 7a
3 14 folgender; 22 will; - [wohl]
```
Zeile = Segmentnummer, dann `Nummer Wortfolge; …`. Die Wortfolge steht genau wie im deutschen Text (Satzzeichen und Groß/klein egal), in deutscher Reihenfolge; gesucht wird jeweils ab der letzten Fundstelle, also bei häufigen Wörtern („der“, „und“) lieber zwei, drei Wörter angeben oder vorher einen Anker setzen. `<` vor der Wortfolge = Suche wieder ab Segmentanfang. Mehrere Wörter gemeinsam: `11,12 im Bethause`. `-` = wirklich ohne Gegenstück (Ergänzungen in [ ], reine Zusätze). `9/22` = Wort 22 im Segment 9 derselben Seite (Goldschmidt zieht manchmal Sätze ins Nachbarsegment – dann alles so umhängen). Nur nennen, was falsch oder offen ist; Richtiges bleibt ungenannt. `## 7a` auch bei Seiten ohne Berichtigung.
3. `python3 anwenden.py <Traktat> --nur <deine Datei> -v` prüft: Fehler beheben, „offen“ auf null bringen (einzelne Gedankenstriche dürfen offen bleiben), „Hebräisch ohne Deutsch“ durchsehen: oft ist dort ein deutsches Wort falsch angehängt.

## Regeln
- Hilfsverb, trennbare Vorsilbe, Pronomen-Subjekt zum Verb (`wird … erhört` → נשמעת; `er sagte` → אמר). Subjekt mit eigenem hebräischem Wort zu diesem Wort.
- Artikel, Präposition, Possessiv zum Substantiv, in dem sie stecken; eigenes Wort (של, על, את …) nur, wenn das Deutsche es wiedergibt. „der“ für של ist richtig.
- `nicht/kein` → לא/אין/אינו, auch wenn es im Deutschen woanders steht. `daß/der/die (Relativ)` → Wort mit ש/ד oder דקא.
- `denn es heißt`/`wie es heißt` ganz → שנאמר/דכתיב; `R.` → רבי/רב/ר׳, `b.` → בר/בן; `sagte` → erstes אמר, `im Namen` → zweites אמר (auch משום); `gepriesen` → ברוך, `sei er` → הוא; `Da sprach er` → אמר, `zu ihm` → ליה/לו; `Wenn … Wer` → כל/ש…; `Woher` → מנין/מנא; `Man könnte glauben` → יכול/מהו דתימא; `so lehrt er uns` → קמשמע/לן; `Es wird gelehrt` → תניא/תנו רבנן.
- Unübersetzt darf bleiben: את, ליה, קא, הוא u. ä. Nichts erzwingen: hat ein deutsches Wort kein Gegenstück, `-`.
- Übersetzt Goldschmidt eine andere Lesart, die sinngemäß entsprechende Stelle nehmen; fehlt sie, `-`.
- Selbst lesen und entscheiden. Keine Skripte, die Berichtigungen erzeugen, keine Seite überspringen, nichts als gelesen eintragen, was nicht gelesen ist. Andere Dateien nicht ändern, nichts committen, `vorschlag/` nicht anfassen.

Hilfsdateien nur unter `/tmp/<Traktat>-<erste Seite>-…`, weil mehrere gleichzeitig lesen. Steht das Gegenstück auf der vorigen oder nächsten Seite (Goldschmidt zieht Sätze über die Grenze; am Seitenende und -anfang die Nachbarseite ansehen): `34a/2/5` = Seite 34a, Segment 2, Wort 5; `34a/2/5,34a/2/6` für mehrere.

Muster: `korrekturen/Berakhot.txt` (die Seiten 6a, 6b). Üblich sind Berichtigungen an etwa 20–45 % der Wörter.

Textfehler (OCR, Druck) im Deutschen, die dir beim Lesen auffallen, in die im Auftrag genannte Datei `textfehler/…` schreiben, je Zeile `Seite:Segment falsch → richtig` (`?` wenn unsicher). Nicht eigens danach suchen.

## Auftrag in Kurzform
„Traktat T, Seiten X–Y“ heißt: alle Seiten von X bis Y (a und b) selbst und vollständig lesen; Datei `korrekturen/T/X.txt`, Textfehler nach `textfehler/T-X.txt`; am Ende `python3 anwenden.py T --nur korrekturen/T/X.txt -v`. Keine Unteragenten. Schlussantwort: eine kurze Zeile (fertig, Zahl offen).
