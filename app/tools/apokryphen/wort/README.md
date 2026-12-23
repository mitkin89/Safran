# Apokryphen Wort für Wort (Kautzsch 1900 unter Rahlfs)

Griechisch: `bundled/own/<Titel>/other/Septuaginta (Rahlfs).json`. Deutsch: `bundled/own/<Titel>/de/` (Kautzsch). Bei Baruch, Brief Jeremias, 3. Makkabäer, Psalmen Salomos und Gebet Manasses stimmen die Verse beider Fassungen überein; bei 1., 2. und 4. Makkabäer teilt `makkabaeer.js` Kautzschs Text nach der geprüften Versabgleichung (`tools/maccabees/`) auf die griechischen Verse auf. Weisheit, 3. Esra, Tobit, Judit, Susanna und Bel stehen unter dem griechischen Titel (Tobit nach Rahlfs’ Haupttext, nicht nach dem Sinaiticus; abweichende Kapitelgrenzen in `SCHNITT`). Kautzschs Susanna nach der alten Septuaginta wird samt Zuordnung aus `susanna-lxx.txt` erzeugt (`susanna_lxx.py`); in den übrigen wird der deutsche Text kapitelweise fortlaufend gelesen und beim Lesen auf die griechischen Verse verteilt (`STROM` in `daten.py`). Sirach (`Sir`) steht in Safran in zwei deutschen Titeln; `sirach-folge.txt` legt fest, welche Stücke zu welchem griechischen Kapitel gehören, `sirach-vorwort.txt` enthält das Vorwort (`sirach_vorwort.py`, Kapitel 34 des Zusatzes = Rahlfs 52). Ändert sich diese Abgleichung oder der Text, müssen die betroffenen Verse in `lesung/` nachgezogen werden (`pruefen.py` meldet sie).

1. Lesen nach `LESEN.md`; die Zuordnung steht in `lesung/<Buch>/<Kapitel>.txt`
2. `pruefen.py <Buch>` – Wortlaut und Wortnummern, griechische Wörter ohne Deutsch
3. `bauen.py` – schreibt `app/kautzsch-il/<Titel>.js`

Auffällige Stellen im deutschen Text sind an den Seitenbildern geprüft: `DRUCK.md`.
Prüfung: `node --test tests/kautzsch-il.test.js`.
