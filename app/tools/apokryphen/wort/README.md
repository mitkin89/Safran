# Apokryphen Wort für Wort (Kautzsch 1900 unter Rahlfs)

Griechisch: `bundled/own/<Titel>/other/Septuaginta (Rahlfs).json`. Deutsch: `bundled/own/<Titel>/de/` (Kautzsch). Bei Baruch, Brief Jeremias, 3. Makkabäer, Psalmen Salomos und Gebet Manasses stimmen die Verse beider Fassungen überein; bei 1., 2. und 4. Makkabäer teilt `makkabaeer.js` Kautzschs Text nach der geprüften Versabgleichung (`tools/maccabees/`) auf die griechischen Verse auf. Weisheit, 3. Esra, Judit, Susanna und Bel stehen unter dem griechischen Titel (Susanna nur nach Theodotion, weil Kautzschs Spalte nach der alten Septuaginta in Safran noch fehlt: Druck S. 184–189); dort wird der deutsche Text kapitelweise fortlaufend gelesen und beim Lesen auf die griechischen Verse verteilt (`STROM` in `daten.py`). Ändert sich diese Abgleichung oder der Text, müssen die betroffenen Verse in `lesung/` nachgezogen werden (`pruefen.py` meldet sie).

1. Lesen nach `LESEN.md`; die Zuordnung steht in `lesung/<Buch>/<Kapitel>.txt`
2. `pruefen.py <Buch>` – Wortlaut und Wortnummern, griechische Wörter ohne Deutsch
3. `bauen.py` – schreibt `app/kautzsch-il/<Titel>.js`

Auffällige Stellen im deutschen Text sind an den Seitenbildern geprüft: `DRUCK.md`.
Prüfung: `node --test tests/kautzsch-il.test.js`.
