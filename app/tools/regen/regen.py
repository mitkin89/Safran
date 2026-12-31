#!/usr/bin/env python3
# Linien gleichen Jahresniederschlags → map/regen.js. Aufruf in app/: python3 tools/regen/regen.py <a.npy> <stationen.tsv>
# Muster: CHELSA V2.1, bio12, 1981–2010 (CC0 1.0, https://doi.org/10.16904/envidat.228), Ausschnitt 33,5–37,2 O / 29,2–34,9 N. CHELSA ist im Jordangraben und im Negew zu nass,
# darum an Messreihen von Wetterstationen angepasst (GHCN-Monthly v2, NOAA, gemeinfrei; dazu Mittelwerte der Wetterdienste, siehe stationen.tsv): Das Verhältnis Messwert : CHELSA wird nach Lage und Höhe geglättet und auf die Fläche übertragen.
import sys, json, base64, zlib, re, numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
A = np.load(sys.argv[1]).astype(float); R = 1 / 120; LO, LA = 33.5, 34.9
ST = [l.rstrip('\n').split('\t') for l in open(sys.argv[2], encoding='utf8') if l[0] != '#']; ST = [(n, float(x), float(y), float(p)) for n, x, y, p in ST]
E = json.loads(open('map/elev.js', encoding='utf8').read().split('window.BELEV=')[1].strip().rstrip(';')); d = np.frombuffer(zlib.decompress(base64.b64decode(E['z'])), np.uint8)
Z = d.reshape(E['h'], E['w']).astype(float) * E['step'] + E['off']
def zz(x, y): return map_coordinates(Z, [np.atleast_1d((E['N0'] - y) * E['ppd'] - .5), np.atleast_1d((x - E['W0']) * E['ppd'] - .5)], order=1, mode='nearest')
B = gaussian_filter(A, 2)
def roh(x, y): return map_coordinates(B, [np.atleast_1d((LA - y) / R - .5), np.atleast_1d((x - LO) / R - .5)], order=1, mode='nearest')
def merk(x, y): return np.stack([np.atleast_1d(x) * .85 / .55, np.atleast_1d(y) / .55, zz(x, y) / 350], -1)
def modell(S):
    X = np.vstack([merk(s[1], s[2]) for s in S]); v = np.log([s[3] / roh(s[1], s[2])[0] for s in S]); m = v.mean()
    k = lambda a, b: .09 * np.exp(-((a[:, None] - b[None]) ** 2).sum(-1) / 2); w = np.linalg.solve(k(X, X) + .006 * np.eye(len(S)), v - m)
    return lambda x, y: roh(x, y) * np.exp(m + k(merk(x, y), X) @ w)
from PIL import Image
im = Image.open('map/relief.jpg').convert('RGB')
def land(x, y): r, g, b = im.getpixel((int((x - 24) * 126), int((42 - y) * 150))); return not (b > r + 25 and b > g + 5) or x > 35.3
def landstuecke(s):  # nur zusammenhängende Stücke über Land
    t = []; out = [t]
    for p in s:
        if land(*p): t.append(p)
        elif t: t = []; out.append(t)
    return [np.array(t) for t in out if len(t) > 12]
if __name__ == '__main__':
    print('Prüfung, Station jeweils weggelassen:', ', '.join(f'{s[0]} {s[3]:.0f}→{modell([t for t in ST if t is not s])(s[1], s[2])[0]:.0f}' for s in ST)); f = modell(ST)
    print('Nicht verwendete Orte:', ', '.join(f'{n} {f(x, y)[0]:.0f}' for n, x, y in [('En-Gedi', 35.39, 31.45), ('Haifa', 35.0, 32.8), ('Dimona', 35.03, 31.07), ('Modiin', 35.0, 31.9)]), '| Höhe Jericho, Jerusalem', zz(35.45, 31.86), zz(35.22, 31.78))
    h, w = A.shape; gx, gy = np.meshgrid(LO + (np.arange(0, w, 2) + .5) * R, LA - (np.arange(0, h, 2) + .5) * R); P = gaussian_filter(f(gx.ravel(), gy.ravel()).reshape(gx.shape), 2.2)
    out = []
    for lv in (100, 200, 300, 400, 600, 800):
        for s in plt.contour(gx, gy, P, [lv]).allsegs[0]:
            L = np.hypot(np.diff(s[:, 0]) * .85, np.diff(s[:, 1])).sum()
            if L < .45: continue
            for s in landstuecke(s): out.append([lv, [[round(float(a), 3), round(float(b), 3)] for a, b in s[::2]] + [[round(float(s[-1][0]), 3), round(float(s[-1][1]), 3)]]])
    open('map/regen.js', 'w', encoding='utf8').write('// Jahresniederschlag in mm, heutige Werte; erzeugt von tools/regen/regen.py aus CHELSA V2.1 (CC0) und Messwerten von Wetterstationen (NOAA GHCN, IMS, PMD)\nwindow.BREGEN=' + json.dumps(out, separators=(',', ':')) + ';\n'); print(len(out), 'Linien')
    fig = plt.figure(figsize=(8, 13)); plt.contourf(gx, gy, P, [0, 50, 100, 200, 300, 400, 600, 800, 1200], cmap='YlGnBu'); [plt.plot(*np.array(l).T, 'k', lw=.7) for _, l in out]; [plt.text(s[1], s[2], f'{s[0]} {s[3]:.0f}', fontsize=7, color='red') for s in ST]; plt.savefig('/tmp/regen/k.png', dpi=80)
