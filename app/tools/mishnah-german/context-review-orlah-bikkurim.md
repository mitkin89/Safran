# Kontextprüfung Orlah und Bikkurim

Geprüft am 2. Dezember 2026 durch Codex. Grundlage: unveränderte `hoffmann`-Haupttexte und die jeweils lokal gebundene Kaufmann-Wortfolge aus `MISHNAH_TEXTCRIT_BOOKS`, Zeuge K/S07326. Keine biblischen Wörterbücher verwendet. Keine Quelldaten, Wortgrenzen, Interpunktionsfehler oder Lesarten verändert.

| Traktat | Einheiten | Deutsche Quellwörter | Gruppen | Unsichere Gruppen | Einheiten mit offenen Differenzen |
|---|---:|---:|---:|---:|---:|
| Orlah | 35/35 | 1.905 | 602 | 8 | 7 |
| Bikkurim | 39/39 | 2.556 | 823 | 26 | 9 |
| Gesamt | 74/74 | 4.461 | 1.425 | 34 | 16 |

Die vollständigen deutschen Texte sind in deutscher Reihenfolge rekonstruiert. Gruppen wurden kontextuell anhand der Sprecher, Satzbezüge, Verbots-/Erlaubnisfolgen und Gegenstände bestimmt. Viele deutsche Rechtsbegriffe erläutern ein einziges hebräisches Wort; größere notwendige Paraphrasen sind dokumentiert. Alle übrigen Gruppen sind klein; eine ganze Einheit wurde nirgends pauschal auf die ganze hebräische Folge gebunden.

## Offene Differenzen

- Orlah 1:3: Kaufmann zu Erde/Staub gemacht gegenüber deutsch mit Erde bedeckt.
- Orlah 1:4; 2:1 und Bikkurim 2:10: Elazar-/Elieser-Sprecherform bleibt vorsichtig ungeklärt.
- Orlah 1:7: Josiah/Jose; insbesondere verbietet Kaufmann Blättersaft, während Deutsch Blätter- und Wurzelsaft gemeinsam erlaubt.
- Orlah 2:4 und 2:6: medammaʿ/מדמע gegenüber deutscher neutraler Tätigkeit mischen nicht als gesicherte Wortäquivalenz behandelt.
- Orlah 2:5: fragte gegenüber gehört.
- Bikkurim 2:2: Jerusalem bestimmt in Kaufmann den Verzehr, in der deutschen Wachstumsphrase dagegen den Wachstumsort.
- Bikkurim 2:11: abweichende Negation der Gelübdebedingung; Unreinheit durch ein Glied vom Lebenden gegenüber deutschem Speiseverbot.
- Bikkurim 3:3: Ochs mit ihnen gegenüber vor ihnen.
- Bikkurim 3:9: deutsche von-Phrase lässt den Gegenstand der Fruchtarten offen; Kaufmann behandelt Bekränzungsmaterial.
- Bikkurim 4:2–5: zahlreiche längere deutsche Regeln fehlen im lokal gebundenen Kaufmann-Abschnitt und bleiben ohne sichere Anker. In 4:5 insbesondere kein Nazir gegenüber Nazir sowie R. Meir gegenüber R. Jose.

## Bikkurim 4 ist tatsächlich in Kaufmann gebunden

Die Einheiten `S07326.1.11.4.1` bis `.5` stehen im K-Zeugen; der TEI-Text läuft bis in Spalte `S07326.42rB`. Es handelt sich nicht um eine unbelegte Ersatzliste. Sichtbare Annotationen sind lokale Überschreibungen/Ergänzungen, eine Füllsilbe sowie eine gestrichene Wiederholung. Sie wurden bei der Kontextprüfung berücksichtigt; es gibt keine Metadatenbasis, das ganze Kapitel als nicht-Kaufmann zu verwerfen. Vorhandene Entsprechungen sind daher verknüpft, abweichende Aussagen ausdrücklich offen geblieben.

Zusätzlicher Kaufmann-Wortlaut ohne deutsche Wiedergabe steht jeweils in `unrenderedHebrew`, etwa Bikkurim 1:6 die Regel vom Laubhüttenfest bis Chanukka samt R. Jehudah ben Betera. Keine vermutete Nummernverschiebung als neue Zuordnung erfunden.

## Validierung

Für alle 74 Einheiten geprüft: exakte Rekonstruktion des deutschen Haupttexts durch Zusammenfügen der Gruppen, beide SHA-256-Hashes, Grenzen sämtlicher Anker und Kandidaten, lückenlose Referenzabdeckung und identische Übereinstimmung der `.he`-Folge mit den Worttexten der jeweiligen K-Einheit. Status `uncertain` hat keine bestätigten `he`-Anker; Kandidaten sind als solche separat ausgewiesen.

## Abschnittsübergreifende Nachprüfung Bikkurim 4

Der Mutter/Reinigungsblut-Satz in Deutsch4:2 steht tatsächlich in Kaufmann4:4. Er ist mit `heRef:4:4` und gehashter `crossUnitSources` verknüpft; das dortige und wie Frauen bleibt als fehlender Vergleich dokumentiert. Die Bart-/Totenregeln aus Deutsch4:2 haben Kandidaten in Kaufmann4:3 mit abweichender rechtlicher Negation. Die negative Leviratsregel Deutsch4:3 hat einen anders formulierten positiven Kandidaten in Kaufmann4:2; der Satz vom unreinen Mutterblut einen Kandidaten in Kaufmann4:4, der jedoch Reinigungsblut nennt. Diese echten Differenzen bleiben unsicher, nun mit ausdrücklich benanntem anderen Quellenabschnitt. Die restlichen vermeintlichen Verschiebungen ergaben keine gleiche Aussage in einem anderen Abschnitt.
