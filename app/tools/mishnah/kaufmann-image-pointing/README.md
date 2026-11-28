# Kaufmann A50 Berakhot – Vokale am Bild entschieden

`decisions.json` enthält Vokalentscheidungen auf Buchstabenebene für Mischna
Berakhot nach den Seitenbildern der Handschrift Kaufmann A50
(https://archive.org/details/Mishnah_Kaufman_ms, fol. 1v–5r).

- Jede Entscheidung nennt Mischna, Wortindex und Buchstabenindex in der
  Digital-Mishnah-Transkription (S07326), das Originalwort, den Buchstaben, das
  Vokalzeichen und wer entschieden hat (`reviewer` = Igor Mendel Itkin,
  `claude` = Claude, KI; der Prüfer kann jede Entscheidung ändern).
- `auto` heißt: automatisch erkanntes Zeichen, nur übernommen, wo die
  Vergleichsausgabe am selben Buchstaben denselben Vokal hat (beide Lesungen
  unabhängig voneinander). Handentscheidungen haben Vorrang.
- `none` heißt: am Bild geprüft, kein Vokalzeichen.
- Als „unsicher“ markierte Stellen sind nicht aufgenommen.
- Kandidaten lieferte eine automatische Zeichenerkennung (eScriptorium/BiblIA
  für Buchstabenpositionen, eigene Erkennung der Vokalzeichen). Keine
  Vergleichsausgabe hat Vokale beigesteuert; eine kommerzielle Ausgabe diente
  nur als Prüfwerkzeug, ihr Inhalt ist hier nicht enthalten.

Aufbau der Fassung: `node tools/mishnah/build_kaufmann_image_pointing.cjs`
(schreibt die Fassung nach `bundled/own/Mishnah Berakhot/he/` und den
Manifest-Eintrag).
