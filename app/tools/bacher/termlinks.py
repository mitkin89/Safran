#!/usr/bin/env python3
"""Verweise rund um Bachers „Exegetische Terminologie“ nachträglich verlinken (auf den eingebauten Texten):

1. In der Terminologie (vor allem Teil I) die Midrasch-Siglen „M zu 12, 9“ (Mechiltha → Exodus), „S zu …“ (Sifra → Leviticus),
   „Sn zu …“ (Sifrê zu Numeri), „Sd zu …“ (Sifrê zu Deuteronomium): der Vers wird mit dem Bibelvers verlinkt, dessen
   Verknüpfungen dann die Midrasch-Stelle zeigen. Folgeangaben „und zu 12, 5“ erben die Sigle.
2. In allen Bacher-Werken Verweise auf die Terminologie: „Terminologie der Amoräer, S. 239“ (= Teil II),
   „Terminologie der jüdischen Schriftauslegung, S. 132“, „älteste Terminologie, S. 35“ (= Teil I),
   „Term. I, 12“ / „Term. II, 12“ / „Term. II S. 12“ → Absatz der Druckseite.
Aufruf: python3 tools/bacher/termlinks.py   (wiederholbar: vorhandene Verweise bleiben unverändert)"""
import re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from bundled import load, save, pages, at, outside_a, WORKS, TERM

SIG = {'M': 'Exodus', 'S': 'Leviticus', 'Sn': 'Numbers', 'Sd': 'Deuteronomy'}
term = load(TERM)
tp = pages(term)
cnt = {'siglen': 0, 'term': 0}


def siglen(t):
    cur = [None]
    def f(m):
        if m.group(1): cur[0] = SIG[m.group(1)]
        if not cur[0]: return m.group(0)
        c, v = m.group(3), m.group(4)
        cnt['siglen'] += 1
        return f'{m.group(1) or ""}{m.group(2)}<a class="aref" data-sref="{cur[0]} {c}:{v}">{c}, {v}</a>'
    # Sigle + „zu c, v“; danach in derselben Klammer/Aufzählung „und zu c, v“ / „; zu c, v“ mit derselben Sigle
    return re.sub(r'(?:(?<![\w.])(M|S|Sn|Sd)|(?<=und )|(?<=; ))( ?zu )(\d{1,2}), ?(\d{1,2})(?![\d])', f, t)


VOL1 = r'(?:Terminologie der jüdischen Schriftauslegung|älteste[n]? Terminologie|Terminologie der Tannaiten|Tann\. Terminologie|Term\. I(?!I))'
VOL2 = r'(?:Terminologie der Amoräer|Amor\. Terminologie|Term\. II)'


def termref(t):
    def mk(vol):
        def f(m):
            n = int(m.group(2))
            r = at(tp, vol, n)
            if not r: return m.group(0)
            cnt['term'] += 1
            return m.group(1) + f'<a class="aref" data-sref="{TERM} {r[0]}:{r[1]}">{m.group(2)}</a>'  # Titel und Trenner bleiben stehen
        return f
    t = re.sub('(' + VOL2 + r',? (?:S\. ?)?)(\d{1,3})(?![\d])', mk('II'), t)
    # Teil I: nur ausdrücklich mit Seitenzahl, damit „Terminologie der Bibelexegese …“ im Fließtext unberührt bleibt
    t = re.sub('(' + VOL1 + r'(?:(?:,| ,)? S\. ?|, ))(\d{1,3})(?![\d])', mk('I'), t)
    return t


for title in WORKS:
    book = load(title)
    new = []
    for sec in book['text']:
        out = []
        for p in sec:
            q = p
            if title == TERM: q = outside_a(q, siglen)
            else: q = outside_a(q, termref)
            out.append(q)
        new.append(out)
    if new != book['text']:
        book['text'] = new
        save(title, book)
        print('geändert:', title)
print(cnt)
