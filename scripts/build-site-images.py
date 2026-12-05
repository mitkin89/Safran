#!/usr/bin/env python3
"""Erzeugt die Bilder der Vorstellungsseite aus den Screenshots im Repo (verkleinert, WebP).
Aufruf: python3 scripts/build-site-images.py
Quelle bleibt screenshots/ – wer dort ein Bild ersetzt, bekommt es beim nächsten Veröffentlichen auch auf der Seite."""
import os, sys, shutil
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'site', 'img')
# Seitenbild -> (Quelle im Repo, Breite)
IMAGES = {
    'reading': ('screenshots/current/reading.png', 1600),
    'word-study': ('screenshots/current/word-study.png', 1100),
    'ancient-versions': ('screenshots/current/ancient-versions.png', 1100),
    'chapter-overview': ('screenshots/current/chapter-overview.png', 1100),
    'search': ('screenshots/current/search.png', 1100),
    'source-sheet': ('screenshots/current/source-sheet.png', 1100),
    'apparatus': ('screenshots/current/apparatus.png', 1100),
    'masora': ('screenshots/current/masora.png', 1100),
    'notebooks': ('screenshots/current/notebooks.png', 1100),
    'maps': ('screenshots/maps.jpg', 1100),
}
os.makedirs(OUT, exist_ok=True)
missing = []
for name, (src, width) in IMAGES.items():
    path = os.path.join(ROOT, src)
    if not os.path.exists(path): missing.append(src); continue
    im = Image.open(path).convert('RGB')
    if im.width > width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=82, method=6)
    print(f'{name}.webp  {im.width}×{im.height}  {os.path.getsize(os.path.join(OUT, name + ".webp")) // 1024} KB  ← {src}')
shutil.copyfile(os.path.join(ROOT, 'app', 'logo.png'), os.path.join(OUT, 'logo.png'))
if missing:
    sys.exit('Fehlende Screenshots (umbenannt?): ' + ', '.join(missing))
