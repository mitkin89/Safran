# Ta'anit: vollständige Kontextprüfung beider Versionen

Geprüft durch Codex am 2. Dezember 2026. Grundlage sind ausschließlich die vorhandenen deutschen Haupttextabschnitte und die tatsächliche, unveränderte diplomatische Kaufmann-Folge K/S07326 mit ihren TEI-Annotationen. Keine neue Bildprüfung behauptet, keine biblischen Wörterbücher verwendet, keine Originaltexte oder Wortgrenzen geändert.

| Version | Quellabschnitte | Deutsche Quellwörter | Gruppen | Unsichere Gruppen |
|---|---:|---:|---:|---:|
| Hoffmann | 34/34 | 3.045 | 956 | 13 |
| Goldschmidt | 32/32 | 2.889 | 973 | 18 |
| Gesamt | 66/66 | 5.934 | 1.929 | 31 |

31 Gruppen in18 Quellabschnitten bleiben ausdrücklich unsicher. Alle66 Abschnitte wurden vollständig kontextuell gelesen. Die übrigen Gruppen sind kleine Wort-/Idiomgruppen; keine verknüpfte Gruppe überschreitet neun deutsche Quellwörter. Ausführliche ergänzende Zitate und zusätzliche ungesicherte Regelblöcke sind ohne fingierte hebräische Vollwortanker erhalten.

## Belegte Abschnittsverschiebungen bei Goldschmidt

- Deutsch1:1 enthält auch Regenbitte und ersten Juda-Abschnitt aus K1:2.
- Deutsch2:2 enthält den gesamten Psalm-/Zusatzsegen-Abschnitt K2:3.
- Deutsch3:2 enthält Stadt-/Regenausfall-Abschnitt K3:3.
- Deutsch4:8 beginnt mit Gamliel/Judah/Bettumlegen aus K4:7.

Jede fremde Zielgruppe trägt `heRef`; `crossUnitSources` enthält genau die tatsächliche K-Wortfolge und deren SHA-256. Die Abschnitte2:3 und3:3 fehlen somit nicht bloß deshalb im Text, weil kein eigener deutscher Quellenref vorliegt.

## Bedeutende offene Unterschiede

- 1:1: K kein Segenszeichen gegenüber deutschem Fluchzeichen. K überzeilige Gebetsstellenangabe בתחיית המתים fehlt deutsch.
- 1:4: Beide deutschen Versionen nennen drei Fasttage für die Einzelnen; diese Zahl fehlt im tatsächlichen K-Abschnitt. Die Zahl öffentlicher Fasttage im folgenden Abschnitt ist kein Ersatzanker.
- 2:4 und2:5: K eure Vorfahren gegenüber deutsch unsere.
- 2:5: K bejaht ausdrücklich die Amen-Antwort; beide deutschen Haupttexte verneinen sie. Der TEI-Abschnitt wurde hierzu geprüft: keine Negation oder negierender Nachtrag. Zusätzliche deutsche Tempelberg-Beschränkung fehlt im K-Bericht.
- 3:7: Goldschmidts Trupp ersetzt K Nichtjuden/Völker; keine gesicherte Lexemgleichheit.
- 3:8: K direkte Bannnotwendigkeit gegenüber deutscher Ausnahmebedingung Wärest du nicht Honi. Bei Goldschmidt außerdem heiliger Name gegenüber K großer Name sowie in Jerusalem gegenüber K aus Jerusalem.
- Hoffmann4:2 bzw. Goldschmidt4:3: zusätzlicher Vier-Tage-Fastenblock samt Ausnahmen/Begründungen in K nicht vorhanden, auch nicht als gleichlautende Aussage in einem anderen K-Abschnitt. Kein falscher Anschluss an die andere Wachentabelle2:6.
- 4:5: Zattu/Zatu gegenüber K Zatuel als Namensabweichung offen.
- Goldschmidt4:6: Postumus gegenüber K Apistmos; Stadt schleifen gegenüber K pflügen.
- 4:8: erster K-Personenkreis בני gegenüber deutschem Töchter nicht stillschweigend gegendert; der zweite K-Satz nennt tatsächlich בנות und wird entsprechend normal verknüpft.

Zusätzliche ausgeschriebene Versstücke, eckige Erzähler-/Funktionsangaben und wiederholte deutsche Erklärungsphrasen sind als solche dokumentiert. Bei gekürzten Zitaten wird keine imaginäre ausgeschriebene hebräische Wortfolge angelegt. Aussagen über fehlenden Wortlaut betreffen nur die hier vorhandenen Haupttextauszüge und den tatsächlichen K-Bestand, niemals eine pauschale Auslassung im historischen Gesamtwerk.

## TEI und Validierung

Beachtet sind unter anderem die überzeilige Gebetsangabe1:1, die Randergänzungen der Zitateinleitung und Israelitengruppe4:2, lokale h2-Korrekturen und der Zusatz שלעולם3:8 sowie die lokalen Korrekturen4:8. Die vorhandene diplomatische Basis bleibt unverändert; keine Handkorrektur wurde auf eine andere Passage übertragen.

Geprüft: lückenlose Abdeckung aller66 Quellrefs; exakter deutscher Textjoin; beide Quellhashes; Gleichheit jeder lokalen und fremden Zielwortfolge mit `K.units[ref].words`; sämtliche Anker-/Kandidatenindexgrenzen; Crossref-Hashes. Jeder K-Index jedes verwendeten Zielfelds ist durch Bestimmungsanker, unsicheren Kandidaten oder objektförmigen `unrenderedHebrew`-Eintrag mit konkretem Grund dokumentiert. Partikeln, echte Platzhalter, Siglen, abgekürzte Zitate und in anderen Abschnitten bereits belegte Überhänge werden dabei unterschieden.
