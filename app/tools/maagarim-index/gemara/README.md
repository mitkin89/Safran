# Wortbestimmung der Gemara

Die Daten ergänzen Safrans Wortkarten der 37 Bavli-Traktate. Die separate Mischna-Ausgabe und die älteren Zuordnungen bleiben unverändert. Die neuen Datensätze betreffen ausschließlich die nach der Abschnitts- und Zitatprüfung verbliebenen Wortstellen.

## Reproduktion

Vom Repository aus mit Python 3.11 oder neuer und Node.js ausführen. Für die Excel-Ausgabe wird xlsxwriter benötigt. Der Quellordner enthält die 37 hebräischen Sefaria-Dateien der Ausgabe merged, jeweils unter dem Traktatnamen mit Endung .json. Die SHA-256-Prüfsumme der Textfassung muss mit dem jeweiligen Maʾagarim-Index übereinstimmen. Zusätzlich werden alle 39 in Safran enthaltenen Westminster-Dateien benötigt. Für die Datenbank einen neuen Dateinamen wählen.

```sh
python app/tools/maagarim-index/build_gemara.py CACHE_DIR Gemara.sqlite
python app/tools/maagarim-index/export_gemara.py Gemara.sqlite OUTPUT_DIR
python -m unittest discover -s app/tools/maagarim-index
node --test app/tests/gemara.test.js app/tests/bavli-context.test.js
```

Der erste Aufruf erzeugt die Wortkarten unter `app/gemara/` und die Datenbank. Die Datenbank enthält auch Quellbelege und offene Stellen. Die Oberfläche lädt pro Traktat nur die Ergänzungen. Der zweite Aufruf erzeugt die Excel-Arbeitsmappe und die CSV-Dateien im ZIP-Archiv. Das Ausgabeverzeichnis muss existieren.

## Gesamtausgabe Berakhot

Für einen Einzelaufbau werden dieselben Vergleichsquellen gelesen. Geschrieben werden ausschließlich die Datenbank für Berakhot und die Wortkarten unter `app/gemara/berakhot.js`.

```sh
python app/tools/maagarim-index/build_gemara.py --berakhot CACHE_DIR Berakhot.sqlite
python app/tools/maagarim-index/export_berakhot.py Berakhot.sqlite OUTPUT_DIR
```

Der Einzel-Export erstellt eine Arbeitsmappe, ein ZIP mit UTF-8-CSV-Dateien und die gesonderte Excel-Prüfliste. Das erste Blatt der Prüfliste zeigt die 1.743 Einzelentscheidungen mit Begründung und früheren Lesarten. Das zweite Blatt zeigt die 849 weiterhin offenen Stellen und enthält Platz für eigene Anmerkungen. Der Ausschnitt zeigt bis zu fünf Positionen auf jeder Seite des markierten Wortes im selben Segment. „Wörter“ enthält jede der 66.587 freigegebenen Positionen genau einmal. „Weitere Lesarten“ lässt sich über Blatt, Segment und Wortnummer zuordnen. Dort können Glossen oder einzelne Merkmale fehlen. Die Grundformen und Glossen sind Arbeitshypothesen. Die Satzfunktion wird nur bei entsprechendem Beleg angegeben.

* `contexts.tsv` erfasst außerhalb von 11a–17b zwei unabhängige KI-Einschätzungen der Sprache der Satzteile. Die 60.064 Positionen sind mit A für Aramäisch, H für Hebräisch und B für hebräisches Bibelzitat markiert. Striche bezeichnen ausgelassene Positionen. Bei 842 Stellen unterscheiden sich die Einschätzungen, einschließlich der Zitatgrenzen. Stimmen die Sprachen überein, können passende Kandidaten zuerst angezeigt werden. Die Grammatik wurde anschließend getrennt geprüft.
* `lexicon.tsv` ordnet einer exakt punktierten Vergleichsform eine mögliche Grundform, Morphologie und Glosse zu. `open`, `morph` und `verb` enthalten Formanalysen am angegebenen Beleg, `gloss` ergänzt Glossen zu vorhandenen Vorschlägen. `known` verweist auf eine vorhandene Lesart, `form` ist ein Formvorschlag ohne gesonderten Stellenbeleg. Außerhalb des angegebenen Belegs gelten die Einträge nur als Vergleich. Lokale Hinweise und Satzfunktionen werden dabei nicht übertragen.
* `gemara_berakhot.py` unterscheidet etwa den Namen des Gebets nach קריאת und den Imperativ in שמע מינה. Bereits abgeglichene Lesungen auf 11a–17b haben Vorrang. Beim Import werden alle Vergleichsstellen, die genaue Vokalisation, die vollständige Positionsabdeckung und die Zitatlücken geprüft.
* Die Tabelle `berakhot` speichert Ausgangsstatus, die beiden Sprachurteile, die Methode für den ursprünglichen Erstvorschlag, gegebenenfalls die Vergleichsstelle und die sprachbedingte Umsortierung. Die Tabelle `methode` erläutert die Kürzel. Beide Tabellen können mit der Sicht `wortkarten` über Blatt, Segment und Wortnummer sowie die Einschränkung auf Berakhot abgefragt werden.

```sql
SELECT w.blatt, w.segment, w.wort_nr, w.wort, w.lemma, w.morph, w.bedeutung,
       b.kontext_a, b.kontext_b, m.beschreibung, b.vergleichsstelle
FROM wortkarten w JOIN berakhot b USING (blatt, segment, wort_nr)
JOIN methode m ON m.id=b.methode
WHERE w.titel='Berakhot' AND w.alternative=1 AND b.kontext_a<>b.kontext_b;
```

## Grammatische Gegenprüfung

Für 11a–17b liegen 6.523 ältere Paare in `audit.tsv` vor. Die übrigen 60.064 Positionen wurden durch sechs KI-Agenten in Paaren geprüft. Beide Bearbeiter einer Stelle erhielten dieselbe Auswahl an Formvorschlägen in unabhängig gemischter Reihenfolge und konnten eigene Korrekturen eintragen. 50.657 Stellen hatten nur einen Vorschlag. Die Übereinstimmung misst die Auswahl und Korrektur dieser Vorschläge. Gemeinsame Ausgangsfehler sind möglich. Die Kontrolle ist keine menschliche Edition.

| Prüfgruppe | Sprachurteile | Formvorschläge | Stellen |
|---|---|---|---:|
| 1 | verschieden | mehrere | 203 |
| 2 | verschieden | einer | 639 |
| 3 | gleich | mehrere | 9.204 |
| 4 | gleich | einer | 50.018 |

* `ballots.tsv` enthält pro Position die punktierte Wortform und die ersten 16 Hexadezimalstellen des SHA-256 über die geordnete Kandidatenliste. Der Aufbau bricht ab, wenn sich die Wortform oder eine der geprüften Angaben ändert. In A und B steht die Nummer im ursprünglichen Vorschlagssatz ab 1, gefolgt von der Funktion aus `roles.tsv` und gegebenenfalls einem Fragezeichen. Die ursprüngliche Reihenfolge wird vor der Speicherung wiederhergestellt.
* `amendments.tsv` speichert Ergänzungen für A, B sowie die abschließende Bearbeitung E. Ein Strich lässt den Vorschlag unverändert, eine 0 entfernt das Subjektklitikon. In `ballots.tsv` verweisen `pick` und `alt` auf A, B oder die Nummer des Ausgangsvorschlags. E wird auf die gewählte Erstlesart angewandt. `role` und `reason` verweisen auf `roles.tsv` und `reasons.tsv`. Die Zusammenführung verwendet Kontextregeln und Einzelkorrekturen. Bei verbleibender Mehrdeutigkeit bleiben weitere Vorschläge sichtbar.
* `satzpruefung` trennt Form und Funktion. Bei 57.765 der 60.064 Stellen stimmen normalisierte Grundform, Morphologie und Subjektklitikon überein, bei 50.306 die Funktionsangaben. Gleichheit der Form schließt Unterschiede in der Bedeutung oder der Satzfunktion nicht aus. Die Kennzeichnung der Wortkarte beschreibt die abschließende Entscheidung. Vor der Nachprüfung hatten 1.548 Stellen mehrere Lesarten und zwei Stellen eine unsichere Formanalyse. Bei 196 Erstlesarten war die Satzfunktion als unsicher gekennzeichnet. Die Gruppen überschnitten sich an drei Stellen.
* `quellenabgleich` enthält für alle 66.587 Erstlesarten das Ergebnis der maschinellen Gegenüberstellung mit den örtlichen Maʾagarim-Angaben, den Paradigmen bei Siegal und den Formbelegen aus `frequent.tsv`. Für die Paradigmen müssen die jeweils geprüften Merkmale wie Stamm, Konjugation und Person passen. Daher können ältere Seitenverweise entfallen. Leere Felder bedeuten, dass der jeweilige Vergleich keinen zuordenbaren Beleg ergab.
* `parallels.tsv` verzeichnet 317 mögliche Textparallelen zu 839 Wortstellen anhand gemeinsamer Wortfolgen. Die PDF-Seiten zählen ab 1 je Datei. Bei Sokoloff bezeichnet Teil 1 die Datei 1–700 und Teil 2 die Datei 701–1586. Diese Suchhinweise sind von gedruckten Seitenangaben zu unterscheiden. Sie belegen für sich keine grammatische Entscheidung.

## Einzelentscheidungen nach der Gegenprüfung

Die 1.743 unterschiedlichen Positionen der ersten Prüfliste wurden einzeln von je einem KI-Agenten mit Wortumfeld beurteilt. Die Zusammenführung berücksichtigt zusätzlich formgleiche Wendungen, vorhandene Maʾagarim-Einträge sowie ausgewählte Nachweise im Wörterbuch und in der Grammatik. Nur ein Teil der Stellen hat direkte Quellenbelege. Der aktuelle Vorschlag und die früheren Bewertungen können voneinander abweichen.

* `adjudication.tsv` bindet die Entscheidungen an Ort, punktierte Form und eine Prüfsumme über Grundform, Morphologie, Glosse, Funktion und Subjektklitikon sämtlicher früherer Lesarten. `choice` zählt ab 1. `select` wählt genau eine Lesart, `keep` setzt sie vor die übrigen und `unsure` markiert die Formanalyse als unsicher. Ein Strich übernimmt den bisherigen Wert. Bei der Funktion bleibt dann die bisherige Satzfunktion der Stelle erhalten. Die Begründung steht auch auf der Wortkarte.
* `nachpruefung` bewahrt den bisherigen Status, die frühere Funktion, die geordneten Ausgangsanalysen und die neue Entscheidung. `gegenpruefung` enthält die ursprünglichen KI-Lesungen mit dem aktuellen Entscheidungsstatus. `satzpruefung` dokumentiert die frühere Zusammenführung. Das Excel-Blatt „Nachprüfung“ und die gleichnamige CSV-Datei enthalten die 1.743 Fälle mit Kontext.
* 894 Stellen haben nach dieser Prüfung eine bevorzugte Analyse ohne weitere Lesart, darunter 701 zuvor mehrdeutige Stellen. An 847 Stellen bleiben mehrere Analysen erhalten. Die beiden Beschwörungswörter תחים und תחתים in Berakhot 62a haben weiterhin eine unsichere Deutung. Der verkürzte Code AN ist dort ein provisorischer Ansatz. Alle 196 zuvor unsicheren Satzfunktionen haben nun einen Vorschlag. Diese Arbeitshypothesen können weitere Korrekturen erfordern.

Die Seitenangaben in den Begründungen beziehen sich auf die gedruckten Seiten. Beispielsweise belegt Sokoloff auf S. 617 die Ziegel in Berakhot 61b. Der zugehörige PDF-Suchhinweis verweist auf Blatt 618 des ersten Teils. Bei סֵיפָא in der Bedeutung „Schlussklausel“ ist die feminine Verwendung bei Sokoloff S. 795 unter Bedeutung 2 mit Siegal S. 57 zu vergleichen.

## Abgrenzung

`gemara_boundaries.py` beginnt jeden Traktat im Mischna-Modus. Es berücksichtigt die Abschnittsmarkierungen innerhalb von Segmenten, Kapitelabschlüsse und Überlappungen mit Sefarias Verknüpfungen in Pesachim und Sotah. Ein separater Vergleich mit dem Wortlaut der eingebetteten Mischna maskiert auch Zitate nach תנן und verwandten Formen. Kurze wörtliche Wiederaufnahmen am Diskussionsbeginn und gezielt geprüfte Zitate in ganz Berakhot (unter anderem die 170 Bereiche in `citations.tsv` mit erstem und letztem Wort als Kontrolle) werden zusätzlich maskiert. Indirekte oder sehr kurze Wiederholungen können unentdeckt bleiben. Die angezeigte Wortnummer zählt ab 1 und behält die ursprüngliche Position trotz ausgelassener Wörter bei.

## Prüfung und Belege

* Die Tabellen `strong.tsv`, `weak.tsv` und `suffix.tsv` enthalten normalisierte Formen nach E. Bar-Asher Siegal, Introduction to the Grammar of Jewish Babylonian Aramaic (2013), besonders S. 78–83, 90–93 und 302–323. Eine Zeile hält eine Variante oder eine mögliche Analyse fest. Modelle, aufgelöste Klammern und unsichere Formen sind im Hinweis vermerkt. Die Seitenangabe beim Formvergleich ist ein Hinweis auf dieselbe Konsonantenschreibung mit kompatibler Grundform. Die Formenübersicht enthält auch isolierte Suffixe und Vergleichsmaterial anderer Sprachstufen. Daraus wird keine Satzlesart erzwungen.
* `frequent.tsv` umfasst punktierte Einzelkandidaten mit Quellenangabe. Sokoloff verweist auf die gedruckten Seiten in A Dictionary of Jewish Babylonian Aramaic of the Talmudic and Geonic Periods (2002). Mit Safran bezeichnete Vorschläge sind eigene Analysen.
* Die Dateien zu Berakhot 11a–17b enthalten die zusammengeführte Entscheidung aus zwei getrennten KI-Lesungen mit anschließender Gegenprüfung. `audit.tsv` bewahrt für jede Stelle beide Vorschläge. Übereinstimmung bezieht sich auf Grundform und Morphologie. Auch bei Übereinstimmung kann die Schlussprüfung eine Alternative erhalten oder einen gemeinsamen Fehler korrigieren. Quellenangaben in den Notizen beziehen sich auf die betreffende Stelle oder Form. Der Pilot Berakhot 2a–10b wird separat geführt.
* Die sechs früher offenen Pilotstellen wurden in `pilot-supplement.tsv` einzeln nachgelesen. Fünf Vorkommen von ואיתימא behalten eine verbale und eine formelhafte Deutung. Diese Nachprüfung zählt getrennt von der Doppelprüfung.
* `hebrew.tsv` liefert mögliche Formen und deutsche Bedeutungen für lokal belegte hebräische Lemmata. Für eine Ergänzung müssen die Vokalisierung und das Maʾagarim-Lemma zusammenpassen. Genannte Verbalstämme und Konjugationen müssen übereinstimmen. Fehlt eine Tabellenform, kommen eindeutige Merkmalskombinationen aus den gelesenen Seiten oder einer gleich punktierten Form der OSHB in Betracht. In diesem Fall nennt die Karte die Vergleichsstelle.
* `additional.tsv` hält weitere Belege aus Berakhot fest. Die deutsche Bedeutung gilt für den angegebenen Abschnitt. An anderen Stellen ist sie nur als Vergleich vermerkt. Bei den übrigen Wortformvergleichen werden Satzfunktion und Bedeutung des Belegs nicht übertragen. `gemara_formulas.py` unterscheidet bei Redeeinleitungen und anderen Formeln mögliche Lesarten, wenn Wort und Kontext übereinstimmen.
* Die Ausgangsvorschläge berücksichtigen computergestützte Vergleiche. Dazu gehören die in Safran vorhandenen Maʾagarim-Stellen, bibeltextliche Vergleiche mit mindestens vier aufeinanderfolgenden Wörtern, eng begrenzte Kontextregeln, Wortfolgen und Formen des Piloten, Vorsilben sowie die vorhandenen Wörterbuchtreffer. Bei den Vergleichsformen werden nur freigegebene Gemara-Stellen als Beispiele ausgewertet. Gleichlautende Belege können im konkreten Satz eine andere Funktion haben. Die Wortkarten behalten die Maʾagarim-Verknüpfung. Bei mehreren Lesarten in Berakhot steht ein Arbeitsvorschlag an erster Stelle. Die Reihenfolge ist keine statistische Wahrscheinlichkeit.
* Hebräisch und jüdisch-babylonisches Aramäisch werden mit H und A unterschieden. Schrägstriche gliedern die Bestandteile. Das Merkmal Sp bezeichnet ein Pronominalsuffix, ein Subjektklitikon steht gesondert. Bei Maʾagarim sind Verbmerkmale teilweise auf Stamm und Konjugation beschränkt. Der Verbalansatz gibt die angesetzte Verbalgrundform an. Die deutschen Merkmalsbezeichnungen stammen aus Safrans bestehender Morphologie.
* Textgrundlagen sind die in Safran verwendete hebräisch-aramäische Sefaria-Ausgabe, die vorhandenen Akademiebelege und der Berakhot-Pilot. Bibelvergleiche beruhen auf [Open Scriptures Hebrew Bible](https://github.com/openscriptures/morphhb) und [HebrewLexicon](https://github.com/openscriptures/HebrewLexicon), jeweils [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die Wortformen wurden für den Vergleich vereinheitlicht und die Merkmalscodes auf Deutsch erläutert.

## Abfragen

Die Sicht `wortkarten` liefert eine Zeile pro Lesart. Für die Anzahl der Wörter dient die Tabelle `stelle`. Die Tabelle `gegenpruefung` enthält beide Lesungen aller 66.587 Stellen in Berakhot und die jeweilige Entscheidung. Im Excel-Blatt „Abdeckung“ können mehrere Angaben auf dieselbe Wortstelle zutreffen.

```sql
SELECT * FROM wortkarten
WHERE titel='Berakhot' AND blatt='11a' AND segment=5
ORDER BY wort_nr, alternative;

SELECT t.titel, count(*) AS offene_stellen
FROM stelle s JOIN traktat t ON t.id=s.traktat_id JOIN analyse a ON s.analyse_id=a.id
WHERE a.status IN ('open','pilot-unresolved')
GROUP BY t.titel ORDER BY offene_stellen DESC;
```
