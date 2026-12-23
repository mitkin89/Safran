# Kapitel aus Wajikra Rabba lesen

Arbeitsverzeichnis: `/home/claude/safran/app/tools/wajikra-rabba/wort`. Es geht um die Wortzuordnung Wünsche (Leipzig 1884) ↔ hebräisch-aramäischer Text (Wilnaer Fassung über Sefaria). Werkname in den Befehlen: `Vayikra_Rabbah`; die Skripte liegen in `../../mechilta/wort/`. Der maschinelle Vorschlag stimmt nur zu etwa 60–70 %; du liest jede Zeile beider Sprachen und berichtigst den Rest.

1. `python3 ../../mechilta/wort/show.py Vayikra_Rabbah 7:1-3` zeigt die Segmente 1–3 von Kapitel 7: hebräische Wörter mit Nummern, darunter Deutsch in Gruppen `Nummer›Text`; `0›` = nicht zugeordnet. In Teilen holen, damit die Ausgabe nicht abgeschnitten wird.
2. Berichtigungen in DEINE Datei schreiben (Pfad im Auftrag), Kapitel für Kapitel anhängen:

```
## 7
3 14 folgender; 22 will; - (wohl)
```
Zeile = Segmentnummer, dann `Nummer Wortfolge; …`. Die Wortfolge steht genau wie im deutschen Text (Satzzeichen, Klammern und Groß/klein egal), in deutscher Reihenfolge; gesucht wird jeweils ab der letzten Fundstelle, also bei häufigen Wörtern („der“, „und“) lieber zwei, drei Wörter angeben. `<` vor der Wortfolge: Suche wieder ab Segmentanfang. Mehrere hebräische Wörter: `12,13 Wortfolge`. `-` = kein Gegenstück. `9/22` = Wort 22 in Segment 9 desselben Kapitels (wenn das Deutsche an anderer Stelle steht); nie auf andere Kapitel verweisen. `;` trennt, darf also in keiner Wortfolge stehen. Nur eintragen, was falsch oder offen ist. Ein Segment ohne Fehler braucht keine Zeile, aber jedes gelesene Kapitel braucht seine `##`-Zeile.
3. `python3 ../../mechilta/wort/anwenden.py Vayikra_Rabbah --nur <deine Datei> -v` prüft: Fehler beheben, „offen“ auf null bringen (einzelne Gedankenstriche dürfen offen bleiben), „Hebräisch ohne Deutsch“ durchsehen: oft ist dort ein deutsches Wort falsch angehängt.

## Regeln
- Hilfsverb, trennbare Vorsilbe, Pronomen-Subjekt zum Verb (`wird … erhört` → נשמעת; `er sagte` → אמר). Subjekt mit eigenem hebräischem Wort zu diesem Wort.
- Artikel, Präposition, Possessiv und `und` zu dem Wort, in dem sie stecken (ו־, ב־, ל־, ה־, aram. ד־ …); eigenes Wort (של, על, את, מן …) nur, wenn das Deutsche es wiedergibt. „der“ für של ist richtig.
- `nicht/kein` → לא/אין/אינו/לית, auch wenn es im Deutschen woanders steht. `daß/der/welcher (Relativ)` → Wort mit ש־/ד־.
- `Gott`, `der Heilige, g. s. E.` → alle vier Wörter הקדוש ברוך הוא (drei) bzw. das Wort, das dort steht. `R.` → רבי/ר׳, `ben/bar` → בן/בר/ברבי; `im Namen` → בשם/משום.
- Formeln: `es heißt`, `s.`, `wie es heißt`, `In Verbindung mit`, `mit Anknüpfung an` → הדא הוא דכתיב / שנאמר / כתיב / פתח, was dort steht (alle Wörter der Formel); steht nichts dergleichen, `-`. `eröffnete/begann seinen Vortrag` → פתח; `Gleich einem` → משל ל־; `Oder / Eine andere Erklärung` → דבר אחר; `d.i.`, `nämlich` → `-`, wenn nichts dasteht. `Was tat er?` → מה עשה; `u. s. w.` → וגו׳.
- Stellenangaben im Deutschen (`s. Ps. 85:11`, `Gen. 1:31`, `das.`, `V. 5.`) zu den Wörtern der Stellenangabe in Klammern im Hebräischen (alle, z. B. `30,31,32`); steht dort keine, `-`. Der hebräische Text bringt den Vers oft ganz, Wünsche nur die Stelle: dann bleibt der Vers ohne Deutsch. Bringt Wünsche mehr vom Vers als der hebräische Text, das Überschüssige `-`.
- Wünsche übersetzt frei, stellt Sätze um, kürzt und fügt Erläuterungen (oft nach Raschi) ein. Sinngemäße Entsprechung zuordnen (auch mehrere Wörter auf mehrere), Erläuterndes ohne Gegenstück `-`. Nichts erzwingen. Erklärt eine Klammer nur ein Wort (`(אמון)`, `(Pädagoge)`), zu diesem Wort. Hebräische Wörter im deutschen Text zu demselben Wort im Hebräischen.
- Übersetzt Wünsche eine andere Lesart, die entsprechende Stelle nehmen; fehlt sie, `-`. Fehlt Hebräisches im Deutschen, bleibt es frei; unübersetzt darf auch את, הוא, היה, לו u. ä. bleiben.
- Steht das Deutsche zu einem hebräischen Segment im Nachbarsegment, mit `Segment/Wort` umhängen.
- Selbst lesen und entscheiden. Keine Skripte, die Berichtigungen erzeugen, kein Segment überspringen, nichts als gelesen eintragen, was nicht gelesen ist. Keine weiteren Agenten starten. Andere Dateien nicht ändern, nichts löschen, nichts committen, nicht pushen, `vorschlag/` nicht anfassen, die Skripte nicht ändern.
- Zum Schluss das fertige Ergebnis der eigenen Kapitel einmal gegenlesen (die Wortsuche trifft bei häufigen Wörtern manchmal die falsche Stelle). Dafür den Kopf von anwenden.py nicht umbauen: `--nur` mit `-v` und die eigene Datei genügen meist; sonst eine Kopie unter `/tmp/vr/` anlegen.

Keine Kopie von anwenden.py ohne `--nur` laufen lassen (überschreibt `fertig/`). Ist ein Kapitel auf zwei Lesende geteilt, meldet `--nur` die Segmente der anderen Hälfte als offen; das ist in Ordnung, nur die eigenen müssen auf null.

Hilfsdateien nur unter `/tmp/vr/<erstes Kapitel>-…`, weil mehrere gleichzeitig lesen.

Textfehler (Texterkennung, Druck; fehlende Anführungszeichen nicht) im Deutschen, die dir beim Lesen auffallen, auch falsche Bibelstellen, in die im Auftrag genannte Datei `textfehler/…` schreiben, je Zeile `Kapitel:Segment falsch → richtig` (`?` wenn unsicher). Nicht eigens danach suchen, am Text nichts ändern.
