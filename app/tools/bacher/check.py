#!/usr/bin/env python3
"""Prüfhilfe für die Bacher-Transkriptionen (liest die eingebauten Texte, ändert nichts).

Meldet je Werk:
- Bibelverweise, die es nicht gibt (Kapitel oder Vers außerhalb des Buches) – meist Lese- oder Druckfehler in der Zahl;
- Verweise innerhalb der Bacher-Werke auf Abschnitte/Absätze, die es nicht gibt;
- Lücken und Rücksprünge in der Seitenzählung [S. n];
- Einträge des Bibelstellenregisters, deren Zielabsatz den Vers nicht nennt (Stichprobe der Verknüpfungen).
Ausgabe: tools/bacher/check-report.md (Markdown, Stelle → Absatz), Zusammenfassung auf der Konsole.
Aufruf: python3 tools/bacher/check.py"""
import json, os, re, sys, collections
sys.path.insert(0, os.path.dirname(__file__))
from bundled import load, ROOT, WORKS, PAGE

SHAPE = json.load(open(os.path.join(ROOT, 'tools', 'ownlinks', 'tanakh_shape.json')))
REF = re.compile(r'data-sref="([^"]+)"')
books = {t: load(t) for t in WORKS}
lines, summary = [], collections.Counter()


def bad_bible(ref):
    m = re.match(r'^(.+?) (\d+)(?::(\d+))?', ref)
    if not m or m.group(1) not in SHAPE: return None
    c, v = int(m.group(2)), int(m.group(3) or 1)
    ch = SHAPE[m.group(1)]
    if c < 1 or c > len(ch): return f'Kapitel {c} gibt es nicht (höchstens {len(ch)})'
    if v < 1 or v > ch[c - 1]: return f'Vers {v} gibt es nicht ({m.group(1)} {c} hat {ch[c - 1]} Verse)'
    return None


def bad_own(ref):
    for t, b in books.items():
        if ref.startswith(t + ' '):
            m = re.match(r'^(\d+):(\d+)', ref[len(t) + 1:])
            if not m: return None
            s, p = int(m.group(1)), int(m.group(2))
            if s > len(b['text']) or p > len(b['text'][s - 1]): return 'Abschnitt/Absatz gibt es nicht'
    return None


for t, b in books.items():
    lines.append(f'\n## {t}\n')
    last = {}
    for si, sec in enumerate(b['text'], 1):
        for pi, p in enumerate(sec, 1):
            for ref in REF.findall(p):
                why = bad_bible(ref) or bad_own(ref)
                if why:
                    summary[t + ' · Verweise'] += 1
                    lines.append(f'- {si}:{pi} → `{ref}`: {why}')
            for m in PAGE.finditer(p):
                vol, n = m.group(1) or 'I', m.group(2)
                if vol == 'Erg.' or not n.isdigit(): continue
                n = int(n)
                if vol in last and n != last[vol] + 1:
                    summary[t + ' · Seitenzählung'] += 1
                    lines.append(f'- {si}:{pi}: Seitenzählung {vol}: S. {last[vol]} → S. {n}')
                last[vol] = n

# Bibelstellenregister: Stichprobe, ob der verknüpfte Absatz den Vers nennt
REG_T = 'Agada der Tannaiten und Amoräer, Bibelstellenregister'
lines.append('\n## Verknüpfungen aus dem Bibelstellenregister ohne Versnennung im Zielabsatz\n')
plain = {t: [[re.sub(r'<[^>]+>', ' ', x) for x in s] for s in b['text']] for t, b in books.items()}
reg = books[REG_T]
for si, sec in enumerate(reg['text'], 1):
    for p in sec:
        mm = re.match(r'(?:<small>[^<]*</small>\s*)?<b><a class="aref" data-sref="([^"]+) (\d+):(\d+)">', p)
        if not mm: continue
        c, v = mm.group(2), mm.group(3)
        for ref in REF.findall(p)[1:]:
            for t in WORKS:
                if ref.startswith(t + ' '):
                    s, q = map(int, ref[len(t) + 1:].split(':')[:2])
                    try: txt = plain[t][s - 1][q - 1]
                    except IndexError: continue
                    if not re.search(rf'(?<![\d,]){c}\s*,\s*{v}(?!\d)', txt):
                        summary['Register · Ziel ohne Vers'] += 1
for k, n in sorted(summary.items()): print(f'{k}: {n}')
lines.insert(0, '# Prüfbericht Bacher-Transkriptionen\n\nErzeugt von tools/bacher/check.py. Jede Zeile: Abschnitt:Absatz im Werk.\n')
lines.append(f'\n(Register-Verknüpfungen, deren Zielabsatz den Vers nicht nennt: {summary["Register · Ziel ohne Vers"]}; '
             'meist steht der Vers auf derselben Druckseite in einem Nachbarabsatz oder in einer Fußnote der Vorseite.)\n')
open(os.path.join(os.path.dirname(__file__), 'check-report.md'), 'w', encoding='utf-8').write('\n'.join(lines))
