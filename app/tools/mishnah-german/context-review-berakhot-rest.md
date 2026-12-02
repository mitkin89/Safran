# Berakhot 2–9: Kontextprüfung der deutschen Interlineargruppen

Geprüft am 2. Dezember 2026 durch Codex. Prüfgrundlage sind die gelieferten deutschen Haupttexte und die unveränderte, indexierte Kaufmann-Wortfolge. Das ist eine Kontextprüfung der Übersetzungszuordnung, keine neue Autopsie sämtlicher Manuskriptbilder und keine Vokalisationsprüfung.

## Abdeckung

| Kapitel | Hoffmann / Mischnajot | Goldschmidt |
| --- | ---: | ---: |
| 2 | 8 | 8 |
| 3 | 6 | 6 |
| 4 | 7 | 6 |
| 5 | 5 | 5 |
| 6 | 8 | 8 |
| 7 | 5 | 5 |
| 8 | 8 | 8 |
| 9 | 5 | 5 |
| **Summe** | **52** | **51** |

Alle 103 vorhandenen Editionsabschnitte wurden vollständig durchgesehen. Zusammen mit den zehn vorhandenen Kapitel-1-Prüfungen ergeben sich 113 Berakhot-Editionsabschnitte. Goldschmidts Kaufmann-Abschnitt 4:6 steht als Schluss des deutschen 4:5; es wurde kein fehlender deutscher Text erfunden.

Die Prüfdatei enthält 3.328 kleine Gruppen für 6.427 deutsche Haupttextwörter: 3.046 Gruppen mit festen Wortankern und 282 Gruppen ohne Wortanker. Davon sind 22 Gruppen ausdrücklich `uncertain`; die übrigen ankerlosen Gruppen sind beispielsweise Interpunktion, deutsche Hilfsbestandteile, Klammererklärungen oder ausformulierte Segensformeln. Eine vollständige Durchsicht behauptet daher keine lückenlose Wortgleichheit.

## Abschnittsübergreifende Zuordnungen

- Goldschmidt 3:2 wiederholt in einer Klammer Kaufmann 3:3. Die Klammer ist in kleine Gruppen aufgeteilt und mit `heRef: "3:3"` verknüpft; das eigene deutsche 3:3 bleibt erhalten.
- Goldschmidt 4:5 enthält am Schluss Kaufmann 4:6: Schiff/Floß/Herzensausrichtung. Der Karren aus Kaufmanns rechtem Rand fehlt in Goldschmidt und wird als nicht wiedergegeben dokumentiert.
- Goldschmidt 5:4 setzt zunächst Kaufmann 5:3 ab dem Vorbeter fort. Diese Gruppen haben `heRef: "5:3"`; erst danach beginnt die eigentliche 5:4-Entsprechung. Der Zusatz von den Guten und der Häresie hat kein entsprechendes Kaufmann-Wortmaterial.

Alle drei fremden Wortfolgen sind in `crossUnitSources` mit ihrem vollständigen unveränderten Wortarray und SHA-256 gebunden.

## Wesentliche offene Unterschiede

- 2:4 Goldschmidt: **UND** gegen Kaufmann **או** (oder).
- 3:1: Die Digital-Mishnah-Anmerkungen unterscheiden gestrichene Lesarten und Randkorrekturen. **נ׳א׳** sind Variantenmarker. Hoffmanns negative Klausel „nicht benötigt“ entspricht der gestrichenen Fassung und nicht der aktuellen positiven Hinter-der-Bahre-Klausel. Goldschmidts zweite „vor der Bahre“-Klausel entspricht nicht dem korrigierten **שלמטה** (unter der Bahre). Seine Toragebotsklausel ist auch keine wortgleiche Wiedergabe von **התפילין**.
- 4:4 beide Übersetzungen: **Überreste** steht nicht im Kaufmann-Wortlaut **את ישראל**.
- 5:4 Goldschmidt: **Gute/Häresie** fehlt in Kaufmann. Das zum Schweigen bringen aus 5:3 fehlt im vorhandenen deutschen Haupttext.
- 6:3 Hoffmann: **Milch/Käse/Eier** ist eine zusätzliche Klausel ohne entsprechende Kaufmann-Wörter.
- 6:8 beide Übersetzungen: **Inhalt/Auszug der drei** setzt **מעין שלוש** voraus; Kaufmann hat hier nur **ברכה אחת**.
- 8:4 Goldschmidt: zweimal **Tisch** gegen Kaufmann **הבית** (Haus/Stube).
- 9:3 Hoffmann: **der uns erhalten hat** ist keine wortgleiche Wiedergabe von **שהיגיענו**. Goldschmidt ergänzt die vollständige Shehechejanu-Formel um Leben/Bestehen; diese Zusatzbestandteile erhalten keine erfundenen Wortanker.
- 9:4 Goldschmidt: beim zweiten Auszug **eines** gegen Kaufmann **ושתים** (und zwei).
- 9:5 Goldschmidt: **bis in** gegen Kaufmann **מן** (von/seit).

Weitere Kürzungen, deutsche Auslegungen, Hilfsbestandteile und nicht eigens wiedergegebene Wörter stehen unmittelbar bei der jeweiligen Gruppe oder in `unrenderedHebrew`. Beispielsweise bleiben die Erweiterungen der Einladungsformeln in 7:3 von der späteren hebräischen Antwortformel unterschieden. Geteilte Quellformen wie **גידול יו**, **י הודה**, **הפרפר יות**, **של ש** und **אפיל ו** werden nur als erkennbare Einheiten gemeinsam verankert; die Wortgrenzen selbst bleiben erhalten.

## Geprüfte Quellannotationen und Validierung

Die Digital-Mishnah-Kaufmann-Annotationen wurden bei den relevanten Varianten berücksichtigt, insbesondere 3:1 sowie 8:6. In 8:6 ist **ע׳ע׳ז׳** ein linker Randzusatz nach **שלגוים**; Hoffmanns Götzendiener kann die zusammengefasste Bezeichnung wiedergeben, Goldschmidts Nichtjuden gibt den Hauptausdruck wieder und lässt die Randabkürzung unausgeführt. Weitere Korrektur- und Randannotationen wurden auf Konflikte mit den verwendeten Wortarrays durchgesehen.

Für jeden Abschnitt wurde geprüft:

1. Die Gruppen rekonstruieren den deutschen Haupttext exakt, einschließlich Quellartefakten und Klammern.
2. Die deutschen und hebräischen Quellhashes stimmen mit dem vorhandenen Abschnitt überein.
3. Alle lokalen und abschnittsübergreifenden Indizes sowie Kandidaten und ausgelassenen Indizes liegen innerhalb der jeweils gebundenen Wortfolge.
4. Jede `uncertain`-Gruppe hat leere feste Anker; Kandidaten bleiben unverbindlich.
5. Jeder nicht verankerte Kaufmann-Index ist in `unrenderedHebrew` erklärt, einschließlich bloßer Akkusativpartikeln.

Die Texte und generierten Anwendungsdaten wurden durch diese Arbeit nicht geändert. Es wurden keine biblischen Wörterbücher verwendet.
