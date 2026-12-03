# Inschriften → rabbinische Stellen

Erzeugt `app/inscr-data.js` und `inscriptions.json`: rabbinische Stellen, die die Inschrifteneditionen selbst nennen.

- **CIIP I–V** (*Corpus Inscriptionum Iudaeae/Palaestinae*): Die Bände haben kein Stellenregister. `build.py` liest den
  Text (`pdftotext -layout`) und sucht in den Kommentaren und Einleitungen nach Zitaten wie `m.Sukk. 5,5`, `bMeg. 26a`,
  `yYoma 8,7, 45b`, `T.Meg. 2,17`, `Mishna, Ḥalla 4,10`, `Gen.R. 19,7`, `Sifrei Devarim 51`, `J.T. Betzah III 62a`.
  Jede Fundstelle wird der Inschrift zugeordnet, in deren Kommentar sie steht (Nummernkopf `9. …` mit `Meas.`/`Findspot`
  in den folgenden Zeilen), bzw. der Einleitung zu einem Ort (Kolumnentitel `Introduction`). Ort und Seite stammen aus
  den Kolumnentiteln.
- **JIGRE** (Horbury/Noy): von Hand aus dem Register „Hebrew and Aramaic“ übernommen.
- **CPJ I–III** (Tcherikover/Fuks): kein rabbinisches Register; die Stellen aus den Prolegomena (nach Thema, mit Seite) und aus
  den Kommentaren zu CPJ 138, 143, 144, 421, 473, 479, 519 von Hand.
- **CPJ IV** (Hacham/Ilan 2020): von Hand aus dem Register „Rabbinic literature“ (16 Stellen zu 12 Dokumenten).
- **IJO II** (Ameling): kein rabbinisches Register; zwei Inschriften (II 14, 229) und elf Themen der Kapitel-Einleitungen von Hand.
  IJO I nennt keine rabbinischen Stellen.
- **JIWE I–II** (Noy): kein Stellenregister; die fünf Stellen in den Kommentaren von Hand (JIWE I 7, 121; II 561, 588).
- **Halakhah in Light of Epigraphy** (2011): Aufsatzband ohne Register; `build.py` liest `hle.txt` und ordnet jede
  Stelle über die Seitenzahl dem Beitrag zu (Seitenanfänge aus dem Inhaltsverzeichnis), je Beitrag und Stelle einmal.

Jeruschalmi-Stellen mit Blatt (Venedig = Krotoschin) werden über `app/yerushalmi-pages.js` in Kapitel:Halacha umgesetzt.

Weitere Stellen (in den Daten mit 1 im fünften Feld markiert):
- **Bibel und Apokryphen:** in CIIP und HLE über Safrans AutoRef (`autoref_bible.cjs`), in CPJ IV aus dem Register „Literary sources“.
- **Josephus:** Niese-Paragraphen („AJ 15.417“) über `app/josephus-niese.js` (aus den Paragraphenzahlen im Clementz-Text) in Whistons
  Buch:Kapitel:Abschnitt; dreiteilige Angaben gelten als Whiston.
- **Philo, Jubiläen, Henoch, Sibyllinen, Aristeas:** über AutoRef (jetzt mit Philo nach Cohn/Wendland und den Pseudepigraphen).
- **Weitere Bände für diese Stellen:** JIGRE aus dem Register der Quellen (`jigre_index.py`), IJO II und CPJ I–III aus dem Text
  (Zuordnung über die Nummernköpfe, sonst Einleitung des Kapitels bzw. Abschnitts).
- **Qumran:** Kolumne bzw. Fragment über `app/qumran-cols.js` (aus den ETCBC-Daten, `tools/dss/cols.py`) in den Abschnitt des Safran-Buchs.

Umsetzung in Sefaria-Stellen: Mischna `Mishnah X a:b` (Avot: `Pirkei Avot`), Tosefta `Tosefta X a:b` (Joma: `Kippurim`),
Bavli `X 12a`, Jeruschalmi `Jerusalem Talmud X a:b` (bei Blattangaben nur das Kapitel), Midrasch `Bereshit Rabbah a:b` usw.
`T. Nazir 52a` (mit Blatt) ist Bavli. Jeruschalmi-Stellen nur mit Blatt (`jSota 19a`) bleiben unverlinkt.

Aufruf: `python3 build.py <Ordner>` mit den Textdateien `jerusalem1.txt jerusalem2.txt middlecoast.txt southcoast.txt
idumea1.txt idumea2.txt galil1.txt galil2.txt hle.txt` (die PDFs sind nicht im Repository).

Von Hand nachgebessert (in `build.py`, Abschnitt „Korrekturen“): Fußnoten aus Orts-Einleitungen, die der vorangehenden
Inschrift zugeschlagen wurden, Inschriften, deren Kopf nicht erkannt wurde (CIIP 2779, 2807), und ein Literaturtitel.
Zu jedem Eintrag ein eigenes Stichwort (deutsch und englisch), worum es bei der Parallele geht (`KW`). Einträge, deren Edition nur Bibel-, Josephus-, Qumran- oder Philo-Stellen nennt, haben ihr Stichwort in `kw_more.py` (`KW2`). Bibelstellen, die es nicht gibt, fallen weg; ist eine Psalmstelle nur in griechischer Zählung möglich („Ps 120,8“), wird sie umgerechnet.

Stand: 2516 Verweise (2487 verlinkt) zu 571 Einträgen.

## Online-Quellen und Editionen

`online-sources.json` ergänzt die generierten Inschriften unverändert um Links. Mit
`python3 tools/ciip/build_online_sources.py` aus `app/` wird `inscr-sources.js` gebaut.
Die Quellen werden im Fach sowohl im Abschnitt als auch im Katalog lazy geladen.

Alle aktuell 553 Einträge (einschließlich Einleitungen und HLE-Beiträgen) erhalten
den Link zum passenden Editionsband. DOI-, Verlags-, Google-Books- und
Internet-Archive-Seiten sind **keine Zusage eines frei zugänglichen Volltexts**.
Die Oberfläche kennzeichnet den möglichen Zugang und trennt Bandverweise von
konkreten digitalen Editionen, Museumsdatensätzen und Verlagsauszügen.

Zusätzlich sind neun Einträge über ihre konkrete Objektidentität geprüft. Die
IIP-Zuordnungen und der geprüfte Git-Stand stehen in `online-source-checks.json`.
Die früheren Brown-Viewer leiten auf eine Anmeldung um; der aktuelle Suchendpunkt
lieferte beim Abruf HTTP 405. Deshalb verlinken wir direkt die öffentlichen
EpiDoc-Dateien im offiziellen IIP-Repository. Bibliografische Querverweise unter
„Andere Corpora“ sind nicht automatisch Gleichsetzungen und werden nie zur
Übernahme einer Objektquelle benutzt. Der JIGRE-Verlagsauszug endet bei Nr. 6;
weiteren Nummern wird dieser Auszug nicht als Einzelquelle zugeordnet.

Es werden ausschließlich Links, Kennnummern und bibliografische Metadaten
gespeichert, keine Inschriftentexte, Übersetzungen, Kommentare oder Bilder.

Prüfungen:
```
node --test tests/inscr-sources.test.js
node tests/integration/inscriptions.cjs
node tests/integration/interface-languages.cjs
SAFRAN_SMOKE_INSCRIPTIONS=1 ../node_modules/.bin/electron --no-sandbox --ozone-platform=headless tests/electron/smoke.cjs
```


CIIP VI (2026): Teil 1–2 (Negev) als `negev1.txt`, Teil 3 (neue Nummern 9109–9992 zu allen Regionen) als `negev2main.txt`; Teil 4 (Addenda zu CIIP I–V) nennt keine Stellen und wird nicht eingelesen. Die Ortseinleitungen beginnen dort mitten auf der Seite mit „XIII. Birsama (…)“ und werden daran erkannt. Rabbinische Stellen gibt es im Negev kaum; die Mischna-Stellen in römischer Zählung bei CIIP 9155 und 9221 sind von Hand ergänzt.

IJO III (Noy/Bloedhorn 2004) als `ijo3.txt`: Einträge „Syr72.“, „Cyp8.“, „App23.“ (Sigle in `sig`), Orte aus den Zeilen mit „TAVO-Karte“; Bibelstellen mit Punkt („Dt 33.26“) werden für AutoRef umgesetzt. Die wenigen rabbinischen Stellen stehen in Anmerkungen am Seitenende; zwei davon gehören zu einem anderen Eintrag als dem, unter dem sie auf der Seite stehen, und sind von Hand umgehängt.
