# Zwei Lesungen zur fertigen Fassung zusammenführen

Akzentangaben lassen sich mit `suche.py "Wort" akzent` prüfen und belegen.

Vorgaben der Leser: `<Arbeitsordner>/LESEN2.md` (zuerst lesen). Lesungen: `<Arbeitsordner>/A2/<Blatt>.tsv`, `<Arbeitsordner>/B2/<Blatt>.tsv`; Gegenüberstellung `<Arbeitsordner>/vergleich/<Blatt>.txt`; Bilder `<Arbeitsordner>/seiten/<Blatt>/`, `<Arbeitsordner>/voll/<Blatt>.jpg`.

1. **Jede Abweichung am Bild entscheiden** (vergrößern!). Auch Noten, die nur einer hat: wirklich da? Doppelt eingetragene (Rand zwischen zwei Spalten) nur einmal. Bleibt es offen: wahrscheinlichere Lesung, `unsicher`, andere Lesung in die Bemerkung.
2. Übereinstimmende Noten übernehmen; als unsicher vermerkte kurz am Bild ansehen. Lesung nie der Zählung anpassen.
3. Zahl paßt nicht: `unsicher` mit kurzer Bemerkung. Prüfe vorher, ob ein anderes Wort derselben Zeile mit Kringel besser paßt oder ob die Zahl verwandte Formen/Schreibungen zählt; das darf als „Vermutlich …" in der Bemerkung stehen, wenn es belegt ist (`suche.py`).

## Ausgabe `<Arbeitsordner>/fertig/<Blatt>.json`
```
{"mp":[{"stelle":"40:18","woerter":[1,2],"note":"ד","de":"Viermal.","belege":["1Sam 6:20","Isa 40:18","Isa 40:25","Job 5:1"]},
       {"stelle":"3:2","woerter":[5],"note":"ז","de":"Siebenmal.","belege":[],"unsicher":true,"bemerkung":"Die Zahl passt nicht: Im Bibeltext finden sich sechs Stellen."}],
 "mm":[{"stelle":"40:18","woerter":[1,2],"bemerkung":"Vier Stellen, aber nur drei Stichworte: Jes 40,25 ist aus der Zahl erschlossen.",
        "teile":[["ואל מי ד",[],"Viermal."],["ויאמרו אנשי בית שמש",["1Sam 6:20"]],["ואל מי תדמיון אל",["Isa 40:18","Isa 40:25"]],["קרא נא היש עונך",["Job 5:1"]]]}]}
```
- Reihenfolge nach Vers und Wort; `woerter` = Nummern aus text.txt, zusammenhängend. Bei Wortgruppen alle Wörter der Gruppe.
- `belege`: nur bei Zahlen 2–16, wenn die Stellen mit `suche.py` feststehen und die Zahl aufgeht; sonst `[]`. Bei ל immer `[]` (nur zusätzlich genannte Stellen).
- Bezieht sich eine Masora magna auf ein Wort der Nachbarseite, `stelle` und Wortnummer von dort nehmen (text.txt der Nachbarseite; Wörter im Vers von 1 an) und in der Bemerkung sagen: „Das Wort steht auf der vorigen/nächsten Seite." Die Leser haben dort oft `?` eingetragen.
- Eigene Ausschnitte nur nach `<Arbeitsordner>/fertig/arbeit_<erstes Blatt>/`.
- Buchkürzel: Gen Exod Lev Num Deut Josh Judg 1Sam 2Sam 1Kgs 2Kgs Isa Jer Ezek Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Ps Prov Job Song Ruth Lam Eccl Esth Dan Ezra Neh 1Chr 2Chr
- mm `teile`: [Text wie geschrieben, Stellen, Deutsch, Status]. Deutsch nur für Kopf (Zahl, Regel) und für Zusätze wie „וחד", nicht für zitierte Stichworte (die Stelle genügt). Unlesbares im Text als `[…]`, dazu Deutsch „[ … ] …" und Status `"partial"`.
- Deutsch einheitlich, mit Punkt: ל „Einmalig." · ב „Zweimal." … יב „Zwölfmal.", ab 13 „13-mal." · מל „plene", חס „defektiv" („Dreimal plene.", „Einmalig, und defektiv geschrieben." für ל וחס) · בסיפ „in diesem Buch" · בטע/בט „mit diesem Akzent" · ק „Zu lesen (Qere): „…“." · ס „Seder: Hier beginnt ein Leseabschnitt." · דכות „ebenso" · ב̇ מ̇ X „außer X" · קמצ „mit Qamets", פת „mit Patach" · רפ „ohne Dagesch" oder Versanfang (nach Zusammenhang) · רא פסוק „am Versanfang", סוף פסוק „am Versende". Ist eine Abkürzung nicht sicher aufzulösen: Teil in „[ … ]" setzen und `"status":"partial"`.
- `bemerkung`: ein bis zwei kurze Sätze für Leser der App, neue Rechtschreibung (dass, passt), deutsche Stellenangaben (Jes 40,25), ohne „Leser A/B" (statt dessen „ein Leser las …"), ohne Dateinamen und Arbeitshinweise. Nur wenn nötig. Keine Verweise auf gedruckte Ausgaben, keine christlichen Bezüge.
- Zum Schluß `python3 <Arbeitsordner>/pruefen.py <Blatt>` laufen lassen und alle gemeldeten Fehler beheben (Hinweise ansehen, Lesung nicht der Prüfung anpassen).
