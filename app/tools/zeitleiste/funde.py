#!/usr/bin/env python3
"""Kleine Bilder der Spalte „Funde“ in der Zeitleiste: ein Bogen, 8 je Zeile, Reihenfolge wie fu in chronologie-data.js.
Aufruf im Ordner app: python3 tools/zeitleiste/funde.py"""
import re, math
from PIL import Image, ImageOps
G, N = 88, 8
# Ausschnitt: (Mitte x, Mitte y, Seite) als Anteile von Breite, Höhe und kürzerer Seite; sonst Mitte
AUS = {}
exec(open('tools/zeitleiste/ausschnitte.py', encoding='utf8').read())
b = re.findall(r"\{ b: '([^']+)'", open('chronologie-data.js', encoding='utf8').read())
bogen = Image.new('RGB', (N * G, math.ceil(len(b) / N) * G), 'white')
for i, n in enumerate(b):
    im = ImageOps.exif_transpose(Image.open(f'vfv-bilder/{n}.jpg')).convert('RGB'); w, h = im.size
    x, y, s = AUS.get(n, (.5, .5, 1)); s *= min(w, h)
    grenze = lambda m, g: (g - s) / 2 if s > g else min(max(0, m * g - s / 2), g - s)
    l, t = grenze(x, w), grenze(y, h); rand = round(max(0, -l, -t)) + 2
    if rand > 2: im = ImageOps.expand(im, rand, im.getpixel((3, 3))); l += rand; t += rand
    bogen.paste(im.crop((round(l), round(t), round(l + s), round(t + s))).resize((G, G), Image.LANCZOS), (i % N * G, i // N * G))
bogen.save('vfv-bilder/funde-zeitleiste.jpg', quality=82, optimize=True); print(len(b), 'Funde')
