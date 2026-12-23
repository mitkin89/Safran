# Targum Jonathan grammatisch bestimmen

Jedes aramäische Wort wird in seine Teile zerlegt; jeder Teil bekommt Lexem und Bestimmung. Text: `bundled/own/<Buch>/other/Targum Jonathan …` (Mikraot Gedolot über Sefaria, vokalisiert), er bleibt unverändert.

`python3 zeigen.py Jonah 1` zeigt je Wort: Nummer, Wort, hebräisches Gegenstück, maschinellen Vorschlag (`Nummer Lexem (Wurzel) „engl. Bedeutung“ Bestimmung`, aus Onkelos, Neofiti, Pseudo-Jonathan; oft falsch oder leer). `python3 lex.py <Konsonanten>` sucht im Lexikon (auch `lex.py en:fish`, `lex.py w:<Wurzel>`), mit Häufigkeit.

## Datei
Je Vers eine Kopfzeile `# 1:1`, dann je Wort eine Zeile `Nummer Teil+Teil…`, jeder Teil `Text=Lexem:Bestimmung`:

```
# 1:1
1 וַ=7:conj+הֲוָה=9:verb.G.perf.3ms
2 פִּתְגַם=1e6:subs.ms.c
```
- Die Texte der Teile ergeben aneinandergehängt genau das Wort (mit Vokalen, ohne Satzzeichen am Ende).
- Abgetrennt werden nur Vorsilben: ו, ד, ב, ל, כ, מ (מן), ה (Frage). Endungen und Suffixe bleiben am Wort; das Suffix steht in der Bestimmung hinter `~`: `subs.ms.s~3ms`, `prep~3fs`, `verb.D.perf.3ms~3mp`.
- Lexem: Nummer aus dem Lexikon. Fehlt es wirklich, `=Lexem/Wurzel/deutsche Bedeutung` (Nennform: Nomen im Absolutus Singular, Verb Perfekt 3ms des Grundstamms), z. B. `פּוּרַיָּא==פור/פור/Los:subs.mp.e`. Ist das Lexem mehrfach da (Dubletten), das häufigste passende nehmen.

## Bestimmungen
- `verb.<Stamm>.<Form>.<Person>`: Stamm `G` Peal, `D` Pael, `C` Aphel, `Gt` Itpeel, `Dt` Itpaal, `Ct` Ittaphal, `Sh` Schaphel, `Sht` Ischtaphal, `PO`/`POT` Polel/Itpolel u. ä. Form `perf`, `impf`, `impv`, `inf` (ohne Person), `ptca` Partizip aktiv/reflexiv, `ptcp` Partizip passiv (auch פְּעִיל). Person `3ms 3fs 2ms 2fs 1s 3mp 3fp 2mp 2fp 1p`; bei Partizipien Genus/Numerus und Status: `verb.G.ptca.ms.a`.
- `subs.<Genus Numerus>.<Status>`, `adjv.…` ebenso: `ms fs mp fp`; Status `a` Absolutus, `c` Constructus, `e` Emphaticus, `s` mit Suffix. Genus nach dem Lexem, nicht nach der Endung (z. B. אַרְעָא feminin).
- `nmpr` Eigenname (auch יְיָ, אֱלָהָא nur wenn Name; sonst `subs`), `numr.<Genus>.<Status>` Kardinalzahl, `adjv` Ordinalzahl.
- `prep`, `conj`, `advb`, `intj`, `nega`, `rela` (ד/דִי, relativ wie genitivisch), `inrg` (Fragepartikel), `prps.<Person>` selbständiges Personalpronomen, `prde.<ms|fs|mp|cp>` Demonstrativ, `prin` Fragepronomen. יָת = `prep`. אִית/לֵית = `advb`. כֹּל = `subs`.
- Es gilt der Zusammenhang im Vers, nicht die häufigste Form. Vokale der Ausgabe sind manchmal ungenau; widersprechen sie dem Sinn, dem Sinn folgen und `!` ans Ende der Zeile mit kurzer Bemerkung: `5 …  ! Vokale passen nur zu Pael`. Echte Zweifel ebenso mit `?`.
- Jedes Wort selbst lesen; keine Skripte, die Bestimmungen erzeugen, keine weiteren Agenten. `python3 pruefen.py <Datei>` muss ohne Fehler durchlaufen. Zwischendateien unter /tmp/tj/.

## Festlegungen aus der Probe (Jona)
- הימן „glauben“ und andere alte Haphel-Formen `C`; אשתלהי `Sht`; echte Vierradikalige `Q`/`Qt`.
- Itpeel oder Itpaal: Das Dagesch der Ausgabe entscheidet nicht allein (לְאִתַּבְּרָא, אִידַכְּרֵית); steht das Verb in Onkelos im Itpeel und ist es Passiv/Reflexiv zum Peal, dann `Gt`, mit `?`.
- Partizip mit angehängtem Pronomen (יְדַעְנָא): `verb.G.ptca.ms.a~1s`.
- „woher, wo, wie“ `inrg`; „wer, was, welcher“ `prin` (מַן „wer“ = 610). מִדַעַם = `subs`.
- Fest Verwachsenes bleibt ganz: בְּדִיל, לַחְדָא, כְּמָא, הֲלָא, בָּתַר.
- Substantiviertes Adjektiv ohne Bezugswort: `subs`; Genus nach dem Lexem, bei schwankenden (רוּחַ) nach dem Bezugswort.
- Vor ד-Genitiv steht kein Constructus: `a` oder `e`, vor nacktem Nomen `c`.
- Namen ohne Wurzel: `=יפו//Jafo`. Schlussbuchstaben ausschreiben (ספן), Leerzeichen in der Bedeutung als `_`.

## Arbeitsweise ab den Zwölf Propheten
- Datei `lesung/<Buch>.<von>-<bis>.txt` (Kapitel). `zeigen.py` gibt den Vorschlag schon im Dateiformat aus: „gelesen:“ = dieselbe Form in einem fertigen Buch, vollständig bestimmt (am Zusammenhang prüfen!); sonst fehlen Person, Form, Genus usw. und müssen ergänzt werden. Steht `x` als Status, `a` oder `c` entscheiden. Der Vorschlag trennt manchmal falsch.
- Fehlt zu einem benutzten Lexem die deutsche Bedeutung ([DE fehlt], `pruefen.py` zählt sie auf), am Dateianfang eine Zeile `% DE <Nummer>=<Bedeutung>`: knapp, Grundbedeutung, bei Verben nach Stämmen, wenn sie sich unterscheiden (`tragen; Aphel: …`), kein „; “ mit folgendem Gleichheitszeichen.
- Neue Lexeme möglichst selten: vorher `lex.py` mit Konsonanten, Wurzel und englischer Bedeutung. Orts- und Personennamen dürfen neu sein, deutsche Namensform wie bei Zunz/Herxheimer üblich (Hoschea, Ephraim, Jehuda …).
- Targum Jonathan ist oft frei; das hebräische Gegenstück ist nur Hilfe.
- `?` und `!` sparsam: nur, wo ein Leser es wirklich wissen muss, in ganzen kurzen deutschen Worten.

## Abgleich der Zwölf Propheten (Dezember 2026)
- `abgleich.py neu|form|lex|de` listet, was die Bücher verschieden behandeln; `vereinheitlichen.py` setzt gleiche Lexeme gleich an und übernimmt die `% DE`-Zeilen nach `bedeutungen.txt`. Nach jedem neuen Buch laufen lassen.
- שיזב, שיצי, שכלל, שעבד = `Sh`/`Sht`; פרנס, קלקל, טלטל, בלבל, סלעם = `Q`/`Qt`; עידן feminin; ביתאל und ביתלחם sind zwei Wörter mit demselben Namenslexem; דבב „Feindschaft“ eigenes Lexem.
- Ist der Text verschrieben, folgt auch das Lexem dem gemeinten Wort; die Anmerkung nennt beides.
- Vor einem neuen Lexem auch ähnliche Schreibungen suchen (נימוס steht als נמוס, מארה als מאירה im Lexikon).
- Zweite Lesung als Probe, ohne Kenntnis der ersten (`BLIND=1 python3 zeigen.py …`): Hosea 7, Amos 2, Micha 6, Sacharja 9, Maleachi 2, zusammen 1.369 Wörter; Lexem 99,1 %, Form 98,6 %, alles zusammen 97,8 % gleich. Die 30 Abweichungen sind einzeln entschieden.

## Auftrag für Leser ab Josua
1. REGELN.md ganz lesen, dann als Muster etwa 150 Zeilen aus `lesung/Haggai.1-2.txt`.
2. Je Kapitel `python3 zeigen.py <Buch> <Kapitel>` in den eigenen Ordner unter /tmp/tj7/ ausgeben und lesen. „gelesen:“ = dieselbe Form in den schon fertigen Büchern, bei mehreren mit Häufigkeit; „ähnlich gelesen:“ = gleiche Konsonanten, andere Vokale. Beides nur Vorschlag, der Vers entscheidet.
3. Eine Datei je zugeteiltem Abschnitt: `lesung/<Buch>.<von>-<bis>.txt`; kapitelweise schreiben, damit bei Abbruch nichts verloren geht.
4. Vor einem neuen Lexem `lex.py` (auch andere Schreibung, Wurzel, `en:`) und `python3 abgleich.py neu | grep …`: schon angesetzte neue Lexeme genau gleich übernehmen (Lexem/Wurzel/Bedeutung).
5. Eigennamen: steht der Name im Lexikon, die Nummer nehmen und bei Bedarf `% DE Nummer=Name`; sonst `=Name//Deutsche Form` mit `nmpr`. Mehrteilige Ortsnamen (בית חורון, קרית יערים): jedes Wort mit demselben Namenslexem `=בית_חורון//Bet_Choron`; steht der Name im Lexikon (קרית ארבע 52f), die Nummer. Übersetzt der Targum den Namen (מישר, רמתא als „Ebene, Höhe“), dann das gewöhnliche Wort. Stammesbezeichnung ראובן, גד usw. `nmpr`; „Kanaaniter, Chittiter“ mit Artikel-Endung `subs`.
6. Zahlen: `numr.<Genus>.<Status>`; das Genus ist das des Gezählten (עַסְרָא גֻּבְרִין = m). „erster, zweiter“ `adjv`. עסר nach Einer („elf bis neunzehn“) ebenfalls `numr`. מאה und אלף als Zahl immer `numr` mit eigenem Genus: מאה `f`, אלף `m`.
7. Prüfen mit `pruefen.py`: 0 Fehler, 0 fehlend, keine fehlende Bedeutung. Danach die eigene Datei einmal auf Genus, Status und Stamm durchsehen.
8. Nur die eigene Datei und den eigenen Ordner beschreiben; kein git; keine Skripte, die Bestimmungen erzeugen (nur Nummerierung und Zeichenfolge dürfen automatisch sein); keine weiteren Agenten.
9. Bericht: höchstens 10 Zeilen, nur Zweifel, vermutete Druckfehler, uneindeutige Regeln.

## Festlegungen aus Josua und Richter
- כל vor ד („alles, was“) `c`. מכא „von hier“ ungetrennt 498. אפך „fliehen“ 293, הפך „umkehren, zerstören“ 3c4.
- Chiwwiter `=חואי//Chiwwiter`; Ajalon 5c0, Elon `=אילון//Elon`; Tabor b09; Pinchas 8ef; Issachar 62e; Binjamin 6c6; Rama `=רמתא//Rama`; Baschan `=מתנן//Baschan`.
- זמן „Mal“ feminin, „Zeit, Frist“ maskulin. רתיך immer feminin.
- Völkernamen mit Endung ‑אה/‑אי `subs`, ohne Endung `nmpr`.
- Grenzbeschreibungen: נָפֵק, סָלֵק, נָחִית Partizip; נְפַק, סְלֵיק, נְחַת Perfekt, je nach Vokalen.
- Zweite Lesung als Probe ohne Kenntnis der ersten: Josua 2 und 7, Richter 5 (Deboralied) und 14, zusammen 2.162 Wörter; Lexem 99,1 %, Form 97,5 %, alles zusammen 97,1 % gleich. Die meisten der 63 Abweichungen sind Ansatzfragen (Itpeel oder Itpaal, Genus); sechs Stellen wurden berichtigt oder mit einer Anmerkung versehen.
- דיל + Suffix „mein, dein“ 2b1 `prep~…`; ירדנא 3ae `nmpr`; דלמא 13d `conj`. Zweiteilige Bücher: Dateien `lesung/I_Kings.<von>-<bis>.txt`, Aufruf `python3 zeigen.py "I Kings" 1`.

## Festlegungen aus Samuel
- `skelett.py <Buch> …` stellt neue Lexeme neben ähnlich geschriebene; nach jedem Buch durchsehen und Doppeltes in `vereinheitlichen.py` eintragen.
- „belagern“ ede (צור). Schlomo `=שלמה//Schlomo`, Jischai `=ישי//Jischai`, Benajahu `=בניהו//Benajahu`; יונתן und יהונתן bleiben zwei Lexeme. גבעתא ist der Ort Gibea, wenn der MT גבעה/גבעת שאול hat, sonst „Hügel“.
- Mehrteilige Personennamen (עובד אדום) wie Ortsnamen: jedes Wort mit demselben Lexem.
- גמירא vor בישתא ist Partizip „beschlossen“ (36f), sonst Nomen „Vernichtung“ (494).
- Zweite Lesung als Probe ohne Kenntnis der ersten: I Samuel 2 und 25, II Samuel 11 und 23, zusammen 2.665 Wörter; Lexem 98,8 %, Form 98,3 %, alles zusammen 97,6 % gleich. Von den 64 Abweichungen führten drei zu einer Berichtigung (dazu I 23:8 und II 20:15), der Rest sind Ansatzfragen.

## Festlegungen aus Könige
- קְרֵיב „nahte sich“ Peal, קָרֵיב „brachte dar“ Pael. „Die Könige von“ (מלכי דבית), פתגמי, אידרי vor ד `c`, sonst bleibt es bei `e`.
- Chilkija, Zidkija (auch צדקיהו), Achasja und Achasjahu getrennt, ebenso Joram/Jehoram, Joasch/Jehoasch. Ramot Gilead 14ff + 664; Ben-Hadad 85 + 6fd.
- סְפַר „Buch der …“ 225, סְפַר „Ufer“ 5b6.
- Zweite Lesung als Probe ohne Kenntnis der ersten: I Könige 7 und 19, II Könige 4 und 19, zusammen 2.605 Wörter; Lexem 98,0 %, Form 97,8 %, alles zusammen 96,6 % gleich. Von den 89 Abweichungen betreffen 15 nur die Nennform eines neuen Wortes (קרונתא „Kapitell“); acht Wörter wurden berichtigt.

## Hinweise für Jesaja, Jeremia, Ezechiel
- Der Targum schreibt hier frei um; das hebräische Gegenstück hilft oft nicht. Sinn aus dem aramäischen Satz selbst gewinnen, Bezug von Suffixen und Partizipien im ganzen Vers prüfen.
- Parallelstellen gleich behandeln: Jesaja 36–39 mit II Könige 18–20, Jeremia 39 und 52 mit II Könige 24–25, Jesaja 2,2–4 mit Micha 4,1–3, Jeremia 49 mit Obadja; Abweichungen im Text beachten.
- Ist ein seltenes Wort nur aus Zusammenhang oder MT gedeutet, immer `?` mit kurzer Anmerkung.

## Festlegungen aus Jesaja
- קדישא דישראל „der Heilige Israels“ `subs.ms.e`. „Hitze“ שחין eigenes Lexem, „Geschwür“ 8a0. „dürsten“ 9cc, Adjektiv צחי „dürr“ eigenes Lexem.
- Seltene Wörter zuerst in Jastrow und Levy nachschlagen: `python3 wb.py <Konsonanten>` nach Stichwort (auch Nennform auf א versuchen), `python3 wb.py st:Jeremiah:4` für alle Einträge, die das Kapitel anführen.
- Druckvermerke wie [ת"א] „andere Fassung“ sind kein Wort des Targums: eigenes Lexem mit `!`.
- `vereinheitlichen.py` legt nach der Schreibung zusammen. Gleich geschriebene, aber verschiedene Wörter (חבל „Strick“ und „Geburtswehe“, צור „Zur“ und „Zor“) dort ausnehmen; nach jedem Lauf die Änderungen gegen eine Sicherung prüfen.
- Zweite Lesung als Probe ohne Kenntnis der ersten: Jesaja 10, 28, 41 und 53, zusammen 1.979 Wörter; Lexem 98,2 %, Form 97,4 %, alles zusammen 96,2 % gleich. Von den 76 Abweichungen führten drei zu einer Berichtigung, der Rest sind Ansatzfragen.

## Festlegungen aus Jeremia
- הָאֲנָא „siehe, ich“ getrennt: `ad:intj` + `163:prps.1s`. לרוחצן „in Sicherheit“ 13cf `advb`.
- „Kehrt/wohnt“ תבו: Jeremia 40,9 und II Könige 25,24 beide „wohnt“ (MT שבו).
- Weicht die Endung im Genus vom Bezugswort ab, folgt die Bestimmung dem Bezugswort, mit `!`. Wird Jerusalem oder die Gemeinde als Frau angeredet, `2fs`, auch bei männlicher Endung.
- Nebukadrezzar und Nebukadnezar, Konja, Konjahu und Jechonja, Jesanja und Jaasanja bleiben getrennt, wie der Text sie schreibt. Mehrteilige Namen wie Nergal-Scharezer, Rab-Mag, Bet-Gamul: ein Lexem für alle Teile.
- כלב in „wie das Herz einer Frau“ ist כ + לב, nicht „Hund“.
- Gleich geschrieben, aber verschieden: עכובי „Distel“ und „Spinne“; חלם „Chalam“ (Ort) und „Chelem“ (Person); כרדיט „Grützkuchen“ und כרדוט „Leibrock“.
- Zweite Lesung als Probe ohne Kenntnis der ersten: Jeremia 9, 15, 22 und 48, zusammen 1.987 Wörter; Lexem 97,8 %, Form 97,4 %, alles zusammen 96,1 % gleich. Von den 78 Abweichungen führten zwei zu einer Berichtigung, der Rest sind Ansatzfragen.

## Festlegungen aus Ezechiel
- „Menschensohn“ בר אדם: 85 + 91 `nmpr`. Kebar `=כבר//Kebar`, nicht „schon“. Rad 98d, Flügel efc maskulin, „Lebewesen“ 2d feminin.
- מברא „außerhalb“ in allen Büchern ein Wort: b54 `advb`. אשתטח „sich niederwerfen“ `Gt`. „niedrig werden“ mit מא- 1008, מכך 963.
- Tempelbau: תוא „Zelle, Gemach“, אילא „Pfeiler“ 11f7, כותרה „Kapitell“, ספא „Schwelle“ 93d, כיבש „Raum, Grundfläche“ (nicht כביש „Weg“), בצורה „abgesonderter Platz“ (nicht „Dürre“).
- Männliche Endungen, wo Frauen angeredet sind (13,17–23): `2fp`/`3fp` mit `!`.
- שלח רוגזי „ich sende meinen Zorn“ ist Partizip, auch bei Vokalen wie Perfekt.
- Gleich geschrieben, aber verschieden: גלב „Bartscherer“ und „Schuppe“, פתכומר „Hülle“ und „Götzenbild“, קלע „Schleuder“ und „Segel“, נבט „Nabatäa“ und Nebat, סין „Sin“ und „Schlamm“, און „On“ und „Awen“, תמוז (Gottheit) und der Monat.
- Zweite Lesung als Probe ohne Kenntnis der ersten: Ezechiel 7, 27, 33 und 40, zusammen 2.152 Wörter; Lexem 97,1 %, Form 98,2 %, alles zusammen 95,9 % gleich. Von den 88 Abweichungen betreffen 31 nur den Ansatz zweier Bauwörter in Kapitel 40; vier Wörter wurden berichtigt.

## Englische Fassung
- `englisch.txt`: Lexem oder Nummer ⇥ englische Bedeutung, für alle neuen Lexeme und für Nummern, deren Angabe in `targum-lex.js` fehlt, abgeschnitten oder unpassend ist; sonst gilt `targum-lex.js`. `anmerkungen.en.txt`: deutsche Anmerkung ⇥ englische. Namen in der Form der JPS-Übersetzung.
- Wer ein Lexem oder eine Anmerkung ändert oder neu ansetzt, ergänzt beide Dateien; der Test meldet Lücken. In Anmerkungen keine internen Lexemnummern.
