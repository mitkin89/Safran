# Apokryphen Wort für Wort lesen (Kautzsch 1900 ↔ Rahlfs)

Arbeitsverzeichnis: `/home/claude/safran/app/tools/apokryphen/wort`. Du liest jeden Vers in beiden Sprachen und ordnest jedes deutsche Wort dem griechischen Wort zu, das es wiedergibt.

1. `python3 zeigen.py <Buch> <Kapitel>:1-12` zeigt die griechischen Wörter mit Nummern und darunter den deutschen Text. In Teilen holen.
2. `lesung/<Buch>/<Kapitel>.txt` schreiben, je Vers **eine** Zeile: Versnummer, Leerzeichen, dann Gruppen `Nummer:Text`, getrennt durch `|`:

```
1 1:Und|3:dies|2:sind|4,5:die Worte|7:des Buches,|-:nämlich
```
   Der deutsche Text steht vollständig, unverändert (Satzzeichen, Klammern) und in deutscher Reihenfolge da. Mehrere griechische Wörter: `4,5:`. Getrennte deutsche Teile bekommen dieselbe Nummer mehrfach: `8:wird|3:die Stadt|8:zerstört werden`. `-` = ohne Gegenstück. `5/3:` = Wort 3 in Vers 5 desselben Kapitels (Kautzsch zieht manchmal etwas in den Nachbarvers).
3. `python3 pruefen.py <Buch> <Kapitel>`: alle Fehler beheben; „ohne Deutsch“ durchsehen, dort ist oft etwas falsch angehängt.

## Regeln
- So klein wie möglich gruppieren: ein deutsches Wort (mit Artikel) je griechischem Wort. Größere Gruppen nur, wenn die Wendung nicht trennbar ist.
- Griechischer Artikel + Nomen: deutscher Artikel und Nomen zusammen zu `4,5`. Artikel zwischen Attributen (`τὴν πόλιν τὴν ἁγίαν`): zum folgenden Wort. Deutscher Artikel ohne griechischen: zum Nomen. Griechischer Artikel ohne deutschen: mit ans Nomen (`4,5:Gott`), damit er nicht leer bleibt.
- Präposition zu Präposition; deutsches „im, zum, vom“ = Präposition + Artikel. Kasus ohne Präposition (Dativ „mit/durch“, Genitiv „von“): das deutsche Verhältniswort zum Nomen.
- Hilfsverb, Vorsilbe, Subjektpronomen (`er sagte`) und „zu“ beim Infinitiv zum Verb. Pronomen mit eigenem griechischem Wort zu diesem. Possessiv („sein“) zu αὐτοῦ usw., sonst zum Nomen.
- Partizip als Nebensatz („als er kam“, „welcher …“, „indem …“): Konjunktion/Relativwort und Verb zum Partizip.
- „und“ zu καί/δέ/τε; „aber, nun, denn“ zu δέ, οὖν, γάρ. Fügt Kautzsch „und“ ein, wo im Griechischen nichts steht (aufgelöstes Partizip): `-`.
- „nicht/kein“ zu οὐ/μή (auch enklitische Zusammensetzungen).
- Eingeklammerte Zusätze [ ] ( ) des Übersetzers: `-`, außer sie geben ein griechisches Wort wieder.
- Übersetzt Kautzsch eine andere Lesart (Codex, Lucian, Syrer, Vulgata, Konjektur): sinngemäß entsprechende Stelle nehmen, sonst `-`. Nichts erzwingen.
- Unübersetzte griechische Wörter dürfen leer bleiben, wenn das Deutsche sie wirklich nicht wiedergibt.
- Selbst lesen und entscheiden: keine Skripte, die Zuordnungen erzeugen, keinen Vers überspringen. Keine weiteren Agenten starten. Nur deine Dateien in `lesung/` schreiben, nichts löschen, nichts committen. Zwischendateien unter `/tmp/apo/`.
- Auffällige Stellen im Deutschen (mögliche Übertragungsfehler, fehlender Text) nur in der Schlussmeldung nennen, mit Kapitel:Vers; den Text nicht ändern.
- „ist/sind/bin“ ohne griechisches Verb: `-`.
- 1., 2. und 4. Makkabäer (`1Makk`, `2Makk`, `4Makk`): Kapitel und Vers sind die griechischen; der deutsche Text ist schon danach geteilt, seine Versgrenzen liegen aber manchmal um ein paar Wörter daneben (dann mit `5/3:` verweisen). Verse ohne griechischen Text: alles `-`. Der deutsche Text entscheidet nicht über die Reihenfolge im Griechischen.
- Weisheit (`Weish`), 3. Esra (`3Esr`), Judit (`Jdt`), Tobit (`Tob`), Susanna (`Sus`) und Bel (`Bel` nach Theodotion, `BelLXX` nach der alten Septuaginta): Die Verse sind verschieden gezählt; manche griechischen Verse sind leer (dann keine Zeile oder nur `-`-Gruppen). `zeigen.py` zeigt die griechischen Verse und danach den deutschen Text des Kapitels fortlaufend mit seinen eigenen Verszahlen ⟨n⟩. Du verteilst den deutschen Text selbst auf die **griechischen** Verse: Jede Zeile beginnt mit der griechischen Verszahl und enthält das deutsche Stück, das diesem Vers entspricht; die Zahlen ⟨n⟩ entfallen. Über alle Zeilen des Kapitels hintereinander muss der deutsche Text vollständig und in unveränderter Reihenfolge stehen (`pruefen.py` vergleicht das ganze Kapitel, also erst nach dem letzten Vers fehlerfrei). Steht ein Satzteil nur wegen der deutschen Wortstellung im Nachbarvers, mit `5/3:` verweisen.
- Sirach (`Sir`): verteilt wie Weisheit usw., aber Kautzsch übersetzt, wo er ihn hatte, den **hebräischen** Text (sonst Syrer oder Griechen) und weicht darum oft stark vom Griechischen ab. Zuordnen, was sinngemäß an derselben Stelle steht; wo der Satz etwas anderes sagt, `-`. Nichts erzwingen, aber auch nicht vorschnell aufgeben (gleiche Satzstelle, anderes Bild: zuordnen, wenn Subjekt, Verb oder Objekt klar einander entsprechen). Kautzsch stellt manchmal Halbverse um: mit `5/3:` verweisen, der deutsche Text bleibt in seiner Reihenfolge. Verse, die nur im Hebräischen/Syrischen stehen, beim vorigen griechischen Vers als `-` anhängen; hat das Griechische dort einen leeren Vers mit passender Zahl (z. B. 16,15 f.; 26,19 ff.), in dessen Zeile. Deutsche Stücke, die dir wie Fußnotentext oder Doppelungen vorkommen, melden.
- Namenslisten in 3. Esra: Kautzsch gibt die Namen oft in hebräischer Form oder nach anderer Lesart; nach der Stelle in der Liste zuordnen, Zahlen zu Zahlen.
