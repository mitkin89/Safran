# Midrasch Rabba – Wortbestimmungen im Satz

## Prüfstand

[Bereschit Rabba 1](https://www.sefaria.org/Bereshit_Rabbah.1) ist von 1:1.1 bis 1:15.362 erfasst. Die 15 Absätze umfassen 2.446 Wortstellen, davon 2.261 hebräische und 185 aramäische. Die KI-Einzellesungen sind Vorschläge. Bei 141 Stellen bleibt eine Frage zu Form, Bedeutung oder Bezug ausdrücklich offen. Eine unabhängige fachliche Prüfung steht aus.

Weiter geht es bei **2:1.1** mit וְהָאָרֶץ. Von 146.759 Wortstellen in Bereschit Rabba bleiben 144.313 ohne diese Prüfung. Für die anderen Bücher des Midrasch Rabba enthält die Ergänzung keine Lesungen.

| Absatz | Wörter | Hebräisch | Aramäisch | Wörterbuch | Vergleich | Satzkontext | Davon unsicher |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1:1 | 144 | 113 | 31 | 42 | 52 | 50 | 10 |
| 1:2 | 90 | 86 | 4 | 20 | 55 | 15 | 1 |
| 1:3 | 199 | 180 | 19 | 67 | 113 | 19 | 16 |
| 1:4 | 305 | 296 | 9 | 64 | 153 | 88 | 18 |
| 1:5 | 172 | 151 | 21 | 44 | 104 | 24 | 16 |
| 1:6 | 153 | 120 | 33 | 19 | 125 | 9 | 4 |
| 1:7 | 76 | 73 | 3 | 5 | 29 | 42 | 1 |
| 1:8 | 53 | 52 | 1 | 0 | 22 | 31 | 2 |
| 1:9 | 64 | 54 | 10 | 7 | 31 | 26 | 4 |
| 1:10 | 260 | 253 | 7 | 39 | 61 | 160 | 13 |
| 1:11 | 165 | 157 | 8 | 45 | 49 | 71 | 11 |
| 1:12 | 76 | 73 | 3 | 13 | 11 | 52 | 7 |
| 1:13 | 133 | 125 | 8 | 3 | 32 | 98 | 6 |
| 1:14 | 194 | 183 | 11 | 25 | 61 | 108 | 16 |
| 1:15 | 362 | 345 | 17 | 32 | 159 | 171 | 16 |
| Gesamt | 2446 | 2261 | 185 | 425 | 1057 | 964 | 141 |

## Text und Quellen

Die Grundlage ist die hebräische Sefaria-Ausgabe `Bereshit Rabbah`, Version `merged` aus `Midrash Rabbah -- TE`. Die Wortgrenzen folgen dem vorhandenen Index. Zitate im Text zählen mit. Redaktionelle Referenzen in `small` und Fußnoten zählen nicht mit. Die Leseransicht verwendet die ursprüngliche Punktierung auch dann, wenn die Vokalzeichen ausgeblendet sind.

Der vorhandene Maʾagarim-Index liefert 573 Zuordnungen am Ort einschließlich Schreibvarianten und 1.023 Vergleiche mit derselben punktierten Form an anderer Stelle. Für 850 Stellen fehlt beides. Die bisherigen Vorschläge und Beleglinks bleiben separat zugänglich. Ein fremder Beleg kann ein anderes Homonym betreffen. Da keine durchgehende frühere Einzelanalyse mit Grundform, Morphologie und deutscher Bedeutung vorlag, lassen sich dafür keine verlässlichen Korrekturzahlen angeben.

Die Spalte `source` unterscheidet drei Fälle.

* **direkt** benennt einen im Projekt verfügbaren Wörterbuchartikel. Er stützt mindestens einen Teil der Lesung. Bei mehreren Artikeln zählt für die Statistik der erste. Von 425 Stellen entfallen 373 auf Marcus Jastrow, 36 auf Jacob Levy und 16 auf Samuel Krauss.
* **Vergleich** verweist an 1.057 Stellen zum Beispiel auf die biblischen Formen des [Open Scriptures Hebrew Bible](https://github.com/openscriptures/morphhb), Akademiedaten, Parallelstellen, August Wünsches Übersetzung oder [The Sefaria Midrash Rabbah, 2022](https://www.sefaria.org/Bereshit_Rabbah.1?lang=bi).
* **–** (im Datensatz `-`) bedeutet, dass die Begründung aus dem Satz kommt. Für diese 964 Stellen ist kein separater Einzelnachweis verzeichnet.

Die Sprachangabe gilt für die einzelne Form, auch bei Bibelzitaten, Übersetzungen und Lehnwörtern. Aramäische Formen in diesem palästinischen Midrasch werden nicht pauschal als babylonisch bestimmt. Die Werke von Bar-Asher Siegal und Sokoloff zum jüdisch-babylonischen Aramäisch wurden hier nicht als direkte Belege verwendet.

## Beispiele

* **1:1.7 und 1:1.60** – אָמוֹן ist zuerst das umstrittene Prädikat in Spr 8,30. Später gehört es zum Ortsnamen No-Amon in Nah 3,8.
* **1:3.25 und 1:3.35** – רוּחוֹ bezeichnet zuerst die Luft im Schlauch. Beim Menschen ist „sein Lebensatem“ die bevorzugte, aber unsichere Lesung.
* **1:4.170** – Bei וְקַלְמִין spricht זו für Levys femininen Singular „Schreibrohr“. Krauss gibt ein Maskulinum, Jastrow einen Plural. Die Stelle bleibt unsicher.
* **1:6.17 und 1:6.59** – יָדַע ist in Spr 9,18 ein hebräisches Perfekt mit gegenwärtigem Sinn, in Dan 2,22 ein aramäisches Partizip.

## Daten und Prüfung

In [bereshit-01.tsv](bereshit-01.tsv) bezeichnet `1:3.25` das 25. Wort im dritten Absatz des ersten Kapitels. Die Zählung beginnt jeweils bei 1. `word` enthält die unveränderte Textform. `lemma` trennt Präfixe und Grundform mit Schrägstrichen. `morph` folgt dem Format von [morph.js](../../morph.js) mit H für Hebräisch und A für Aramäisch. Pronominalsuffixe haben einen eigenen Code, aber keinen eigenen Lemmaeintrag. `subject` erfasst ein angehängtes Subjektpronomen gesondert. `role` verwendet die [Satzfunktionen](../maagarim-index/gemara/roles.tsv). `certainty`, `gloss` und `note` geben Prüfstatus, Bedeutung und Begründung an.

Aus dem Repository-Stamm lässt sich die Ergänzung so erzeugen und prüfen.

```sh
curl -fsSL 'https://www.sefaria.org/download/version/Bereshit%20Rabbah%20-%20he%20-%20merged.json' -o /tmp/Bereshit-Rabbah.json
python3 app/tools/midrash-rabbah/build_context.py /tmp/Bereshit-Rabbah.json
python3 -m unittest discover -s app/tools/midrash-rabbah
node --test app/tests/midrash-rabbah-context.test.js
```

Der Generator prüft den SHA-256-Wert des vollständigen Textes gegen den vorhandenen Index, dann die Reihenfolge, jede punktierte Wortform und die Absatzprüfsummen. Eine abweichende Ausgabe muss vor einer neuen Zuordnung geprüft werden. Der Generator schreibt nur [bereshit.js](../../midrash-rabbah-context/bereshit.js). Die Tests prüfen die technische Zuordnung. Die sprachlichen Entscheidungen stehen in der TSV-Datei.
