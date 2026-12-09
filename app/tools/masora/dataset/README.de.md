# Masora-Noten aus Corpus Masoreticum mit deutschen Arbeitsübersetzungen

[English](README.md) · **Deutsch**

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25022112.svg)](https://doi.org/10.5281/zenodo.25022112)

Die Masora-Noten (Masora parva, Masora magna, Masora finalis) von **1.550 veröffentlichten Handschriftenseiten aus 18 Bibelhandschriften**, wie sie das Projekt [Corpus Masoreticum](https://corpusmasoreticum.de/) (Hochschule für Jüdische Studien Heidelberg) transkribiert und in seiner Editionsplattform [BIMA](https://bima2.corpusmasoreticum.de/manuscripts) veröffentlicht hat – hier als Offline-Textdatensatz, mit

- einer **deutschen Arbeitsübersetzung** jeder der 26.969 transkribierten Noten (92.315 Lesungen), jede Lesung als `draft` oder `partial` gekennzeichnet;
- **Wortverweisen** von den Noten auf den masoretischen Text (Westminster Leningrad Codex), Wort für Wort geprüft;
- einer flachen **Tabelle** (`data/notes.tsv`) mit einer Zeile je Lesung für Tabellenkalkulationen.

Die Daten wurden für die freie Desktop-Bibliothek [Safran](https://github.com/mitkin89/Safran) aufbereitet, wo sie das Masora-Werkzeug bilden. Dies ist **keine offizielle Veröffentlichung von Corpus Masoreticum** und keine kritische Edition: Der hebräische Text ist die veröffentlichte BIMA-Transkription (Stand 24. November 2026); Faksimile-Bilder sind nicht enthalten.

## Inhalt

| Datei | Inhalt |
| --- | --- |
| `data/manuscripts/<Handschrift>.json` | je Handschrift: die Seiten mit BIMA-Link, Bibelstellen des Haupttextes und alle Kontexte (`BibleText`, `mp`, `mm`, `mf`, Glossen …) mit ihren Lesungen, wie veröffentlicht. SVG-Geometrie, Bilder und Bearbeiterdaten sind weggelassen. |
| `data/translations-de/<Handschrift>.json` | deutsche Arbeitsübersetzungen, nach Kontext-UUID; jede Lesung ist an die UUID ihrer Quelllesung gebunden |
| `data/translations-de/index.json` | Zahlen, Prüfrunden und Stand der Übersetzungen |
| `data/notes.tsv` | eine Zeile je Masora-Lesung: Handschrift, Seite, Link, Kapitel auf der Seite, Kontext, Art, Stichwort, hebräischer Text, Stellen, Deutsch, Status, unsichere Teile, Methode |
| `data/word-links.json` | Wortverweise von Noten auf Verse und Wortpositionen des MT sowie geprüfte Vergleichsbelege (`citations`) |
| `data/index.json` | Katalog: Handschriften, Seiten, Kapitelindex, Zahlen, Quelle und Prüfsummen des BIMA-Stands |
| `reports/` | Importbericht (Prüfsummen jeder Quellantwort), Prüfung der Wortverweise, Prüfung jeder Stellenangabe |
| `scripts/` | die Skripte, mit denen die Daten erzeugt wurden (sie laufen im Safran-Repository), und `validate.cjs` |
| `manifest.json` | Safran-Commit, Prüfsummen der Eingaben und Dateien und Gesamtzahlen dieses Exports |

Die 18 Handschriften: B32inf. (Ambrosiana), Berlin Ms. or. fol. 1213, Berlin Ms. or. quart. 9, BnF hébreu 5 und 6, British Library Add. 15282 (Duke of Sussex), Add. 21160 (Yonah-Pentateuch) und Or. 2091, Parma 3289, Kopenhagen Cod. Heb. 11 (Ebermannstadt-Pentateuch), München Cod. hebr. 2, Ochla Halle 4, Bodleian Canonici Or. 137, Valmadonna 1, Vat. Urb. ebr. 1, Vat. ebr. 14 und 468, Wien Cod. Hebr. 16. Aufgenommen sind nur Seiten, die im Projekt Corpus Masoreticum als veröffentlicht markiert sind; es sind einzelne Seiten, keine vollständigen Handschriften.

## Die deutschen Übersetzungen

Es sind **Arbeitsübersetzungen** als Lesehilfe, keine geprüften wissenschaftlichen Übertragungen. Wiederkehrende Masora-Formeln werden einheitlich wiedergegeben; Zitate aus Bibelversen folgen älteren deutschen Bibelübersetzungen, die auch in Safran öffentlich enthalten sind (meist Philippson, auch Zunz, Hirsch, Mendelssohn, Herxheimer u. a.), je Lesung in `edition` genannt. Unsichere oder unübersetzte Teile bleiben in Klammern sichtbar und stehen in `uncertain`; solche Lesungen haben den Status `partial`. Abkürzungen werden nicht stillschweigend aufgelöst, der hebräische Text wird nie verändert. KI-gestützt für Safran erarbeitet (2026), in zwei Prüfrunden; die aktuellen Zahlen stehen in `data/translations-de/index.json`.

## Wortverweise

Eine Note wird nur dann mit einem Wort des MT verbunden, wenn ihr Stichwort genau im Bibeltext derselben Handschriftenseite vorkommt (Punktation und Worttrenner werden übergangen, die Gottesnamen-Abkürzung `יי` gilt als `יהוה`; keine unscharfe Suche). Mehrere Treffer bleiben mehrere Ziele. Ein Wortverweis ist eine Lesehilfe, kein geprüfter wissenschaftlicher Anker. Einzelheiten: `reports/word-links-audit.json` und `reports/citation-audit.json`.

## Prüfen

```sh
node scripts/validate.cjs
```

prüft die Prüfsummen gegen `manifest.json`, dass jede deutsche Lesung zu einer vorhandenen Quelllesung derselben Note gehört, und die Gesamtzahlen.

## Lizenz

- Hebräische Transkriptionen und alle daraus abgeleiteten Daten (auch die deutschen Übersetzungen und Wortverweise): **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de)**, wie von Corpus Masoreticum veröffentlicht. Siehe [LICENSE.md](LICENSE.md).
- `scripts/`: MIT (aus Safran).

Bitte beide nennen: *Corpus Masoreticum, Hochschule für Jüdische Studien Heidelberg (BIMA-Transkriptionen)* und diesen Datensatz mit Version.

## Zitieren

Siehe [CITATION.cff](CITATION.cff). Version 1.0.0 ist auf [Zenodo](https://doi.org/10.5281/zenodo.25022112) archiviert.

> Itkin, Igor Mendel (Hg.). *Masorah notes from Corpus Masoreticum (BIMA) with German working translations*. Version 1.0.0, 2026. Zenodo. https://doi.org/10.5281/zenodo.25022112 – auf Grundlage der Transkriptionen von Corpus Masoreticum, Hochschule für Jüdische Studien Heidelberg (CC BY-SA 4.0).
