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
