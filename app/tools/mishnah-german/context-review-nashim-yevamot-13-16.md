# Kontextprüfung: Yevamot 13–16

Geprüft am 2. Dezember 2026 durch Codex. Alle 76 vorhandenen deutschen Quellabschnitte mit 7.620 durch Leerraum getrennten Wörtern wurden vollständig kontextuell gegen die tatsächlichen K-Wörter samt ihren TEI-Annotationen gelesen. `hoffmann` bezeichnet hier die Mischnajot-Ausgabe, nicht einen behaupteten alleinigen Übersetzungsautor; `goldschmidt` bezeichnet den gelieferten Auszug. Keine Faksimileprüfung und keine biblischen Wörterbücher wurden verwendet.

| Version | Quellabschnitte | Wörter | Eigene Wort-/Idiomgruppen | Unsichere Gruppen | Unrendered-Einträge |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mischnajot (`hoffmann`) | 39 | 4.120 | 793 | 8 | 9 |
| Goldschmidt | 37 | 3.500 | 752 | 5 | 11 |
| Gesamt | 76 | 7.620 | 1.545 | 13 | 20 |

Die JSON-Datei enthält manuell erarbeitete neue Wort- und Idiomgruppen. Vorhandene Maschinenanker wurden nicht zu geprüften Ankern umgestempelt. Deutsche Haupttexte, K-Wortgrenzen und Quellhashes bleiben erhalten. Unbeankerte deutsche Erläuterungen tragen einen konkreten Kommentar. Echte Personen-, Namens-, Bedingungs- und Rechtsfolgenabweichungen haben leere aktive Anker, `status: uncertain` und explizite Kandidaten.

## Abschnittsverschiebungen und leere lokale Arrays

- Goldschmidt 13:4 enthält zusätzlich K 13:5. Ein eigener deutscher 13:5 fehlt als Nummer; der zusätzliche letzte Mann mit erneuter Weigerung, K 13:5,10–12, fehlt jedoch tatsächlich im gelieferten Auszug. Mischnajot hat diesen Fall in runden Klammern.
- Goldschmidt 13:12 enthält zusätzlich vollständig K 13:13. Der fehlende eigene deutsche 13:13 ist daher kein inhaltlicher Ausfall.
- K Kapitel 14 besitzt nur 14:1–4. Sein 236 Wörter langer Abschnitt 14:4 enthält sechs deutsche Fallgruppen. Beide deutschen 14:4 enthalten K 0–39; 14:5 enthält 40–79; 14:6 enthält 80–122; 14:7 enthält 123–158; 14:8 enthält 159–195; 14:9 enthält 196–235.
- Alle zehn deutschen Quellabschnitte 14:5–9 besitzen im Original `he: []`. Dieses Array bleibt unverändert und wird als solches gehasht. Jede Gruppe, auch eine deutsche Ergänzung ohne Anker, ist ausdrücklich an `heRef: "14:4"` gebunden. Jedes dieser Reviews enthält das vollständige tatsächliche K-14:4-Wortarray und dessen Hash in `crossUnitSources`; es werden keine K-Abschnitte 14:5–9 erfunden.

Insgesamt wurden 13 vollständige Crosssource-Arrays samt eigenen Hashes geprüft. Die Unrendered-Hinweise zu den übrigen fünf Fallgruppen in deutschem 14:4 erklären ausdrücklich, dass diese Inhalte in 14:5–9 vorhanden sind; sie behaupten keinen Ausfall aus der Übersetzung.

## Konkrete Befunde

- 13:1: Mischnajot macht die abschliessende Weigerung nach dem Warten zu einer alternativen sofortigen Heirat. K hat kein entsprechendes „oder“; die Gruppe bleibt unsicher.
- 13:2: Beide deutschen Hanina/Chanina-Nennungen stehen gegen K חנניה. Das nach ליש׳ gestrichene לא wird nicht als aktive Negation eingesetzt; die positive Speiseerlaubnis entspricht der erhaltenen K-Schicht.
- 13:3: Die erhaltene K-Korrektur היא statt אינה im ersten Fall wird beachtet.
- 13:4: Die erste Scheidebrief-Folge steht in K als vollständiger erhaltener Randzusatz und wird nicht ausgelassen. Der zusätzliche Goldschmidt-Fall wird mit explizitem Fremdbezug erfasst.
- 13:6: Mischnajots zwei Elieser stehen gegen K אלעזר/אלעז׳; Goldschmidts Eleazar stimmt. Die deutsche Einigkeitserklärung am Schluss ist eine erklärte Ergänzung.
- 13:7: Goldschmidt lässt die Waiseneigenschaft im ersten Schwesternfall aus. Die geteilten K-Klagerufe אילו/אי לו und die ergänzten Wörter werden tatsächlich berücksichtigt.
- 13:9: Goldschmidts positive Untauglichkeitsfolge für die Minderjährige steht gegen K לא פסל. Diese gegensätzliche Rechtsfolge bleibt unsicher; sie wird nicht durch einen gewöhnlichen Wortlink geglättet.
- 13:11: Mischnajot lässt die erste Bruder-Alternative K 10–14 aus.
- 14:3: Mischnajots „frei von der Chaliza oder der Leviratsehe“ drückt im Befreiungskontext dieselbe Befreiung von beiden möglichen Handlungen wie K מן החליצה ומן הייבום aus. Die Idiomgruppe ist sicher verknüpft und nicht als gegensätzlicher Rechtsfall behandelt.
- 14:6–9: Die verschiedenen Personenstatus und Scheidungsfolgen werden getrennt. In 14:7 wird das erhaltene נכריות statt der gestrichenen Vorstufe אחיות verwendet. Die umgekehrte Aufzählungsreihenfolge der Frauenstatus in deutschem 14:8 wird als Umstellung beschrieben.
- 15:4: Goldschmidt endet nach dem Urkundenbeweis. Die folgenden K-Zeugenkonstellationen 18–56 fehlen tatsächlich im gelieferten Auszug; sie werden nicht mit den anders zusammengesetzten Zeugenfällen in 15:5 gleichgesetzt.
- 15:10: Mischnajot wiederholt beim zweiten ausgeschlossenen Frauenbericht „mein Schwager“ gegen K מתה אחותי, „meine Schwester ist gestorben“. Der Personenwechsel bleibt unsicher. Goldschmidt bewahrt die Schwester.
- 16:2: Beide deutschen Fassungen nennen am Schluss Eliezer/Elieser gegen K אלעזר. Der erhaltene Randzusatz הותרו wird mitgelesen.
- 16:3: Die Dreitagesgrenze steht im Deutschen nach den Todeszeichen, in K davor. Der erhaltene Randzusatz עד ersetzt die gestrichene Vorstufe לאחר. Mischnajots „aufgehängt“ nennt das K-Kreuz על הצלוב nicht ausdrücklich; Goldschmidt hat „gekreuzigt“.
- 16:5: Mischnajots Kinderrede setzt „wir gingen“ gegen K „wir gehen“. Bei der Zeugnisabsicht des Israeliten steht deutsches „obgleich (nur wenn)“ beziehungsweise „[auch] wenn“ gegen die einschränkende K-Bedingung עד שיהא מתכוון; die Gruppen bleiben unsicher. Die zusätzliche Randalternative עע״ז zum Nichtjuden wird nicht als zweite übersetzte Person ausgegeben.
- 16:6: Echos/Widerhall ist die deutsche Auslegung von בת קול. Ergänzte Seh- oder Hörbedingungen werden als solche erklärt; sie erhalten keine erfundenen K-Wörter.
- 16:7: Beide deutschen Fassungen geben nur eine Quellenfrau statt der zusätzlichen K-Kette אשה מפי אשה wieder. Die Randvariantenmarkierung נ׳א׳ und das alternative אבה werden gesondert dokumentiert. Die Verbote für Sklaven und Sklavinnen in Akibas Satz sind deutsche Zusätze. Mischnajot wiederholt zudem die Einführungsformel und lässt beim Schlussinventar K ומנעלו, seinen Schuh, aus. Goldschmidts gelieferter Auszug endet nach dem Verwandtenverbot; der ganze anschliessende Wirtinnenbericht K 131–178 fehlt hier tatsächlich.

## Validierung

Lokal erfolgreich geprüft: exaktes Inventar aller 76 Quellabschnitte und 7.620 Wörter; sämtliche deutschen Textjoins; beide Quellhashes je Review; Gleichheit der lokalen `.he`-Arrays mit den tatsächlichen K-Worttexten, einschliesslich aller zehn leeren Arrays; alle aktiven, unsicheren Kandidaten- und Unrendered-Indizes lokal und mit Fremdbezug; sämtliche 13 Crosssource-Arrays mit ihren Hashes; ausdrücklicher Fremdbezug jeder Gruppe der deutschen 14:5–9. Jeder tatsächliche K-Wortindex der Kapitel 13–16 ist pro Version global als aktiver Link, unsicherer Kandidat oder konkret begründeter Unrendered-Befund erfasst. Es gibt keine unerklärten globalen Deckungslücken.

Nur diese Review-JSON und diese Dokumentation wurden als Arbeitsergebnis geschrieben. Kein Apply, Commit oder Push; keine Änderung an deutschen oder hebräischen Quelldateien. Nazir ist nicht Bestandteil dieses Blocks.
