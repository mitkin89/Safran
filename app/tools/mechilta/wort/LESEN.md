# Kapitel der Mechilta lesen

Arbeitsverzeichnis: `/home/claude/safran/app/tools/mechilta/wort`. Es geht um die Wortzuordnung Winter/Wünsche (Leipzig 1909) ↔ hebräischer Text der Mechilta (Beeri-Ausgabe). Der maschinelle Vorschlag stimmt nur zu etwa 75–80 %; du liest jede Zeile beider Sprachen und berichtigst den Rest.

1. `python3 show.py <Traktat> 7:1-12` zeigt die Segmente 1–12 von Kapitel 7: hebräische Wörter mit Nummern, darunter Deutsch in Gruppen `Nummer›Text`; `0›` = nicht zugeordnet. In Teilen holen, damit die Ausgabe nicht abgeschnitten wird.
2. Berichtigungen in DEINE Datei schreiben (Pfad im Auftrag), Kapitel für Kapitel anhängen:

```
## 7
3 14 folgender; 22 will; - (wohl)
```
Zeile = Segmentnummer, dann `Nummer Wortfolge; …`. Die Wortfolge steht genau wie im deutschen Text (Satzzeichen, Klammern und Groß/klein egal), in deutscher Reihenfolge; gesucht wird jeweils ab der letzten Fundstelle, also bei häufigen Wörtern („der“, „und“) lieber zwei, drei Wörter angeben oder vorher einen Anker setzen. `<` direkt vor der Wortfolge (`14 <der Tag`) = Suche wieder ab Segmentanfang. Kein `;` in der Wortfolge. Mehrere hebräische Wörter gemeinsam: `11,12 im Bethause`. `-` = wirklich ohne Gegenstück. `9/22` = Wort 22 im Segment 9 desselben Kapitels (das Deutsche ist satzweise auf die Segmente verteilt und manchmal ins Nachbarsegment geraten – dann alles so umhängen); `8/2/5` = Kapitel 8, Segment 2, Wort 5. Nur nennen, was falsch oder offen ist; Richtiges bleibt ungenannt. `## 7` auch bei Kapiteln ohne Berichtigung. `% …` = Bemerkung. Jedes Segment darf mehrere Zeilen haben; jede Zeile sucht wieder ab Segmentanfang.
3. `python3 anwenden.py <Traktat> --nur <deine Datei> -v` prüft: Fehler beheben, „offen“ auf null bringen (einzelne Gedankenstriche dürfen offen bleiben), „Hebräisch ohne Deutsch“ durchsehen: oft ist dort ein deutsches Wort falsch angehängt.

## Regeln
- Hilfsverb, trennbare Vorsilbe, Pronomen-Subjekt zum Verb (`wird … erhört` → נשמעת; `er sagte` → אמר). Subjekt mit eigenem hebräischem Wort zu diesem Wort.
- Artikel, Präposition, Possessiv und `und` zu dem Wort, in dem sie stecken (ו־, ב־, ל־, ה־ …); eigenes Wort (של, על, את, מן …) nur, wenn das Deutsche es wiedergibt. „der“ für של ist richtig.
- `nicht/kein` → לא/אין/אינו, auch wenn es im Deutschen woanders steht. `daß/der/welcher (Relativ)` → Wort mit ש־.
- Formeln: `(da/weil/wie) es (aber) heißt`, `heißt es`, `wird gelehrt` → תלמוד לומר (beide Wörter) bzw. שנאמר; `Wozu/Warum heißt es` → מה תלמוד לומר; `R.` → רבי/ר׳, `b./ben` → בן; `Man könnte glauben / Ich möchte meinen / Ich höre daraus` → יכול bzw. שומע אני; `Du sagst … vielleicht ist es nicht so, sondern` → אתה אומר … או אינו אלא; `das zeigt an` → מגיד; `Eine andere Erklärung` → דבר אחר; `ein Gleichnis: wem gleicht das` → משל למה הדבר דומה; `Siehe` → הרי/הא; `Daraus ergibt sich` → נמצינו למדין; `ich habe nur, daß …, woher` → אין לי אלא … מנין.
- Stellenangaben im Deutschen (`Ex. 12:2`, `(Lev. 11:29)`, `(das. V. 3)`) zu den Stellenangaben in Klammern im Hebräischen (alle Wörter der Klammer, z. B. `20,21`); steht dort keine, `-`. Übersetzt Wünsche ein längeres oder kürzeres Bibelzitat als der hebräische Text, das Überschüssige `-`; `u. s. w.` → וגו׳, sonst zu den Wörtern des Zitats, für die es steht, wenn sie sonst ohne Deutsch blieben.
- Ergänzungen und Erläuterungen des Übersetzers in ( ) oder [ ]: `-`, außer sie geben hebräische Wörter wieder. Erklärt die Klammer nur ein Wort (`(אלהים)`, `(eig. …)`), zu diesem Wort.
- Unübersetzt darf bleiben: את, הוא, היה, לו u. ä. Nichts erzwingen: hat ein deutsches Wort kein Gegenstück, `-`.
- Übersetzt Wünsche eine andere Lesart (seine Vorlage war Weiß/Friedmann), die sinngemäß entsprechende Stelle nehmen; fehlt sie, `-`.
- Selbst lesen und entscheiden. Keine Skripte, die Berichtigungen erzeugen, kein Segment überspringen, nichts als gelesen eintragen, was nicht gelesen ist. Keine weiteren Agenten starten. Andere Dateien nicht ändern, nichts löschen, nichts committen, `vorschlag/` nicht anfassen.

Hilfsdateien nur unter `/tmp/mek/<Traktat>-<erstes Kapitel>-…`, weil mehrere gleichzeitig lesen.

Üblich sind Berichtigungen an etwa 30–50 % der Wörter.

Textfehler (Texterkennung, Druck; fehlende Anführungszeichen nicht) im Deutschen, die dir beim Lesen auffallen, in die im Auftrag genannte Datei `textfehler/…` schreiben, je Zeile `Kapitel:Segment falsch → richtig` (`?` wenn unsicher). Nicht eigens danach suchen.
