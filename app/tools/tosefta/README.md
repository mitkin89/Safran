# Zuckermandel-Konkordanz

`zuckermandel.json`: Seite der Tosefta-Ausgabe Zuckermandel (Pasewalk/Trier 1880/81) → Liste `[Traktat (Sefaria-Name), Kapitel, erste Halacha, letzte Halacha]` der auf dieser Seite gedruckten Abschnitte, gelesen aus den Kopfzeilen der Ausgabe (hebrewbooks.org 20419). Kapitel und Halachot nach Zuckermandels Hauptzählung; die Klammerzählung (z. B. „ו (ה)“) ist nicht übernommen.

Gebrauch: Löw, Flora der Juden zitiert „TŠvi. V 68₆“ (Kapitel V auf S. 68, Zeile 6) → Tosefta Sheviit 5:3 (erster Abschnitt dieses Kapitels auf der Seite).

## Wiener Tosefta und Maʾagarim

Die Wortansicht für die Wiener Handschrift und die Excel-Datei beruhen auf derselben Zuordnung. In der Bibliothek öffnet ein Klick auf ein Wort der Fassung „Codex Vienna (ÖNB Cod. hebr. 20), Digital Mishnah transcription“ die Angaben der Akademie. Der Beleglink hebt das Wort im richtigen Absatz von Maʾagarim hervor.

Die Ausgangstexte sind die [TEI-Transkription von Digital Mishnah](https://github.com/umd-mith/mishnah-data/blob/39389be30e93032d722e8dd3b7bcdfe15e76a421/tosefta/ref-t.xml) und [Maʾagarim, Werk 28000](https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?mishibbur=28000). Maʾagarim nennt den Wiener Zeugen „Wien, Oesterreichische Nationalbibliothek, 46“. Die Abschnittszählungen können voneinander abweichen. Excel führt Safrans Stelle, die TEI-Wort-ID und Maʾagarims Absatz- und Wortnummer getrennt.

Die Zuordnung sucht Folgen von sechs Wörtern, die in beiden Fassungen des Traktats jeweils einmal vorkommen und in derselben Reihenfolge stehen. In kurzen Zwischenräumen gelten nur eindeutige Treffer in allen längsten gemeinsamen Wortfolgen, die außerdem ein benachbarter Treffer stützt. Vokalzeichen und typographische Varianten der Abkürzungszeichen spielen beim Abgleich keine Rolle. Matres lectionis und Schlussbuchstaben bleiben erhalten. Bei einem Zeugenwechsel enden die Vergleichsfolgen. Für redaktionell markierte Lesungen und Lückenergänzungen aus P120724 führt der Datensatz den jeweiligen Status. Mehrere Einträge zu einem Wort stehen in der Reihenfolge der Akademie.

Zum Nachbauen werden Python ab 3.10, lxml und für die Excel-Ausgabe XlsxWriter benötigt. Die 423 öffentlich zugänglichen Ergebnisseiten des verwendeten Quellenstands können als lokaler Cache abgelegt werden. Ein erneuter Abruf kann Änderungen der Akademie enthalten.

```bash
mkdir -p pages
for page in $(seq 1 423); do
  curl --fail --retry 3 -o "pages/$page.html" "https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?mishibbur=28000&page=$page" && gzip -f "pages/$page.html" || break
done
curl --fail -o ref-t.xml https://raw.githubusercontent.com/umd-mith/mishnah-data/39389be30e93032d722e8dd3b7bcdfe15e76a421/tosefta/ref-t.xml
python app/tools/tosefta/align_maagarim.py pages ref-t.xml --xlsx Wiener-Tosefta-Maagarim.xlsx
```

Der Generator vergleicht jede Halacha mit der ausgelieferten Wiener Fassung. Der Leser bindet die Daten eines Traktats an den SHA-256-Wert des vollständigen Editionstextes.

## Wörterbuchtreffer für offene Wörter

`tosefta-dictionary.js` enthält für jedes Wort der Wiener Fassung ohne Maʾagarim-Bestimmung die passenden Stichwörter aus Jastrow, Levy und Krauss (Teil II). Das sind Wörter mit offener Zuordnung, Lückenergänzungen und markierten Lesungen. Gesucht wird in Stufen: zuerst die geschriebene Form, dann ohne eine und ohne zwei mögliche Vorsilben (ו, ב, כ, ל, מ, ש, ה). Jede Stufe prüft auch eine mögliche Singularform zu -ים, -ין und -ות. Behalten wird nur die erste Stufe mit einem Treffer. Abkürzungen und abgekürzte Verweisstichwörter werden nicht gesucht. Ein Treffer bestimmt das Wort im Satz nicht. Er führt im Wortfenster zum Artikel.

Dieselbe Datei nennt unter `elsewhere` die Maʾagarim-Bestimmungen der gleich geschriebenen Form an anderen Stellen der Wiener Tosefta, mit Anzahl und einem Beleg. Das Wortfenster zeigt sie als Hinweis. Die offene Stelle selbst bleibt unbestimmt.

```bash
node app/tools/tosefta/dictionary_lookup.cjs
```

## Grammatische Vorschläge zur Wiener Tosefta in allen sechs Ordnungen

Safran zeigt die grammatischen Vorschläge und ihren Prüfstand in der Wortkarte an. Der diplomatische Text, die Zuordnung zu Maʾagarim und die Konkordanz bleiben unverändert. „Wiener Text und Quellen“ öffnet den ursprünglichen Beleg. Die Einträge unterscheiden zwischen dem Wiener Zeugen und den Ergänzungen aus P120724.

| Seder | Traktate | Positionen | Davon P120724 | Mit Code | Ohne Code |
| --- | ---: | ---: | ---: | ---: | ---: |
| Seraʿim | 11 | 43.109 | 3.334 | 43.100 | 9 |
| Moʿed | 12 | 52.303 | 0 | 52.280 | 23 |
| Naschim | 7 | 41.906 | 1.641 | 41.894 | 12 |
| Nesikin | 9 | 54.727 | 1.252 | 54.715 | 12 |
| Kodaschim | 8 | 43.118 | 0 | 43.112 | 6 |
| Taharot | 14 | 57.917 | 2.642 | 57.902 | 15 |
| **Gesamt** | **61** | **293.080** | **8.869** | **293.003** | **77** |

### XML-Abgleich und aktuelle Grammatik

Der Import löst Verweise auf `tt`-Nummern mit unterschiedlichem Präfix auf. In `ref-t.xml` beginnen 1.014 Ziele mit `S00040.`, ihre Endmarken mit `wit.`. Bei weiteren 65 ist es umgekehrt. Ein exakter Verweis hat Vorrang. Die Ersatzzuordnung verlangt einen eindeutigen, unbeanspruchten Anker desselben Typs weiter hinten in derselben Halacha. Der direkt referenzierte `pc`-Tag in Sotah (`ref-t.3.5.12.5`) beendet die Schadensmarkierung.

Gegenüber `ab3224e3` ändern sich Textzeichen an 25.530 Positionen. Alle Buchstaben, Wortgrenzen, Halachot und Zeugenwechsel bleiben erhalten. Die Zahlen beziehen sich auf Positionen, einschließlich nichtlexikalischer Platzhalter. 279.473 Wortpositionen sind Maʾagarim zugeordnet, 25.017 mehr als zuvor. Darin sind auch Quellenhinweise ohne grammatische Analyse enthalten. 1.762 Positionen sind editorisch markiert, 8.869 stammen aus P120724 und 2.976 bleiben ohne eindeutige Entsprechung.

| Seder | Textzeichen geändert | Maʾagarim zugeordnet | Text prüfen | Grammatik unsicher |
| --- | ---: | ---: | ---: | ---: |
| Seraʿim | 0 | 39.119 | 176 | 90 |
| Moʿed | 4.519 | 51.567 | 238 | 94 |
| Naschim | 5.570 | 39.615 | 195 | 66 |
| Nesikin | 6.169 | 52.594 | 326 | 107 |
| Kodaschim | 4.020 | 42.311 | 249 | 81 |
| Taharot | 5.252 | 54.267 | 397 | 222 |
| **Gesamt** | **25.530** | **279.473** | **1.581** | **660** |

Der erneute Vergleich der 679 grammatischen Zweifelsfälle mit den Akademiebelegen, anderen Vorkommen und wiederkehrenden Wortfolgen ergab 19 plausible Deutungen. Eine davon gehört wegen des Textbefunds weiterhin zu „Text prüfen“. Der Vergleich erfolgte systematisch mit gezielter Kontextlektüre einzelner Fälle. 77 Positionen haben weiterhin keinen Code. Die Korrektur der Markierungen bestätigt für sich allein keine grammatische Analyse.

Zum Aktualisieren zuerst die Wiener Fassung mit der vorhandenen Segmentierung erzeugen. Danach die Wortzuordnung und die Wörterbuchtreffer wie oben sowie die Grammatik wie unten neu bauen. Alle drei Ausgaben müssen zu denselben Wortpositionen passen. Die Quelldatei bleibt unverändert.

```bash
python -m unittest discover -s app/tools/tosefta -p test_build_vienna.py
python app/tools/tosefta/build_vienna.py /Pfad/zu/mishnah-data
```

### Zweitprüfung vor dem XML-Abgleich

Ausgangspunkt ist der Stand `a2a5a448`. Sechs KI-Agenten haben die 2.728 zuvor unsicheren Analysen einzeln im Kontext beurteilt. Die grammatische Deutung erschien in 2.050 Fällen plausibel. Davon bleiben 374 wegen des Textbefunds auf „Text prüfen“. 678 Deutungen blieben unsicher. Bei einer zuvor offenen Position in Machschirin 1,5 kommt ein unsicherer Vorschlag hinzu.

| Seder | Zuvor unsicher | Davon plausibel | Jetzt unsicher | Text prüfen | Ohne Code |
| --- | ---: | ---: | ---: | ---: | ---: |
| Seraʿim | 289 | 195 | 94 | 175 | 9 |
| Moʿed | 425 | 328 | 97 | 4.601 | 23 |
| Naschim | 277 | 208 | 69 | 5.545 | 12 |
| Nesikin | 551 | 440 | 111 | 6.183 | 12 |
| Kodaschim | 427 | 346 | 81 | 4.074 | 6 |
| Taharot | 759 | 533 | 227 | 5.367 | 15 |
| **Gesamt** | **2.728** | **2.050** | **679** | **25.945** | **77** |

Die 89 zuvor offenen Positionen wurden mit der TEI-Transkription und für Wien mit den über [Sefaria](https://www.sefaria.org/api/manuscripts/Tosefta_Pesachim_(Lieberman).3.7) zugänglichen Blattbildern verglichen. Vier Stellen aus P120724 beruhen auf der Transkription. Bei den Leerstellen belegt das Bild den angrenzenden Text. Elf Wortteile erhalten die Analyse der Gesamtform. Bei קורצוד stützen לתוכו und טמא eine maskuline Singularform. Die Vorschläge in Jastrow (קורצד) und Levy (קרצוד) weichen voneinander ab. Ohne Code bleiben 64 als gestrichen markierte Fragmente, vier Einträge VAC, zwei Zahlenreste und sieben unsichere Lesungen.

Die systematische Kontrolle der 220.833 Regelvorschläge verglich unter anderem Verbformen, Suffixe, Wortverbindungen und die vokalisierten Einträge aus Maʾagarim. 7.545 dieser Vorschläge wurden bearbeitet, darunter viele Namensglossen. Die Prüfung nach Mustern kann Fehler im Einzelfall übersehen.

### Frühere Durchgänge bis a2a5a448

In Seraʿim haben KI-Agenten alle 2.122 Stellen der ersten Prüfliste einzeln im Kontext beurteilt. Die neue Prüfliste enthält 465 Positionen, einschließlich der zweiten Teile zweier möglicher Wortverbindungen in Terumot 9,10. Die neun gestrichenen Fragmente bleiben offen.

Für Moʿed wurden die Formen mit den Einträgen aus Maʾagarim, ihren Parallelen, den Grammatikmustern und bei markierten Zitaten mit der Open Scriptures Hebrew Bible verglichen. Die Einzelprüfung umfasst 2.774 Positionen mit zunächst fehlendem Code oder fehlender Glosse sowie 1.296 weitere Zweifelsfälle. Hinzu kommen gruppenweise Prüfungen. Die Prüfliste enthält 4.976 Positionen. Davon betreffen 4.521 den Textbefund und 425 unsichere Analysen. Bei 29 gestrichenen Positionen und der abweichenden Lesung צום im Zitat von Sprüche 28,17 in Joma 4,11 bleibt der Code offen.

In Naschim haben sechs KI-Agenten 2.783 Positionen mit zunächst fehlendem Code oder fehlender Glosse und 1.971 weitere Zweifelsfälle einzeln im Kontext geprüft. Die übrigen Vorschläge beruhen überwiegend auf Formvergleichen und gruppenweisen Prüfungen. Die Prüfliste enthält 5.488 Positionen mit zu prüfendem Textbefund, 277 unsichere Analysen und 15 Positionen ohne Code. Die Ergänzungen aus P120724 entfallen auf Nazir (572) und Sotah (1.069). Für 14 gestrichene Fragmente und das einzelne ד in Nazir 3,18 (Wort 137) bleibt die Grammatik offen.

In Nesikin, Kodaschim und Taharot fehlte im ersten Durchlauf bei 11.065 Positionen eine Glosse oder ein Code. Für diese Stellen und 5.100 weitere Zweifelsfälle gibt es in den Arbeitsmappen eine Kontextprüfung. KI-Agenten haben Einzelbelege und Gruppen wiederkehrender Formen bearbeitet. Bei Fachbegriffen wurden die vokalisierten Einträge der Akademie und der jeweilige Gebrauch verglichen, etwa חֵלֶב (Fett) und חָלָב (Milch).

| Seder | Kontextprüfung | Text prüfen | Grammatik unsicher | Ohne Code |
| --- | ---: | ---: | ---: | ---: |
| Nesikin | 5.507 | 6.087 | 551 | 13 |
| Kodaschim | 3.853 | 4.008 | 427 | 6 |
| Taharot | 6.805 | 5.289 | 759 | 16 |

Die Spalte „Kontextprüfung“ zählt die gezielt bearbeiteten Stellen. Die letzten drei Spalten geben den damaligen Prüfstand aller Positionen an. Die 35 offenen Positionen umfassen 23 gestrichene Stellen, vier mit `VAC` markierte Leerräume, zwei Zahlenreste und sechs nicht sicher auflösbare Lesungen. P120724 ergänzt den Wiener Text in Bava Batra, Sanhedrin, Kelim Batra, Mikvaot und Zavim.

Die Arbeitsmappen trennen die sprachliche Beurteilung vom Textbefund. Auch grammatisch plausible Deutungen können eine Textprüfung erfordern. Es gab keinen vollständigen Abgleich mit Handschriftenbildern. Ein Code kann einzelne Merkmale offenlassen. Bei geteilter Schreibung kann derselbe gemeinsame Vorschlag an beiden Positionen erscheinen. Quellen und Grammatikverweise stehen in `app/SOURCES.de.md`.

### Import

Vom Projektstamm aus mit Python ab 3.10 und der jeweiligen separat bereitgestellten Arbeitsmappe ausführen.

```bash
python -m pip install openpyxl
python app/tools/tosefta/import_morph.py /Pfad/Tosefta-Seraim-XML.xlsx
python app/tools/tosefta/import_morph.py /Pfad/Tosefta-Moed-XML.xlsx
python app/tools/tosefta/import_morph.py /Pfad/Tosefta-Naschim-XML.xlsx
python app/tools/tosefta/import_morph.py /Pfad/Tosefta-Nesikin-XML.xlsx
python app/tools/tosefta/import_morph.py /Pfad/Tosefta-Kodaschim-XML.xlsx
python app/tools/tosefta/import_morph.py /Pfad/Tosefta-Taharot-XML.xlsx
cd app
node --test tests/tosefta-morph.test.js tests/tosefta-maagarim.test.js
```

Der Import liest die Traktatblätter genau eines vollständigen Seder. Die Dateien der übrigen Sedarim bleiben erhalten. Er vergleicht Text-Hash, Stellen, Wortnummern, Wortlaut und Textzeugen mit den ausgelieferten Daten und prüft die Segmentzahl von Grundform und Code. Mit `--out` lässt sich ein anderes Zielverzeichnis angeben. Die Tabellen zur Prüfung und zum Änderungsvergleich werden nicht in die App übernommen.

In `app/tosefta-morph/` verweist jeder Eintrag in `units[Kapitel:Halacha]` über einen nullbasierten Index auf `forms`. Die Feldreihenfolge steht in `FIELDS` im Importskript. Jede Analyse enthält Grundform, Morphologiecode, Glosse, Satzfunktion, Prüfstand, Analysegrundlage, Anmerkung, zwei Grammatikverweise und Textzeichen. Schrägstriche trennen Segmente. Pronominalsuffixe mit S-Code erhalten keine eigene Grundform.
