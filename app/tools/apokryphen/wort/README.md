# Apokryphen Wort für Wort (Kautzsch 1900 unter Rahlfs)

Griechisch: `bundled/own/<Titel>/other/Septuaginta (Rahlfs).json`. Deutsch: `bundled/own/<Titel>/de/` (Kautzsch). Bisher nur Bücher, in denen Kapitel und Verse beider Fassungen übereinstimmen (`daten.py`).

1. Lesen nach `LESEN.md`; die Zuordnung steht in `lesung/<Buch>/<Kapitel>.txt`
2. `pruefen.py <Buch>` – Wortlaut und Wortnummern, griechische Wörter ohne Deutsch
3. `bauen.py` – schreibt `app/kautzsch-il/<Titel>.js`

`lesung/<Buch>/textfehler-*.txt` sammelt vermutete Lesefehler der deutschen Transkription; der Text ist unverändert.
Prüfung: `node --test tests/kautzsch-il.test.js`.
