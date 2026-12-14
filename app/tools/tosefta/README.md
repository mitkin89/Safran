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

## Grammatische Vorschläge zur Wiener Tosefta in Seraʿim

Die elf Traktate umfassen 43.109 Wortpositionen in der Abschrift von Digital Mishnah. Davon stammen 3.334 aus den mit P120724 ergänzten Lücken. Die Wortkarte nennt den Textzeugen und zeigt Maʾagarim-Belege getrennt von den Grammatikvorschlägen. Die Vorschläge ändern weder den Text noch die Konkordanz der Akademie.

Die Gegenprüfung verglich Formen und Kontexte gruppenweise. Auffällige Stellen wurden einzeln gelesen. Es gab keinen vollständigen Abgleich mit Handschriftenbildern. Die Prüfliste der Arbeitsmappe enthält 2.122 Stellen, darunter zehn Teilbestimmungen und neun gestrichene Fragmente ohne eigenen Code. Auch ein vollständiger Code bleibt ein Vorschlag. Für Lesarten wurde stellenweise die Ausgabe Lieberman über Sefaria verglichen. Quellen und Grammatikverweise stehen in `app/SOURCES.de.md`.

### Import

Vom Projektstamm aus mit Python ab 3.10 und der separat bereitgestellten Arbeitsmappe ausführen.

```bash
python -m pip install openpyxl
python app/tools/tosefta/import_morph.py /Pfad/Tosefta-Seraim-Gegenpruefung.xlsx
cd app
node --test tests/tosefta-morph.test.js tests/tosefta-maagarim.test.js
```

Der Import liest die elf Traktatblätter. Er vergleicht Text-Hash, Stellen, Wortnummern, Wortlaut und Textzeugen mit den ausgelieferten Daten und prüft die Segmentzahl von Grundform und Code. Mit `--out` lässt sich ein anderes Zielverzeichnis angeben. Die Tabellen zur Prüfung und zum Änderungsvergleich werden nicht in die App übernommen.

In `app/tosefta-morph/` verweist jeder Eintrag in `units[Kapitel:Halacha]` über einen nullbasierten Index auf `forms`. Die Feldreihenfolge steht in `FIELDS` im Importskript. Jede Analyse enthält Grundform, Morphologiecode, Glosse, Satzfunktion, Prüfstand, Analysegrundlage, Anmerkung, zwei Grammatikverweise und Textzeichen. Schrägstriche trennen Segmente. Pronominalsuffixe mit S-Code erhalten keine eigene Grundform.
