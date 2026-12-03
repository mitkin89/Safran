# Kontextprüfung Moed: Yoma und Shekalim

Stand: 2026-12-02. Reviewer: Codex.

## Vollständiger geprüfter Quellumfang

| Traktat / deutsche Version | Einheiten | Wörter |
|---|---:|---:|
| Mishnah Yoma / hoffmann | 61 | 5087 |
| Mishnah Yoma / goldschmidt | 55 | 4638 |
| Mishnah Shekalim / hoffmann | 52 | 4258 |

Alle **168 vorhandenen deutschen Abschnitte mit 13.983 Wörtern** wurden vollständig gelesen und kontextuell in **5.656 Wort-/Idiomgruppen** gegliedert. Beide deutschen Yoma-Versionen wurden separat geprüft; Shekalim besitzt im aktuellen Datenbestand ausschließlich die Version `hoffmann`. Keine maschinellen Vorschläge wurden bloß in „reviewed“ umbenannt.

**90 unsichere Gruppen (470 deutsche Wörter) in 45 deutschen Abschnitten** bleiben ausdrücklich ohne sichere hebräische Anker. Wörter, Wortgrenzen und Abschnittstexte sind unverändert. Echtes erläuterndes Material bleibt ohne Einzelwortanker und wird in den Kontextnotizen begründet.

## Abschnittsverschiebungen

188 Gruppen besitzen ausdrücklich `heRef` und ein mit Originalarray und SHA-256 gebundenes `crossUnitSources`-Ziel:

- Goldschmidt 1:4 beginnt mit Kaufmann 1:3.
- Goldschmidt 1:5 endet mit Kaufmann 1:6.
- Goldschmidt 3:1 enthält auch Kaufmann 3:2.
- Goldschmidt 3:3 endet mit dem Vorhangbeginn aus Kaufmann 3:4.
- Goldschmidt 3:4 enthält auch Kaufmann 3:5.
- Goldschmidt 3:6 enthält auch Kaufmann 3:7.
- Goldschmidt 5:5 enthält auch Kaufmann 5:6.
- Goldschmidt 6:3 enthält den Anfang von Kaufmann 6:4; Goldschmidt 6:4 enthält den Anfang von Kaufmann 6:5.
- Goldschmidt 7:1 enthält den Anfang von Kaufmann 7:2; Goldschmidt 7:3 beginnt am Ende bereits Kaufmann 7:4.

Die originalen deutschen Quellabschnitte bleiben dabei gespeichert. Eine unabhängige In-Memory-Projektion mit der aktuellen Anzeigeimplementierung zeigt jede der 5.656 deutschen Gruppen **genau einmal**.

## Wichtige Quellen- und Kontextbefunde

- **Yoma 1:7:** Kaufmann nennt junge Leviten; beide deutschen Versionen junge Priester.
- **Yoma 2:5:** Die zusätzliche Anfangszahl zwölf in beiden deutschen Versionen fehlt in der tatsächlichen Kaufmann-Anfangsliste neun/zehn/elf.
- **Yoma 3:3 / 3:6:** Die zehn Waschungen sowie die vollständige Entkleidungsalternative des R. Meir stehen nicht im aktuellen Kaufmann-Wortbestand dieser Abschnitte; keine sichere Zuordnung erfunden.
- **Yoma 3:8:** Das tatsächlich transkribierte ושחטתי ist nicht zu einem passenden Sündenverb korrigiert worden.
- **Yoma 4:2:** Kaufmann kürzt die fortgesetzte Beichte und den Schriftvers ausdrücklich mit וגו׳ ab. Die ausgeschriebene deutsche Fortsetzung wird als solche erläutert, ohne einzelne hebräische Wörter zu erfinden.
- **Yoma Goldschmidt 5:1:** Nach dem Geräte-/Handvollabschnitt endet der verfügbare deutsche Haupttext. Nachbarabschnitte und die ganze Goldschmidt-Datei wurden auf Vorhang-/Allerheiligstenpassagen durchsucht; die lange Kaufmann-Fortsetzung zu Weg, Räucherung und kurzem Gebet steht dort nicht.
- **Yoma 6:2:** Der tatsächliche Kaufmann-Abschnitt endet nach dem zweiten אנא השם. Seine TEI-Annotationen wurden geprüft: Füller und Abkürzungen, keine vollständige Gebets-/Niederwerfungsfortsetzung. Die deutschen Fortsetzungen bleiben ausdrücklich ungewiss; hier wurde kein dort nicht vorhandenes וגו׳ angenommen.
- **Yoma 6:8:** Die zusätzliche Ismael-Erzählung vom weißwerdenden Band fehlt im Kaufmann-Abschnitt und bleibt offen.
- **Yoma 7:1 / 7:4:** Zusätzliche Jerusalem-Benediktion beziehungsweise Goldschmidts zusätzliches letztes Bad werden nicht zu vorhandenen Kaufmann-Wörtern umgedeutet.
- **Shekalim 1:5:** Kaufmann nimmt ausdrücklich Sünd- und Schuldopfer an, während der deutsche gemeinsame Verneinungssatz sie ablehnt.
- **Shekalim 3:1:** Abweichende Monats-/Tagesangaben wurden offengelassen: Ab statt Elul sowie 29 Elul statt 1 Tischri.
- **Shekalim 8:1:** Der deutsche Text beschreibt laufende reine/unreine Personen, Kaufmann dagegen die Reinheit gefundenen Speichels in Mitte/Seiten. Die erklärende Verschiebung wird nicht als identischer Wortlaut ausgegeben.
- **Shekalim 8:5:** Sohn des Vorstehers gegenüber Vorsteher sowie zweiundachtzig Myriaden gegenüber zweiundachtzig jungen Mädchen bleiben ausdrücklich ungewiss.

Weitere einzelne Namens-, Orts-, Körperteil- und Tätigkeitsunterschiede haben jeweils konkrete Notizen im JSON.

## Quellen und Grenzen

Verwendet wurden die unveränderten deutschen Haupttexte in `app/mishnah-german/mishnah-yoma.js` und `mishnah-shekalim.js` sowie die tatsächlichen indizierten Kaufmann-K-Wortfolgen und relevanten Annotationen in `app/mishnah-textcrit/mishnah-yoma.js` und `mishnah-shekalim.js`. Die TEI-Schicht enthält auch Korrekturen und geteilte Wörter; diese Grenzen bleiben bestehen. **Keine neue Faksimile-/Bildprüfung** wird behauptet. Keine biblischen Wörterbücher wurden verwendet.

## Validierung

- Alle 168 vorhandenen deutschen Quellabschnitte erfasst, keine doppelten Review-Schlüssel.
- Jedes deutsche Wort exakt und in Originalreihenfolge aus den Gruppen rekonstruierbar.
- Beide Quellhashes je Abschnitt mit JavaScript-JSON-kompatibler SHA-256-Berechnung bestätigt.
- Alle ursprünglichen hebräischen Arrays stimmen exakt mit dem tatsächlichen K-TEI-Wortbestand überein.
- Alle lokalen und fremden Indizes ganzzahlig, gültig und an ihren richtigen Quellabschnitt gebunden; sämtliche Crossref-Arrays und -Hashes bestätigt.
- Jeder lokale K-Index ist durch Link, unsicheren Kandidaten oder begründetes `unrenderedHebrew`-Objekt erfasst; auch ausschließlich fremd projizierte Abschnitte wurden auf die verbleibenden Objektmarker/elliptischen Verben geprüft.
- Anzeigeprojektion aller deutschen Gruppen genau einmal, ohne Quelltextverschiebung oder Duplikation.

Nur die zugewiesene JSON und diese Dokumentation wurden geschrieben. Kein Apply, kein Commit und kein Push.
