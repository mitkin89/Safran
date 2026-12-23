# Apokryphen Wort für Wort (Kautzsch 1900 unter Rahlfs)

Griechisch: `bundled/own/<Titel>/other/Septuaginta (Rahlfs).json`. Deutsch: `bundled/own/<Titel>/de/` (Kautzsch). Bei Baruch, Brief Jeremias, 3. Makkabäer, Psalmen Salomos und Gebet Manasses stimmen die Verse beider Fassungen überein; bei 1., 2. und 4. Makkabäer teilt `makkabaeer.js` Kautzschs Text nach der geprüften Versabgleichung (`tools/maccabees/`) auf die griechischen Verse auf. Ändert sich diese Abgleichung oder der Text, müssen die betroffenen Verse in `lesung/` nachgezogen werden (`pruefen.py` meldet sie).

1. Lesen nach `LESEN.md`; die Zuordnung steht in `lesung/<Buch>/<Kapitel>.txt`
2. `pruefen.py <Buch>` – Wortlaut und Wortnummern, griechische Wörter ohne Deutsch
3. `bauen.py` – schreibt `app/kautzsch-il/<Titel>.js`

`lesung/<Buch>/textfehler-*.txt` sammelt vermutete Lesefehler der deutschen Transkription; der Text ist unverändert.
Prüfung: `node --test tests/kautzsch-il.test.js`.
