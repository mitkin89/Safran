# Kaufmann A 50 · Nachprüfung der Wortkarten

Die Prüfung bezieht sich auf die bildpunktierte Lesefassung in
`app/mishnah-kaufmann-image` am Stand `d111be8c`. Der Text und die Wortgrenzen
bleiben unverändert. Geprüft wurden die 10.638 bislang offenen und die 35.475
mehrdeutigen Positionen. Die übrigen 140.735 Positionen behalten ihre bisherigen
Vorschläge. Eine Position mit einem Vorschlag gilt weiterhin als maschinell
bestimmt. Es gibt keine pauschale redaktionelle Freigabe.

## Belege und Grenzen

* Der Abgleich mit [Maʾagarim, Werk 31000](https://maagarim.hebrew-academy.org.il/Pages/PMain.aspx?mishibbur=31000)
  umfasst die beiden Hände von A 50. Parma bleibt ausgeschlossen. Die Zuordnung
  stützt sich auf identische Buchstaben und Abkürzungszeichen in der Wortfolge.
  Eindeutige Vierwortfolgen verankern die Abschnitte. Kurze Lücken dürfen nur bei
  gleicher Länge und eindeutiger Position der übereinstimmenden Form gefüllt werden.
  41.214 der geprüften Positionen haben einen direkten Stellenbeleg.
* Bei 628 weiteren Positionen ist ein gemeinsamer Eintrag für mehrere Textteile
  vermerkt. Der Verweis betrifft die Gruppe. Solche Fragmente erhalten keinen
  eigenständigen Grammatikcode. Die Maʾagarim-Adresse im Link kann von der
  Gliederung der Safran-Lesefassung abweichen.
* Die Grundform sowie bei Verben Stamm und Konjugation kommen, soweit angegeben,
  aus dem Stellenbeleg. Flexion, Präfixe und syntaktische Entscheidungen sind
  Vorschläge aus Wortform, Punktierung und Kontext. Zu den Grundlagen gehören
  Segal §§ 71, 112–118, 322–338, 380–383 und Pérez Fernández, Units 1, 10–11,
  14–19, 22. Ein gemeinsames Pluralsuffix lässt das Genus des Bezugswortes offen.
* 12.039 Entscheidungen betreffen nur doppelte Schreibweisen mit demselben Code.
  Andere Entscheidungen betreffen unter anderem Sprecherformeln, den Status
  constructus, Homographen und die Abgrenzung von Präfixen.
* Bei Stellen mit der Kennzeichnung „Zitat“ wurden eindeutige Wortfolgen
  von drei bis fünf Wörtern im [Westminster Leningrad Codex, OSHB](https://github.com/openscriptures/morphhb)
  (CC BY 4.0) gesucht. Die Angabe „OSHB“ auf der Karte enthält die Bibelstelle
  und die Länge der Folge. Das biblische Lemma und der Code wurden für die
  Wortkarte aufbereitet. Bei 554 zuvor offenen Positionen entstand so ein Vorschlag.

## Import der Entscheidungen

Das separate Prüfarchiv enthält `Kaufmann.tsv` mit einem Datensatz je geprüfter
Position und den bisherigen und neuen Analysepaaren. Kapitel, Mischna und
Wortnummer zählen ab 1. Der Import erwartet den ursprünglichen Stand vor der
Nachprüfung. Er kontrolliert Text-Hash, Wortform und bisherige Analysen, schreibt
in ein separates Verzeichnis und weist einen erneuten Import zurück.

```sh
python app/tools/mishnah-morph/import_kaufmann_review.py Kaufmann.tsv --out /tmp/kaufmann-geprueft
```

Nach dem Übernehmen der 63 geprüften Dateien in `app/mishnah-kaufmann-image`
aktualisiert `node scripts/build-word-card-corpora.cjs` den gemeinsamen Suchindex.
Die Tests in `app/tests/kaufmann-context.test.js` prüfen die Positionszahlen
und ausgewählte Kontextentscheidungen.
