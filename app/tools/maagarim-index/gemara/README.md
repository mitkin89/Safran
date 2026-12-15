# Wortbestimmung der Gemara

Die Daten ergänzen Safrans Wortkarten der 37 Bavli-Traktate. Die separate Mischna-Ausgabe und die Wortgrenzen der Gemara bleiben unverändert. Die neuen Datensätze betreffen ausschließlich die nach der Abschnitts- und Zitatprüfung verbliebenen Wortstellen.

## Bavli-weite Nachprüfung

Alle 1.687.493 Wortstellen der Gemara in den 37 Bavli-Traktaten haben in der ersten Lesart eine Grundform, einen morphologischen Code, eine Glosse und eine Funktion. An 173.124 Positionen gibt es weitere Lesarten. Die Feldbelegung umfasst maschinelle Vorschläge. Eine sprachliche Einzelprüfung des gesamten Bavli steht aus.

### Grundformen und aramäische Formtabelle

Nach dem Verbvergleich blieben im Stand `275687f3` noch 50.958 Wortstellen zu prüfen. Die Tabelle zählt jede Stelle einmal. Wenn beide Quellen abweichen, hat der Vergleich mit Maʾagarim Vorrang.

| Gegenstand | Beibehalten | Grundform oder Grammatik geändert | Nur Glosse oder Funktion geändert | Offen | Gesamt |
| --- | ---: | ---: | ---: | ---: | ---: |
| Grundform bei Maʾagarim | 12.730 | 2.659 | 619 | 128 | 16.136 |
| Aramäische Formtabelle | 20.478 | 2.843 | 26 | 11.475 | 34.822 |
| Gesamt | 33.208 | 5.502 | 645 | 11.603 | 50.958 |

KI-Agenten verglichen die jeweilige Abweichung im Satz. Die Ausschnitte reichten bis zu fünf Wörter nach jeder Seite. Für wiederkehrende Wendungen wurden sie teils auf die unmittelbaren Nachbarwörter gekürzt. Gleiche Ausschnitte und gleich begründete Entscheidungen wurden gruppiert. Bei einzelnen schwierigen Stellen wurde zusätzlicher Kontext herangezogen. Die Prüfung umfasst weder jede Angabe der Wortkarte noch die gesamte Diskussion im Talmud. Eine menschliche Prüfung steht aus.

- Berachot 2b,8.3 hat bei מַתְחִילִין „man beginnt“ jetzt die rabbinische Grundform תחל. In Berachot 3a,6.11 bezeichnet מִשְׁמָרוֹת die Nachtwachen, in Taʿanit 27a,5.5 die Dienstabteilungen.
- In Berachot 32b,21.9 ist אָמַר Teil der aramäischen Formel אמר קרא „die Schrift sagt“. In Berachot 19a,5.1 lässt sich die Sprache des Redeverbs aus der anschließenden Rede allein nicht bestimmen. Auf אָמַר entfallen 9.862 der 11.603 offenen Stellen.
- Die Formtabelle kann trotz begründeter Lesung weiter abweichen. Beispielsweise führt sie טעמא mit der Endung א an. Die Wortkarte kann den Stamm טעם und den Status emphaticus im Grammatikcode getrennt angeben.

`source-review.tsv` verbindet die Wortadresse über eine ID mit der Begründung in `source-reasons.tsv`. Die Prüfsumme schließt neben den Eingaben des Verbvergleichs auch den vorhandenen Eintrag der Formtabelle ein. Unveränderte Lesungen behalten ihren Prüfstand. Bei offener Deutung bleibt die bisherige Lesung mit einem Hinweis sichtbar. Bei 784 Korrekturen entspricht die neue Analyse einer bisherigen Alternative. Sie wird mit ihrem Beleg übernommen und nur einmal angezeigt.

Die Wortkarte liest `sourceReviews` nach Textkennung, Segment, Wortindex und punktierter Form. Identische Karten werden pro Traktat nur einmal gespeichert. Die SQL-Tabelle `quellenpruefung` enthält beide Prüfrunden und die Ansicht `verbpruefung` nur die Verbvergleiche. Der Bericht aus `audit_gemara.py` führt weiterhin abweichende Stellen mit den Entscheidungen in „KI-Verbvergleich“ und „KI-Grundform- und Formvergleich“ auf.

Nach beiden Prüfrunden meldet der automatische Vergleich noch 51.998 der ursprünglich 56.995 Positionen. Jede davon hat eine Entscheidung. In der zweiten Runde entfiel der Hinweis bei 4.641 Stellen. Bei 1.506 Korrekturen bleibt eine Abweichung sichtbar. Zwei Korrekturen behalten ausdrücklich den früheren Unsicherheitsvermerk, Eruvin 28a,6.13 und Joma 16a,1.32. Sie zählen zu den Korrekturen. Über beide Prüfrunden hinweg haben 11.617 Stellen die Entscheidung „offen“.

### Vergleich mit den Verbansätzen von Maʾagarim

Im Ausgangsstand `ca36ada7` meldete der automatische Abgleich an 6.037 Stellen abweichende Verbmerkmale. Sechs KI-Agenten beurteilten diese Stellen anhand der Satzumgebung. Bei 5.437 davon stand einem Partizip in Maʾagarim ein Substantiv oder Adjektiv in Safran gegenüber. Die Prüfung betrifft die konkrete Abweichung. Sie ist keine menschliche Freigabe sämtlicher Angaben der Wortkarte.

| Entscheidung | Stellen |
| --- | ---: |
| Grundform oder Grammatikcode geändert, teils mit neuer Glosse oder Satzfunktion | 569 |
| Nur deutsche Bedeutung oder Satzfunktion geändert | 2.840 |
| Bisherige Lesung im Vergleich beibehalten | 2.614 |
| Deutung offen, bisherige Lesung mit Hinweis sichtbar | 14 |
| Gesamt | 6.037 |

- Berachot 10a,25.10 liest מְלֵאָה mit dem direkten Objekt את כל הגוף als „sie erfüllt“. In 2b,8.22 bezeichnet שֶׁהַכֹּהֲנִים die Priester als Personengruppe. Der substantivische Ansatz bleibt dort trotz des Partizips bei Maʾagarim stehen.
- Joma 45a,1.5 zeigt für שֶׁנִּטְוֶה nach erneuter Prüfung das Nifalpartizip mit Segol in der Endsilbe. Die ältere Anmerkung zur Mehrdeutigkeit bleibt erhalten.
- Offen bleiben Joma 47a,9.18, Sukka 35b,15.9, Jevamot 63b,13.26, Ketubot 84a,17.8, Kidduschin 7a,3.4 und 6.5 sowie 48a,12.10, Sanhedrin 82b,8.7 und 11.22, Menachot 44a,7.7, Temura 4a,6.16 und 9b,13.13 sowie Niddah 35b,5.24 und 5.32. Bei vier Belegen von מוּזֶרֶת unterscheiden sich die Wurzelansätze von Jastrow und Levy.

Der automatische Abgleich nach der Verbprüfung meldete 56.639 Stellen. Bei 356 der 6.037 geprüften Positionen entfällt der Hinweis. Bei 5.600 bleibt eine andere Verbanalyse und bei 81 eine andere Grundform sichtbar. So steht bei סופר als Berufsbezeichnung der Ansatz ספר in Maʾagarim gegenüber. Weitere 50.958 Positionen lagen außerhalb dieser Prüfrunde. Sie umfassen 16.136 andere Grundformen bei Maʾagarim und 34.822 weitere Stellen mit abweichender Formtabelle. Die Spalte „KI-Verbvergleich“ im Prüfbericht unterscheidet behandelte Positionen von den übrigen Hinweisen.

`verb-review.tsv` bindet jede Entscheidung an Traktat, Blatt, Segment, Wortnummer und punktierte Kartenform. Die SHA-256-Prüfsumme umfasst Textkennung, Adresse, ursprüngliche Karte mit Alternativen und Maʾagarim-Datensatz. Erst nach der bisherigen Analyse erzeugt `gemara_verb_review.py` die positionsgebundenen Einträge in `verbReviews` und der SQL-Ansicht `verbpruefung`. Die Ansicht `wortkarten` und die Exporte verwenden diese Lesungen. Die ursprünglichen Einträge bleiben in `readings`, `stelle` und den bisherigen Vergleichstabellen erhalten. Bei unveränderter Lesung bleibt der bisherige Prüfstand sichtbar. Ein neuer Hinweis erläutert den Vergleich.

`training-berakhot.tsv` hält für sieben nachträglich korrigierte Belege die Eingaben des früheren Kontextmodells aus `fea8d105` fest. Ausschließlich das Training der anderen Traktate verwendet diese Werte. So bleiben die damaligen Kontextvorschläge reproduzierbar, während die Berachot-Karten ihre Korrekturen behalten.

### Einzellesungen von `793a438c` bis `ca36ada7`

In 36 Traktaten wurden 18.970 neue KI-Einzellesungen im Satz erfasst. Davon schließen 16.370 eine Lücke, 2.600 betreffen bereits ausgefüllte Stellen. An 732 dieser 18.970 Stellen bleibt ein Quellenhinweis bestehen. 129 ältere Einzellesungen wurden überarbeitet, darunter 115 Erläuterungen zum Wortbezug bei Geldwerten. Bei weiteren 518 Wörtern änderte sich nur die automatisch bestimmte Satzfunktion. Die Zahlen beziehen sich auf Positionen. Eine KI-Einzellesung ist keine menschliche Freigabe.

| Traktat | Ohne Analyse ergänzt | Form ergänzt | Glosse oder Funktion ergänzt | Weitere Einzellesungen | Zusammen |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bava Kamma | 600 | 35 | 1.008 | 212 | 1.855 |
| Bava Metzia | 831 | 33 | 1.207 | 257 | 2.328 |
| Bava Batra | 871 | 34 | 1.349 | 273 | 2.527 |
| Sanhedrin | 850 | 54 | 1.409 | 327 | 2.640 |
| Avoda Sara | 566 | 26 | 872 | 119 | 1.583 |
| Sewachim | 442 | 18 | 660 | 118 | 1.238 |
| Menachot | 375 | 24 | 830 | 116 | 1.345 |
| Chullin | 701 | 43 | 1.710 | 233 | 2.687 |
| Bechorot | 261 | 22 | 563 | 114 | 960 |
| Niddah | 359 | 23 | 594 | 84 | 1.060 |
| Weitere 26 Traktate | 0 | 0 | 0 | 747 | 747 |
| Gesamt | 5.856 | 312 | 10.202 | 2.600 | 18.970 |

Beim Quellenvergleich wurden 1.545 Stellen aus dem Ausgangsbericht einzeln betrachtet. Die Auswahl umfasst die Prüfschwerpunkte Verbform, Wortart und Verbansatz, unterschiedliche Morphemgliederung, mehrere Akademieansätze sowie Flexion oder Subjektklitikon. 1.332 davon wurden im ersten Schritt in die Passagenlisten übernommen. Die übrigen 213 stehen als eigenständige Beurteilungen in `source-second-readings.tsv`. Die Datei enthält die punktierte Kartenform und die genaue Adresse. Sie überschreibt keine Kartenlesung.

Bei 84 dieser 213 Stellen wich die Zweitlesung zunächst in Grundform oder Formcode von der Karte ab. Nach erneuter Prüfung wurden 66 Lesungen in die Karten übernommen. 59 neue Einzellesungen entfallen auf Schabbat (19), Eruvin (33) und Joma (7). In Berachot wurden sieben bestehende Lesungen durch redaktionelle Entscheidungen ergänzt. Die ursprünglichen Stimmen A und B sind erhalten. Diese 66 Positionen sind in den Zahlen oben enthalten.

An 18 Stellen weichen Grundform oder Code weiter ab. Die Gründe sind unterschiedlich.

- In Berachot 5a,9.12 und 9.21, 6b,22.11, 7a,4.53 und 22a,21.10 bleibt die speziellere Pilpel-Kennzeichnung gegenüber der weiteren Einordnung als Piel erhalten. In 11a,15.26 behält die Karte die passive Kennzeichnung des Hofalpartizips. 56b,14.9 unterscheidet sich nur in der Punktierung des Lemmas.
- In Berachot 9b,29.16, 25a,11.21 und 50b,10.18 unterscheiden sich die Zerlegungen von הללויה, ליכא und לקמיה. Bei נמצא in 30a,9.84 sind Perfekt und Partizip formgleich.
- In Schabbat 21b,10.28 betrifft die Abweichung die Genusangabe beim Plural des Perfekts. In 99a,7.12, 112a,11.38, 116a,5.63 und 143a,7.6 wird das Pronomen im Lemma zusätzlich zum Suffixcode angesetzt. Die Zweitlesung gibt allein die Präposition als Lemma an.
- Eruvin 3a,8.20 lässt eine adjektivische oder adverbiale Bestimmung von יתר zu. Joma 45a,1.5 bleibt als unsicher gekennzeichnet. Die Punktierung שֶׁנִּטְוֶה stützt die schon in der Karte erwähnte partizipiale Lesung.

Beispiele aus der Nachprüfung

- In Schabbat 31a,8.16 bezeichnet וקרא das Lesen. In Eruvin 42b,1.3, 3.6 und 6.9 sowie 60b,9.13 beschreibt היה מודד ובא einen Menschen, der beim Messen weitergeht. In Joma 86b,12.16 und 12.25 bezeichnet שנה die Wiederholung der Verfehlung.
- Berachot 35a,21.14 unterscheidet das Perfekt נֶהֱנָה nach כאילו vom Partizip am Satzanfang. In 30a,2.28, 5.3 und 14.6 ist מעומד eine Angabe der Gebetshaltung.
- Bava Batra 2b,15.9 und 15.24 bezieht das feminine Pluralsuffix in מכנגדן auf die Fenster. In Sanhedrin 79b,12–13 wechseln die Bezüge von דינו und דינן zwischen einem und mehreren Betroffenen. In 80a,4 verweist דינה auf die Kuh.
- In Chullin 38a,1.15 sind אוני die Ohren, in 48a,7.5 bezeichnet דאוני die Lungenlappen. Bei כבד „Leber“ ist die Kongruenz in 46a,11.8 feminin und in 48a,1.5 maskulin.
- Ketubot 2a,9.23 bis 2b,1.22 kennt vier Belege für נסתחפה שדהו. Das ת nach ס spricht für Nitpael.
- In Niddah 66a,12.14 und 12.16 folgt identisch punktiertes בעתה einmal auf die Aufforderung זיל und einmal auf die Erzählform אזל. Die Wortkarten unterscheiden „erschrecke sie“ und „er erschreckte sie“.
- Sewachim 35a,16.16–17 stellt den Kropf als Subjekt dem Ausdruck mit Präposition gegenüber. Menachot 28a,14.23–25 führt die Kelche, Knäufe und Blüten der Menora jeweils mit Possessivsuffix an.
- In Bava Kamma 84a,2.22–27 wechseln Adjektive mit Verben. In Bava Metzia 40b,3.12 und 99b,11.5 bezeichnet ודמי den Wert der Kostproben. In 59a,1.46 steht דמי für „mein Blut“.
- Avoda Sara 18b,5–7 erläutert כרקום als Belagerungslager. In 71a,1.5 ist das Belagerungsheer Subjekt. Levy belegt die Ortsbedeutung zu 18b.

Für Bechorot sind folgende Deutungen zu beachten.

- In 21b,4.7–10 bezeichnen רעותא דצלתא die Hirten von Zalta. Jastrow belegt an dieser Stelle אצר חיותא als Kontraktion der Gebärmutter.
- In 40a,8.11 deutet Jastrow פירן als Gestüt, Levy als Ortsnamen. Die Karte nennt beide Möglichkeiten. In 44a,13.15–16 unterscheiden sich die Lesarten זיפין und זיפיו durch den Besitzbezug.
- In 44a,21–22 bezeichnet זכרות den Kern von Hörnern und Hufen. Im anschließenden Vergleich geht es um Ausreißen und bündiges Abschneiden.

### Einzellesungen seit `2549eceb`

In 35 Traktaten wurden 2.491 Wortstellen im Satz durch KI einzeln beurteilt. Davon waren 1.687 unvollständig. Bei 804 weiteren wurde die vorhandene Analyse überarbeitet. Bei 93 benachbarten Wörtern änderte sich die automatisch bestimmte Satzfunktion. Diese zählen nicht als Einzellesungen. 31 der neuen Einzellesungen haben weiterhin einen Vergleichshinweis. Alle Zahlen beziehen sich auf Wortpositionen der Gemara. Sie belegen weder eine Prüfung jedes Wortes der 35 Traktate noch eine menschliche Freigabe.

| Traktat | Ohne Analyse ergänzt | Form ergänzt | Glosse oder Funktion ergänzt | Weitere Einzellesungen | Zusammen |
| --- | ---: | ---: | ---: | ---: | ---: |
| Keritot | 149 | 10 | 204 | 70 | 433 |
| Temura | 134 | 15 | 238 | 49 | 436 |
| Arachin | 171 | 13 | 262 | 61 | 507 |
| Schewuot | 215 | 5 | 267 | 40 | 527 |
| Chullin | 2 | 1 | 1 | 30 | 34 |
| Weitere 30 Traktate | 0 | 0 | 0 | 554 | 554 |
| Gesamt | 671 | 44 | 972 | 804 | 2.491 |

Die Passagenlisten binden jede Entscheidung an den Traktat, das Blatt, das Segment, die Wortnummer und die genaue Textform. In Keritot, Temura, Arachin und Schewuot hat jede zuvor offene Stelle eine Einzellesung erhalten. Die Notizen halten Lesarten, Unsicherheiten und abweichende Quellenansätze fest.

- Keritot 3a,9.5 liest למיתנא nach בעי als Infinitiv „zu lehren“. In Temura 18a,9.14 und 9.17 stehen die Varianten „von ihren Weideplätzen“ und „von ihren Dreschschlitten“ nebeneinander.
- Arachin 19b,2.22 dokumentiert bei האציל die Deutungen Ellenbogen und Achsel. Schewuot 35b,20.17–18 bewahrt beide Wortpositionen des Namens Nebukadnezar.
- Chullin 27b,10 unterscheidet die Suffixe in הכשרה, הכשירן und הכשרו. Bei גלילאה ersetzt die kontextgebundene Lesung nach Levy den früheren Formvorschlag aus `gap-proposals.tsv`. Die Notiz bewahrt den früheren Ansatz. Bei בִּוְלֹא bleibt die genaue Gliederung offen.
- 177 zuvor als Jahresangabe gelesene Vorkommen von בשני enthalten die Zahl zwei. In Chagiga 9a,13.39 legt der Gegensatz zum ersten Tag trotz der Punktierung den zweiten Tag nahe. In Pessachim 56a,10.42 sind tatsächlich Jahre der Dürre gemeint.
- Menachot 44a,2.15 und 2.19 unterscheidet das Blut der Schnecke von ihrem Preis. In Niddah 9a,7.7 und 7.14 bezeichnet דמיה Blutungen. Für עד belegt Jastrow neben „Zeuge“ auch ein Prüftuch. Niddah 8a,7.6, 12b,3.8 und 58b,21.2 unterscheiden Zeugenaussage, Prüftücher und die zitierte Präposition „bis“.

### Nachprüfung der Lücken in Makkot, Horajot, Meila und Tamid

Gegenüber `88f87325` haben 561 zuvor offene Stellen eine KI-Einzellesung im Satz erhalten. Davon hatten 232 keine Analyse, 14 eine unvollständige Form und 315 keine Glosse oder Satzfunktion. Bei 84 weiteren Wortstellen wurden die Nachbarschaft, Satzbezüge und Lesarten im selben Durchgang geprüft und in den Passagenlisten festgehalten. Die Gesamtzahl von 645 neuen Einzellesungen bezieht sich nur auf diese Wortstellen. In den vier Traktaten zeigen weiterhin 1.131 der 35.649 Wortstellen Abweichungen beim Quellenvergleich. Darunter sind 12 der 645 neuen Lesungen. Ein Beispiel ist נמשח in Horajot 11b,8.18. Die Verbindung mit היה spricht für ein Partizip, Maʾagarim setzt Perfekt an.

| Traktat | Zuvor ohne Analyse | Form ergänzt | Glosse oder Funktion ergänzt | Weitere Einzellesungen | Zusammen |
| --- | ---: | ---: | ---: | ---: | ---: |
| Makkot | 90 | 5 | 113 | 22 | 230 |
| Horajot | 68 | 2 | 81 | 42 | 193 |
| Meila | 43 | 5 | 66 | 9 | 123 |
| Tamid | 31 | 2 | 55 | 11 | 99 |
| Gesamt | 232 | 14 | 315 | 84 | 645 |

Die Lesungen beziehen sich auf die punktierte Sefaria-Fassung, gebunden an Blatt, Segment, Wortnummer und Wortform. Die Karten behalten ihre Textpositionen. Für schwierige Fälle wurden unter anderem Jastrow und Levy herangezogen. Der maschinelle Vergleich mit den örtlich vorhandenen Maʾagarim-Daten und den Formtabellen zu Siegal und Sokoloff liefert nur bei einem Teil der Wörter einen Beleg. Eine abweichende Textform bei Maʾagarim ist kein sicherer Nachweis für die vorliegende Form.

- In Makkot 3b,10.6 richtet sich תשמטני mit בשביעית an den Vertragspartner. Bei 3b,10.14 ist שביעית selbst Subjekt.
- In Horajot 13a,7.17–18 trennt die Wortzählung das eingeklammerte Präfix in (לַ)יוֹם ab. In 10a,19.50–51 sind „Schiffe“ und „Seeleute“ alternative Lesarten für dasselbe Satzglied.
- In Meila 18a,6.11 bleibt die Deutung von לנוולה als „für den Webstuhl“ oder „für den Weber“ unsicher.
- Bei Tamid 29b,4.21 folgt die Karte der Lesung דקטרי für knotiges Holz und führt die bei Jastrow unter קטם genannte Variante דקטמי ausdrücklich an.

### Stand der ursprünglich fehlenden Angaben

Gegenüber `474ee33c` wurden 21.259 Lücken geschlossen. Im ersten Durchgang waren es 2.641, davon 54 KI-Einzellesungen und 2.587 vorläufige Vorschläge. Die nächsten Durchgänge schlossen 561, 1.687 und 16.370 Lücken. Die Positionslisten für offene und teilweise ausgefüllte Lesungen enthalten jetzt nur noch die Kopfzeilen. Beim Neuaufbau werden wieder auftretende Lücken weiterhin geprüft.

### Wie die Nachprüfung in die Karten eingeht

- Die Passagenlisten enthielten bei `88f87325` gegenüber `474ee33c` bereits 216 zusätzliche Einzellesungen. Dazu gehören die 80 Wörter der Baraita mit der Reihe starker Dinge in Bava Batra 10a, Segment 12 und die 19 Wörter zur Definition von גוף אטום in Niddah 23b, Segment 16. In Bava Batra bezieht sich das Suffix in סובלו auf den Wind, das Suffix in שוברו auf den Körper. Die Listen unterscheiden die Aussagen auch bei identischer Schreibung.
- In `gap-proposals.tsv` sind Vorschläge an Traktat, Wortadresse, punktierte Kartenform und vorheriges Analysepaar gebunden. Ein Strich steht für einen fehlenden Wert. Der Aufbau prüft die Angaben nach der Kontextanalyse und vor dem Quellenvergleich. Änderungen der Eingabe, doppelt vergebene oder ungenutzte Adressen führen zum Abbruch. Die Vorschläge werden als `-tentative` ausgegeben und fließen nicht in das Training ein. Die Vergleichstabellen der Datenbank bewahren die Eingangslesarten.
- Bei aramäischem ד vor hebräischem Nifal gilt die Sprachkennung für den Verbstamm, wie in Pessachim 35b,15.2. Das Präfix bleibt im Lemma sichtbar.
- `audit_gemara.py` prüft die erste Lesart zusammen mit den positionsgebundenen Akademieangaben und den lokalen Formtabellen. Im TSV stehen die Hinweise mit einem Kontextfenster von bis zu fünf Wörtern je Seite. Das Fenster endet an Segmentgrenzen und ausgelassenen Positionen. Die Zählung der Hinweise kann sich überschneiden. Die zusätzliche Spalte „Prüfschwerpunkt“ gruppiert die Unterschiede automatisch. Sie ändert keine Analyse und schließt keinen Befund. So erscheinen etwa טעם und טעמא bei gleichem Code für den Status emphaticus als unterschiedliche Ansätze der Grundform. Bei einer hebräischen Analyse und einer aramäischen Vergleichsform bleibt die Sprachwahl am Beleg zu prüfen.
- Vor dem KI-Verbvergleich hatten 56.995 ausgefüllte Stellen Vergleichshinweise. Davon haben 22.173 eine abweichende Grundform oder Verbanalyse in Maʾagarim. Bei 34.822 weiteren weicht nur der Abgleich mit der aramäischen Formtabelle ab. Gründe sind etwa hebräisch-aramäische Homographen, nominal gebrauchte Partizipien und unterschiedliche Grundformkonventionen. Ein Beispiel für eine bewusst abweichende Lesung ist das Wortspiel mit אמר in Eruvin 53b,6.16 und 6.18. Die lokalen Tabellen ersetzen keine Lektüre der Grammatiken am einzelnen Beleg.

Die folgenden Berichte zu einzelnen Traktaten dokumentieren ihre jeweiligen Bearbeitungsstände vor dieser Nachprüfung. Für aktuelle Zahlen gelten die Übersicht oben und die neu erzeugten Karten.

## Reproduktion

Vom Repository aus mit Python 3.11 oder neuer und Node.js ausführen. Für die Excel-Ausgabe wird xlsxwriter benötigt. Der Quellordner enthält die 37 hebräischen Sefaria-Dateien der Ausgabe merged, jeweils unter dem Traktatnamen mit Endung .json. Die SHA-256-Prüfsumme der Textfassung muss mit dem jeweiligen Maʾagarim-Index übereinstimmen. Zusätzlich werden alle 39 in Safran enthaltenen Westminster-Dateien benötigt. Für die Datenbank einen neuen Dateinamen wählen.

```sh
python app/tools/maagarim-index/build_gemara.py CACHE_DIR Gemara.sqlite
python app/tools/maagarim-index/audit_gemara.py Bavli-Hinweise.tsv
python app/tools/maagarim-index/export_gemara.py Gemara.sqlite OUTPUT_DIR
python -m unittest discover -s app/tools/maagarim-index
node --test app/tests/gemara.test.js app/tests/bavli-context.test.js
```

Der erste Aufruf erzeugt die Wortkarten unter `app/gemara/` und die Datenbank. Die Datenbank enthält auch Quellbelege und offene Stellen. Die Oberfläche lädt pro Traktat nur die Ergänzungen. Der zweite Aufruf schreibt die Vergleichshinweise. Der dritte Aufruf erzeugt die Excel-Arbeitsmappe und die CSV-Dateien im ZIP-Archiv. Das Ausgabeverzeichnis muss existieren.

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

## Blindprüfung der Gemara Berakhot

Die Grundgesamtheit für die Stichprobe ist der Stand `806227ec51d1e89819939e4912a2375fa305da34` mit 66.587 Wortstellen. Jede Position hat das gleiche Gewicht, auch wenn dieselbe Form mehrfach vorkommt. Für jede Referenz wird SHA-256 über die vollständige Commit-ID, einen senkrechten Strich und die Referenz in UTF-8 berechnet. Die 1.000 kleinsten Hashwerte bestimmen die Stichprobe ohne Zurücklegen. Sie umfasst 124 der 125 Blattseiten.

Sechs neue KI-Agenten bearbeiteten getrennte Teile der Stichprobe mit je einer unabhängigen Lesung pro Wort. Sie sahen die markierte Wortstelle mit Kontext, bei Bedarf das ganze Segment, und ein gemeinsames Kodierschema. Die bisherigen Vorschläge waren ausgeblendet. In einem zweiten Schritt wurden die Abweichungen anhand des Textes und punktuell der Fachliteratur bewertet. Grundformen werden ohne Vokalisation verglichen, die Funktion anhand des ersten Rollentextes. Bei der Wortart zählt die Hauptklasse des letzten Bestandteils ohne Pronominalsuffix, beim restlichen Formcode die ganze Zerlegung außer der Sprache. Ein Pluszeichen im Code leitet ein Subjektklitikon ein.

| Urteil | Zahl | Bedeutung |
|---|---:|---|
| M | 245 | Übereinstimmung nach den Vergleichsregeln |
| V | 659 | Abweichung ohne ausreichenden Beleg für eine Änderung, etwa Synonyme oder Rollendetail |
| U | 34 | Zunächst offene Abweichung, später einzeln abgeglichen |
| P | 27 | Präzisierung einer vertretbaren Angabe |
| E | 35 | Als klar bewerteter Fehler in mindestens einem Merkmal, einschließlich der deutschen Glosse |

Die geschätzte Quote festgestellter Fehler **vor** der Korrektur beträgt 3,5 % mit einem 95-%-Wilson-Intervall von 2,5 % bis 4,8 %. Dieses Intervall beschreibt die Stichprobenstreuung bei gegebenen Urteilen. Gemeinsame KI-Fehler, fehlende externe Referenzanalysen und Unsicherheiten des Abgleichs können die Schätzung beeinflussen. Die Stichprobe erlaubt keine Aussage zur verbleibenden Fehlerquote nach den Änderungen.

* `blind.tsv` dokumentiert die 1.000 Blindlesungen und Urteile. Die Rohcodes folgen dem den Lesern gegebenen Schema. Einzelne Schreibvarianten wie N und n für Nifʿal können beim wörtlichen Codevergleich als Abweichung zählen.
* `corrections.tsv` enthält die geänderten Erstlesarten und Begründungen. Neben den 62 Stichprobenpositionen wurden 339 weitere Stellen im Traktat über kontextabhängige Vergleiche korrigiert oder präzisiert. Dazu gehören die Unterscheidung von Mitternacht und Mittag bei חצות, das konditionale oder modale יכול und feste Wendungen wie כולי עלמא. Die zusätzlichen Stellen fließen nicht in die Schätzung ein.
* `gemara_blind.py` überprüft beim Aufbau die Ziehung, Wortform und Prüfsumme der Ausgangslesart. Es schreibt die Tabellen `blindprobe`, `vor_blindprobe` und `korrektur`. Für frühere Prüfdurchgänge gelten deren historische Begründungen. Die aktuellen Analysen liefert die Sicht `wortkarten`.
* Der Einzel-Export erstellt zusätzlich `Berakhot-Blindpruefung.xlsx` mit Auswertung, Stichprobe und weiteren Änderungen. Die Vergleichsblätter sind auch in der großen Arbeitsmappe und im CSV-Paket enthalten. Die 34 offenen Abweichungen dieses Audits sind anhand der Spalte „Urteil“ filterbar. Sie werden getrennt von den Alternativlesarten der früheren Prüfliste geführt.

### Abgleich der 34 zunächst offenen Stellen

In `decisions.tsv` stehen die späteren KI-Entscheidungen mit Begründung und gegebenenfalls einer zweiten Lesart. 28 Stellen haben eine Arbeitslesart, sechs behalten zwei. Die Kennung U dokumentiert weiterhin das ursprüngliche Blindurteil. Der Export enthält das eigene Blatt „Abgleich“, die Datenbank die Tabelle `abgleich` mit der Nummer aus `blindprobe`. Seiten in den Begründungen beziehen sich auf die gedruckte Ausgabe von Sokoloffs DJBA (2002) oder Siegal (2013). Die Fundstellen des automatischen Quellenvergleichs verwenden dagegen PDF-Blattnummern.

## Schabbat 2a–157b

Die Wortkarten erfassen 105.810 Wortstellen auf 312 Blattseiten. Von 116.350 Ausgangspositionen bleiben 10.540 ausgespart. Die allgemeine Abschnitts- und Zitatprüfung entfernt 6.774 Positionen. Weitere 77 Wörter aus Mischna-Zitaten sind in `shabbat.tsv` und 3.689 in `shabbat-quotes.tsv` markiert. Dazu gehören die Wiederaufnahme des Falls aus Schabbat 1,1 auf 5a, das Zitat über Öl auf Wein auf 5b und die ersten sechs Wörter von 157b, Segment 2. Die Wortnummer zählt ab 1 und behält die Position im ursprünglichen Segment bei. Kurze oder frei zitierte Mischna-Passagen können unerkannt bleiben.

Für 1.827 Stellen gibt es eine einzelne KI-Lesung im Satz. Eine vollständige unabhängige philologische Einzelprüfung steht aus.

- `shabbat.tsv` enthält 1.685 Lesungen auf 2a–5b mit dem Status `shabbat-context`.
- `shabbat-passages.tsv` ergänzt 142 Lesungen in den ersten drei Segmenten auf 6a sowie ab 157a, Segment 13, Wort 9 bis zum Schluss auf 157b. Sie tragen den Status `shabbat-terminal`.

Die übrigen 103.983 Stellen beruhen auf automatischen Vorschlägen und ergänzenden Formanalysen. `gemara_shabbat_context.py` vergleicht Wortformen und Nachbarschaften mit den ersten Lesarten in `app/gemara/berakhot.js` und den Einzelanalysen von Schabbat 2a–5b. Hinzu kommen vorhandene Belege, Flexionsmuster, Formregeln in `shabbat-forms.tsv`, Glossen in `shabbat-glosses.tsv` und ergänzende Ansätze für seltene Formen in `shabbat-extra.tsv`. Ein Formvergleich allein sichert weder die Bedeutung noch die Satzfunktion. Die erzeugten Vorschläge fließen nicht in die Vergleichsdaten zurück.

Bei der Nachprüfung wurden 1.020 weitere Wortstellen als Mischna-Zitate abgegrenzt, darunter zwei Zitate auf 121a, und in `shabbat-quotes.tsv` aufgenommen. Von den ursprünglich 6.517 Stellen ohne Glosse gehörten 65 zu diesen Zitaten. Alle 6.452 übrigen haben jetzt deutsche Arbeitsvorschläge. Bei Eigennamen, Buchstaben und Formeln kann das eine Funktionsangabe oder eine Umschrift sein. Seltene Pflanzen- und Tiernamen sind besonders unsicher.

`shabbat-followup.tsv` enthält 6.903 positionsgebundene Einträge. 5.780 ergänzen allein die Glosse. 1.123 geben auch eine Lesung mit Grundform, Grammatik und Satzfunktion vor. Bei 775 Stellen hat sich gegenüber dem vorherigen Stand die Grundform, der Morphologiecode oder das Subjektklitikon geändert. Die Vorschläge wurden nach Formen gruppiert und ausgewählte Homographen im Satz geprüft. So steht אַמְּתָא auf 32a für eine Magd und auf 98a für eine Elle. Für die Zitate auf 129b wurde Ez 16,4 in der OSHB-Ausgabe verglichen. Die Nachprüfung lässt den ursprünglichen Prüfstand sichtbar. Sie wird erst nach der ersten Analyse angewandt und beeinflusst die Vergleichsdaten der anderen Wörter nicht.

11.241 Stellen mit `shabbat-tentative` und 2.483 mit `shabbat-extra` bleiben besonders prüfbedürftig. Nach der folgenden Nachprüfung ist bei 34 Stellen die Satzfunktion ausdrücklich unsicher. Diese Gruppen können sich überschneiden.

### Kontextprüfung nach dem Vergleich

Sechs KI-Agenten bewerteten getrennte Abschnitte mit je eigenen Regeln. Ausgangspunkt war der Stand `608c7526`. Die Wortformen standen in Textreihenfolge. Die erste Analyse und der maschinelle Vergleich waren je Stelle zufällig angeordnet, die Herkunft blieb zunächst verdeckt. Bei fehlendem Vergleichslemma wurden beide Lemmata ausgeblendet. Gleiche Vorschläge wurden zusammengefasst. Ein einzelner Vorschlag ist keine unabhängige Bestätigung.

Von den damals 33.670 Stellen mit verschiedenen Codes erhielten 8.762 den ursprünglichen Code, 1.628 den Vergleichscode und 73 einen anderen Vorschlag. Bei 23.207 blieb die Auswahl offen. Die Bewertung diente der Auswahl für die anschließende Durchsicht im Satz und führte zu keiner automatischen Ersetzung.

`shabbat-revisions.tsv` dokumentiert die 2.446 übernommenen Änderungen mit Begründung. 1.886 betreffen ursprünglich besonders unsichere Stellen. Die Grundform änderte sich 793-mal, der Code 1.324-mal, die Glosse 2.181-mal und die Satzfunktion 1.337-mal. Die Gruppen überschneiden sich. Die Zahl der ausdrücklich unsicheren Funktionen sank von 253 auf 34. Die Prüfung umfasst Einzelfälle und wiederkehrende Konstruktionen. Die ursprüngliche Prüfkennzeichnung bleibt erhalten. Der Aufbau prüft Position, Wortlaut, bisheriges Lemma und bisherigen Code nach Anwendung von `shabbat-followup.tsv`. Die überarbeiteten Karten sind unter „Schabbat · erneuter Kontextvorschlag“ erkennbar.

Auf 92a bezeichnet אישתכח die Folgerung aus einer Berechnung (Sokoloff S. 1144, Siegal S. 305). Auf 95a und 101a steht קני für Schilfrohre (Sokoloff S. 1028). Auf 34a gehört ליקני hingegen zu קני im Sinn des Erwerbs der Geltung eines Eruv.

Aus der oben erzeugten Gesamtdatenbank lässt sich die Arbeitsmappe für Schabbat separat erstellen.

```sh
python app/tools/maagarim-index/export_shabbat.py Gemara.sqlite OUTPUT_DIR
```

In `Schabbat-2a-157b.xlsx` führt das Blatt „Blätter“ zur jeweils ersten Wortkarte der gewählten Seite. „Wortkarten“ enthält den markierten Satzkontext und lässt sich unter anderem nach Prüfstand, Grundform und fehlender Bedeutung filtern.

## Zweiter maschineller Durchlauf

```sh
python app/tools/maagarim-index/compare_gemara.py Gemara.sqlite Schabbat-Vergleich.zip
```

Mit Niddah ist der letzte zuvor unbearbeitete Traktat in die Wortkarten aufgenommen worden. Für den zweiten Durchlauf bliebe beim bisherigen Ausschluss aller bearbeiteten Traktate kein Trainingsmaterial übrig. Der Vergleich verwendet daher die einzelnen KI-Lesungen aus den `*-passages.tsv` der jeweils 35 anderen Traktate von Schabbat bis Niddah. Der Zieltraktat, Berakhot mit seinem eigenen Prüfverfahren und alle generierten Kartenvorschläge bleiben ausgeschlossen. Nur unmittelbar benachbarte Wortpositionen desselben Segments bilden Übergänge. Bei einem neuen Export können Vergleichswerte von früheren Exporten abweichen. Die nachfolgenden historischen Vergleichszahlen beziehen sich auf die damals verfügbare Datenbasis.

Für die Vorhersage auf Schabbat verwendet das Verfahren nur die vokalisierten Wörter und die Grenzen der erhaltenen Wortfolgen. Es bewertet zuerst identische Wortformen oder ersatzweise Vokal- und Randmuster. Der Viterbi-Algorithmus berücksichtigt die Abfolge von Sprache und Wortart. Die erste Zuordnung wird erst danach zum Abgleich herangezogen. Die zugrunde liegenden Quellen überschneiden sich. Das Ergebnis ist keine unabhängige philologische Zweitlesung.

Die CSV im ZIP enthält den Vergleich je Stelle. Im damaligen Vergleich mit 34 Traktaten vor der Pessachim-Erweiterung stimmen nach den Korrekturen 72.264 Codes überein, 18.947 weichen bei Sprache oder Wortart ab, 14.439 bei anderen Merkmalen. An 160 Stellen hat der Vergleich keinen Vorschlag, darunter zahlreiche Kürzel. Ein Vergleichslemma erscheint nur bei eindeutigem Befund für dieselbe vokalisierte Form und den ausgewählten Code. Ein abweichender Code zeigt Prüfbedarf an. Der Vergleich ändert keine Wortkarten.

## Eruvin 2a–105a

In `eruvin.tsv` tragen 2.079 Wortstellen den Status `eruvin-context`. Das sind KI-Einzellesungen im Satz mit wiederverwendeten Formanalysen. Weitere 72 Stellen sind in `eruvin-passages.tsv` mit Wortnummer, Wortlaut und einer Einzelentscheidung dokumentiert. Hinzu kommen 117 KI-Einzellesungen in `eruvin-revisions.tsv`. Die übrigen 59.786 Stellen sind Vorschläge. Eine unabhängige philologische Zweitlesung und eine menschliche Prüfung stehen aus.

| Blatt | Einzellesungen | Zusätzlich ausgesparte Wörter aus Mischna-Zitaten |
|---|---:|---:|
| 2a | 214 | 20 |
| 2b | 266 | 9 |
| 3a | 473 | 13 |
| 3b | 212 | 102 |
| 4a | 192 | 46 |
| 4b | 247 | 20 |
| 5a | 288 | 0 |
| 5b | 187 | 0 |

Die letzte Spalte zählt nur die nach der allgemeinen Abgrenzung noch vorhandenen Zitatwörter. Die Wortnummern bleiben auch bei vollständig ausgesparten Segmenten erhalten.

- Auf 2a sind Zitate aus Sukka und Middot ausgespart, auf 2b aus Eruvin 1,1. Die gesondert eingeführten Baraitot und die abweichende Fassung von Rav am Ende der Diskussion bleiben sichtbar.
- Auf 3a folgt auf דתנן das Balkenzitat aus Middot 3,7. Die Baraita auf 3b, Segment 2 bleibt trotz des ähnlichen Wortlauts am Anfang von Eruvin 1,1 erhalten. Das Zitat aus Kilajim 4,1–2 reicht von Segment 16 bis zum Ende von Segment 18. In Segment 19 folgt Kilajim 5,2.
- Auf 4a sind die Zitate aus Negaim 13,9 und Ohalot 2,3 ausgespart, auf 4b die aus Kelim 17,1 und 17,10. Die Zuordnung zu den Mischna-Stellen beruht auf dem Inhalt. Der Wortlaut im Bavli weicht teils ab. Die Schriftzitate und ihre Auslegung bleiben sichtbar.
- Auf 5a steht in Segment 8 das aramäische אִין als Zustimmung und in Segment 9 das hebräische אֵין als Verneinung. Die letzte Wortkarte von 5b gehört zu einer Aussage, die auf 6a weitergeht.

### Gesamtprüfung und Export

Aus 68.757 Positionen bleiben 62.054 Wortstellen auf 207 Blattseiten. Die allgemeine Abgrenzung spart 4.793 Positionen aus, die Einzeldatei weitere 210 und `eruvin-quotes.tsv` weitere 1.700 in 129 Bereichen. Der Aufbau prüft die exakte Wortfolge einschließlich der Punktierung. Die ausgesparten Wörter verschieben keine Wortnummern. Kurze und frei formulierte Zitate können unerkannt bleiben.

```sh
python app/tools/maagarim-index/build_gemara.py --eruvin CACHE_DIR Eruvin.sqlite
python app/tools/maagarim-index/export_eruvin.py Eruvin.sqlite Eruvin-2a-105a.xlsx
```

Der Einzelaufbau verwendet die 37 Quelldateien und schreibt nur die Wortkarten von Eruvin und die angegebene Datenbank. Die Arbeitsmappe enthält den Kontext und die erste Lesart. Die Datenbank bewahrt auch Alternativen. `eruvin_abgleich` hält je Stelle die Eingangslesarten, den Maʾagarim-Abgleich und den Formvergleich fest. Die Schlüssel sind Blatt, Segment und Wortnummer. Auf 2a–5b ist die Einzellesung der Ausgangsbefund.

- Das Kontextmodell vergleicht mit den ersten Lesarten in Berakhot und den Einzelanalysen von Eruvin 2a–5b. Es verwendet auch die gemeinsamen Formregeln und Glossen aus Schabbat. Die Einzelfälle und die Buchstabenauslegung auf Schabbat 104a werden nicht übertragen. `eruvin-forms.tsv` ergänzt 1.014 punktierte Formen. Die Zuordnung zu einer Form belegt keine bestimmte Satzfunktion.
- `eruvin-grammar.tsv` ordnet den 111 Einträgen aus `bavli_grammar.py` zulässige Analysen zu. Der Abgleich berücksichtigt Punktierung, gegliedertes Lemma, Sprache, Morphologie und Subjektklitikon. Hinzu kommen `frequent.tsv` und der Vergleich der Konsonanten mit den Paradigmen in `strong.tsv`, `weak.tsv` und `suffix.tsv`. Die Seitenangaben stammen aus den vorliegenden Tabellen zu Bar-Asher Siegal (2013) und Sokoloff (DJBA, 2002). Eine erneute Durchsicht der Bücher fand nicht statt. Die Kriterien prüfen die erste Lesart. Die Hinweise gelten nur für diese.
- 10.695 Wortstellen passen zu einer erfassten Form, 2.669 zu einem Paradigma, zusammen 11.131 verschiedene Stellen. Bei 21.164 Stellen ist die Grundform im lokalen Maʾagarim-Beleg vergleichbar. Die Gruppen überschneiden sich. 29.799 Stellen bleiben ohne einen dieser Treffer. Eine andere Schreibung, Lemmakonvention oder Sprachzuordnung ist für sich genommen kein Fehlernachweis.
- Vor der Einzelprüfung waren 5.583 Stellen als unsicher und 3.108 als vorläufige Formanalysen ausgewiesen. Alle ersten Lesarten haben eine deutsche Glosse. 7.171 Stellen enthalten mehr als eine Analyse.

### Nachprüfung

- `eruvin_nachpruefung` bewahrt für jede Position den Status und die Lesarten vor dieser Runde. Die Exportspalten ab Y erlauben den Vergleich. Vorher hatten 29.796 Stellen keinen passenden Eintrag in den Formtabellen, Paradigmen oder Maʾagarim. Der Vergleich läuft nach einem Wechsel der Lesart erneut. Ein Treffer kann dabei hinzukommen oder wegfallen.
- `eruvin-glosses.tsv` liefert deutsche Vorschläge zu 2.305 punktierten Formen mit 3.558 fehlenden Glossen. Eine Zeile gilt nur bei leerer erster Glosse. Ein Strich bei Lemma und Code behält die bisherige Analyse bei. `eruvin-plurals.tsv` korrigiert sechs wiederkehrende Formen mit Singularübersetzung oder fehlender Präposition. Beide Dateien prüfen die erwartete Häufigkeit. Ein Formvorschlag erhält dadurch keinen Einzelprüfstatus.
- Eine Einzelentscheidung hat Vorrang. `eruvin-revisions.tsv` bindet sie an Blatt, Segment, Wortnummer und Wortform. Auf 53b steht חמר vor למירכב für einen Esel, vor למישתי für Wein. Bei עלת weicht die Punktierung vom Wörterbucheintrag ab. Die Wortkarte nennt die Begründung und gegebenenfalls die andere Lesart.
- Die Spalten AE bis AG des Eruvin-Exports unterscheiden in den lokalen Wörterbüchern von Jastrow, Levy und Krauss die Übereinstimmung mit einem punktierten Stichwort, eine Blattangabe beim gleich geschriebenen Lemma und eine Folge von drei unpunktiert übereinstimmenden Wörtern im Umfeld der Blattangabe. Diese Suchhinweise sind weder eine unabhängige Bestätigung der Grammatik noch eine vollständige Erfassung der Zitate. Sie zählen separat.
- Der zweite Algorithmus im Export lässt die Einzellesungen aus Eruvin aus. Eingaben sind die punktierten Wörter und die Lücken im Segment. Die Ergebnisse ändern keine Wortkarte und sind keine unabhängige fachliche Prüfung.
- In 11b, Segment 13, ist שדינהו in Wort 19 ein Imperativ und in Wort 22 eine erzählende Verbform. Bei בשני regiert das Zahlwort in 8b, Segment 16, die beiden Wände. In 51b, Segment 8, ist von den Jahren der Hungersnot die Rede. In 105a, Segment 10, bezieht sich das Suffix in קושרה und עונבה auf die Saite.

### Einzelprüfung der 8.691 priorisierten Wortstellen

Die Bestandszahlen der beiden vorigen Abschnitte beschreiben die früheren Durchläufe. Grundlage dieser Runde ist die Erstlesart einschließlich der Glossenprüfung aus `02c6648b`. Auf 2a–5b gab es keine weiteren Einträge in den beiden Prioritätsgruppen. Die bisherigen 2.268 Einzellesungen bleiben separat erfasst.

Die Datei [eruvin-review.tsv](eruvin-review.tsv) enthält je Position eine KI-Einzelentscheidung anhand des Satzes. Die Arbeitsbereiche waren 6a–19b, 20a–33b, 34a–48b, 49a–63b, 64a–77b, 78a–91b und 92a–105a. Bei geteilten Sätzen gehören auch die angrenzenden Segmente zur Lesung. Die Sprachzuordnung gilt für die konkrete Form. Bei gemischten Bildungen kann der einzelne Sprachcode nur einen Teil der Analyse abbilden. Der Kommentar erläutert solche Grenzfälle.

- `ref` enthält Blatt, Segment und Wortnummer ab 1, etwa `33b:4.20`. Die Lücken ausgesparter Wörter zählen mit. `word` enthält den punktierten Vergleichsschlüssel der Wortkarte. Das Textfeld in `stelle` behält die Schreibweise der Sefaria-Ausgabe.
- `sha256` bindet die Entscheidung an den alten Status und die gesamte geordnete Liste der Lesarten. Der Aufbau bricht bei abweichender Grundlage, mehrfachen Adressen oder unverbrauchten Einträgen ab. Nur die erste Lesart wird bearbeitet.
- Ein Strich lässt das jeweilige Analysefeld unverändert. Bei `subject` löscht eine Null den angesetzten Klitikonwert. `role` verweist auf [roles.tsv](roles.tsv). `klar` steht für die bevorzugte KI-Lesung. `unsicher` behält auf der Wortkarte den ausdrücklichen Vorbehalt.
- `direkt` kennzeichnet einen gelesenen Wörterbuchartikel oder Kommentar, der einen konkreten Teil der Lesung stützt. Gezählt wird die zuerst genannte direkte Quelle je Wortstelle. Ein Artikel kann die Bedeutung stützen, während etwa der genaue Verbalstamm offenbleibt. `Vergleich` bezeichnet unter anderem Parallelstellen, Textvarianten und Formenlisten. Ein Strich in `source` bedeutet, dass kein gesonderter Einzelbeleg geltend gemacht wird.
- Verwendet wurden die lokalen digitalen Artikel von Jastrow, Levy und Krauss unter `app/bundled/dict` sowie stellenweise Raschi zu Eruvin in der hebräischen Sefaria-Ausgabe. Die Maʾagarim-Stellendaten, OSHB, die Formtabellen und die in Safran erfassten Verweise auf Bar-Asher Siegal und Sokoloff dienen dem Abgleich. Für die beiden letztgenannten Bücher lagen keine vollständigen Originalausgaben zur direkten Prüfung vor. Automatisch ergänzte Treffer und Seitenverweise zählen nicht als direkte Lektüre.
- Auf 29b, Segment 9, stehen bei zwei Vorkommen von גריוא unterschiedliche Kongruenzsignale. Auf 103a, Segmente 20 und 22, unterscheidet der Satz die Antwort auf einen Einwand von der geänderten Ausführung einer Handlung. Auf 104b, Segmente 2–5, bleiben die konkurrierenden Herleitungen des Brunnennamens sichtbar.

**Hinweise außerhalb der Prüfliste.** In den Nachbarsätzen fallen weitere Vorschläge auf. Auf 19b:22.8 folgt ברוקה als Name auf בן, während die bisherige Karte „mit ihrem Speichel“ anzeigt. Auf 19b:9.15 verlangt כשיעור bei פשוטין einen Maßbezug zu den geraden Pfosten. Auf 34b:8.12 passt „Geheimnissen“ bei כבשי schwer zu Raschis Erklärung über das Niederdrücken von Schilf. Diese drei Karten gehören zu anderen Statusgruppen und bleiben außerhalb der Zählung unverändert.

| Bereich | Geprüft | Lemma geändert | Morphologie geändert | Glosse geändert | Wörterbuch | Raschi | Unsicher |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6a–19b | 1308 | 370 | 495 | 731 | 745 | 0 | 118 |
| 20a–33b | 1416 | 319 | 480 | 815 | 736 | 0 | 118 |
| 34a–48b | 1002 | 190 | 332 | 623 | 175 | 546 | 48 |
| 49a–63b | 1414 | 258 | 558 | 778 | 607 | 0 | 136 |
| 64a–77b | 1272 | 222 | 421 | 878 | 354 | 0 | 148 |
| 78a–91b | 1148 | 302 | 379 | 669 | 504 | 0 | 58 |
| 92a–105a | 1131 | 253 | 396 | 703 | 530 | 0 | 98 |
| Gesamt | 8691 | 1914 | 3061 | 5197 | 3651 | 546 | 724 |

Pro Position zählt jede Änderungskategorie höchstens einmal. Für das Lemma gilt die gegliederte Grundform einschließlich der Präfixe. Die Morphologie umfasst 3053 geänderte Codes und 15 geänderte Subjektklitika mit Überschneidungen. Die Glossenzahl umfasst auch Präzisierungen. Die Satzfunktion änderte sich an 4403 Stellen. Bei den Wörterbüchern entfallen 2892 Erstbelege auf Jastrow, 677 auf Levy und 82 auf Krauss. Weitere 1675 Stellen haben einen Vergleichsverweis und 2819 stützen sich auf den Satz ohne gesonderten Einzelbeleg.

Der oben beschriebene Aufbau mit `--eruvin` wendet die Einzelprüfung nach den älteren Durchläufen an. `eruvin_einzelpruefung.vorher` bewahrt alle damaligen Lesarten als JSON. Der Maʾagarim- und Formenabgleich wird für die neue Erstlesart wiederholt. Im Gesamtexport von Eruvin stehen ab Spalte AH die unmittelbare Vorgeschichte der Einzelprüfung, der Beleg und die Begründung. Die Daten lassen sich auch direkt abfragen.

```sql
SELECT e.blatt, e.segment, e.wort_nr, w.wort,
       json_extract(e.vorher, '$[0][0]') AS lemma_alt, w.lemma,
       json_extract(e.vorher, '$[0][1]') AS morph_alt, w.morph,
       json_extract(e.vorher, '$[0][6]') AS subjekt_alt, w.subjekt,
       json_extract(e.vorher, '$[0][3]') AS glosse_alt, w.bedeutung,
       e.sicherheit, e.quelle, e.begruendung
FROM eruvin_einzelpruefung e
JOIN wortkarten w USING (blatt, segment, wort_nr)
WHERE w.titel = 'Eruvin' AND w.alternative = 1
ORDER BY CAST(e.blatt AS INTEGER), e.blatt, e.segment, e.wort_nr;
```

## Pessachim 2a–121b

```sh
python app/tools/maagarim-index/build_gemara.py --pesachim CACHE_DIR Pessachim.sqlite
python app/tools/maagarim-index/export_pesachim.py Pessachim.sqlite Pessachim-Pruefung.xlsx
python app/tools/maagarim-index/compare_gemara.py --title Pesachim Pessachim.sqlite Pessachim-Vergleich.zip
```

Der Einzelaufbau liest alle 37 Traktate und schreibt die Datenbank und `app/gemara/pesachim.js`. Von 83.002 ursprünglichen Wortpositionen entfallen 4.594 durch die allgemeine Abgrenzung und 1.562 durch 120 zusätzliche Bereiche in `pesachim-quotes.tsv`. Auf 12a, Segment 5, bleibt תנן vor der Fragenliste aus Sanhedrin 5,1 stehen. Mit ותניא setzt die Baraita ein. Die Wortnummern bleiben erhalten. Kurze Wiederaufnahmen können unentdeckt bleiben.

Die 76.846 verbleibenden Stellen auf 240 Blattseiten haben je eine erste Analyse mit Grundform, Grammatik, deutscher Kurzglosse und Satzfunktion. 8.822 Stellen haben weitere Lesarten. Die vollständige menschliche Prüfung steht aus.

- `pesachim-passages.tsv` bindet 366 KI-Einzellesungen an Blatt, Segment, Wortnummer und exakten Wortlaut. Das umfasst die erhaltenen Stellen auf 2a und 121b sowie ausgewählte Stellen auf 14 weiteren Blattseiten. In Gen 44,3 auf 2a ist אור ein Verb. Die anschließende Frage behandelt אור als zitierten Ausdruck. Auf 3a, Segment 9, erklären die örtlichen Bezeichnungen נגהי und לילי den Vorabend. Auf 121b, Segment 2, schildert שאיל eine Frage im Lehrhaus.
- Für die übrigen 76.480 Stellen gibt es Vorschläge. Die Vergleichsgrundlage bilden Berakhot, die adressierten Lesungen aus Eruvin 2a–5b und gemeinsame Schabbat-Regeln. Eine Lücke unterbricht den Kontext. `pesachim-forms.tsv` enthält 1.816 Formen mit Lemma und Code sowie 2.749 reine Glossen. Ein Strich bei Lemma und Code ergänzt nur eine fehlende Glosse. Bibelvergleiche, spezifische Kontextregeln und Einzellesungen haben Vorrang vor regulären Formvorschlägen.
- 7.235 Stellen mit `pesachim-tentative` und 4.227 mit `pesachim-extra` sind besonders prüfbedürftig. An 201 Stellen ist die Satzfunktion ausdrücklich unsicher. Das betrifft auch einzelne Bestandteile der Beschwörung auf 110a–b. Die Gruppen können sich überschneiden.
- `pesachim_abgleich` speichert die Eingangslesarten und den Abgleich am Ort. Die gemeinsamen Formentabellen zu Sokoloff und Bar-Asher Siegal sowie die Paradigmen ergeben 12.479 Treffer. 22.876 Grundformen sind am Ort mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. 41.536 Stellen haben in beiden Vergleichen keinen Treffer. Es wurden die lokalen Tabellen ausgewertet. Eine erneute Durchsicht der Bücher steht aus.
- Im Prüfexport verlinkt das Blatt „Blätter“ die erste Wortstelle jeder Seite. Die Worttabelle zeigt die erste Lesart und den Kontext. Jastrow, Levy und Krauss liefern getrennte Suchhinweise. Für den Zweitvergleich zu Pessachim bleiben die Einzellesungen aus Pessachim ausgeschlossen.

## Joma 2a–88a

`python app/tools/maagarim-index/build_gemara.py --yoma CACHE_DIR Joma.sqlite`

Von 57.024 Positionen verbleiben nach der allgemeinen Abgrenzung 53.739 und nach 179 zusätzlichen Zitatbereichen 51.770. Auf 56a besteht das einzige Segment aus der Fortsetzung des Zitats von 55b. Die Wortnummern bleiben erhalten. Die Zitatabgrenzung kann noch Lücken enthalten.

Auf 2a und 88a liegen bereits 421 KI-Einzellesungen vor, davon 183 auf 2a und 238 auf 88a. Auf 2a, Segment 8, stehen לעשות und לכפר zuerst im Vers und anschließend als Stichwörter der Auslegung. Auf 88a, Segment 10, bezeichnet תני das Vortragen und תנא den Vortragenden. Die weiteren 7.962 Einzelprüfungen ergeben zusammen mit diesen Lesungen 8.383 einzeln bearbeitete Stellen. Die übrigen 43.387 bleiben Vorschläge. Eine menschliche Prüfung steht aus.

Die Liste `yoma-forms.tsv` umfasst 1.759 Einträge mit Grundform und Code und 1.911 reine Glossen. Für die früher offenen 938 Stellen liegen bereits in den Quelldaten von `378df64` Glossen zu allen 684 punktierten Formen vor. Der Neuaufbau aus diesem Stand stimmt mit den Joma-Karten von `4c6151b` überein und ist die Vergleichsbasis der Einzelprüfung.

### Einzelprüfung der 7.962 priorisierten Wortstellen

In [yoma-review.tsv](yoma-review.tsv) steht für jede der 5.322 unsicheren und 2.640 vorläufigen Erstlesarten eine Entscheidung zum Satz. Die Adressen zählen ab 1 und schließen Lücken bei der Wortzählung ein. Blatt, Segment, Wortnummer, punktiertes Wort und eine SHA-256-Prüfsumme über den bisherigen Status und alle bisherigen Lesarten binden jede Zeile an ihren Ausgangsbefund. Ein Strich lässt das Analysefeld unverändert. Eine Null bei `subject` entfernt ein Subjektklitikon. Für `role` gilt [roles.tsv](roles.tsv).

- Auf 59a:15.5 bezeichnet הַכֶּבֶשׁ die Altarrampe, von der man hinabsteigt. Auf 62b:5.30 ist כֶּבֶשׂ ein Lamm. Auf 79b:1.57 erklärt Raschi וּסְרִיחַ als Übermaß.
- Dasselbe דִּבְהָכִי verweist auf 80b:2.26 auf die Essensmenge und auf 80b:5.18 auf die Zeit für den Verzehr. Bei מִיַּתְּבָא auf 80b:2.27 bleibt der Verbalstamm unsicher. Auf 87b:5.2 und 87b:5.8 nimmt das Suffix von אוֹמְרוֹ das Schuldbekenntnis als Objekt auf.
- `yoma-reviewed` kennzeichnet 7.298 bevorzugte KI-Lesungen. Bei 664 weiteren bleibt der Vorbehalt als `yoma-review-uncertain` auf der Wortkarte sichtbar. Bei gemischten Formen kann der Sprachcode nur eine Sprache wiedergeben.
- Als direkte Belege gelten gelesene Artikel von Jastrow, Levy und Krauss aus `app/bundled/dict` sowie Raschi zu Joma im hebräischen Sefaria-Text. Gezählt wird pro Stelle der erste direkte Beleg. Er kann einen Teil der Analyse stützen, etwa den Wortsinn bei unsicherer Flexion. `Vergleich` verweist auf Parallelstellen, den Bibeltext oder Tabellen. Ein Strich im Quellenfeld bedeutet, dass die Entscheidung aus dem Satz ohne gesonderten Nachweis begründet ist.
- Maʾagarim, OSHB, die lokalen Formenlisten und die Verweise auf Bar-Asher Siegal und Sokoloff dienten zum Vergleich. Für Siegal und Sokoloff lagen keine vollständigen Originalausgaben zur direkten Lektüre vor. Automatische Treffer zählen getrennt.

| Bereich | Geprüft | Lemma geändert | Morphologie geändert | Glosse geändert | Wörterbuch | Raschi | Unsicher |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2b–15b | 1119 | 254 | 441 | 657 | 513 | 0 | 87 |
| 16a–29b | 1170 | 221 | 431 | 750 | 268 | 445 | 115 |
| 30a–42b | 1147 | 216 | 426 | 808 | 546 | 0 | 77 |
| 43a–55b | 1159 | 242 | 571 | 777 | 151 | 655 | 108 |
| 56a–69b | 1102 | 208 | 473 | 703 | 398 | 0 | 63 |
| 70a–78b | 1188 | 313 | 533 | 761 | 406 | 38 | 111 |
| 79a–87b | 1077 | 288 | 454 | 712 | 199 | 471 | 103 |
| Gesamt | 7962 | 1742 | 3329 | 5168 | 2481 | 1609 | 664 |

Pro Position zählt jede Änderungskategorie höchstens einmal. Für das Lemma gilt die gegliederte Grundform einschließlich der Präfixe. Die Morphologie umfasst 3328 geänderte Codes und 9 geänderte Subjektklitika mit Überschneidungen. Die Glossenzahl umfasst auch Präzisierungen. Die Satzfunktion änderte sich an 3594 Stellen. Bei den Wörterbüchern entfallen 2302 Erstbelege auf Jastrow, 122 auf Levy und 57 auf Krauss. Weitere 2428 Stellen haben einen Vergleichsverweis und 1444 stützen sich auf den Satz ohne gesonderten Einzelbeleg.

Die SQLite-Tabelle `yoma_einzelpruefung` bewahrt in `vorher` alle bisherigen Lesarten als JSON. Die 7.329 weiteren Lesarten an 5.350 Positionen bleiben auch in den Wortkarten erhalten. Der wiederholte Abgleich der Erstlesarten in `yoma_abgleich` ergibt 7.320 Stellen mit Form- oder Paradigmentreffer und 17.061 mit vergleichbarer Grundform am Ort in Maʾagarim. 27.433 haben in beiden Vergleichen keinen Treffer. Joma bleibt beim zweiten Vergleich vom Training ausgeschlossen.

`python app/tools/maagarim-index/export_pesachim.py --yoma Joma.sqlite Joma-Pruefung.xlsx`

Im Gesamtexport stehen ab Spalte AG der Status vor der Einzelprüfung, die alte Erstlesart mit Klitikon, Glosse und Satzfunktion sowie Sicherheit, Quelle und Begründung.

## Sukka 2a–56b

```sh
python app/tools/maagarim-index/build_gemara.py --sukkah CACHE_DIR Sukka.sqlite
python app/tools/maagarim-index/export_pesachim.py --sukkah Sukka.sqlite Sukka-Pruefung.xlsx
python app/tools/maagarim-index/compare_gemara.py --title Sukkah Sukka.sqlite Sukka-Vergleich.zip
```

Der Einzelaufbau liest alle 37 Traktate und erzeugt die Datenbank und `app/gemara/sukkah.js`. Die allgemeine Abgrenzung spart 2.589 der 32.882 Wortpositionen aus. In `sukkah-quotes.tsv` folgen 120 Zitatbereiche mit 907 weiteren Positionen. Auf 2a, Segment 3, bleiben תנן התם vor Mischna Eruvin 1,1 erhalten. Auf 6b, Segment 6, besteht der gesamte Abschnitt aus einer Wiederaufnahme der Mischna. Die Wortnummern zählen ab 1 und behalten die Lücken. Weitere kurze Zitate können unentdeckt geblieben sein.

Alle 29.386 erfassten Wortstellen auf 110 Blattseiten haben eine Grundform, einen Grammatikcode, eine deutsche Kurzglosse und eine Angabe zur Satzfunktion. An 3.390 Stellen gibt es weitere Lesarten. Die menschliche Prüfung steht aus.

- `sukkah-passages.tsv` enthält 724 KI-Einzellesungen mit Blatt, Segment, Wortnummer und genauer Wortform. Das umfasst sämtliche 225 verbliebenen Stellen auf 2a und 256 auf 56b sowie 243 ausgewählte Stellen auf 54 weiteren Blattseiten. Auf 2b bezeichnet לַסְּכָךְ das Dach, bis zu dem die Wände reichen. Auf 12a ist לְסַכֵּךְ ein Infinitiv. Auf 46a, Segment 6, ergeben die Positionen 19–21 zusammen דממשמשי. Die Karten erklären die Teilung. Die Analyse des Gesamtworts bleibt vorläufig.
- Für die übrigen 28.662 Positionen gibt es Vorschläge. Die Datei `sukkah-forms.tsv` enthält 655 Formen mit Lemma und Code sowie 1.261 reine Glossen. Zu den Vergleichsgrundlagen gehören die früheren Formlisten zu Schabbat, Eruvin, Pessachim und Joma. Nur `sukkah-terminal` bezeichnet eine Einzelentscheidung am Beleg. Besonders prüfbedürftig sind 3.291 Stellen mit `sukkah-tentative` und 1.026 mit `sukkah-extra`. Bei 83 Stellen ist die Satzfunktion ausdrücklich unsicher.
- `sukkah_abgleich` hält Eingangslesarten und Vergleichsergebnisse fest. Die lokalen Tabellen zu Bar-Asher Siegal und Sokoloff sowie die Paradigmen liefern an 4.831 Stellen einen Treffer. Bei 7.853 Stellen liegt eine vergleichbare Grundform am Ort in Maʾagarim vor. Die Gruppen überschneiden sich. 16.723 Stellen bleiben ohne Treffer in beiden Vergleichen. Die Bücher wurden nicht erneut durchgesehen.
- Die Excel-Datei enthält die erste Lesart, den Kontext und separate Suchhinweise auf Jastrow, Levy und Krauss. Der zweite Algorithmus lässt die Einzellesungen aus Sukka beim Training aus. Übereinstimmungen sind keine unabhängige fachliche Bestätigung.

## Beitza bis Chagiga

Die sechs Traktate enthalten 146.563 Wortpositionen in der verwendeten Sefaria-Ausgabe. Nach der allgemeinen Abgrenzung bleiben 137.437 Positionen. Weitere 2.686 Wörter in wiederaufgenommenen Mischna-Zitaten sind über die sechs Dateien `*-quotes.tsv` ausgespart. Die Texte und Wortnummern bleiben erhalten.

| Traktat | Option für Aufbau und Excel | Blattseiten | Gemara-Wortstellen | KI-Einzellesungen | Unsicher oder vorläufig | Mit weiteren Lesarten |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Beitza 2a–40b | `--beitzah` | 78 | 22.892 | 78 | 3.160 | 2.701 |
| Rosch Haschana 2a–35a | `--rosh-hashanah` | 67 | 21.440 | 66 | 3.457 | 2.168 |
| Taanit 2a–31a | `--taanit` | 59 | 24.469 | 77 | 3.944 | 2.592 |
| Megilla 2a–32a | `--megillah` | 61 | 27.164 | 75 | 4.497 | 2.951 |
| Moed Katan 2a–29a | `--moed-katan` | 55 | 21.592 | 61 | 3.596 | 2.336 |
| Chagiga 2a–27a | `--chagigah` | 51 | 17.194 | 110 | 2.580 | 1.628 |
| Gesamt | | 371 | 134.751 | 467 | 21.234 | 14.376 |

Für jede erfasste Position liegen Grundform, Morphologie, deutsche Kurzglosse und eine Angabe zur Satzfunktion vor. Die menschliche Prüfung steht aus. Die Spalten zu Prüfstand und weiteren Lesarten können sich überschneiden.

- Die 467 Einträge in `*-passages.tsv` sind an Blatt, Segment, Wortnummer und genaue Wortform gebunden. Nur diese tragen die Kennzeichnung `-terminal`. In Moed Katan 2a, Segment 12, bezeichnet משקין das Bewässern, in 27a, Segment 23, das Ausschenken im Trauerhaus. In Taanit 23a, Segment 16, gehören die Wortpositionen 44–46 zu לחמרתיה. Die Karten erklären die Teilung.
- Die übrigen 134.284 Einträge sind Vorschläge. Die Formenlisten enthalten 7.188 Einträge mit Grundform und Code und 3.691 ergänzende Glossen. Als Vergleich dienen auch frühere Bavli-Wortkarten, punktierte und orthographisch vereinheitlichte Formen, mögliche Präfixabtrennungen, Safrans Kurzglossen nach Levy und Jastrow sowie für Hebräisch die unten genannten Bibelvergleiche. Eine übernommene Glosse kann im Satz eine andere Bedeutung haben. 10.819 Analysen haben den Status `-tentative`, 10.415 den Status `-extra`. Die Satzfunktion ist an 370 Stellen ausdrücklich unsicher.
- Die Tabellen `*_abgleich` bewahren die Eingangslesarten. Mehrteilige Namen verwenden Unterstriche, etwa `rosh_hashanah_abgleich`. Die lokalen Formtabellen und Paradigmen liefern an 19.587 Positionen einen Treffer, die Grundformen in Maʾagarim sind an 43.441 Positionen vergleichbar. Die Gruppen überschneiden sich. An 71.827 Positionen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen.
- Im Excel-Export stehen die erste Lesart, der Kontext und getrennte Suchhinweise auf Jastrow, Levy und Krauss. Beim Export bis Chagiga trainierte der algorithmische Zweitvergleich auf 25 anderen Traktaten. Mit Jevamot blieben 24, mit Ketubot 23, mit Nedarim 22, mit Nazir 21, mit Sota 20, mit Gittin 19 und mit Kidduschin 18. Nach Nesikin blieben zehn, nach Kodaschim nur noch Niddah. Seit der Bearbeitung von Niddah gilt das oben beschriebene Verfahren mit Einzellesungen.

```sh
python app/tools/maagarim-index/build_gemara.py --moed-katan CACHE_DIR Moed-Katan.sqlite
python app/tools/maagarim-index/export_pesachim.py --moed-katan Moed-Katan.sqlite Moed-Katan-Pruefung.xlsx
python app/tools/maagarim-index/compare_gemara.py --title "Moed Katan" Moed-Katan.sqlite Moed-Katan-Vergleich.zip
```

## Jevamot 2b–122b

Von den 85.791 Wortpositionen in Sefarias Jevamot bleiben nach der allgemeinen Abgrenzung 78.110 übrig. Auf 2a steht ausschließlich Mischna. Die 197 zusätzlichen Zitatbereiche in `yevamot-quotes.tsv` nehmen weitere 1.528 Positionen aus der Gemara-Analyse heraus. Die Wortkarten umfassen damit 76.582 Positionen auf 241 Blattseiten. Die Nummerierung folgt auch bei Lücken und Klammern dem unveränderten Ausgangstext.

- Die 712 KI-Einzellesungen in `yevamot-passages.tsv` verteilen sich auf 30 Blattseiten. Dazu gehören alle 46 Gemara-Positionen auf 2b und alle 325 auf 122b. Weitere Schwerpunkte sind die Argumentation auf 19b und die Chaliza auf 39b und 106b. Auf 106b, Segment 9, steht an Position 21 das Nomen יְבָמִי „mein Schwager“, an Position 24 der Infinitiv יַבְּמִי „mich zur Schwagerehe nehmen“. Auf 105a, Segment 6, bleibt der Widerspruch zwischen der Punktierung יְבָמָהּ und den femininen Verben ausdrücklich vermerkt.
- Die übrigen 75.870 Stellen sind maschinelle Vorschläge. Eine menschliche Prüfung steht aus. 5.637 Analysen sind als unsicher (`-tentative`) und 7.962 als vorläufige Formanalyse (`-extra`) markiert. 270 Satzfunktionen sind ausdrücklich unsicher. Bei 8.877 Stellen zeigt die Wortkarte weitere Lesarten. Diese Gruppen überschneiden sich.
- `yevamot-forms.tsv` enthält 2.925 Vorschläge mit Grundform und Code und 1.488 ergänzende Glossen. Grundlage sind auch frühere Bavli-Karten, Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow und für hebräische Formen die unten genannten Bibelvergleiche. Der Eintrag `term` in der Spalte `usage` bevorzugt für genau diese punktierte Form eine fachsprachliche Bedeutung. Einzelentscheidungen und Versbelege haben Vorrang. So steht צָרַת auf 3b für „Mitfrau von“, auf 63b in צרת מחר für die Sorge von morgen.
- `yevamot_abgleich` bewahrt die Eingangslesarten. Lokale Formtabellen oder Paradigmen liefern an 13.509 Stellen einen Treffer. Bei 25.883 Stellen ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 37.298 Stellen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Beim ersten Jevamot-Export verglich der zweite Algorithmus mit den damals 24 übrigen Traktaten. Die Wörterbuchhinweise werden getrennt ausgewiesen.

```sh
python app/tools/maagarim-index/build_gemara.py --yevamot CACHE_DIR Jevamot.sqlite
python app/tools/maagarim-index/export_pesachim.py --yevamot Jevamot.sqlite Jevamot-Pruefung.xlsx
```

## Ketubot 2a–112b

Von den 74.695 Wortpositionen in Sefarias Ketubot bleiben nach der allgemeinen Abgrenzung 68.648 übrig. Die 245 zusätzlichen Zitatbereiche in `ketubot-quotes.tsv` nehmen 2.228 Positionen aus der Gemara-Analyse heraus. Die Wortkarten umfassen damit 66.420 Positionen auf 222 Blattseiten. Auf 9b, Segment 2, endet das Mischna-Zitat mit Wort 10. Ab Wort 11 folgt Abajes Schluss. Auch bei Zitaten und geklammerten Wortteilen bleibt die ursprüngliche Wortnummer erhalten.

- Die 724 KI-Einzellesungen in `ketubot-passages.tsv` verteilen sich auf 30 Blattseiten. Sie umfassen alle 181 Gemara-Positionen auf 2a und alle 80 auf 112b. Auf 90a, Segment 1, bezeichnet כְּתוּבָּה an Position 8 die Eheurkunde, an Position 14 den einzuziehenden Betrag. Auf 95b wird die Bedeutung des Artikels bei הַנִּיזּוֹנֶת diskutiert. Auf 104b, Segment 7, erläutert die Wortkarte die Deutung bei Jastrow unter שְׁתֵק und die verbleibende Unsicherheit bei אִישְׁתִּיק(ן).
- Die übrigen 65.696 Stellen sind maschinelle Vorschläge. Eine menschliche Prüfung steht aus. 4.852 Analysen sind als unsicher (`-tentative`) und 7.245 als vorläufige Formanalyse (`-extra`) markiert. 185 Satzfunktionen sind ausdrücklich unsicher. Bei 8.430 Stellen zeigt die Wortkarte weitere Lesarten. Diese Gruppen überschneiden sich.
- `ketubot-forms.tsv` enthält 3.116 Vorschläge mit Grundform und Code und 1.326 ergänzende Glossen. Quellen sind unter anderem frühere Bavli-Karten, Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow und für hebräische Formen die unten genannten Bibelvergleiche. Bei 92 punktierten Formen bevorzugt `usage=term` eine fachsprachliche Bedeutung wie „Zeugen“ für עֵדִים. Einzelentscheidungen und Versbelege haben Vorrang.
- `ketubot_abgleich` bewahrt die Eingangslesarten. Lokale Formtabellen oder Paradigmen liefern an 13.032 Stellen einen Treffer. Bei 20.276 Stellen ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 33.181 Stellen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Beim ersten Ketubot-Export verglich der zweite Algorithmus mit den damals 23 übrigen Traktaten. Die Wörterbuchhinweise werden getrennt ausgewiesen.

```sh
python app/tools/maagarim-index/build_gemara.py --ketubot CACHE_DIR Ketubot.sqlite
python app/tools/maagarim-index/export_pesachim.py --ketubot Ketubot.sqlite Ketubot-Pruefung.xlsx
```

## Nedarim 2b–91b

Von den 35.076 Wortpositionen in Sefarias Nedarim bleiben nach der allgemeinen Abgrenzung 30.064 übrig. Die 154 Zitatbereiche in `nedarim-quotes.tsv` nehmen weitere 1.497 Wörter aus der Gemara-Analyse heraus. Auf 2b, Segment 4, bleiben die Wörter 6 und 7 zwischen zwei Zitaten erhalten. Auf 2a, 45b, 52a und 57a steht nur Mischna. Die Wortkarten umfassen 28.567 Positionen auf 176 Blattseiten. Die ursprüngliche Wortzählung bleibt erhalten. Kurze Wiederaufnahmen können unerkannt geblieben sein.

- Die 1.210 KI-Einzellesungen in `nedarim-passages.tsv` verteilen sich auf 59 Blattseiten. Sie umfassen alle 97 Gemara-Positionen auf 2b und alle 181 auf 91b. Auf 5b bis 7a bezeichnet ידים in der Diskussion über Gelübde unvollständige Erklärungen. Auf 66b, Segment 8, erklärt die Wortkarte das Wortspiel mit dem Namen Bava an Position 11 und dem Tor an Position 14. Auf 77b und 78a wird unterschieden, wie ein Gelehrter vom Gelübde entbindet und wie der Ehemann es aufhebt.
- Die übrigen 27.357 Stellen sind maschinelle Vorschläge. Eine menschliche Prüfung steht aus. 2.164 Analysen sind als unsicher (`-tentative`) und 3.050 als vorläufige Formanalyse (`-extra`) markiert. 107 Satzfunktionen sind ausdrücklich unsicher. Bei 3.708 Stellen zeigt die Wortkarte weitere Lesarten. Diese Gruppen überschneiden sich.
- `nedarim-forms.tsv` enthält 1.630 Vorschläge mit Grundform und Code und 677 ergänzende Glossen. Grundlage sind frühere Bavli-Karten, Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow und für hebräische Formen die unten genannten Bibelvergleiche. Bei 67 Formen bevorzugt `usage=term` eine fachsprachliche Bedeutung wie „Bitte um Entbindung“ für שְׁאֵלָה. Einzelentscheidungen und Versbelege haben Vorrang. Auf 81a, Segment 4, Wort 22, bezieht sich נִשְׁאַל auf eine Frage, die gestellt wurde.
- `nedarim_abgleich` bewahrt die Eingangslesarten. Lokale Formtabellen oder Paradigmen liefern an 5.186 Stellen einen Treffer. Bei 6.247 Stellen ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 17.209 Stellen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Beim ersten Nedarim-Export verglich der zweite Algorithmus mit den damals 22 übrigen Traktaten. Die Wörterbuchhinweise werden getrennt ausgewiesen.

```sh
python app/tools/maagarim-index/build_gemara.py --nedarim CACHE_DIR Nedarim.sqlite
python app/tools/maagarim-index/export_pesachim.py --nedarim Nedarim.sqlite Nedarim-Pruefung.xlsx
```

## Nazir 2a–66b

Von den 28.573 Wortpositionen in Sefarias Nazir bleiben nach der allgemeinen Abgrenzung 24.988 übrig. Auf 33b enthält die Ausgabe keinen Text. Die 135 Zitatbereiche in `nazir-quotes.tsv` nehmen weitere 1.121 Wörter aus der Gemara-Analyse heraus. Die Wortkarten umfassen damit 23.867 Positionen auf 129 Blattseiten. Alle Wortnummern bleiben erhalten.

- Auf 2a, Segment 8, trennt ומפרש zwei Zitate aus Schabbat 2,1. Auf 5b, Segment 7, erläutert באומר שלימין das Gelübde. Das תנן am Anfang des nächsten Segments leitet einen weiteren Beleg ein. Für diese beiden Übergänge begrenzt `gemara_boundaries.py` den automatischen Vergleich anhand von Adresse und Wortlaut. Kurze oder frei formulierte Wiederaufnahmen können unerkannt geblieben sein.
- Die 1.392 KI-Einzellesungen in `nazir-passages.tsv` verteilen sich auf 40 Blattseiten. Sie umfassen alle Gemara-Positionen auf 2a, 2b, 3a, 21b, 22a, 27a, 33a, 39a, 59b und 66b. Auf 21b, Segment 9, steht בעל für den Ehemann und בעליה für die Eigentümer des Sündopfers. Die Wortkarte zu שריגא ואזיל auf 39a erläutert die abweichende Lesart bei Jastrow. Auf 45a behalten die geteilten Kürzel des Quellenvermerks ihre vier Positionen. Die zugehörigen Codes sind behelfsmäßig.
- Die übrigen 22.475 Stellen sind maschinelle Vorschläge. Eine menschliche Prüfung steht aus. 1.815 Analysen sind als unsicher (`-tentative`) und 2.280 als vorläufige Formanalyse (`-extra`) markiert. 131 Satzfunktionen sind ausdrücklich unsicher. Bei 3.167 Stellen zeigt die Wortkarte weitere Lesarten. Diese Gruppen überschneiden sich.
- `nazir-forms.tsv` enthält 957 Vorschläge mit Grundform und Code und 342 ergänzende Glossen. Grundlage sind frühere Bavli-Karten, Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow und für hebräische Formen die unten genannten Bibelvergleiche. Bei 37 Formen bevorzugt `usage=term` eine fachsprachliche Bedeutung. Einzelentscheidungen und Versbelege haben Vorrang. So steht נזירות gewöhnlich für das Nasiräat, auf 39a, Segment 5, Wort 5, für das geweihte Haar.
- `nazir_abgleich` bewahrt die Eingangslesarten. Lokale Formtabellen oder Paradigmen liefern an 4.214 Stellen einen Treffer. Bei 4.899 Stellen ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 14.782 Stellen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Beim Export bis Nazir verglich der zweite Algorithmus mit den 21 übrigen Traktaten. Die Wörterbuchhinweise werden getrennt ausgewiesen.

```sh
python app/tools/maagarim-index/build_gemara.py --nazir CACHE_DIR Nazir.sqlite
python app/tools/maagarim-index/export_pesachim.py --nazir Nazir.sqlite Nazir-Pruefung.xlsx
```

## Sota 2a–49b

Die Sefaria-Ausgabe von Sotah enthält 39.034 Wortpositionen. Nach der allgemeinen Abgrenzung bleiben 35.153. Die 167 Bereiche in `sotah-quotes.tsv` nehmen weitere 1.231 Wörter aus der Analyse heraus. Die Wortkarten umfassen 33.922 Positionen auf allen 96 Blattseiten. Die Zählung folgt auch nach Lücken dem Quelltext.

- Auf 2a, Segment 11, bleibt ותנן נמי vor dem Mischna-Zitat erhalten. Auf 49b, Segment 16, beginnt nach fünf Wörtern eine Baraita mit תנו רבנן. Dazu gehört auch die Reihe der Todesmeldungen ab משמת in Segment 17, die sich mit der Mischna überschneidet. Auf 8a, Segment 8, bleibt die Zuordnung der mit דתנן eingeführten Aufzählung offen. Weitere kurze oder frei wiedergegebene Zitate können unerkannt geblieben sein.
- `sotah-passages.tsv` enthält 773 KI-Einzellesungen auf 20 Blattseiten. Vollständig erfasst sind die Gemara-Positionen auf 2a (186) und 49b (447). Die weiteren 140 betreffen ausgewählte Stellen. In der Eidesformel auf 18a ist נטמאת die zweite Person feminin. Auf 28a, Segment 3, steht בעל für den Ehemann und בועל für den anderen Mann. Auf 49b, Segment 14, bezeichnet מספר קומי einen Haarschnitt. Einzelne Befunde sind mit Jastrow abgeglichen.
- Die Wortkarten erläutern geteilte oder isolierte Zeichen auf 9a, 17a, 19b, 24a, 26a und 46a. Die Codes für Fragmente sind behelfsmäßig. Insbesondere das einzelne ת auf 46a, Segment 6, Wort 33, bleibt unklar.
- 33.149 Positionen sind maschinelle Vorschläge. Eine menschliche Prüfung steht aus. 2.049 Analysen sind als unsicher (`-tentative`) und 3.204 als vorläufige Formanalyse (`-extra`) markiert. 111 Satzfunktionen sind ausdrücklich unsicher. Bei 3.186 Stellen zeigt die Wortkarte weitere Lesarten. Die Gruppen überschneiden sich.
- `sotah-forms.tsv` enthält 2.183 Vorschläge mit Grundform und Code und 770 ergänzende Glossen. Grundlage sind frühere Bavli-Karten, Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow und für hebräische Formen die unten genannten Bibelvergleiche. Bei 52 punktierten Formen bevorzugt `usage=term` eine fachsprachliche Lesart, etwa „ihr Speiseopfer“ für מנחתה. Einzelentscheidungen und Versbelege haben Vorrang.
- `sotah_abgleich` bewahrt die Eingangslesarten. Lokale Formtabellen oder Paradigmen liefern an 3.835 Stellen einen Treffer. Bei 11.130 Stellen ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 18.990 Stellen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Beim ersten Excel-Export für Sota verglich der zweite Algorithmus mit den damals 20 übrigen Traktaten. Die Wörterbuchhinweise werden getrennt ausgewiesen.

```sh
python app/tools/maagarim-index/build_gemara.py --sotah CACHE_DIR Sotah.sqlite
python app/tools/maagarim-index/export_pesachim.py --sotah Sotah.sqlite Sota-Pruefung.xlsx
```

## Gittin 2a–90b

Die Sefaria-Ausgabe enthält 62.228 Wortpositionen. Die allgemeine Abgrenzung lässt 57.627 davon übrig. Die 208 Bereiche in `gittin-quotes.tsv` nehmen weitere 1.960 Wörter aus 201 Segmenten heraus. Die Wortkarten umfassen 55.667 Positionen auf allen 178 Blattseiten. Die Wortnummern folgen auch nach Lücken dem Quelltext.

- Auf 3b, Segment 1, bleibt דתנן erhalten. Die allgemeine Maske erfasst die Wörter 12–16, die Ergänzung die Wörter 17–24. Der Bericht über die Mutter der Söhne Rochels reicht von 14b auf 15a, die Prosbul-Formel von 32b auf 33a. Auf 52a, Segment 16, folgt תנן erst auf das Zitat über die Waisen. Kurze oder frei wiedergegebene Zitate können unerkannt geblieben sein.
- `gittin-passages.tsv` enthält 1.026 KI-Einzellesungen auf 27 Blattseiten. Sie umfassen alle Gemara-Positionen auf 2a (4), 2b (95), 3a (315), 3b (72), 90a (303) und 90b (152) sowie 85 ausgewählte Positionen auf weiteren Seiten. Auf 2a und 2b unterscheiden sich die Begründungen von Rabba und Rava. Auf 90a, Segment 11, liest die Schule Schammais כי in Dtn 24,1 kausal und Rabbi Akiva konditional. Die Deutung von שלח in Mal 2,16 auf 90b bleibt umstritten. Einzelne Befunde sind mit Jastrow und Levy abgeglichen.
- Die Karten erläutern getrennte Wortteile und Klammerzusätze auf 30a, 34a, 45a, 57a, 69b, 77b, 85a und 88b. Die Codes für Fragmente sind behelfsmäßig. Insbesondere דפנוי mit ergänztem Jod auf 34a, Segment 7, bleibt unsicher.
- 54.641 Positionen sind maschinelle Vorschläge. Eine menschliche Prüfung steht aus. 4.151 Analysen sind als unsicher (`-tentative`) und 6.371 als vorläufige Formanalyse (`-extra`) markiert. 223 Satzfunktionen sind ausdrücklich unsicher. Bei 6.995 Stellen zeigt die Wortkarte weitere Lesarten. Die Gruppen überschneiden sich.
- `gittin-forms.tsv` enthält 2.906 Vorschläge mit Grundform und Code und 1.191 ergänzende Glossen. Grundlage sind frühere Bavli-Karten, Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow sowie die unten genannten Bibelvergleiche für hebräische Formen. Bei 70 punktierten Formen bevorzugt `usage=term` eine Fachbedeutung, etwa „Formulartext“ für טופס und „individueller Urkundentext“ für תורף. Einzelentscheidungen und Versbelege haben Vorrang.
- `gittin_abgleich` bewahrt die Eingangslesarten. Lokale Formtabellen oder Paradigmen liefern an 11.129 Stellen einen Treffer. Bei 15.998 Stellen ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 28.638 Stellen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Beim ersten Excel-Export für Gittin verglich der zweite Algorithmus mit den damals 19 übrigen Traktaten. Die Wörterbuchhinweise werden getrennt ausgewiesen.

```sh
python app/tools/maagarim-index/build_gemara.py --gittin CACHE_DIR Gittin.sqlite
python app/tools/maagarim-index/export_pesachim.py --gittin Gittin.sqlite Gittin-Pruefung.xlsx
```

## Kidduschin 2a–82b

Die Sefaria-Ausgabe von Kiddushin enthält 59.854 Wortpositionen. Nach der allgemeinen Abgrenzung bleiben 57.097. Die 185 Bereiche in `kiddushin-quotes.tsv` nehmen weitere 1.558 Wörter aus 170 Segmenten heraus. Die Wortkarten umfassen 55.539 Positionen auf allen 162 Blattseiten. Die Wortnummern folgen auch nach Lücken dem Quelltext.

- Die fünf Wörter aus Mischna Sawim 2,2 auf 2b stehen einmal nach דתניא und einmal nach דתנן. Das Zitat über die Brüder aus Jevamot reicht von 51b, Segment 17, bis zum Ende von 52a, Segment 1. Auf 82b, Segment 4, endet die Wiederaufnahme der Mischna nach acht Wörtern. Ab תניא bleibt die Baraita erhalten. Die Einordnung von Rabbi Meirs Aussage im vorigen Segment bleibt unsicher. Weitere kurze oder frei wiedergegebene Zitate können unerkannt geblieben sein.
- `kiddushin-passages.tsv` enthält 998 KI-Einzellesungen auf 47 Blattseiten. Vollständig erfasst sind die Gemara-Positionen auf 2a (42), 2b (332), 3a (110) und 82b (220). Die übrigen 294 betreffen ausgewählte Stellen. Auf 2b zeigt בה den femininen Gebrauch von דרך, אחד den maskulinen. קידש bezeichnet auf 14a die Weihe eines Opfertiers und auf 78a die Verlobung. Einzelne Befunde sind mit Jastrow, Levy und Krauss abgeglichen.
- Die Karten erläutern auch getrennte Wortteile und Klammerzusätze. Auf 30b, Segment 10, steht das ergänzte Nun in ו[נ]לבשיה auf einer eigenen Position. Auf 81b, Segment 11, hat die Vorlage מכל[י] ליה, daneben ist מכלי להו belegt. Die Codes für einzelne Fragmente sind behelfsmäßig.
- 54.541 Positionen sind maschinelle Vorschläge. Eine menschliche Prüfung steht aus. 3.876 Analysen sind als unsicher (`-tentative`) und 5.932 als vorläufige Formanalyse (`-extra`) markiert. 245 Satzfunktionen sind ausdrücklich unsicher. Bei 6.297 Stellen zeigt die Wortkarte weitere Lesarten. Die Gruppen überschneiden sich.
- `kiddushin-forms.tsv` enthält 2.784 Vorschläge mit Grundform und Code und 921 ergänzende Glossen. Grundlage sind frühere Bavli-Karten, Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow sowie die unten genannten Bibelvergleiche für hebräische Formen. Bei 72 punktierten Formen bevorzugt `usage=term` eine Fachbedeutung, etwa „Verlobung“ für קידושין. Einzelentscheidungen und Versbelege haben Vorrang.
- `kiddushin_abgleich` bewahrt die Eingangslesarten. Lokale Formtabellen oder Paradigmen liefern an 9.648 Stellen einen Treffer. Bei 17.594 Stellen ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 28.384 Stellen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Der zweite Algorithmus lässt die Einzellesungen aus Kidduschin beim Training aus. Die Wörterbuchhinweise werden getrennt ausgewiesen.

```sh
python app/tools/maagarim-index/build_gemara.py --kiddushin CACHE_DIR Kiddushin.sqlite
python app/tools/maagarim-index/export_pesachim.py --kiddushin Kiddushin.sqlite Kidduschin-Pruefung.xlsx
```

## Seder Nesikin

Die acht Bavli-Traktate umfassen 479.505 Wortpositionen in der verwendeten Sefaria-Ausgabe. Nach der allgemeinen Abgrenzung bleiben 446.665. Die Listen `*-quotes.tsv` nehmen weitere 2.764 Wörter aus. Die folgenden vier Spalten nach „Stellen“ schließen sich gegenseitig aus. Eine menschliche Prüfung steht aus.

| Traktat | Seiten mit Gemara | Stellen | KI-Einzellesungen | Maschinelle Vorschläge mit allen Feldern | Unvollständig | Ohne Analyse |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Bava Kamma 2a–119b | 236 | 80.213 | 92 | 78.289 | 1.139 | 693 |
| Bava Metzia 2a–119a | 235 | 79.378 | 67 | 77.088 | 1.342 | 881 |
| Bava Batra 2a–176b | 349 | 83.583 | 84 | 81.112 | 1.468 | 919 |
| Sanhedrin 2b–113b | 223 | 96.146 | 127 | 93.634 | 1.509 | 876 |
| Makkot 2a–24b | 46 | 15.191 | 71 | 14.890 | 128 | 102 |
| Schewuot 2b–49b | 95 | 29.130 | 60 | 28.557 | 285 | 228 |
| Avoda Sara 2a–76b | 150 | 48.585 | 78 | 46.981 | 936 | 590 |
| Horajot 2a–14a | 25 | 11.675 | 86 | 11.430 | 89 | 70 |
| Gesamt | 1.359 | 443.901 | 665 | 431.981 | 6.896 | 4.359 |

- Die `*-passages.tsv` enthalten die einzelnen KI-Lesungen ausgewählter Anfangssegmente und des letzten Gemara-Segments jedes Traktats. In Bava Kamma 2a wechselt אבות von den Hauptkategorien der Schäden zu den Hauptarbeiten am Schabbat. In Bava Metzia 2a wird das Finden vom bloßen Sehen abgegrenzt. Bava Batra 2a und 2b diskutieren die Deutungen „Mauer“ und „Teilung“ für מחיצה.
- Sanhedrin 113b unterscheidet אָבֵד im Lehrsatz und אָבָד im Schriftzitat. In Makkot 2a stammt das eingefügte אין aus dem Formulierungsvorschlag der Gemara. In Avoda Sara 2a bleiben אידיהן und עידיהן getrennt. Horajot 2a überliefert zwei Fassungen dazu, wer den Zusatz לעשות verlangt.
- Bava Batra 158a enthält nur Mischna. In Schewuot reicht das Zitat aus Makkot von 2b bis einschließlich 3a, Segment 1. Die zusätzlichen Zitatlisten beruhen überwiegend auf dem Abgleich satzinitialer Wiederaufnahmen mit der vorangehenden Mischna und ergänzenden Einzelentscheidungen. Die Abgrenzung ist vorläufig. Kurze Übereinstimmungen können zufällig sein, freie und abschnittsübergreifende Zitate unerkannt bleiben.
- Die Formenlisten enthalten 19.369 Vorschläge mit Grundform und Code, darunter 337 mit `usage=term`, sowie 3.505 ergänzende Glossen. Grundlage sind frühere Bavli-Karten, Vokal- und Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow sowie hebräische Bibelvergleiche. Gleiche Wortformen können im Satz eine andere Bedeutung oder Funktion haben. 50.734 Stellen enthalten weitere Lesarten.
- Die Listen `*-pending.tsv` binden offene Fälle an Blatt, Segment, Wortnummer und normalisierte punktierte Form. `partial` bedeutet, dass ein Teil der Angaben fehlt, vor allem die Glosse. Bei `open` liegt keine Gemara-Lesart vor. Die Position bleibt in der Wortkarte und im Prüfexport erhalten. Der Aufbau meldet neue Lücken, veraltete Einträge und Abweichungen. Bei der Nacharbeit den Eintrag erst zusammen mit der passenden Analyse entfernen.
- Die Tabellen `*_abgleich` bewahren die Eingangslesarten. An 78.315 Positionen liefern lokale Formtabellen oder Paradigmen einen Treffer, an 139.175 ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 227.022 Positionen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Für den damaligen Excel-Export verwendete der zweite Algorithmus zehn andere Traktate. Hinweise aus Jastrow, Levy und Krauss bleiben getrennt.

Die Optionen lauten `--bava-kamma`, `--bava-metzia`, `--bava-batra`, `--sanhedrin`, `--makkot`, `--shevuot`, `--avodah-zarah` und `--horayot`. Beispiel für Bava Kamma

```sh
python app/tools/maagarim-index/build_gemara.py --bava-kamma CACHE_DIR Bava-Kamma.sqlite
python app/tools/maagarim-index/export_pesachim.py --bava-kamma Bava-Kamma.sqlite Bava-Kamma-Pruefung.xlsx
```

## Seder Kodaschim

Die neun Bavli-Traktate umfassen 363.926 Wortpositionen in der verwendeten Sefaria-Ausgabe. Nach dem allgemeinen Ausschluss von Mischna und weiteren Textteilen bleiben 330.728 Positionen. Die zusätzlichen Zitatlisten nehmen davon 1.981 aus. Die vier Spalten nach „Stellen“ schließen sich gegenseitig aus. Eine menschliche Prüfung steht aus.

| Traktat | Seiten mit Gemara | Stellen | KI-Einzellesungen | Maschinelle Vorschläge mit allen Feldern | Unvollständig | Ohne Analyse |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sewachim 2a–120b | 236 | 63.998 | 68 | 62.345 | 1.114 | 471 |
| Menachot 2a–110a | 217 | 66.743 | 68 | 64.940 | 1.344 | 391 |
| Chullin 2a–142a | 281 | 85.644 | 88 | 82.654 | 2.163 | 739 |
| Bechorot 2a–61a | 119 | 36.655 | 65 | 35.540 | 777 | 273 |
| Arachin 2a–34a | 65 | 21.836 | 62 | 21.265 | 332 | 177 |
| Temura 2a–34a | 65 | 21.349 | 53 | 20.819 | 336 | 141 |
| Keritot 2b–28b | 53 | 23.739 | 86 | 23.201 | 293 | 159 |
| Meila 2a–22a | 41 | 6.287 | 72 | 6.080 | 85 | 50 |
| Tamid 26a–32b | 12 | 2.496 | 141 | 2.259 | 62 | 34 |
| Gesamt | 1.089 | 328.747 | 703 | 319.103 | 6.506 | 2.435 |

- Die `*-passages.tsv` enthalten KI-Einzellesungen ausgewählter Anfangssegmente und des letzten Gemara-Segments jedes Traktats. In Tamid kommen die Segmente 28a,2 und 31b,11 hinzu. Sewachim und Menachot unterscheiden die Gültigkeit eines Opfers von seiner Anrechnung. In Chullin 142a ist אחר ein Beiname. In Arachin 2a stehen individuelle Geldwerte den festen Schätzwerten gegenüber. In Temura 2a bezeichnet מומר die Wirksamkeit des Austauschs.
- Keritot 28b,8 und Tamid 32b,6 zitieren Jes 54,13. Nur Keritot schließt hier das Wortspiel Kinder und Erbauer an. Die unterschiedliche Punktierung der Suffixe im Vers und in seiner Auslegung bleibt erhalten.
- Sewachim 71a und 112b sowie Tamid 30b und 31a enthalten nur Mischna. Die `*-quotes.tsv` beruhen auf dem Abgleich von Segmentanfängen mit der vorausgehenden Mischna und ergänzenden Entscheidungen am Text. In Tamid reicht das Zitat aus Middot 1,2 bis einschließlich 28a,1. Die Abgrenzung ist vorläufig. Kurze Übereinstimmungen können zufällig sein und freie Zitate unerkannt bleiben.
- Die Formenlisten enthalten 13.005 Vorschläge mit Grundform und Code, darunter 622 mit `usage=term`, sowie 2.136 ergänzende Glossen. Grundlage sind frühere Bavli-Karten, Vokal- und Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow sowie hebräische Bibelvergleiche. Der Fachwortschatz bevorzugt bei מנחה die Bedeutung „Speiseopfer“. Auch punktgleiche Formen können im Satz eine andere Bedeutung haben. An 36.766 Stellen sind weitere Lesarten erfasst.
- Die `*-pending.tsv` unterscheiden fehlende Analysen (`open`) und unvollständige Vorschläge (`partial`). Wortlaut und Adresse werden beim Aufbau gegen die Quelle geprüft. Ein aufgelöster Eintrag muss zusammen mit der neuen Analyse aus der Liste entfernt werden. Die Tabellen `*_abgleich` bewahren die Eingangslesarten.
- An 53.500 Positionen findet sich ein Treffer in lokalen Formtabellen oder Paradigmen, an 112.161 eine vergleichbare Grundform in Maʾagarim. Die Gruppen überschneiden sich. An 163.466 Positionen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen. Der damalige Excel-Export nutzte für den zweiten Algorithmus nur noch Niddah. Jastrow, Levy und Krauss liefern getrennte Suchhinweise.

Die Optionen lauten `--zevachim`, `--menachot`, `--chullin`, `--bekhorot`, `--arakhin`, `--temurah`, `--keritot`, `--meilah` und `--tamid`. So lässt sich Tamid erzeugen und exportieren.

```sh
python app/tools/maagarim-index/build_gemara.py --tamid CACHE_DIR Tamid.sqlite
python app/tools/maagarim-index/export_pesachim.py --tamid Tamid.sqlite Tamid-Pruefung.xlsx
```

## Toharot · Niddah 2a–73a

Niddah ist der einzige Traktat dieses Seders mit Gemara im Bavli. Die verwendete Sefaria-Ausgabe enthält 51.636 Wortpositionen. Die allgemeine Abgrenzung lässt 48.047 übrig. Weitere 970 stehen in `niddah-quotes.tsv`. Die vier Gruppen in der Tabelle schließen sich gegenseitig aus.

| Prüfstand auf 143 Blattseiten | Wortstellen |
| --- | ---: |
| KI-Einzellesungen im Satz | 332 |
| Maschinelle Vorschläge mit allen Feldern | 45.682 |
| Unvollständige Vorschläge | 687 |
| Ohne Analyse | 376 |
| Gesamt | 47.077 |

- `niddah-passages.tsv` erfasst den ersten Diskussionsabschnitt aller zehn Kapitel auf 2a, 13a, 21a, 31b, 40a, 48a, 54b, 57b, 59b und 64b, die Fortsetzung auf 2b, weitere Einzelstellen auf 51b und 72b sowie die beiden letzten Segmente auf 73a. Die menschliche Prüfung steht aus.
- Auf 2b,5 bezeichnet חָסַר die Veränderung des Wasserstands und חָסֵר den gegenwärtigen Mangel. Auf 51b,7 geht es bei שֶׁבֶת um Dill. Auf 73a,15 bleiben die Lesung הֲלִיכוֹת in Hab 3,6 und der Auslegungsvorschlag הֲלָכוֹת getrennt.
- Die Zitatliste verbindet den Abgleich von Segmentanfängen mit Entscheidungen am Text. Auf 2b,2 folgt nach דתנן ein Zitat aus Mikwaot 2,2. Der Text aus Niddah 10,8 auf 72b,9 setzt sich bis 72b,10 Wort 3 fort. Mit מאי לאו beginnt die Rückfrage. Zitatgrenzen sind vorläufig, besonders bei verkürzten oder abweichend überlieferten Fassungen.
- `niddah-forms.tsv` enthält 1.902 Formvorschläge einschließlich 119 Einträgen mit `usage=term` sowie 284 ergänzende Glossen. Grundlage sind frühere Bavli-Karten, Vokal- und Schreibvarianten, Präfixvergleiche, Kurzglossen nach Levy und Jastrow sowie hebräische Bibelvergleiche. Gleiche Wortformen können im Satz andere Bedeutungen haben. 5.533 Stellen haben weitere Lesarten.
- `niddah-pending.tsv` bindet `partial` und `open` an die ursprünglichen Adressen und punktierten Wörter. `niddah_abgleich` bewahrt die Eingangslesarten. An 7.362 Positionen liefern lokale Formtabellen oder Paradigmen einen Treffer, an 14.382 ist die Grundform mit Maʾagarim vergleichbar. Die Gruppen überschneiden sich. An 25.369 Stellen fehlt beides. Die Grammatiken wurden für diesen Durchgang nicht neu durchgesehen.
- Der Zweitvergleich für Niddah verwendet 10.395 Einzellesungen aus den anderen 35 Traktaten mit Passagenlisten. Bei 22.685 Positionen stimmen Grundform und Code überein. Das ist ein maschineller Vergleich mit teilweise gemeinsamen Quellen.

```sh
python app/tools/maagarim-index/build_gemara.py --niddah CACHE_DIR Niddah.sqlite
python app/tools/maagarim-index/export_pesachim.py --niddah Niddah.sqlite Niddah-Pruefung.xlsx
```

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
