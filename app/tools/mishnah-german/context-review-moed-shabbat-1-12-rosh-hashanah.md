# Kontextprüfung: Schabbat 1–12 und Rosch ha-Schana

Prüfdatum: 2. Dezember 2026. Reviewer: Codex.

Die Prüfung betrifft die vollständigen vorhandenen deutschen Haupttexte und ihre Zuordnung zur unveränderten, indexierten Kaufmann-Transkription. Die deutschen Auszüge wurden vollständig im Kontext gelesen. Relevante Digital-Mishnah-K-TEI-Annotationen wurden kontrolliert. Dies ist keine neue Bildautopsie aller Manuskriptseiten und keine neue Vokalisationsprüfung. Es wurden keine biblischen Wörterbücher benutzt.

## Vollständiger Umfang

| Text | Hoffmann / Mischnajot | Goldschmidt | Summe |
| --- | ---: | ---: | ---: |
| Schabbat, Kapitel 1–12 | 76 | 69 | 145 |
| Rosch ha-Schana, vollständig | 35 | 33 | 68 |
| **Gesamt** | **111** | **102** | **213** |

Die Prüfung stimmt exakt mit dem tatsächlichen Quellinventar überein. Nicht identisch nummerierte oder zusammengezogene deutsche Abschnitte wurden nicht ausgelassen. Alle 15.025 deutschen Haupttextwörter sind exakt in ihrer ursprünglichen Reihenfolge erhalten, einschließlich OCR-Artefakten, offenen Satzenden, Zitaten und Klammern.

Die Prüfdatei enthält 7.097 kleine Wort-/Idiomgruppen: 6.553 Gruppen mit festen Kaufmann-Wortankern und 544 Gruppen ohne feste Anker. Davon sind 55 Gruppen in 37 Editionsabschnitten ausdrücklich `uncertain`. Diese haben keine festen hebräischen Anker; Kandidaten und konkrete Gründe stehen an der jeweiligen Gruppe. Die anderen ankerlosen Gruppen umfassen echte deutsche Erläuterungen, Hilfsbestandteile, Interpunktion oder ausgeführte Zitat-/Formelerweiterungen. Eine vollständige Kontextprüfung bedeutet keine behauptete lückenlose Wortgleichheit.

## Unterschiedliche Abschnittseinteilung

Folgende zehn deutsche Ursprungsabschnitte enthalten echte abschnittsübergreifende Entsprechungen. Alle werden über `heRef` und ein vollständiges, mit SHA-256 gebundenes `crossUnitSources`-Wortarray gesichert:

| Deutscher Ursprungsabschnitt | Zusätzlich zugeordneter Kaufmann-Abschnitt |
| --- | --- |
| Schabbat Goldschmidt 1:6 | 1:7 und 1:8 |
| Schabbat Goldschmidt 1:10 | 1:11 |
| Schabbat Goldschmidt 3:3 | 3:4, Tiberias-Teil |
| Schabbat Goldschmidt 6:6 | 6:7 |
| Schabbat Hoffmann 8:4 | 8:3, Pech/Schwefel/Wachs |
| Schabbat Goldschmidt 8:2 | 8:3 und 8:4 |
| Schabbat Goldschmidt 9:3 | 9:4 |
| Schabbat Goldschmidt 11:1 | 11:2, Altane/Leviten |
| Schabbat Goldschmidt 12:5 | 12:4, Fortsetzung des Urteils |
| Rosch ha-Schana Goldschmidt 4:1 | 4:2 |

Zusätzlich ist die vollständig nicht enthaltene Kaufmann-Einheit **Rosch ha-Schana 2:9** im Nachbarreview Goldschmidt 2:8 als Zielquelle gebunden: alle **145 Wörter**, vollständiges Wortarray mit SHA-256 und sämtliche Indizes in `unrenderedHebrew` mit `heRef: "2:9"`. Die gesamte vorhandene Goldschmidt-Extraktion wurde nochmals nach der Gamliel/Josua-Erzählung durchsucht; kein entsprechender Überhang ist enthalten. Damit besitzen elf Ursprungsreviews zusätzliche Zielquellen: zehn echte Überhänge und eine ausdrücklich vollständig nicht vertretene Einheit.

Kein deutscher Quellabschnitt wurde neu erfunden oder verschoben. Die Quellenwörter und Wortgrenzen bleiben erhalten. Geteilte Kaufmann-Wörter wurden nur bei erkennbarer Einheit gemeinsam verankert, etwa `המרק יד`, `המס יך`, `מנע ל`, `באו יר` und `שאינ ו`.

## Besonders wichtige offene Befunde

- **Schabbat 6:8:** Beide deutschen Haupttexte erlauben bei den ersten Lederstützen das Ausgehen und den Eintritt in den Tempelvorhof. Das tatsächliche Kaufmann-Wortarray enthält dort **אין יוצאין** und **ואין נכנסין**, also Negationen. Die TEI zeigt keine Tilgung dieser Negationen. Die positive deutsche Erlaubnis wird daher ausdrücklich nicht als gleichbedeutend verknüpft. Die nachfolgende Stuhl-/Stützenklausel ist als rechter Randnachtrag dokumentiert und wird separat behandelt.
- **Schabbat 6:10:** Deutsch nennt Meir als Erlauber und die Weisen als Verbieter. Kaufmann nennt **יוסי** als Erlauber und **מאיר** als Verbieter. Die Sprecherabweichung bleibt offen.
- **Schabbat 12:4–5:** Deutsch Goldschmidt nennt die Weisen als Freisprecher, Kaufmann **ר׳ יהושע**. Außerdem ist die Bedingung zusammen lesbarer Schrift nicht pauschal mit physischem Aneinanderstoßen der Tafeln gleichgesetzt.
- **Rosch ha-Schana 4:3:** Bei der zweiten Lulav-Ortsangabe steht in Kaufmann **במקדש**, beide deutsche Texte haben **in der Provinz**. Der rechtlich relevante Ortsunterschied bleibt offen; die Kaufmann-TEI enthält hier keine entsprechende Ortskorrektur.
- **Rosch ha-Schana 4:5:** In der zweiten Segensverbindung hat Kaufmann **קדושת השם**, die deutschen Texte Tagesheiligung. Diese Segensbezeichnungen werden nicht gleichgesetzt.
- **Rosch ha-Schana 1:5:** Hoffmanns **bei Sonnenuntergang** entspricht nicht sicher **בעליל**, das klare/offenkundige Sichtbarkeit bezeichnet. Beide Vorkommen bleiben offen. Die sichtbare Schadenslücke `□` wird als solche dokumentiert.

Weitere offene Unterschiede betreffen unter anderem Chananja/Chanina und Eliezer/Eleazar, Leinöl/Sesamöl, Keule/runden Schild, räumliche Relationswörter, zusätzliche Dukhsustus-/Mesusa-Klauseln ohne Kaufmann-Gegenstück, konkrete Körperteildeutungen, eine zusätzliche Schiff→Meer-Alternative, beschädigte Namensfolgen im deutschen RTL-Text und einzelne Mengenangaben. Diese stehen vollständig in der JSON-Datei mit lokalen Kandidaten und Gründen.

## Vorhandene deutsche Extraktion ist stellenweise kürzer

Nachbarabschnitte und die übrigen vorhandenen Traktatabschnitte wurden auf mögliche Fortsetzungen geprüft. Es wurde zunächst zwischen anderer Einteilung und tatsächlicher Nichtenthaltung im **gelieferten deutschen Haupttext** unterschieden.

Insbesondere enthalten einige Goldschmidt-Auszüge nur den Anfang oder einen Teil der entsprechenden Kaufmann-Einheit, etwa Schabbat 2:3, 3:5–6, 4:1–2, 7:4, 8:5, 10:5–6 und 11:3 sowie Rosch ha-Schana 2:8 und 4:4, 4:6. Die jeweils nicht vertretenen Kaufmann-Indizes sind konkret in `unrenderedHebrew` dokumentiert. Das ist keine Behauptung, dass diese Stellen im historischen Gesamtwerk Goldschmidts fehlten. Es wurde kein Ersatztext aus einer anderen Übersetzung eingesetzt.

Wiederholungen, Randtexte und Kürzungen bleiben sichtbar: So steht die Bestandsregel in Schabbat 12:1 im Kaufmann-Wortarray doppelt, eine Instanz als rechter Randnachtrag; beide deutschen Haupttexte formulieren sie nur einmal. Ausgeschriebene deutsche Schriftzitate, die `וגו׳` auflösen, erhalten keine erfundenen hebräischen Einzelwortanker.

## Abschließende Validierung

Alle folgenden Prüfungen bestanden für sämtliche 213 Records:

1. Vollständiger Sollumfang aus den tatsächlichen vorhandenen Editionseinheiten, ohne Duplikate.
2. Exakte Rekonstruktion jedes deutschen Haupttextes aus den Gruppen.
3. Beide Quellhashes gegen den vorhandenen deutschen Text und das unveränderte Kaufmann-Wortarray.
4. Übereinstimmung der eigenen und aller abschnittsübergreifenden Wortarrays mit den tatsächlichen K-TEI-Wörtern.
5. Gültige lokale und fremde Indizes, einschließlich `candidateHe` und `unrenderedHebrew`.
6. Leere feste Anker für jede `uncertain`-Gruppe und konkrete Gruppenbegründungen.
7. Jeder eigene sowie jeder für Crossrefs gebundene Kaufmann-Index ist durch Link, unverbindlichen Kandidaten oder begründetes `unrenderedHebrew`-Objekt dokumentiert.

Die Arbeit verändert ausschließlich diese Prüfdatei und diesen Bericht. Quelltexte und generierte Anwendungsdaten wurden nicht geändert. Kein Apply, Commit oder Push wurde ausgeführt.
