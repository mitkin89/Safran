# Targum Jonathan Wort für Wort: Regeln der Durchsicht

Ein Programm (`vorschlag.py`) schlägt die Zuordnung vor; danach wurde jeder Vers mit Claude gelesen und berichtigt (Dezember 2026), zuletzt wurden einige Muster vereinheitlicht. `build.py` schreibt Text und Zuordnung in die App.

## Regeln
1. Ein aramäisches Wort zeigt auf das hebräische Wort, das es wiedergibt; auf mehrere (`3,4`), wenn es sie zusammenfasst (לנינוה für אל נינוה → 3,4; דבאילפא für אשר באניה).
2. Mehrere aramäische Wörter, die zusammen ein hebräisches Wort wiedergeben, tragen alle dessen Nummer: מן קדם für מלפני; סחור סחור לי für יסבבני; גברין עבדי קרבא für גבורים; כד הוה für einen Infinitiv oder ein Partizip.
   Fürwörter, die im Hebräischen in der Form stecken (Suffix, Person), zeigen auf dieses Wort: ויכסהו → ומכסן ליה beide; עשית → את עביד beide; ידעה → ידע יתה beide. Ebenso ד/די, אית, לית …, wenn sie Teil der Wiedergabe sind; reine Ortsangaben wie ארעא in תחום ארעא דישראל für גבול ישראל sind Zusatz.
3. **Zusätze** ohne Gegenstück bekommen `-`: erklärende Einschübe, ergänzte Sätze, פתגם נבואה (פתגם = דבר, נבואה = `-`), ergänztes דחלת/פולחנא/מימרא/קדם/יקרא vor dem Gottesnamen, wenn der Name selbst danach steht und das Hebräische dort kein eigenes Wort hat.
   Steht im Hebräischen aber ein Wort dafür, zeigt es darauf: אל־יהוה → קדם = אל, יי = יהוה; עיניך → מימרך; פני יהוה → שכינתא דיי: שכינתא = פני.
4. Umschreibung: Ersetzt eine aramäische Wendung einen hebräischen Ausdruck im Ganzen (Bild → Deutung), zeigen die tragenden Wörter auf die Wörter, die sie deuten, soweit es klar ist (כרם → עמא, wenn der Weinberg als Volk gedeutet wird). Was sich keinem Wort zuweisen lässt: `-`. Nicht raten.
5. את → ית; fehlt ית, bleibt את ohne Gegenstück (nichts zu tun). Gleiches Wort mehrmals im Vers: auf Reihenfolge achten, das ist die häufigste Fehlerquelle des Programms. Auch auf Verschiebungen um eins in Aufzählungen und Namenslisten achten.
6. Hebräische Wörter dürfen unbenutzt bleiben. Bei Ketiv/Qere können beide Formen stehen: das Aramäische zeigt auf die Form, der es folgt, sonst auf beide.
7. Steht Text des Targums offenbar im falschen Vers oder ist er verderbt, ordne zu, was geht, und notiere die Stelle in der Fehlerliste.
