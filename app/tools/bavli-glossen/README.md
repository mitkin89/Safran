# Bedeutungen der Bavli-Wortkarten

Viele Karten trugen eine „Glosse zur Grundform“, die nur nach den Konsonanten gewählt war, ohne Wortart und Verbstamm: עֵדִים „noch“ statt „Zeuge“, לְרַבּוֹת „Rabbi“ statt „einschließen“, הַמַּלְוֶה „Levi“ statt „leihen“.

- `glossen-1.txt` bis `glossen-3.txt`: Bedeutung nach Grundform und Klasse. Zeile: `Grundform Klasse[,Klasse] Bedeutung`; spätere Zeilen überschreiben frühere. Klassen: `Nc` Nomen, `A` Adjektiv/Zahl, `R` `D` `P` `C` `T` wie im Code; bei Verben die Stammgruppe `q` Qal/Peʿal, `s` Passivpartizip dazu, `N` Nifʿal/Itpeʿel, `p` Piʿel/Paʿel, `P` Puʿal, `h` Hifʿil/Afʿel, `H` Hofʿal, `t` Hitpaʿel/Itpaʿal.
- `formen.txt`: einzelne punktierte Formen (Tab-getrennt).
- `build.cjs` schreibt `../../bavli-glossen.js` und `bericht.tsv` (jede Ersetzung mit bisheriger und neuer Bedeutung, Stellenzahl, Beispielen). `gemara/*.js` bleibt unverändert. Nach jedem Neuaufbau der Wortkarten erneut ausführen.

Es sind Bedeutungen der **Grundform**, nicht der Form im Satz: Verben stehen im Infinitiv, mehrdeutige Wörter mit mehreren Bedeutungen. Der Vermerk „Glosse zur Grundform“ bleibt auf der Karte. Die Tabelle wurde mit Claude erstellt und mit den Kurzbedeutungen aus Levys Wörterbuch verglichen, soweit Safran sie enthält; sie ist nicht von Fachleuten durchgesehen.
