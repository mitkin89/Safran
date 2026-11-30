# Quellen und Lizenzen

[English](SOURCES.md) · **Deutsch**

## Morphologie-Pilot für Mischna Berakhot

Eigene automatische Analysekandidaten für die vokalisierte Kaufmann-Lesefassung
(Dan Be’eri), ausschließlich Berakhot 1–9: 57 Mischnajot, 2.159 laufende
Wortpositionen. Regelgrundlage: M. H. Segal, *A Grammar of Mishnaic Hebrew*
(Oxford 1927), und Miguel Pérez Fernández, *An Introductory Grammar of Rabbinic
Hebrew*, übers. John Elwolde (Brill 1997). Geprüfte Grammatikstellen, eigene
Regelimplementierung und lexikalische Kandidaten: `tools/mishnah-morph/`.
Die Bücher und hochgeladenen PDFs werden nicht mitgeliefert. Hebräische Formen
von Safrans Bavli-Lexikon dienen als zusätzliche lexikalische Hinweise; dessen
kontextuelle Bestimmungen werden nicht zu geprüften Mischna-Analysen erklärt.

Der Pilot bewahrt Wortlaut und Vokalisation; mehrere mögliche Bestimmungen
bleiben sichtbar. Die Abdeckung ist keine Genauigkeitsangabe. Lesbare Accordance-Screenshots
MISH-T 4.3 wurden über alle 57 Mischnajot von Berakhot (Kapitel 1–9) verglichen:
2.159 Quellwortpositionen untersucht, 2.153 grammatisch vergleichbar,
1.885 mit sichtbaren Angaben vereinbare Kandidaten, 268 strenge Merkmals- oder
Konventionsunterschiede, fünf Wortlautvarianten und ein nur bei Be’eri
vorhandenes Wort. Dies ist keine Genauigkeitsquote; die Unterschiede sind
nicht automatisch Fehler. Eine gesonderte Bewertung erklärt davon 47 durch belegte Wortart- oder Lemmakonventionen; Der anschließende Durchgang prüft alle 226 Reststellen: 167 Konventionen, 46 beleggestützt beibehaltene Analysen, zwölf Korrekturen und eine unentscheidbare Stelle (nach einem zweiten grammatischen Durchgang am 29. November 2026). Vier Suffixpositionen sind durch Wortdetails
bestätigt; 205 haben keinen separat sichtbaren Suffix-Tag, darunter drei
מצותן-Vorkommen mit Formnachweis (3mp). Accordance-Modul und private
Referenztranskription werden nicht verteilt. Kurzbedeutungen in Wortkarten
sind eigene redaktionelle Glossen oder sichtbar als biblisch gekennzeichnete
Bedeutungen aus `oshb-lemmas.js`, keine geprüften Kontextübersetzungen.

## Kaufmann A50 Berakhot: Punktierung nach den Handschriftenbildern

*Kaufmann A50 (Digital Mishnah), pointing read from the manuscript images* ist
eine eigene Berakhot-Fassung. Die Buchstaben sind die unveränderte Transkription
der Digital Mishnah (CC BY 4.0). Alle Vokalzeichen stammen aus den
Kaufmann-Seitenbildern (archive.org): 470 Buchstaben wurden an vergrößerten
Ausschnitten von Hand entschieden (330 von Igor Mendel Itkin, 140 von Claude),
dazu 2.367 automatisch erkannte Zeichen, die nur übernommen wurden, wo eine
Vergleichsausgabe – allein als Prüfwerkzeug – am selben Buchstaben denselben
Vokal hat; zusammen 2.781 Vokalzeichen bei 8.457 Buchstaben. Keine
Vergleichsausgabe hat Vokale beigesteuert. Dagesch, Schin-/Sin-Punkte, Cholem
und alle nicht entschiedenen Buchstaben bleiben unpunktiert. Entscheidungen und
Aufbau: `tools/mishnah/kaufmann-image-pointing/`.
Die Wortkarten dieser Fassung übernehmen Safrans eigene, auf Be’eri gestützte
Analysekandidaten an denselben diplomatischen Wortpositionen (2.073 von 2.171
Wörtern; abweichende Schreibung und Abkürzungen über die Konsonanten
zugeordnet). Die Kaufmann-Punktierung kann von Be’eri abweichen; die Analysen
bleiben Kandidaten. Aufbau: `tools/mishnah/build_kaufmann_image_morph.cjs`.

Für Mischna Peah gibt es dieselbe Art Fassung (fol. 5r–9v): bisher nur die
2.417 automatisch erkannten und ebenso bestätigten Zeichen; die Prüfung der
übrigen Stellen am Bild läuft (`tools/mishnah/kaufmann-image-pointing/peah/`).
Dasselbe Verfahren deckt die übrigen neun Traktate von Seder Seraim ab (Demai
bis Bikkurim, fol. 10r–42v): 20.454 automatisch erkannte und durch Vergleich
bestätigte Zeichen; die Prüfung der übrigen Stellen am Bild läuft.
Seder Moed (Schabbat bis Moed Katan, fol. 42v–84r) folgt demselben Verfahren:
29.222 automatisch erkannte und durch Vergleich bestätigte Zeichen. Fol. 63v
(Joma 4:2–5:2) fehlt im Bildbestand auf archive.org; dort gibt es keine
Bildlesung.
Die Abkürzung ר׳ (רבי) trägt in diesen Fassungen durchgehend Segol. Das ist eine
vom Prüfer bestätigte redaktionelle Regel: Alle 44 Entscheidungen am Bild zu
dieser Abkürzung ergaben Segol. Ebenso bleiben die Endbuchstaben ם ן ף ץ und ה am Wortende nach einer redaktionellen Regel ohne Vokal (decidedBy „rule“); der Prüfer hat sie nach einer Stichprobe von Bildentscheidungen ohne Gegenbeispiel bestätigt. Die Abkürzungen חכמ׳ und וחכמ׳ (sowie die Kurzformen חכ׳ / וחכ׳) sind nach derselben Art von Regel als חֲכָמ׳ / וַחֲכָמ׳ vokalisiert, entsprechend den Bildentscheidungen des Prüfers (je eine Ausnahme bei ו und כ bleibt erhalten). Weitere Regeln dieser Art: אמ׳ / ואמ׳ als אָמַ׳, אומ׳ / ואומ׳ als (וְ)אוֹמֵ׳, und ein Cholem, das am Buchstaben vor einem ו gelesen wurde, steht auf Anweisung des Prüfers auf dem ו (Cholem male). Sechzehn häufige Wörter (z. B. יהושע, עקיבה, אבל, הרי, אין, אפילו, גמליא׳, שנ׳) sind an den noch offenen Stellen einheitlich vokalisiert, wo alle bisherigen Entscheidungen bis auf höchstens eine Ausnahme übereinstimmten. Die End- bzw. Lesebuchstaben von על, את, אלא, עליה, חייב, אין, מפני und עד bleiben nach Regel ohne Vokal, nachdem eine Stichprobe des Prüfers von 48 Stellen durchweg keinen Vokal zeigte. Ein Patach, den das Bild kurz vor einem ח oder ע am Wortende zeigt, gilt als übereinstimmend mit der Vergleichsausgabe, wenn diese dort ein Patach furtivum unter dem Kehllaut hat; er wird unter den Kehllaut gesetzt. Für Wörter, die bei der früheren Übertragung nicht zugeordnet werden konnten (abweichende Schreibung oder Worttrennung in der Handschrift), dient als Vergleich eine buchstabengenaue Zuordnung zum vom Prüfer gelieferten Accordance-Text; dort wird eine automatische Lesung nur übernommen, wenn auch der Bildklassifikator übereinstimmt (739 Stellen). Der Accordance-Text selbst liegt nicht in diesem Repository. Cholem und Schurek, nach denen der erste Detektor nicht suchte (er prüfte nur unter den Buchstaben), stammen aus einem zweiten Detektor für Punkte über dem Buchstaben und im ו; sie sind nur übernommen, wo der Vergleichstext dasselbe Zeichen auf demselben Buchstaben hat (8.394 Cholem, 4.632 Schurek; dotDetector: true).

Weitere 1.549 Stellen in Seraim und Moed stammen von einem Bildklassifikator, der an den
Entscheidungen des Prüfers trainiert wurde. Sie sind nur übernommen, wo die
Vergleichsausgabe denselben Vokal auf demselben Buchstaben hat (decidedBy „model“;
bei Patach und Qamats in der Kreuzvalidierung etwa 98–99 % richtig; Schwa, Segol, Chatef-Patach und Chiriq wurden nach einer Stichprobe des Prüfers von 44 Stellen ohne Fehler übernommen, Zere und „ohne Vokal“ nicht).

## Kaufmann A50: Befund der Handschrift am Wort

In den Kaufmann-Fassungen auf Grundlage der Digital Mishnah (Punktierung nach
den Bildern, nach Be’eri, diplomatisches Gerüst) sind Wörter mit einem Eintrag
in der Transkription dezent eingefärbt; die Wortkarte nennt ihn: Korrekturen
und Nachträge mit Ort und Hand (die zweite Hand der Kaufmann-Handschrift ist der
Punktator), vom Punktator vorausgesetzte Buchstaben, getilgte Buchstaben,
Abkürzungen mit Auflösung, Zeilenfüller (keine Wörter), Beschädigungen, Lücken,
unsichere Lesungen, Anmerkungen der Bearbeiter (englisch, wie transkribiert),
Ligaturen und andere Buchstabenformen, Freiräume und Zahlzeichen. Im Lesetext
steht die korrigierte Fassung. Wörter, die das TEI durch bloße Zeilenformatierung trennte (אד ם, ישרא ל),
sind zusammengeführt (1.248 Stellen; jede gegen die Be’eri-Wortformen geprüft,
53 bleiben Wortgrenze); Umstellungszeichen und alternative Buchstaben (ס/ם)
stehen nur auf der Karte. Alle Vokalentscheidungen sind mit ihren Buchstaben
umgezogen.
Farben: braun Korrektur, grau Beschädigung, blau Abkürzung, violett Anmerkung,
grün Schriftbefund. Dieselben Bezeichnungen stehen in den Vergleichszeilen von
Kaufmann, Parma und Cambridge. Aufbau: `tools/mishnah/build_kaufmann_notes.cjs`.

## Kaufmann A50: Interlinear-Lesefassung und Wortkarten in Seraim und Moed

Die Kaufmann-Fassung mit der Punktierung nach den Handschriftenbildern ist in allen 23 Traktaten von
Seraim und Moed die Lesezeile der Interlinear-Ansicht: Kaufmann (Digital Mishnah), Parma und Cambridge
stehen Wort für Wort darunter. Ihre Wörter haben Wortkarten mit Safrans eigenen Bestimmungsvorschlägen
an 39.570 von 50.884 Wortpositionen (78 %); die Moed-Bestimmungen wurden mit Safrans Regel- und
Wörterbuch-Engine erweitert (4.395 weitere Formen). Nur Vorschläge, nicht geprüft. Aufbau:
`tools/mishnah/build_kaufmann_image_reading.cjs`, `tools/mishnah-morph/supplement-moed.cjs`. Grammatikregeln nach Segal und Pérez Fernández: kein Singular auf -י mit Suffix der 3. Pl. bei Wörtern auf -ים/-ין (Segal §§71–72; PF Unit 4.4–9); Status constructus für ein artikelloses maskulines Nomen vor einem Nomen (Segal §§379–381; PF Unit 11.2–5).

Ma’agarim (Historisches Wörterbuch, Akademie für die hebräische Sprache): Für 4.277 Wortstellen in Moed hat der Bearbeiter die Analyse von Ma’agarim für die Mischna nach Hs. Kaufmann an der Stelle abgefragt (`tools/mishnah-morph/maagarim-moed-evidence.json`, erzeugt mit `maagarim-evidence.py`; nur Grundform, Homonymnummer, Glosse, Stamm/Zeitform und Stellenlink). In den Ausgaben mit Bild-Punktierung bleiben Safran-Kandidaten, die mit der Grundform (und Stamm/Zeitform) übereinstimmen; andere weichen Formen, die aus der Ma’agarim-Grundform gebildet werden; Person, Genus, Numerus, Status und Vorsilben werden aus der Wortform gelesen (`tools/mishnah-morph/maagarim.cjs`). Die Wortkarte zeigt die Ma’agarim-Grundform mit Link zur Stelle. Eine Wortform, die an mindestens zwei Stellen mit demselben Ergebnis nachgeschlagen wurde, wird auch an ihren übrigen Stellen ergänzt, wenn Safran dort keinen Kandidaten hat (andere Schreibweisen werden nicht zusammengelegt, weil ו/י oft eine andere Form anzeigen). Wörter ohne Analyse werden aus Krauss, *Griechische und lateinische Lehnwörter* II, übernommen, wenn der Artikel zu diesem Stichwort genau diese Stelle zitiert (`tools/mishnah-morph/krauss-loanwords.cjs`); die Wortkarte zeigt dann die griechische Form nach Krauss.

## Vokalisierte Kaufmann-Mischna

**Seit 30.11.2026 nicht mehr in der Bibliothek:** Die Be’eri-Ausgabe (63 Traktate) und die Berakhot-Fassung „nach Be’eri punktiert“ werden nicht mehr angezeigt und nicht mehr mit der App ausgeliefert; bereits eingebundene Exemplare werden beim nächsten Start entfernt. Be’eri dient nur noch intern als Grundlage der Wortbestimmungen und der Wortgrenzenprüfung. Die Kaufmann-Fassungen (Bild-Punktierung, diplomatisches Gerüst) bleiben.

Alle 63 Traktate (525 Kapitel, 4.192 Mischna-Abschnitte) der Ausgabe
*Mishnah based on the Kaufmann manuscript, edited by Dan Be’eri* sind als eigene
hebräische Offline-Fassung enthalten. Digitaltext: [Sefaria](https://www.sefaria.org/digitized-by-sefaria);
Vorlage: [Rabbi Dan Be’eris vollständige Ausgabe](https://archive.org/details/MishnaCorrectedKaufman00WHOLE),
**CC BY-SA 3.0** laut Lizenzangabe der Originalausgabe.

Die Ausgabe beruht auf Kaufmann A50, ist aber eine bearbeitete Lesefassung mit
Korrekturen, Ergänzungen und der üblichen Kapitel-/Mischna-Zählung; sie ist keine
diplomatische Transkription der Handschrift. Auch das ergänzte sechste Kapitel
von Avot gehört zum übernommenen Ausgabenbestand. Der vorhandene diplomatische
Berakhot-Vergleich aus Digital Mishnah bleibt eine getrennte Fassung.

Der Wortlaut einschließlich Vokalzeichen, Quellenmarkierungen, HTML und
Anmerkungen wird unverändert aus den ausdrücklich benannten Sefaria-Exporten
übernommen; keine Mischung mit `merged` und keine maschinelle Nachvokalisierung.
Die Lizenzmetadaten wurden nach der Originalausgabe vereinheitlicht: Sefaria
nennt bei 61 Traktaten PD, bei Ta’anit und Avot `unknown`. Diese Exportangaben
bleiben zusätzlich im Textdokument erhalten; Safran führt die Ausgabe mit
Namensnennung und CC BY-SA 3.0. Import, Prüfsummen und Vollständigkeitsbericht:
`tools/kaufmann/`.

## Sefaria-Quelle und Lizenzen

Griechische **Testamente der zwölf Patriarchen, Pseudo-Phokylides, 3 Baruch und acht Henoch-Zeugen**: [Online Critical Pseudepigrapha](https://github.com/OnlineCriticalPseudepigrapha/Online-Critical-Pseudepigrapha), **CC BY 4.0**; bei den Testamenten zusätzlich griechische Wikisource **CC BY-SA 4.0**, mit Hinweis auf den vorläufigen, nicht am Druck kollationierten Stand. Stanza 1.11.0 / Stanford NLP Group liefert eine getrennt ausgelieferte automatische Analyseschicht (Perseus-Formtags, PROIEL-Lemmata) unter **CC BY-NC-SA 4.0**; passende OGA-0.2.0-Einträge behalten **CC BY-SA 4.0**. Keine Modellgewichte werden mitgeliefert. Wortformen, Fragmente, Originalzählung und Lesarten bleiben erhalten; deutsche Texte bleiben unverändert. Bibliographie, Modell-/Trainingsdatenhinweise und Änderungen: [LICENSE-PSEUDEPIGRAPHA.md](LICENSE-PSEUDEPIGRAPHA.md); Quellstände und abschnittsgenaue Abdeckung: [tools/pseudepigrapha/README.md](tools/pseudepigrapha/README.md).

Der griechische **Aristeasbrief** wird nach H. St. J. Thackeray (1914) über [Online Critical Pseudepigrapha](https://github.com/OnlineCriticalPseudepigrapha/Online-Critical-Pseudepigrapha/blob/master/static/docs/LetAris.xml) mitgeliefert, **CC BY 4.0** (Druck gemeinfrei). Herausgeber Ian W. Scott und Ken M. Penner; Aristeas-Ausgabe David M. Miller, ursprünglicher elektronischer Text Craig A. Evans. Zugeordnete automatische Lemmata/Morphologie: [GLAUx](https://github.com/alekkeersmaekers/glaux), Alek Keersmaekers und Mitwirkende, **CC BY-SA 4.0**; dessen Wikisource-Ausgangstext ist mit **CC BY-SA 3.0** verzeichnet. Safran erhält den OCP-Wortlaut und alle 322 Abschnittsnummern, normalisiert Unicode und kodiert nur sicher zugeordnete Analysen kompakt. Keine Syntax und keine erschlossenen Lückenfüllungen. Quellstände, Zuschreibungen, Abdeckung und Abweichungen: [tools/aristeas/README.md](tools/aristeas/README.md).

Alle Texte, der Katalog und die Verknüpfungsdaten stammen aus dem öffentlichen **Sefaria-Export** ([Sefaria/Sefaria-Export](https://github.com/Sefaria/Sefaria-Export), Dateien in Google Cloud Storage). Sefaria selbst ist ein Open-Source-Projekt: <https://github.com/Sefaria/Sefaria-Project> · <https://www.sefaria.org>.

Die Texte fallen **nicht** unter die Lizenz dieses Projekts. Jede Textversion hat ihre eigene Lizenz (meist Creative Commons, manche gemeinfrei, manche eingeschränkt); sie steht in den Versionsinformationen bei Sefaria und in den exportierten Dateien. Wer Texte weiterverwendet oder weitergibt, beachte bitte diese Lizenzen und nenne Sefaria und die Originalquellen. Selbst importierte Texte bleiben auf deinem Rechner.

Die Bibel-Querverweise in `xref.json` (nur Tanach, unter den Sefaria-Verknüpfungen angezeigt) stammen von [OpenBible.info](https://www.openbible.info/labs/cross-references/) (überwiegend Treasury of Scripture Knowledge), Lizenz CC BY 4.0. Konverter: `tools/xref/`.

Die Josephus-Verknüpfungen (Altertümer, Jüdischer Krieg ↔ Bibel, Makkabäer und untereinander) stammen aus dem Parallelstellen-Verzeichnis der Ausgabe von B. Niese (Berlin 1885–1895, gemeinfrei); Nieses §-Zählung wird über die Perseus-Texte ([PerseusDL/canonical-greekLit](https://github.com/PerseusDL/canonical-greekLit), CC BY-SA 4.0) auf Whistons Kapitel und Abschnitte (Sefarias Gliederung) abgebildet. Konverter: `tools/josephus/`. Winter/Wünsche, *Mechiltha* (Leipzig 1909): Text nach den Seitenbildern auf [archive.org](https://archive.org/details/MechilthaEinTannaitischerMidraschZuExodusVonAugustWnsche) (gemeinfrei) mit Claude Opus transkribiert und Satz für Satz den Sefaria-Segmenten der *Mekhilta DeRabbi Yishmael* zugeordnet. Graetz, *Geschichte der Juden*: Text von [zeno.org](http://www.zeno.org/Geschichte/M/Graetz,+Heinrich/Geschichte+der+Juden) (gemeinfrei); das rückwärts gespeicherte Hebräisch hat `tools/graetz/build.py` umgedreht. Die Verknüpfungen aus Safrans eigenen Texten (`tools/ownlinks/`) stammen aus den Stellenangaben in diesen Texten. Die Zuordnung Mischna ↔ Talmud (`bundled/mishnah_talmud.json`) stammt aus Sefarias Verknüpfungen vom Typ *mishnah in talmud* (Umsetzung: `tools/mishnah_talmud/`).

## Syrisches SEDRA-Wörterbuch

Das Offline-Wörterbuch enthält 35.892 geprüfte Lexeme mit mehrsprachigen Bedeutungen, ausdrücklich zugeordneten Wurzeln und erfassten Vokalisierungen aus **Sedra 5.0 (24.10.2026)**, herausgegeben von George A. Kiraz und James Bennett, **Beth Mardutho: The Syriac Institute**. Daten: **CC BY-NC 4.0**, https://creativecommons.org/licenses/by-nc/4.0/ . Quelle: https://sedra.bethmardutho.org/releases/v5.0/ . Quellenpartner und einzelne Belegangaben bleiben erhalten; siehe [LICENSE-SEDRA.md](LICENSE-SEDRA.md).

Änderungen: Umwandlung in Safrans Wörterbuchformat, Aufbereitung der Glossentexte, erfasste nichttheoretische Wortformen als Suchschlüssel, Nachschlagen belegter Schreibungen aus dem Peschitta-Wortfenster in den ausgewählten Wörterbüchern. Gleich geschriebene Lexeme bleiben getrennt; die kontextuelle ETCBC-Morphologie bleibt unabhängig davon erhalten. Keine Scans, Bibliothekstexte oder generierten Formen werden importiert. Konverter und festgehaltene Prüfsummen: `tools/sedra/`.

Syrische Wortkarten erschließen zusätzlich ausdrücklich erfasste Wurzelfamilien und Wortformen, gruppiert nach SEDRAs grammatischen Angaben, mit westlicher und östlicher Vokalisierung. Der bei Bedarf geladene Index bewahrt IDs und Quellen; Formenzahlen sind keine Häufigkeiten im Lesetext.

Die Erweiterung übernimmt 3.078 geprüfte SEDRA-Herkunftsangaben mit Sprache, Ausgangswort, Anmerkungen, Klammerstatus und fester Herkunfts-ID; fehlende Quellenverweise werden nicht ergänzt. Originale Umschriften und die fünf veröffentlichten Zeichentabellen bleiben erhalten.

## Hebräischer Tanach mit Morphologie (OSHB)

Alle 39 Bücher liegen als zusätzliche hebräische Version „Westminster Leningrad Codex (OSHB, mit Morphologie)" unter `bundled/own/…/he/`. Jedes Wort trägt Lemma (Strong-Nummer) und Morphologiecode; ein Klick im Leser zeigt Stamm, Zeit/Form, Person, Genus und Numerus und schlägt das Lemma im Wörterbuch nach.

Quelle und Lizenz: Original work of the Open Scriptures Hebrew Bible available at <https://github.com/openscriptures/morphhb> – Text (WLC) gemeinfrei, Lemma und Morphologie CC BY 4.0. Lemma-Tabelle aus <https://github.com/openscriptures/HebrewLexicon> (`oshb-lemmas.js`). Konverter: `tools/oshb/`.

## Aleppo-Kodex, Targumim und Parallelstellen (ETCBC / CACCHT)

- **Aleppo-Kodex** – alle 39 Bücher als hebräische Version „Aleppo-Kodex (מקרא על פי המסורה, ETCBC-CACCHT)". Text: „מקרא על פי המסורה", he.wikisource.org, Datensatz von Martijn Naaijer ([MartijnNaaijer/aleppo](https://github.com/MartijnNaaijer/aleppo)), Lizenz **CC BY-SA 4.0** (<https://creativecommons.org/licenses/by-sa/4.0/>). Änderungen: Umwandlung in Kapitel/Verse, im Lesetext steht das Qere statt des Ketiv. Dieser Text bleibt unter CC BY-SA. Konverter: `tools/aleppo/`.
- **Targum Onkelos (Ausgabe Sperber), Targum Pseudo-Jonathan und Targum Neofiti 1** (Genesis–Deuteronomium) mit Wortmorphologie (`targum-lex.js`) – [ETCBC Targum Corpus](https://github.com/ETCBC/targum), Fassung vom 28.10.2026, Lizenz **CC BY-NC 4.0** (<https://creativecommons.org/licenses/by-nc/4.0/>) – nur nicht-kommerzielle Nutzung. Bei Onkelos stehen Sperbers Varianten und Tilgungen nicht im Lesetext. Konverter: `tools/targum/`. Die Wortzuordnung für den Interlinear (`targum-il.js`) ist maschinell berechnet (`tools/targum/align.py`).
- **Qumran-Rollen** – Bibelhandschriften vom Toten Meer als hebräische Version „Qumran-Rollen (ETCBC DSS)" für 36 Bücher; je Vers alle Rollen mit Sigle. Quelle: [ETCBC/dss](https://github.com/ETCBC/dss) (CACCHT Dead Sea Scrolls dataset), Daten von Martin G. Abegg Jr., James E. Bowley und Edward M. Cook, Konversion Jarod Jacobs, Martijn Naaijer und Dirk Roorda; Lizenz **CC BY-NC 4.0** (<https://creativecommons.org/licenses/by-nc/4.0/>) – nur nicht-kommerzielle Nutzung. Änderungen: Gruppierung nach Buch, Kapitel und Vers, vereinfachte Zeichen. Konverter: `tools/dss/`.
- **Qumran-Rollen, nichtbiblisch** – 735 nichtbiblische Rollen aus demselben Datensatz: die 40 größten (Gemeinderegel, Damaskusschrift, Kriegsrolle, Hodajot, Tempelrolle, Pescher Habakuk, Genesis-Apokryphon, Instruction, Jubiläen u. a.) als eigene hebräische Bücher, alle übrigen nach Fundort gesammelt (Höhlen 1–11, übrige Fundorte); Fragment → Zeile, Rekonstruktionen in [ ]. Jedes Wort trägt Lemma und morphologische Tags (Klick auf ein Wort: Wortart, Stamm, Form, Person, Genus, Numerus, Status, Lemma; Sprung ins Wörterbuch). Parallelen: Zeilenähnlichkeit ab 70 % (ETCBC `sim`) zwischen den Rollen und zu Bibelversen als Verknüpfungen. Gleiche Quelle und Lizenz wie oben (**CC BY-NC 4.0**, nur nicht-kommerzielle Nutzung). Konverter: `tools/dss/nonbib.py`.
- **Pape, Griechisch-deutsches Handwörterbuch** – vom Nutzer bereitgestellte StarDict-Dateien, entsprechend der [Zeno-basierten Offlinefassung von tovotu](https://tovotu.de/blog/520-Kostenlose-Griechisch-und-Lateinwrterbcher-fr-die-Offlinenutzung/4). Druckgrundlage laut [Zeno](http://www.zeno.org/Pape-1880): 3. Auflage, bearbeitet von Max Sengebusch, 6. Abdruck, Braunschweig 1914; dort als gemeinfrei ausgewiesen. Auf ausdrücklichen Wunsch 60 fremde lateinische Einträge und lateinische Suchaliasse entfernt sowie Trennstriche in griechischen Stichwörtern und Artikelüberschriften entfernt; 98.833 Artikel bleiben. Erklärungen und Belegtexte unverändert, 17 Abbildungen offline eingebettet. Keine fehlenden Artikel von Zeno ergänzt. Konverter, vollständige Liste der entfernten Einträge und SHA256: `tools/pape/`.
- **Liddell & Scott, Greek-English Lexicon** – 115.617 Artikel unter 115.628 griechischen Stichwörtern. Vom Nutzer bereitgestellte DSL-Datei `Grc-Eng_L&S_Greek-English Lexicon_or_1.dsl`; die Begleitdatei nennt als Textquelle Perseus (`Perseus:text:1999.04.0057`) und als DSL-Aufbereiter O.Rest, Version 1.0 (02.2010). Die allgemeine Abkürzungsliste der `.ann`-Datei liefert die Erklärungen beim Überfahren. Identische Artikel sind unter gemeinsamen Stichwörtern gespeichert; der Wortlaut bleibt erhalten. Die Dateien enthalten keine ausdrückliche Lizenzangabe. Herkunft und SHA256: `tools/lsj/source.json`; Konverter: `tools/lsj/build.js`.
- **BDB (Brown-Driver-Briggs, ungekürzt)** – Wörterbuch mit 10.022 Einträgen, auch über Strong-Nummer (H3) und BDB-Nummer auffindbar. Gemeinfrei (1906); Textgrundlage von Tim Morton (Bible Analyzer), Bibelstellen von Stephen Ku u. a., Aufbereitung von Eliran Wong: [eliranwong/unabridged-BDB-Hebrew-lexicon](https://github.com/eliranwong/unabridged-BDB-Hebrew-lexicon). Konverter: `tools/bdb/`.
- **Phonetische Umschrift** – Fassung „Umschrift (ETCBC phono)“ in allen 39 Büchern, Interlinear-Zeile „Umschrift (Aussprache)“ und die Aussprache im Wort-Popup. Quelle: [ETCBC/phono](https://github.com/ETCBC/phono) von Dirk Roorda (Programm und Daten unter **MIT**-Lizenz), berechnet aus der BHSA 2021 (Constantijn Sikkel, ETCBC; die BHSA selbst steht unter **CC BY-NC 4.0**, daher gilt auch die abgeleitete Umschrift als nur nicht-kommerziell nutzbar). Änderungen: Wortteile zu Schreibwörtern zusammengefasst und maschinell den Wörtern des Westminster-Textes zugeordnet; das vokalisierte Qere trägt die Aussprache („*“ kennzeichnet es), das Ketiv bleibt leer. Konverter: `tools/phono/`.
- **Althebräische Inschriften** – Mescha-Stele, Siloah-Inschrift, Lachisch-Briefe (3–6), Arad-Ostraka (1, 2, 40), Ketef-Hinnom-Amulette, Deir-Alla-Inschrift (Bileam), Kuntillet Adschrud und Mesad Haschavjahu als eigene hebräische Bücher unter *Ancient Inscriptions*, jedes Wort mit Lemma und Morphologie, verknüpft mit den zugehörigen Bibelstellen (z. B. Ketef Hinnom ↔ Num 6,24–26, Mescha ↔ 2 Kön 3,4–5, Siloah ↔ 2 Kön 20,20). Quelle: [ETCBC/extrabiblical](https://github.com/ETCBC/extrabiblical), Fassung 0.2 (Constantijn Sikkel, Martijn Naaijer, Dirk Roorda), Lizenz **CC BY-NC 4.0** – nur nicht-kommerziell. Änderungen: nach Stück und Zeile (Mescha) bzw. Satz gegliedert; die Bibelverknüpfungen hat Safran ergänzt. Konverter: `tools/inscriptions/`.
- **Parallelstellen** (`parallels.js`) – [ETCBC/parallels](https://github.com/ETCBC/parallels), MIT-Lizenz, auf Basis der BHSA (CC BY-NC 4.0, nur als Ausgangsdaten der Ähnlichkeitsberechnung). Konverter: `tools/parallels/`.
- **Septuaginta (CATSS)** – griechische Version mit hebräischem Gegenstück je Wortgruppe (Interlinear schaltbar), 40 Fassungen (Tanach; Richter als Codex A und B, Daniel zusätzlich nach Theodotion); Plus, Minus und Tags der Ausrichtung werden gekennzeichnet. Quelle: CATSS (Tov/Kraft), [Oxford Text Archive 1111](https://ota.bodleian.ox.ac.uk/repository/xmlui/handle/20.500.12024/1111), **CC BY-NC-SA 3.0**, nur nicht kommerziell – siehe `LICENSE-CATSS.md`. Konverter: `tools/catss/`. Die Liste der Septuaginta-Wiedergaben in der Wortkarte (`oshb-lxx.js`, erzeugt mit `tools/catss/lxx-lemma.js`) ist aus dieser Zuordnung, den OSHB-Lemmata und den Lemmata von lxx-morph (siehe unten) abgeleitet und steht unter derselben Lizenz. Die CATSS-Datei zu Ester enthält nicht das Buch Ester (sie wiederholt Esra) und hat keine Morphologie; dafür gibt es Ester nach Rahlfs (siehe unten).
- **Septuaginta-Morphologie (lxx-morph)** – Lemma (LSJ-Stichwort), Wortart und Bestimmung für jedes griechische Wort der mitgelieferten Septuaginta-Fassungen (`lxx-morph.js`, etwa 620.000 Wörter, 14.080 Lemmata; Wort-Popup, griechische Wortkarte und Formentabelle, Lemma-Suche). Quelle: [OpenScriptorium/lxx-morph](https://github.com/OpenScriptorium/lxx-morph) (Spiegel [git.sr.ht/~sethkush/lxx-morph](https://git.sr.ht/~sethkush/lxx-morph), Stand 27.08.2026), Daten **CC BY 4.0**: *LXX morphology data by Seth Kushniryk, CC BY 4.0, derived from Rahlfs Septuagint (Eliran Wong digital edition).* Änderungen: in einen kompakten Index umgewandelt; in den Büchern des Tanach sind die Wörter der Wortfolge und Verszählung des CATSS-Textes zugeordnet (99,9 % seiner Wörter im Zusammenhang zugeordnet; die übrigen 0,08 % tragen die häufigste Bestimmung ihrer Wortform und sind gekennzeichnet, 40 Wörter bleiben ohne). Konverter: `tools/lxxmorph/build.js`; `tools/lxxmorph/compare-crosswire.js` zählt nur die Übereinstimmung mit dem CrossWire-Modul „LXX“ (nichts aus diesem Modul ist enthalten).
- **Septuaginta nach Rahlfs** – griechischer Text der Bücher ohne CATSS-Fassung, aus denselben lxx-morph-Daten (Rahlfs, *Septuaginta*, 1935, gemeinfrei; digitale Ausgabe Eliran Wong), 21 Dateien unter `bundled/own/…/other/Septuaginta (Rahlfs….json`: als zusätzliche Fassung zu Hosea, Ester (mit den Zusätzen, durch Versbuchstaben gekennzeichnet), *Das dritte Buch der Makkabäer*, *Das Buch Baruch*, *Der Brief Jeremias*, *Die Psalmen Salomos* und *Prayer of Manasseh* (= Ode 12), wo Kapitel und Verse zu den vorhandenen Fassungen passen; als eigene Titel „… (Septuaginta)“, wo die Zählung von Rahlfs von der Sefaria-/Kautzsch-Zählung abweicht: 1., 2. und 4. Makkabäer, Jesus Sirach (der Prolog als Kapitel 52), Weisheit Salomos, Tobit (BA und Sinaiticus), Judit, Susanna sowie Bel und der Drache (Septuaginta und Theodotion), 1. Esdras und die Oden.
- **Griechische Kurzbedeutungen (STEPBible)** – kurze englische Bedeutungen der griechischen Lemmata in `lxx-morph.js`, aus *TBESG – Translators Brief lexicon of Extended Strongs for Greek* und der Glossenspalte von *TFLSJ*: [STEPBible-Data](https://github.com/STEPBible/STEPBible-Data), erstellt von Tyndale House, Cambridge / STEPBible.org, **CC BY 4.0**. Über das Lemma zugeordnet (60 % der Lemmata, 97 % der Wörter; ohne Bedeutung bleiben vor allem Eigennamen).
- **Zähltraditionen (TVTMS)** – Tabelle zum Umrechnen von Versangaben zwischen der hebräischen (masoretischen, = Sefaria), englischen (KJV/NRSV), lateinischen (Vulgata) und griechischen (Septuaginta) Zählung der 39 Bücher des Tanach (`versemap-data.js`, 655 Zeilen, 32 KB; Bibliothek `versemap.js`). Quelle: *TVTMS – Translators Versification Traditions with Methodology for Standardisation* in [STEPBible-Data](https://github.com/STEPBible/STEPBible-Data) (`Versification/`), Daten von STEPBible.org auf Grundlage der Arbeit von Tyndale House, Cambridge, **CC BY 4.0**. Erzeugt mit `tools/tvtms/build.js` aus der „Condensed Version“ der Datei. Änderungen gegenüber der Quelle, wie es die Lizenz zu vermerken bittet: übernommen sind nur die vier Haupttraditionen und nur der Tanach; hebräische Verse, die Sefaria nicht zählt, entfallen (Num 25,19); für die griechische Tradition wählt das Werkzeug je Abschnitt die Spalte, der die Ausgabe von Rahlfs (lxx-morph) tatsächlich folgt – nach den Tests von TVTMS und einem Vergleich des Wortlauts mit dem mitgelieferten, hebräisch gezählten CATSS-Text –, das ist in 40 von 297 Abschnitten eine andere griechische Spalte oder die hebräische Zählung, und 40 einzelne Verse (vor allem Jer 49 = Rahlfs 30) sind nach dem Wortlaut berichtigt. Eine deutsche (Luther-)Tradition führt TVTMS nicht.

## Textkritischer Apparat und alte Übersetzungen

- **Samaritanischer Pentateuch (Tal–Florentin)** – Hebräisch und Englisch (*The Samaritan Pentateuch*, A. Tal und M. Florentin, 2024) aus dem CACCHT-/DT-UCPH-Datensatz 7.5.0 ([doi:10.5281/zenodo.7734632](https://doi.org/10.5281/zenodo.7734632)), **CC BY-NC 4.0** – nur nicht kommerziell; die 1.074 Tal-Lesarten sind in den hebräischen Haupttext eingearbeitet, Fußnoten und Endnoten bleiben erhalten. Build: `tools/samaritan/`.
- **Peschitta** – die 39 Bücher des Tanach aus [ETCBC/peshitta](https://github.com/ETCBC/peshitta) (Text-Fabric 0.2; W. Th. van Peursen, G. J. Veldman, C. Sikkel, H. Vlaardingerbroek, D. Roorda / Eep Talstra Centre for Bible and Computer, Peshitta Institute), Morphologie aus [ETCBC/syriac](https://github.com/ETCBC/syriac) (M. Naaijer), wo die Wortfolgen genau übereinstimmen; **CC BY-NC 4.0** – nur nicht kommerziell. Die Wortzuordnung zum MT (`peshitta-alignment/`) und die eingeordneten Lesarten (`peshitta-readings/`) sind Safrans eigene Arbeit; der gedruckte Apparat der Leidener Ausgabe wird nicht verwendet. Konverter und festgehaltene Quell-Hashes: `tools/peshitta/`.
- **Hexapla** – Frederick Field, *Origenis Hexaplorum quae supersunt* (Oxford 1875, 2 Bde.), gemeinfrei, mit Claude nach den Scans von archive.org (`origenhexapla01unknuoft`, `origenhexapla02unknuoft`) transkribiert; alle 39 Bücher, mit Fields Fußnoten. Griechische Morphologie: die LXX-Lemmata (lxx-morph, CC BY 4.0) und für die übrigen Formen [Morpheus](https://github.com/perseids-tools/morpheus) (Perseus, **CC BY-SA 3.0 US**), dazu eine Handliste (`tools/hexapla/manual-morph.json`). Kurzbedeutungen für Lemmata außerhalb der LXX aus LSJ ([PerseusDL/lexica](https://github.com/PerseusDL/lexica), **CC BY-SA**). Build: `tools/hexapla/`. Transkription, englische Fußnoten, strukturierte Daten und Morphologie sind auch als eigener Datensatz veröffentlicht: [mitkin89/field-hexapla](https://github.com/mitkin89/field-hexapla), DOI [10.5281/zenodo.24464811](https://doi.org/10.5281/zenodo.24464811) (CC BY 4.0; Morphologie CC BY-SA).
- **Aleppo-Zeuge (MA)** – die Unterschiede zwischen dem Aleppo-Text (siehe oben, **CC BY-SA 4.0**) und dem Westminster Leningrad Codex, kapitelweise berechnet (`aleppo-diff/`, `tools/aleppo/compare.py`); Stellen, an denen der Aleppo-Kodex selbst verloren ist, tragen *. Die abgeleiteten Daten bleiben unter CC BY-SA 4.0.
- **Einordnungen** – die Einordnung der LXX-, Peschitta- und Hexapla-Lesarten, die erschlossenen hebräischen Vorlagen (`tools/hexapla/vorlage.json`, `lxx-readings/`, `peshitta-readings/`) und die griechische Handmorphologie sind mit Claude (2026) erstellt und geprüft. Sie sind eine Hilfe, keine kritische Edition, und stehen unter der Lizenz der Daten, aus denen sie abgeleitet sind. Die LXX- und Peschitta-Lesarten und die Wortzuordnung MT–Peschitta gibt es auch als eigenen Datensatz: [mitkin89/lxx-peshitta-apparatus](https://github.com/mitkin89/lxx-peshitta-apparatus), DOI [10.5281/zenodo.24465785](https://doi.org/10.5281/zenodo.24465785) (CC BY-NC-SA 4.0).
- **Biblische Qumran-Rollen, textkritischer Adapter** – dieselbe ETCBC/Abegg-Quelle und Lizenz (**CC BY-NC 4.0**) wie die Qumran-Texte oben, mit den ursprünglichen Zeichen-Markierungen für Rekonstruktion, Unsicherheit und Korrektur sowie Fragment und Zeile. Quellversion 2.0.2, Commit `0b7774a72b6d0e91712aa2156d2a1d354f1f5e6d`; 36 Bücher, 262 Handschriftensiglen, siehe [tools/dss/README.md](tools/dss/README.md). Die automatische Zuordnung zum MT ist eine Bearbeitung; Quelllesarten werden nicht stillschweigend korrigiert.
- **Digital Kennicott, Apparat zu allen 39 Büchern** – *The Digital Kennicott. A Digital Edition of Benjamin Kennicott's Vetus Testamentum Hebraicum*, hg. von Sebastiano Crestani und Alberto Legnaioli, Universitäten Turin und Florenz. [Original-TEI](https://www.edition-digitalkennicott.unito.it/), im Kopf ausdrücklich **CC BY-NC-SA 4.0**. Safran bewahrt das Originalarchiv und leitet daraus einen eigenen Offline-Apparat mit Quellenglossar, Zeugenangaben und vorsichtigen MT-Positionen ab. Siehe `LICENSE-KENNICOTT.md` und `tools/kennicott/README.md`.
- **Ähnliche Kapitel** (`similar-chapters.js`) – aus den OSHB-Lemmata (CC BY 4.0) berechnet mit `tools/oshb/similar_chapters.py`.

- **Levys Wörterbücher** – Jacob Levy, *Neuhebräisches und chaldäisches Wörterbuch über die Talmudim und Midraschim* (Bd. 1–4, 2. Aufl. Berlin/Wien 1924, mit den Nachträgen von Fleischer und Goldschmidt) und *Chaldäisches Wörterbuch über die Targumim* (Bd. 1–2), gemeinfrei; eigene Transkription nach den Seitenbildern in eScriptorium mit Claude (2026), Abkürzungen und Stellenangaben per Skript ausgezeichnet (`tools/levy-talmud/`, `tools/levy-targum/`). Auch als eigener Datensatz veröffentlicht: [mitkin89/levy-dictionaries](https://github.com/mitkin89/levy-dictionaries), DOI [10.5281/zenodo.24465108](https://doi.org/10.5281/zenodo.24465108) (CC BY 4.0).
- **Krauss** – Samuel Krauss, *Griechische und lateinische Lehnwörter im Talmud, Midrasch und Targum*, Teil II (Berlin 1899, mit Bemerkungen von Immanuel Löw) und *Talmudische Archäologie* (Bd. I–III, Leipzig 1910–1912, Digitalisate des Getty Research Institute im Internet Archive), gemeinfrei; eigene Transkription nach Seitenbildern in eScriptorium mit Claude (2026), Abkürzungen und Stellen per Skript ausgezeichnet. Auch als eigener Datensatz veröffentlicht: [mitkin89/krauss-works](https://github.com/mitkin89/krauss-works), DOI [10.5281/zenodo.24465261](https://doi.org/10.5281/zenodo.24465261) (CC BY 4.0).
- **Löw** – Immanuel Löw, *Die Flora der Juden*, Band I: Kryptogamae, Acanthaceae–Graminaceae (Veröffentlichungen der Alexander Kohut Memorial Foundation IV, Wien und Leipzig 1926/1928) Band II: Iridaceae–Papilionaceae (ebd. Band II, 1924) Band III: Pedaliaceae–Zygophyllaceae (ebd. Band III, 1924) und Band IV: Zusammenfassung, Nachträge, Berichtigungen, Indizes (ebd. Band VI, Wien 1934; Digitalisat der Universitätsbibliothek J. C. Senckenberg, Frankfurt a. M.), gemeinfrei; eigene Transkription nach Seitenbildern in eScriptorium mit Claude (2026), nicht korrekturgelesen (unsichere Lesungen mit [?] markiert, Syrisch ungeprüft). Abkürzungen mit Auflösung beim Überfahren, Stellenangaben verlinkt; die Zitate erscheinen in „Alles zu dieser Stelle“ im Fach „Flora der Juden (Löw)“. Die Pflanzennamen-Register aus Band IV sind außerdem als Wörterbuch eingebunden („Löw, Flora der Juden – Pflanzennamen“), jeder Name mit Links auf seine Stellen in Band I–IV. Ein zweites Wörterbuch, „Löw, Flora der Juden – Pflanzen-Steckbriefe“, enthält 399 Pflanzensteckbriefe (Namen in allen Sprachen, Löws Bestimmung, Link auf den Artikel), mit Claude aus Löws Text zusammengestellt und nicht korrekturgelesen.
- **Hamburger** – Jacob Hamburger, *Real-Encyclopädie für Bibel und Talmud* (Abtheilung I, 2. Aufl. 1884; Abtheilung II, 1883; Supplementbände I–VI, 1886–1901), gemeinfrei; eigene Transkription nach den BSB-Digitalisaten (Supplementbände V–VI aus dem Internet Archive) in eScriptorium mit Claude (2026), Abkürzungen und Stellen per Skript ausgezeichnet. Auch als eigener Datensatz veröffentlicht: [mitkin89/hamburger-realencyclopaedie](https://github.com/mitkin89/hamburger-realencyclopaedie), DOI [10.5281/zenodo.24465434](https://doi.org/10.5281/zenodo.24465434) (CC BY 4.0).
- **Hoffmann, Wortklärungen** – Fußnoten aus David Hoffmanns deutscher Mischna-Übersetzung (*Mischnajot mit deutscher Übersetzung und Erklärung*, Berlin 1887–1933), gemeinfrei; Seder Seraim, von Sefaria; die Fußnoten, die ein hebräisches Stichwort erklären, werden mit `tools/mishnah-commentary/build-hoffmann-glosses.cjs` herausgezogen und als kleines Wörterbuch mitgeliefert.
- **Deutsche Talmudübersetzungen** – Lazarus Goldschmidts vollständige Übersetzung des Babylonischen Talmud (Berlin 1929–1936; gemeinfrei, 2021 für Sefaria digitalisiert) und die Übersetzungen des 19. Jahrhunderts von Pinner (1842), Sammter (1876), Rawicz (1883–1908) und Straschun (1883), gemeinfrei; die Texte des 19. Jahrhunderts sind eigene Transkriptionen nach Seitenbildern mit Claude (2026). Auch als eigener Datensatz veröffentlicht: [mitkin89/german-talmud-translations](https://github.com/mitkin89/german-talmud-translations), DOI [10.5281/zenodo.24466136](https://doi.org/10.5281/zenodo.24466136) (Goldschmidt CC0, sonst CC BY 4.0).
- **Mendelssohn** – Moses Mendelssohns Pentateuch: Biur und Taitsch (*Netiwot ha-Schalom*, Wien 1795) und die deutsche Übersetzung in lateinischer Schrift (Dessau 1815), gemeinfrei; eigene Transkription nach Seitenbildern in eScriptorium mit Claude (2026), mit Wortzuordnung des Dessauer Textes. Auch als eigener Datensatz veröffentlicht: [mitkin89/mendelssohn-pentateuch](https://github.com/mitkin89/mendelssohn-pentateuch), DOI [10.5281/zenodo.24466528](https://doi.org/10.5281/zenodo.24466528) (CC BY 4.0).

## Bibelkarte

Karte der Orte eines Kapitels (🗺 in der Leseleiste, auch aus der Gliederung), mit Entfernungsmessung, Höhenprofil, Notizen an Orten und Routen. Quellen:
- Orte, Bibelstellen, Lagesicherheit: [OpenBible.info Bible Geocoding Data](https://github.com/openbibleinfo/Bible-Geocoding-Data) (CC BY 4.0).
- Gelände: Copernicus DEM GLO-30 (© DLR/ESA/Copernicus, frei nutzbar mit Quellenangabe); Küsten, Flüsse, Seen und heutige Grenzen: Natural Earth (gemeinfrei). Konverter: `tools/map/`.
- Feineres Gelände für das Land Israel und Umgebung (33,8–36,95° O, 29,25–33,7° N; Kacheln in `map/hi/`, werden beim Hineinzoomen geladen): Copernicus DEM GLO-30 samt Wassermaske (© DLR e.V. 2010–2014 und © Airbus Defence and Space GmbH 2014–2018, bereitgestellt im Rahmen von COPERNICUS durch die Europäische Union und die ESA; alle Rechte vorbehalten), gleiche Farben und Schummerung wie das Grundrelief.
- Bäche und Wadis (`map/water.js`) und heutige Orte (`map/towns.js`): © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende (ODbL), über die Länder-Exporte des [Humanitarian OpenStreetMap Team](https://data.humdata.org/organization/hot) und die Extrakte von download.openstreetmap.fr; heutige Orte außerdem aus Natural Earth populated places (gemeinfrei).
- Römische Straßen (`map/roads.js`): [Itiner-e](https://itiner-e.org) – P. de Soto, A. Pažout, T. Brughmans u. a., *A High-Resolution Dataset of Roads of the Roman Empire: Itiner-e static version 2024*, Zenodo, [doi:10.5281/zenodo.17122148](https://doi.org/10.5281/zenodo.17122148) (CC BY 4.0); auf den Kartenausschnitt beschnitten und vereinfacht.
- Routen: [UBS Bible Routes](https://github.com/ubsicap/ubs-open-license) (MARBLE, nach Leen Ritmeyer, © United Bible Societies 2023, **CC BY-SA 4.0**) – `map/routes.js` steht daher unter derselben Lizenz; Bibelstellen und deutsche Titel sind unsere Zuordnung.
- Orte bei Josephus (Jüdischer Krieg, Altertümer 11–20) und in den Makkabäerbüchern: [ToposText](https://topostext.org) (Brady Kiesling, Aikaterini Laskaridis Foundation; Open Data Commons Attribution). Die Zuordnung zu den Sefaria-Kapiteln entsteht über den Whiston-Text (`tools/map/extract_topostext.py`, `tools/map/build_josephus.py`) und wird in `map/josephus.js` abgelegt.
- Orte in der rabbinischen Literatur (Talmud Bavli und Jeruschalmi, Mischna, Tosefta, Midrasch Rabba, Sifre u. a.): ALMA – Ancient Locations in rabbinic literature, zusammengestellt von Ido Wachtel (Hebräische Universität Jerusalem, GIS), [Online-Karte](https://experience.arcgis.com/experience/5ebdd921862447daa05118ad17b118a1). Die Stellen wurden mit der Sefaria-API den Sefaria-Abschnitten zugeordnet (`tools/map/build_alma.py`).
- Jerusalem im Detail (Knopf 🏛 in der Karte, ab starkem Zoom): [Ordnance Survey of Jerusalem](https://commons.wikimedia.org/wiki/File:1865_Ordnance_Survey_of_Jerusalem_Old_City_full_map.jpg) (Charles W. Wilson, 1864/65, gemeinfrei, Wikimedia Commons), Schummerung aus Copernicus DEM GLO-30, heutige Straßen und Mauer aus [OpenStreetMap](https://www.openstreetmap.org/copyright) (© OpenStreetMap-Mitwirkende, ODbL). Aufbau: `tools/map/build_jerusalem.py`, `tools/map/build_jer_meta.py`.

## Audio und Gliederungen

- **Audio:** hebräische Lesung des Tanach von Abraham Schmueloff, Quelle: [archive.org](https://archive.org/details/HebrewOldTestamentReadByAbrahamSchmueloff) (Talking Bibles International). In Kapitel geteilt; die Versmarken liegen in `audio-markers/`. Die Audiodateien gehören nicht ins Repository, sondern ins GitHub-Release `audio` (pro Buch eine Datei `Audio_<Buch>.zip`). Die Lizenzangabe wird mit Talking Bibles International geklärt.
- **Gliederungen (`outlines/`):** Gliederungen von 39 Büchern, abgeschrieben aus einer gedruckten Ausgabe; die deutschen und englischen Übersetzungen sind maschinell erstellt und nicht durchgesehen. Werkzeuge: `tools/assemble_outline_photos.py`, `tools/merge_outline_tr.py`.
- **Talmud-Gliederungen (`outlines/Berakhot.json` … `Niddah.json`, 38 Traktate):** Sugja-Abschnitte und Argumentationsschritte von [talmud.dev](https://talmud.dev) (Shaun Regenbaum), dort mit KI erzeugt; englisch, hebräisch wo talmud.dev dieselbe Einteilung hat. Seiten, die talmud.dev noch nicht erzeugt hat (z. B. der größte Teil von Tamid), fehlen. Werkzeuge: `tools/talmud_dev/`.

## Oberflächensprache

Die Oberfläche gibt es auf Deutsch, Englisch und Hebräisch (Menü ⋯ → Sprache). Die hebräischen Texte stehen in `i18n-he.js`. Die englischen Texte stehen in `i18n.js`: links der deutsche Originaltext, rechts die Übersetzung; `{}` und `{#}` (Zahl) sind Platzhalter. Neue Oberflächentexte im Code bleiben deutsch und bekommen dort einen Eintrag. `tests/integration/interface-languages.cjs` prüft die Tabelle.

## Lizenz dieses Projekts

Der Quellcode dieser App steht unter der [MIT-Lizenz](../LICENSE).

Mischna–Tosefta-Parallelen (alle Traktate außer der geprüften Berakhot-Pilotfassung): Verknüpfungen aus Digital Mishnah `standoff/mtalignment` (umd-mith/mishnah-data, Commit 39389be, CC BY 4.0; 7.837 Verknüpfungen), auf die Kaufmann-Wörter gelegt und automatisch in der gemeinfreien Tosefta (mechon-mamre über Sefaria, `tools/mishnah/sources/tosefta-public-domain-all.json.gz`) gesucht; 7.722 Stellen gefunden, mit Übereinstimmungswert und hervorgehobenen Wörtern. Erzeugt mit `tools/mishnah/build_tosefta.py`; kein Referenztext von Digital Mishnah wird weitergegeben.
