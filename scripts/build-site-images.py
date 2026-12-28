#!/usr/bin/env python3
"""Erzeugt die Bilder der Vorstellungsseite aus den Screenshots im Repo (verkleinert, WebP).
Aufruf: python3 scripts/build-site-images.py
Quelle bleibt screenshots/ – wer dort ein Bild ersetzt, bekommt es beim nächsten Veröffentlichen auch auf der Seite."""
import os, sys, shutil
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'site', 'img')
# Seitenbild -> (Quelle im Repo, Breite); Bilder mit deutscher (.de) und englischer Oberfläche (.en)
NAMES = {'interlinear': 1100, 'word-card': 1100, 'search': 1100, 'overview': 1100, 'urim': 1600, 'urim-map': 1100, 'tummim': 1100, 'lexicon': 1100,
         'apparatus': 1100, 'masorah': 1100, 'anet': 1100, 'phone': 585, 'phone-commentary': 585}
IMAGES = {f'{n}.{lang}': (f'screenshots/2.11/{n}.{lang}.webp', w) for n, w in NAMES.items() for lang in ('de', 'en')}
IMAGES.update({
    'commentaries.en': ('screenshots/2.11/commentaries.en.webp', 1600),
    'inscriptions.de': ('screenshots/current/inscriptions-panel.de.png', 1100),
    'inscriptions.en': ('screenshots/current/inscriptions-panel.png', 1100),
    'source-sheet': ('screenshots/current/source-sheet-preview.png', 1100, (200, 545, 2830, 1825)),  # nur die Seite der Druckvorschau
})
# Vorschaubild beim Teilen eines Links (JPEG, 1200 × 630, oberer Ausschnitt)
OG = {'og.de': 'screenshots/2.11/urim.de.webp', 'og.en': 'screenshots/2.11/commentaries.en.webp'}
os.makedirs(OUT, exist_ok=True)
missing = []
for name, (src, width, *box) in IMAGES.items():
    path = os.path.join(ROOT, src)
    if not os.path.exists(path): missing.append(src); continue
    im = Image.open(path).convert('RGB')
    if box: im = im.crop(box[0])
    if im.width > width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=82, method=6)
    print(f'{name}.webp  {im.width}×{im.height}  {os.path.getsize(os.path.join(OUT, name + ".webp")) // 1024} KB  ← {src}')
for name, src in OG.items():
    path = os.path.join(ROOT, src)
    if not os.path.exists(path): missing.append(src); continue
    im = Image.open(path).convert('RGB'); im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS).crop((0, 0, 1200, 630))
    im.save(os.path.join(OUT, name + '.jpg'), 'JPEG', quality=85)
shutil.copyfile(os.path.join(ROOT, 'app', 'logo.png'), os.path.join(OUT, 'logo.png'))
if missing:
    sys.exit('Fehlende Screenshots (umbenannt?): ' + ', '.join(missing))
