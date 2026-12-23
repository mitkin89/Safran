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
