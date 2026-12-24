# Eine Halacha lesen

Arbeitsverzeichnis: `app/tools/yerushalmi/guggenheimer`. Es geht um die Wortzuordnung Guggenheimers englischer Übersetzung ↔ hebräisch-aramäischer Text. Der Vorschlag stimmt zu etwa 75–80 %; du liest jede Zeile beider Sprachen und berichtigst den Rest.

1. `python3 show.py <Traktat> 1:3` zeigt die Halacha: je Abschnitt hebräische Wörter mit Nummern, darunter Englisch in Gruppen `Nummer›Text`; `0›` = ohne Gegenstück oder offen. Lange Halachot in Teilen: `1:1:1-8`, `1:1:9-16`. Eine abgeschnittene Ausgabe nochmals in kleineren Teilen holen.
2. Berichtigungen in DEINE Datei schreiben (Pfad im Auftrag), Halacha für Halacha anhängen:

```
## 1:3
3 14 which; 22 he wants; - (indeed)
```
Zeile = Abschnittsnummer, dann `Nummer Wortfolge; …`. Die Wortfolge steht genau wie im englischen Text (Satzzeichen und Groß/klein egal; kein Semikolon hineinschreiben), in englischer Reihenfolge; gesucht wird jeweils ab der letzten Fundstelle. Bei häufigen Wörtern („the“, „and“, „of“) zwei, drei Wörter angeben oder vorher einen Anker setzen. `<` direkt vor der Wortfolge = Suche wieder ab Abschnittsanfang. Mehrere Wörter gemeinsam: `11,12 in the synagogue`. `-` = wirklich ohne Gegenstück. `9/22` = Wort 22 in Abschnitt 9 derselben Halacha (nur wenn die Übersetzung Text in den Nachbarabschnitt zieht). Nur nennen, was falsch oder offen ist. `## 1:3` auch bei Halachot ohne Berichtigung. Jede Halacha nur einmal öffnen.
3. `python3 anwenden.py <Traktat> --nur <deine Datei> -v` prüft: Fehler beheben, „offen“ auf null bringen, „Hebräisch ohne Englisch“ durchsehen: oft ist dort ein englisches Wort falsch angehängt.

## Regeln
- Hilfsverben und Pronomen-Subjekt zum Verb (`would be guilty` → חייב; `he would` → ויהא, wenn es dasteht; `did not` → לא). Subjekt mit eigenem hebräischem Wort zu diesem Wort.
- Artikel, Präposition, Possessiv zum Substantiv, in dem sie stecken; eigenes Wort (של, על, את …) nur, wenn das Englische es wiedergibt.
- `not/no/never` → לא/אין/אינו/לית, auch wenn es im Englischen woanders steht. `that/who/which` → Wort mit ש/ד. `and/but` → Wort mit ו oder אבל/ברם.
- `Rebbi/Rav/R.` → רבי/רב, `ben/bar/son of` → בן/בר/בריה; `said` → אמר, `in the name of` → בשם; `as it is written/it says` → דכתיב/שנאמר; `It was stated/We have stated` → תני/תנינן.
- Stellenangaben des Übersetzers wie `(Deut. 6:7):` und andere Zusätze ohne Gegenstück: `-`. Zusätze in Klammern, die nur ein Wort erläutern (`(the Shema‘)` zu קרא), dürfen bei diesem Wort bleiben.
- Bibelverse Wort für Wort nach dem hebräischen Vers.
- Redewendungen gemeinsam: על פי, אף על פי, ידי חובתו, מה נפשך, לא כל שכן, die Wörter einer Wendung mit Komma verbinden.
- Unübersetzt darf bleiben: את, ליה, הוא, היו u. ä. Nichts erzwingen. Übersetzt Guggenheimer frei, die sinngemäß entsprechende Stelle nehmen; fehlt sie, `-`.
- Selbst lesen und entscheiden. Keine Skripte, die Berichtigungen erzeugen, keine Halacha überspringen, nichts als gelesen eintragen, was nicht gelesen ist. Andere Dateien nicht ändern, nichts committen, `vorschlag/` nicht anfassen. Keine Unteragenten. Die Festplatte ist fast voll: keine großen Dateien anlegen, Hilfsdateien nur unter `/tmp/jer-<Traktat>-<erste Halacha>-… (mit Traktatnamen, weil mehrere gleichzeitig lesen)` und am Ende löschen.

Muster: `korrekturen/Berakhot.txt` (1:3, 1:4, 2:2); weitere Beispiele in `korrekturen/Berakhot/`. Üblich sind Berichtigungen an etwa 25–50 % der Wörter.

Textfehler im Englischen oder Hebräischen, die beim Lesen auffallen (doppelte, fehlende, falsche Wörter), nach `textfehler/…` (Pfad im Auftrag), je Zeile `Kap:Hal:Abschn falsch → richtig` (`?` wenn unsicher). Nicht eigens danach suchen und den Text nicht ändern.

## Aufträge
`python3 auftrag.py <Nummer>` zeigt deinen Auftrag: Traktat, Halachot, Berichtigungsdatei, Textfehlerdatei, Prüfbefehl.
