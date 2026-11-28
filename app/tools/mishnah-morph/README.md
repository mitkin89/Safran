# Mischna-Morphologie: Seder Seraim und Berakhot-Prüfstand

Die Wortkarten sind für alle elf Traktate von Seder Seraim in der ausdrücklich
benannten, vokalisierten Be’eri-Ausgabe nach Kaufmann A50 verfügbar.
`zeraim-context-review-1.md` dokumentiert den anschließenden Satzkontextdurchgang
mit 262 beleggebundenen Entscheidungen und den damaligen Gesamtzahlen.
[`krauss-cards-1.md`](krauss-cards-1.md) dokumentiert den ersten ergänzenden
Satz von acht Krauss-Lemmata an 16 konkreten Textstellen mit Kurzbedeutungen,
Artikelverweisen und ausdrücklich Krauss zugeschriebenen Herkunftsangaben.
`zeraim-dictionary-review.md` dokumentiert den systematischen Stichwortabgleich
mit Jastrow, Levy und Krauss sowie die redaktionellen Einzelentscheidungen.
`zeraim-review.md` dokumentiert Abdeckung und Grenzen des neuen Kandidatenbestands;
`zeraim-maagarim-review.json` hält die gezielten Ma’agarim-Prüfungen fest.
[`accordance-peah-1.md`](accordance-peah-1.md) dokumentiert den ersten gezielten
Accordance-Bildabgleich: 19 Wortpositionen in Peah 1:2–6, darunter 16 zuvor
unbestimmte Positionen. Das 50-Bilder-Inventar ist kein vollständiger Wortvergleich.
[`accordance-zeraim-progress.md`](accordance-zeraim-progress.md) hält das noch
offene Gesamtziel bis Ende Seraim fest: vollständiges Inventar von 1.080 Bildern,
der laufende Stand der kapitelweisen Einzelentscheidungen steht im verlinkten Bericht.
[`accordance-rabbinic-review.md`](accordance-rabbinic-review.md) dokumentiert die
Quellenbeschränkung auf rabbinische Lexika und die unabhängigen Nachkontrollen.
`accordance-reviews.json` registriert ausschließlich fertig geprüfte Belegdateien.
Nach Ergänzungen werden `build-zeraim.cjs`, `dictionary-audit.cjs` und
`build-accordance-state.cjs` in dieser Reihenfolge ausgeführt. Der letzte Schritt
aktualisiert Bildverweise, Fortschrittsdatei und Bericht ohne private Bilddateien
oder erneute Netzabfragen. Rohreferenzen aus OCR sind Suchkandidaten; bei
abweichender Zählung nennt jede Entscheidung ihre tatsächliche Bildreferenz.
Andere Seder und andere Editionen erhalten daraus keine Bestimmungen.

Der folgende ausführliche Prüfstand betrifft weiterhin ausschließlich die
**neun Kapitel / 57 Mischnajot von Mischna Berakhot**. Seine kontextbezogenen
Korrekturen werden nicht auf gleich geschriebene Wörter anderer Traktate übertragen.

2.159 laufende Wortpositionen sind an 941 normalisierte Wortformen gebunden.
1.643 Positionen haben einen Analysekandidaten, 516 mehrere Alternativen.
Die 941 Schriftformen verweisen auf 968 mögliche Analysebestände, da einzelne
Vorkommen inzwischen kontextbezogen unterschieden werden.
Diese Zahlen bezeichnen **Abdeckung, keine Genauigkeit**. Kein Datensatz wird
als vollständig kontextuell geprüft oder als Accordance-validiert ausgegeben.
Die Grammatikregeln allein können syntaktische und lexikalische Mehrdeutigkeit
nicht auflösen.

## Grundlage

- M. H. Segal, *A Grammar of Mishnaic Hebrew*, Oxford 1927, hochgeladener Nachdruck.
- Miguel Pérez Fernández, *An Introductory Grammar of Rabbinic Hebrew*, übers.
  John Elwolde, Brill 1997.

`nominal-sources.md` und `verbal-sources.md` dokumentieren die an den beiden
PDFs geprüften Regeln mit gedruckten Seiten, Abschnitten und PDF-Seiten.
`grammar-sources.json` hält die Buchidentitäten und Dateifingerprints fest.
Die Bücher und ihre Texte werden nicht mitgeliefert. Regeln und lexikalische
Analysen sind eigene Implementierungen grammatischer Fakten.

`lexical-review-a.json` und `lexical-review-b.json` ergänzen eigene Vorschläge
für die anfangs offenen Wortformen anhand des vokalisierten Berakhot-Kontexts.
Sie sind Formkandidaten; wenn eine Form verschiedene Funktionen haben kann,
bleiben Alternativen erhalten. Die Ausgangsformen aus Safrans hebräischem
Bavli-Lexikon dienen zusätzlich als lexikalische Hinweise. Dessen Status
`reviewed`, aramäische Bestimmungen, syntaktische Rollen und kontextuelle
Anmerkungen werden **nicht** als geprüfte Mischna-Tags übernommen.

## Verfahren

1. Die ursprünglichen Textdateien bleiben unverändert. Auch die Vokalzeichen,
   Formatierung, Korrekturen, Verweislinks und Fußnoten bleiben bestehen.
2. Redaktionelle `<small>`-Zählungen, Fußnoten und erkannte Bibelverweise werden
   nicht als Wörter analysiert. Die Originalpositionen der laufenden Wörter
   werden bewahrt, auch über Formatierungsgrenzen hinweg.
3. Ein Wortformenlexikon liefert Kandidaten. Präfixzerlegung und ־ים/־ין-Varianten
   werden nur mit einer belegten Restform verbunden. Aus einer Endung allein
   wird kein Lexem und aus einem sichtbaren Präfix kein sicherer Binyan erfunden.
4. Mehrere passende Analysen bleiben mehrere. Partizip bezeichnet eine Form,
   nicht automatisch die syntaktische Gegenwart. Schwache Wurzeln werden aus
   konkreten Lexemformen gewonnen, nicht aus einer beliebigen Dreier-Restfolge.
5. Das Wortfenster kennzeichnet die Bestimmung als maschinellen Vorschlag,
   erklärt Alternativen und zeigt auf Wunsch die Grammatikstellen. Die Tabelle
   belegter Formen zählt tatsächliche Vorkommen mit möglicher Lemmazuordnung,
   keine erzeugten Paradigmen und keine gesicherte Lemmafrequenz.

Die Codes nutzen das vorhandene H/OSHB-Merkmalsinventar als technische
Darstellung; es ist keine Wörterbuchquelle. Für die Mischna werden keine
biblischen Wörterbücher, OSHB-Lemmaglossen oder biblischen Formkandidaten verwendet.
Lexikalische Quellen sind Jastrow, Levy, Krauss und Ma’agarim.

## Bindung an den Text

Die vollständige `SHA-256(JSON.stringify(doc.text))` muss zum Quellstand passen.
Zusätzlich werden alle Wortpositionen einschließlich ihrer Vokalzeichen mit
dem jeweiligen Mischna-Abschnitt verglichen. Veränderte Fassungen, zusätzliche
Wörter, ausgelassene Wörter oder andere Vokalisierungen erhalten keine bloße
Positionszuordnung. Dies gilt auch für die andere, diplomatische Transkription
des Digital-Mishnah-Berakhot-Piloten.

## Lokaler Accordance-Abgleich

Die vom Nutzer genannte Referenz ist MISH-T 4.3 (Kaufmann A50). Ihr Textstand
und ihre getrennten Präfix-/Suffixeinheiten unterscheiden sich von der
Be’eri-Lesefassung. Eine gemeinsame Stellenzahl allein genügt daher nicht.

Die lesbaren Screenshots decken **Berakhot Kapitel 1–9 vollständig** ab:
57 Mischnajot und alle 2.159 Quellwortpositionen sind untersucht. Ein בין
steht nur bei Be’eri, fünf Stellen haben abweichenden Wortlaut. Von den 2.153
grammatisch vergleichbaren Positionen besitzen 1.885 einen Kandidaten, der zu
den sichtbaren Referenzmerkmalen passt. 268 strenge Unterschiede sind
verzeichnet. Dies sind weder eine Genauigkeitsquote noch 268 nachgewiesene
Fehler: Lemma-, Wurzel-, Wortart- und Segmentierungskonventionen sowie
widersprechende Vokalisationen müssen gesondert bewertet werden.

Vier Suffixpositionen sind durch zusätzliche Wortdetails bestätigt.
205 Positionen haben keinen separat sichtbaren Suffix-Tag; diese Suffixe
sind nicht einzeln extern bestätigt. Wie vereinbart bleiben die drei
מצותן-Vorkommen nur auf Formebene bestätigt. Wiederholte Abbildungen von
8:8 zählen einmal. `comparison-summary.json` dokumentiert alle 57 Einheiten
und die offenen Unterschiede; der kommerzielle Referenzexport bleibt privat.

Die eigenen Review-Dateien erklären die Änderungen. Es gibt 149 genau
positions- und quellwortgebundene Kontextverfeinerungen. Lexikalische Regeln
korrigieren Pilpel דקדק, das Plurallemma מים und die bekannte Zahl שִׁשָּׁה
(statt falscher ש/ש/יהוה-Zerlegung). Bei gleichen Vokalen und eindeutigen
Formen sollen geprüfte geschlossene Zahlwörter nicht erneut als relative
Präfixketten zerlegt werden. Das ist keine pauschale Übertragung aller
Berakhot-Korrekturen auf andere Traktate.

Demonstratives אותו/אותה vor einem Nomen wird in den entsprechenden
Kontexten vom Akkusativzeichen mit Objektsuffix getrennt. Bei שגרה,
נזכר und זקנה bestimmen Quellvokalisation und Satzkontext die eigene
Analyse; abweichende Referenztags werden nicht blind übernommen.
Die übrigen offenen Genus-, Wurzel- und Segmentierungsfragen bleiben sichtbar.

`lexical-adjudication.md` führt die anschließende Bewertung durch Grammatiken,
die lokalen Jastrow-/Levy-Artikel und Ma’agarim zusammen. Jastrows ausdrücklicher
femininer Plural korrigiert התפילין an zwei Positionen; konkurrierende Angaben
bei פת und verschiedene Vokalisierungen von שגרה bleiben ausdrücklich erfasst.
`maagarim-review.md` dokumentiert auch abweichende Abschnittsreihenfolge und
Grenzen der dort sichtbaren Merkmale. Der ursprüngliche Accordance-Vergleich
bleibt als eigener Prüfstand erhalten.

## Bewertung von Konventionsunterschieden

`convention-assessment.json` bewertet **47 der 268 aktuellen strengen Unterschiede**
gesondert: 33 Negationspartikel-/Adverb-Tags bei אין, sechs ausgewählte
Adjektiv-/Substantiv-Klassifikationen und acht belegte Lemma-/Schreibvarianten.
Dieser begrenzte Konventionstest erklärt 221 der aktuellen strengen Unterschiede
nicht. Deren vollständige Prüfung ist im folgenden Reststellen-Review dokumentiert.
Die Bewertung ändert weder die strenge Vergleichszahl noch die Wortanalyse.
Sie bestätigt nur die angegebenen lesbaren Merkmale: fehlende Suffix-Tags
bleiben unbestätigt, und ein passender Kandidat macht Alternativen nicht falsch.

Die Negationspartikel ist bei Pérez Fernández 1.6, S.19, ausdrücklich belegt;
Segal §374(viii), S.181, erklärt substantivierte Adjektive/Partizipien.
Lemma-Aliasse gelten nur an den einzeln benannten, lexikalisch geprüften
Positionen. Es gibt keine pauschale Gleichsetzung aller Nomina und Adjektive
und keine globale Entfernung von Matres lectionis. Genus, Numerus, Status,
Stamm und lesbare Suffixmerkmale müssen nach der begrenzten Zuordnung
weiterhin passen. Die Regressionstests prüfen auch widersprechende Merkmale.

Reproduzieren mit der privaten, ausgerichteten Referenz:

```sh
node tools/mishnah-morph/adjudicate-conventions.cjs /path/to/private-aligned-reference.json
```

Die Wortkarten zeigen zusätzliche kurze Bedeutungen. Eigene Glossen sind
redaktionell gekennzeichnet. Ein biblischer Wörterbuch-Fallback ist ausdrücklich
ausgeschlossen. Weitere Nachschlageaktionen sind auf die rabbinischen
Wörterbücher Jastrow, Levy und Krauss beschränkt. Fehlende Einträge erhalten keine erfundene
Übersetzung. Diese Bedeutungen sind keine geprüfte Kontextübersetzung.

Das Vergleichswerkzeug akzeptiert eine **private**, zuvor ausdrücklich
zugeordnete Referenzdatei:

```sh
node tools/mishnah-morph/compare.cjs /path/to/private-aligned-reference.json
```

Schema: `module: "MISH-T"`, `version: "4.3"`, `title: "Mishnah Berakhot"`,
`rows: [{ref, word, lemma, morph, token?}]`. `ref` ist z.B. `1:1`, `token` eine
1-basierte Position nach der Pilot-Wortdefinition. Bei ausdrücklich geprüftem
Schriftunterschied kann `sourceWord` den zugehörigen Be’eri-Wortlaut benennen.
Die Referenzcodes sind zuvor in das verwendete Merkmalsinventar zu übertragen.
Alternativ akzeptiert `parts` einzeln gelesene Merkmale pro Morphem.
`unreadable: true` markiert nicht geprüfte Tags. Expliziter Artikel hinter einer
Präposition und verschmolzener Präpositionsartikel gelten dabei als äquivalent;
fehlende Artikel werden nicht hinzugedichtet. Lemma-Vokalzeichen werden für
diesen Merkmalsvergleich entfernt, Wortvokalzeichen für die Textzuordnung
bleiben hingegen streng bindend.

Das Werkzeug vergleicht ausschließlich gelieferte Merkmale; fehlende
nachgestellte Merkmale eines Teilcodes werden nicht ergänzt. Ein kompatibler
Kandidat ist keine bestätigte eindeutige Bestimmung. Fehlende Tags, doppelte
Wortformen ohne Position und nicht zugeordnete Texte werden gesondert gemeldet;
es findet keine proportionale oder stille Konsonantenangleichung statt.

Kommerzielle Exporte bleiben außerhalb des Repositorys. Sie werden weder in
den Generator eingelesen noch mit Safran verteilt.

## Erzeugen und prüfen

```sh
node tools/mishnah-morph/build.cjs
node --test tests/mishnah-morph.test.js
SAFRAN_SMOKE_MISHNAH_MORPH=1 electron tests/electron/smoke.cjs
```

Die Tests prüfen Textfingerprint, alle 57 Abschnitte und 2.159 Positionen,
Vokalisation, unveränderte Quelltexte, Wörterbuch-Lemmata, beobachtete Formen,
Alternativen, den offenen Analysefall, Verweislinks und Quellenabweichungen.
Diese technischen Prüfungen ersetzen keine philologische Tag-für-Tag-Prüfung.

## Vollständige Prüfung der 226 Reststellen

`full-review-226.json` und `full-review-226.md` dokumentieren jede der 226
Ausgangspositionen nach dem vorherigen 47-Stellen-Durchgang, gruppiert in
135 explizit begründete Fälle: 167 Konventionsunterschiede, 42 beleggestützt
beibehaltene Analysen, sieben korrigierte Positionen und zehn unentscheidbare
Positionen. Kein Eintrag bekommt eine pauschale Standardentscheidung.

Korrigiert sind fünf חיים-Lemmata, בראשית als lexikalisiertes Schöpfungsnomen
und die nominale/adjektivische Constructus-Alternative bei גיבור החיל.
Fünf Positionen passen dadurch zusätzlich zum strengen Referenzvergleich;
dieser steht jetzt bei 1.885 kompatiblen Kandidaten und 268 Unterschieden.
Die restlichen strengen Unterschiede sind damit geprüft, aber nicht automatisch
Fehler oder vollständig extern bestätigte Wörter. Besonders die zehn offenen
Lesarten-/Genus-/Statusfragen und fehlende Suffixangaben bleiben sichtbar.

Die Regressionstests prüfen alle 226 eindeutigen Stellen, den Textfingerprint,
die Vorher-/Nachher-Zuordnung und die Vollständigkeit der Entscheidungen.

## Kaufmann: Moed und Naschim

`complete-moed-nashim.cjs --seder=moed` ergänzt ausschließlich bisher leere
Wortkarten. `--seder=nashim` ist der anschließende Durchgang. Die explizite
Seed-Liste steht in `moed-nashim-seed-sources.json`; Entwurfsdateien außerhalb
dieser Liste werden nicht eingelesen. Wörterbuchbelege stammen ausschließlich
aus Jastrow, Levy und Krauss. Die Ergänzung ist eine vorläufige Analyse, keine
neue Bestätigung durch Accordance.

Positionsentscheidungen sind an Quellhash, Referenz, Token und Wort gebunden.
Eine Analyse mehrerer Quellteile setzt eine eindeutige vorhandene
Interlinear-Verknüpfung und passende zusammengefügte Konsonanten voraus.
Die Teile bleiben im Text getrennt; die Wortkarte benennt die gemeinsame
Analyse ausdrücklich. Nicht lesbare oder uneindeutige Fragmente bleiben offen.
Ein Wörterbuchhinweis auf Genus allein belegt keine Wortart: solche Karten
tragen `partialFeatures`, den neutralen Code `H` und eine sichtbare
Teilbestimmung statt einer vollständigen Nomenanalyse.

`moed-nashim-morphology-baseline.json` fixiert die Ausgangsdateien auf Commit
`0374c0a`. Der Ergänzungsbericht und die unabhängige Moed-Prüfung binden die
endgültigen Dateihashes. Quelltext, Punktierung, Wortgrenzen, Quellen-IDs,
Transferdaten, Interlinear und sämtliche vorher vorhandenen Analysen bleiben
unverändert. Vorherige Prüfberichte beschreiben ihre jeweiligen historischen
Dateistände; der neue Bericht ersetzt deren Morphologie-Zählungen für Moed.

Moed enthält nach diesem Durchgang 9.068 ergänzte Karten, davon 2.047 reine
Teilbestimmungen; 3.477 Karten bleiben offen. Der anschließende Vergleich
erfasst sichtbare Accordance-Lex-/Tag-Angaben getrennt vom Entwurf. Fehlende
Bildbereiche und nicht sichtbare Merkmale gelten nicht als geprüft.

```sh
node tools/mishnah-morph/complete-moed-nashim.cjs --seder=moed
node --test tests/mishnah-moed-nashim-morphology.test.js tests/kaufmann-zeraim-accordance.test.js
```

Der laufende Bildabgleich verwendet getrennte Dateien
`accordance-moed-current-*-observations.json`. Der schreibgeschützte Vergleicher
prüft zuerst Bildhash und Drive-ID gegen den lokalen Downloadindex, dann
Textfingerprint, Referenz, Quellwort-ID und die tatsächliche Token-Spanne.
Fehlende, geteilte oder anders geschriebene Wörter werden nicht durch einen
ähnlichen Kandidaten ersetzt. Wiederverwendete frühere Bildbeobachtungen
bleiben von neuen Bildlesungen unterscheidbar.

```sh
node tools/mishnah-morph/compare-current-accordance.cjs --image-index=/path/to/full-download-index.json --draft-commit=7c432dc
node --test tests/mishnah-current-accordance-comparison.test.js
```

Der Bericht `moed-current-accordance-comparison.json` bindet Eingabedateien und
Entwurfshashes und listet auch unbeobachtete Quellpositionen. Der maschinelle
Vergleich betrifft ausdrücklich nur ablesbare Merkmale des lexikalischen
Hauptteils. Präfixe, Suffixe, Lemmagleichsetzung, Genuskonventionen und
Zahlwortkonventionen benötigen gesonderte Kontextprüfung. „Kompatibel“ ist
deshalb keine vollständige Bestätigung einer Wortanalyse. Die Beobachtungen
und die Vergleichsergebnisse verändern keine Wortkarten oder Quelltexte.
`--draft-commit` bindet den Vergleich an den eingefrorenen unabhängigen
Moed-Entwurf; spätere Korrekturen können dadurch nicht nachträglich als
ursprüngliche Übereinstimmung erscheinen. Ohne diese Option werden die
aktuellen Dateien mit ihren jeweiligen Hashes verglichen. Die separate
Lexemspalte prüft lediglich, ob ein Kandidatenlemma unter den sichtbaren
Konsonantenkomponenten vorkommt; sie bestätigt keine Homonymbedeutung.

`counts` zählt Beobachtungszeilen, einschließlich überlappender Aufnahmen.
`uniquePositions` fasst dieselbe Quellwort-ID dagegen genau einmal zusammen.
Unterschiedliche Ergebnisse bleiben als gemischter Prüfstand sichtbar;
widersprechende ablesbare Referenzmerkmale werden separat ausgewiesen.
Weder überlappende Bilder noch wiederholte Altbelege erhöhen somit die
behauptete Wortabdeckung. Der eingefrorene Entwurf und die Rohbeobachtungen
bleiben die reproduzierbaren Eingaben des Vergleichs.
`positionsWithGroupOnlyObservation` bezeichnet sichtbar belegte Wortgruppen,
deren Fragmente keine Einzelwortbestimmung erhalten. Mit `--output=/pfad/...`
und `--summary-output=/pfad/...` können der ausführliche reproduzierbare Bericht
und eine kompakte Zusammenfassung mit dessen Hash getrennt gespeichert werden.

Der verfügbare Moed-Bilddurchgang ist bis zum Traktatende erfolgt.
`moed-current-accordance-comparison-summary.json` dokumentiert 29.023
Rohbeobachtungen an 26.513 unterschiedlichen Quellpositionen und 666 tatsächlich
referenzierte Originalbilder. Für 1.234 der 27.747 diplomatischen Positionen
liegt keine dort gebundene Bildbeobachtung vor: dazu gehören echte Bildlücken,
Varianten, Quellfragmente und Marker. Die Rohlesung sowie fünf nach erneuter
Bildprüfung verbliebene editoriale Tag-Alternativen sind getrennt dokumentiert.
Dies bestätigt keine vollständige Wortmorphologie oder Manuskriptvokalisation.
`accordance-moed-current-raw-tag-disagreement-queue.json` bewahrt die ursprüngliche
Liste der 47 Nachlesefälle als Eingabe der Adjudikationsdateien. Diese historische
Liste ist kein aktueller offener Fehlerzähler. Der aktuelle strukturelle
Prüfstand steht in `accordance-moed-current-independent-structure-qa.json`;
ältere Einzel-QA-Berichte sind an ihren jeweiligen damaligen Ledgerhash gebunden.

Der Ma’agarim-Bestand ist in `maagarim-existing-coverage-inventory.md`
zusammengefasst. `moed-maagarim-followup-pending.json` ist ausdrücklich eine
noch nicht abgefragte Forschungsliste; sie zählt weder geprüfte Wörter noch
bewiesene Fehler.

Für Naschim ist der unabhängige Entwurf in `2cc7eaa` eingefroren:
29.136 lexikalische Karten, 11.451 zuvor leere Karten ergänzt, davon 1.708
mit ausschließlich partiellen Analysen; 3.094 Karten bleiben unbestimmt.
Das unabhängige Audit prüft alle sieben Quellkerne gegen `0374c0a`, alle
14.591 zuvor vorhandenen Karten unverändert und 10.789 neue rabbinische
Wörterbuchverweise anhand der tatsächlichen Artikelbytes. Dies ist keine
Accordance- oder Ma’agarim-Bestätigung. Die Bildlesung verwendet eigene
`accordance-nashim-current-*-observations.json` und verändert den Entwurf nicht.

```sh
node tools/mishnah-morph/compare-current-accordance.cjs --seder=nashim --image-index=/path/to/full-download-index.json --draft-commit=2cc7eaa
```

Der verfügbare Naschim-Bilddurchgang reicht nun durch alle sieben Traktate.
Der kompakte `nashim-current-accordance-comparison-summary.json` bindet die
Rohlesungen an den unveränderten Entwurf `2cc7eaa` und an die tatsächlich
referenzierten Originalbild-Hashes. Die zugehörige unabhängige Strukturprüfung
steht in `accordance-nashim-current-independent-structure-qa.json`.
Wortgruppen zählen nur als Gruppenbelege; Ankerzeilen, einzelne Quellpositionen
und Positionen ohne Beobachtung werden nicht miteinander gleichgesetzt.
Abgeschnittene Schlussabschnitte bleiben offen, etwa Jevamot 16:7 nach Index80
und Sotah 9:15 nach Index80. Das folgende Bild beginnt jeweils bereits einen
anderen Traktat. Es wurde kein fehlender Text anhand bekannter Formulierungen
oder des Morphologieentwurfs als Accordance-Beleg ergänzt.

Die Erstlesungen wurden zusätzlich unabhängig stichprobenweise nachgelesen;
belegte Ablesefehler sind an den Rohbeobachtungen korrigiert und dokumentiert.
Gedruckte Alternativen bleiben bestehen, insbesondere Ketubot 3:8/19:
Original149 zeigt `{קטנה}`, Original150 `נערה`. Dies ist kein Grund, eine der
beiden tatsächlichen Anzeigeformen zu verbergen. `humanValidated:false` gilt
auch nach der unabhängigen KI-Nachlesung.

`build-moed-maagarim-followup.cjs --seder=nashim` erzeugt die eigene, ausdrücklich
ungeprüfte Naschim-Folgeliste. Dabei werden die eingefrorenen Buchbytes sowie
Vergleichs-, Ledger- und Bildindex-Hashes kontrolliert; Moed-Dateien werden nicht
überschrieben. Die fünf neu tatsächlich abgefragten Moed-Einzelbelege stehen
separat in `moed-maagarim-priority1-initial-evidence.json`. Eine vorbereitete
Folgeliste ist keine abgeschlossene Ma’agarim-Prüfung.

## Kodaschim: unveränderte diplomatische Grundlage

Alle elf Kodaschim-Traktate liegen als eigene Kaufmann-Arbeitsausgabe ohne
zusätzliche Punktierung vor. Die Grundlage `9968f08` friert 582 Einheiten,
31.065 diplomatische Quellpositionen und 31.042 lexikalische Formen ein.
`tools/mishnah/kodashim-kaufmann-scaffold-independent-audit.json` prüft die
Originaleinheiten einschließlich Offsets, Annotationen, Lückenzeichen und
Wortgrenzen. 24 Quellwörter haben keinen lexikalischen Token; ein Wort enthält
zwei. Diese Abweichungen bleiben explizit erhalten. Keine Be’eri-Vokale und kein
synthetischer Accordance-Text wurden importiert.

`complete-kodashim.cjs` ergänzt ausschließlich zuvor leere, eindeutig 1:1
zugeordnete Karten aus der rabbinischen Lexikon-/Grammatikengine. Der eingefrorene
Baseline-Hash, alle Quellidentitäten und tatsächlichen Wörterbuchartikel werden
vor dem Schreiben geprüft. Es gibt keine Gruppeninferenz oder Übertragung einer
Bestimmung auf diplomatische Fragmente. `kodashim-morphology-completion-summary.json`
und `kodashim-morphology-independent-post-write-audit.json` dokumentieren:
18.181 ergänzte lexikalische Formen und ebenso viele Quellkarten, davon 3.503
mit ausschließlich partiellen Merkmalen. 12.861 lexikalische Formen bzw.
12.884 diplomatische Quellkarten bleiben unbestimmt. Die 12.885 Restrecords
sind wegen des 1:n-Falls keine Zahl unterschiedlicher Quellwörter.

Der ausführliche reproduzierbare Änderungsbericht ist per SHA in der kompakten
Zusammenfassung gebunden; die Karten selbst bewahren ihre Kandidaten und Belege.
Eine Wiederholung erfolgt in einem isolierten Checkout mit den unveränderten
Scaffold-Dateien aus `9968f08` und den gebundenen aktuellen Werkzeugen. Der
Scaffold-Builder ist die anfängliche Grundlage und darf nicht nachträglich als
Ersatz für die ergänzten Karten ausgeführt werden. Der Adapter verweigert
abweichende Baseline-Bytes und bestehende geprüfte Analysen.

Die App zeigt diese Ausgabe als „Digital Mishnah · Kaufmann · ohne ergänzte
Punktierung“. Interlinear- und Wortkartenzugriff verwenden dieselben Quell-IDs;
der interne Arbeitsansichtsstatus ist von `vocalized:false` getrennt. Der
Publikationsgenerator prüft die vollständige diplomatische HTML-Projektion
gegen den Quellhash. Die Morphologiekandidaten sind keine bestätigte
Kontextanalyse und kein abgeschlossener Accordance-/Ma’agarim-Abgleich.

Der ursprüngliche Bildbestand enthielt Zevachim und nur einen Teil von
Menachot. Eine erneute Drive-Abfrage ergab inzwischen 2.044 vollständig geladene
Dateien: darunter 589 Kodaschim-Originale1266–1854, mit allen elf Traktaten.
`kodashim-accordance-expanded-image-inventory.json` hält die tatsächlich
angesehenen Traktatgrenzen und die unabhängig geprüften Bildbytes fest.
Der verfügbare Bilddurchgang ist abgeschlossen: 589 Originale wurden frisch
visuell gelesen. `kodashim-accordance-image-reading-pass.json` prüft die
vollständige Union ihrer Lesemetadaten und Originalbytes. Dateien, gelesene
Bildzeilen und zugeordnete Quellpositionen bleiben getrennte Zählungen. Historische
Einzelberichte über sechs damals fehlende Menachot-Bildnummern bleiben
Snapshots; neue Nachtragsledger bearbeiten die inzwischen vorhandenen Bilder. Die unabhängigen Bildlesungen bleiben separate
`accordance-kodashim-current-*-observations.json` mit eigenem Prüfstand.

Die Keritot-Grundlage hat eine bereits im Primärtranskript erklärte Quellenlücke:
Nach 3:7 notiert die Digital-Mishnah-TEI ausdrücklich „Page missing with mKer
3:7-5:2, ca 700 words“. Es gibt dort keine anders nummerierten Kapitel-4-IDs.
Die unabhängige Neu-Extraktion reproduziert alle 36 vorhandenen Einheiten exakt.
`tools/mishnah/kodashim-keritot-primary-source-gap-audit.json` dokumentiert
gepinntes und aktuelles GitHub-Original, Dateihashes, Notiz und Gegenprüfung.
Die physische Seitenlücke ist hier ein zitierter Herausgeberbefund, keine neu
von uns bestätigte Manuskriptlesung. Fehlender Kaufmann-Text wird weder aus
Be’eri noch aus Parma/Cambridge in die Kaufmann-Grundlage eingesetzt.


Der abschließende Kodaschim-Vergleich bindet 23 Rohledger und 27.276
Beobachtungszeilen an den unveränderten Entwurf `c0268bf`. Von 31.065
diplomatischen Quellpositionen haben 25.900 einen Bildbeleg: 25.745 individuell
und 155 nur innerhalb einer expliziten Wortgruppe. 5.165 Positionen bleiben ohne
zugeordneten Bildbeleg. Die 579 in gebundenen Beobachtungen referenzierten
Originale sind eine Teilmenge aller 589 gelesenen Bilder; reine Wiederholungs-,
ungebundene oder abgeschnittene Abschnitte werden nicht als neue Wortbelege
erfunden. `kodashim-current-accordance-comparison-summary.json` hält den
reproduzierbaren Gesamtvergleich fest; die unabhängige Struktur-QA und der
separate Audit aller elf unveränderten Modulbytes melden keine Bindungsfehler.

Bei überlappenden Einzelwortbelegen bleibt nach frischer Nachlesung genau ein
roher Tagwiderspruch: Arakhin 7:4/18 `נתנים` ist in Original1639 mit `qal`, in
Original1640 mit `nif` markiert. Beide Anzeigen bleiben erhalten. Die
entsprechenden unabhängigen Nachlesungen dokumentieren ebenso korrigierte
Ablesefehler und unveränderte gedruckte Auffälligkeiten. Ein Tagvergleich
prüft nur die sichtbaren Kopfmerkmale; er bestätigt weder sämtliche Präfixe
und Suffixe noch den Wörterbuchsinn oder die Manuskriptvokale.

`humanValidated:false` bleibt durchgehend bestehen. Der verfügbare
Accordance-Bilddurchgang ist kein vollständiger Manuskript- oder
Ma’agarim-Abgleich. Die sechs tatsächlich neu abgefragten Naschim-Stellen
stehen separat in `nashim-maagarim-priority1-initial-evidence.json`; die
vorbereiteten Folgelisten sind weiterhin keine geprüften Korpusabfragen.

## Übertragung der erfassten Morphologie auf die Wortkarten

`transfer-accordance-to-cards.cjs --write` überträgt die positionsgebundenen
Lex-/Tag-Ablesungen aus den eingefrorenen Moed-, Naschim- und Kodaschim-
Vergleichen auf die Karten aller 30 Traktate. Die neue Eigenschaft
`accordanceMorphology` enthält die sichtbare Bestimmung einschließlich
Quellwort-ID, Bildhash, Drive-ID, Roh-Lexem/-Tag und Prüfstand. Sie erscheint
als vorrangige Wortbestimmung in der App; die Herkunft ist unter „Quelle und
Prüfstand“ aufklappbar. Die normale Überschrift und Statuszeile nennen die
Bezugssoftware nicht. Die maschinelle Ablesung und offene Merkmale bleiben
kenntlich. Bestehende Formkandidaten stehen davon getrennt darunter.

Die Übertragung erfindet keinen vollständigen Morphologiecode aus bloßen
Kopfmerkmalen. Nicht gedruckte Suffixe, Bedeutungen und Vokale werden nicht
ergänzt. Mehrere Quellteile oder mehrere lexikalische Tokens innerhalb eines
Quellworts erhalten nur einen gekennzeichneten Gruppenbeleg. Unsichere
Ablesungen, Oberflächenunterschiede und widersprüchliche Angaben bleiben offen.

`accordance-card-transfer-audit.json` dokumentiert 78.855 Kartenpositionen:
77.144 mit eindeutigen Einzelbelegen, 33 mit abweichenden Angaben und 1.678 mit
Prüf-/Gruppenbelegen. 1.814 tatsächlich referenzierte Originalbilder wurden
per SHA geprüft. Das sind keine menschlich bestätigten Analysen. Nezikin und
Toharot werden durch dieses Werkzeug nicht vorgetäuscht oder als fertig markiert.

Der unabhängige Audit `audit-accordance-card-transfer-independent.cjs` prüft,
dass nach Entfernen ausschließlich dieser neuen Kartenfelder sowie des
Übertragungsberichts sämtliche ursprünglichen Daten exakt mit den eingefrorenen
Ausgangsmodulen übereinstimmen: Text, Vokalisation, Wortgrenzen, Offsets,
vorherige Analysen, Bedeutungen und Regeln. Die alten Vergleichsberichte bleiben
historische, reproduzierbare Berichte zu diesen eingefrorenen Entwürfen; die
aktuellen Moduldateien haben durch die zusätzlichen Kartenfelder neue Hashes.

Der Electron-Test `SAFRAN_SMOKE_ACCORDANCE_CARDS=1` öffnet echte Karten aller
30 Traktate, darunter zuvor unbestimmte Karten, prüft die sichtbare Grammatik
und die weiterhin aufklappbare Herkunft. Die automatische Testumgebung verwendet
ausschließlich lokale Daten und ein isoliertes App-Profil.
