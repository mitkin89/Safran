#!/usr/bin/env python3
"""auftrag.py <Nummer ab 1>: Leseauftrag aus auftraege.json"""
import json, sys
t, h, n = json.load(open('auftraege.json'))[int(sys.argv[1]) - 1]; e = h[0].replace(':', '-')
print(f'Traktat {t}, {n} Wörter, Halachot: {" ".join(h)}\nBerichtigungen: korrekturen/{t}/{e}.txt\nTextfehler: textfehler/{t}-{e}.txt\nPrüfen: python3 anwenden.py {t} --nur korrekturen/{t}/{e}.txt -v')
