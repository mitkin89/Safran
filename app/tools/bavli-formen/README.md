# Unsichere Bavli-Bestimmungen nach der punktierten Form klären

Betrifft nur Wortkarten mit „unsichere Analyse“, „vorläufige Formanalyse“ oder „Formvorschlag“. `gemara/*.js` bleibt unverändert; `build.cjs` schreibt die Überlagerung `../../bavli-formen.js` und `bericht.tsv` (jede Änderung mit bisheriger und neuer Bestimmung).

- `entscheidungen.tsv` (E): je Form einzeln festgelegte Grundform, Bestimmung und Bedeutung.
- `gelesen.txt` (G): die häufigsten Formen ohne einheitliche Bestimmung, von Claude durchgesehen; die führende Bestimmung (≥ 70 %) gilt für alle unsicheren Stellen.
- S: Dieselbe Form ist an mindestens 5 Stellen sicherer bestimmt, zu ≥ 95 % gleich. Angeglichen werden nur Grundform, Wortart, Vor- und Nachsilben sowie Verbstamm, nicht Status, Person oder Zeitform.
- `offen.txt`: mehrdeutige Formen, bleiben unverändert.

Das ist eine Entscheidung nach der **Form**, keine Lesung im Satz. Die Wortkarte sagt das im Etikett und nennt die bisherige Bestimmung. Hebräisch oder Aramäisch wird nur in `entscheidungen.tsv` umgestellt.

Reihenfolge nach einem Neuaufbau der Wortkarten: `tools/talmud-index/harmonize.cjs`, `tools/bavli-glossen/build.cjs`, `tools/bavli-formen/build.cjs`, `tools/talmud-index/build.cjs`.
