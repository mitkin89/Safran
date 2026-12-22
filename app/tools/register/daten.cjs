// Vorhandene Safran-Daten für build.py als JSON ausgeben: Gelehrte (Sefaria, Bacher), Bibelnamen, Kartenorte, Sachkategorien
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), A = path.join(__dirname, '..', '..');
const load = f => { const w = {}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(A, f), 'utf8'), w); return w; };
process.stdout.write(JSON.stringify({ rabbis: load('rabbis-data.js').RABBIS, bacher: load('bacher-rabbis-data.js').BACHER_RABBIS, lemmas: load('oshb-lemmas.js').OSHB_LEMMAS,
  tipnr: load('tipnr-data.js').TIPNR.p.map(p => [p[0].map(f => f.slice(0, 4)), p[6]]), places: load('map/places.js').BMAP.places.map(p => [p[0], p[1], p[5], p[2], p[3]]), pos: load('oshb-lemma-pos.js').OSHB_LEMMA_POS, cats: load('word-card-categories.js').WORD_CARD_CATEGORIES }));
