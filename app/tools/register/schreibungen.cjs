'use strict';
// Stichwörter und andere Schreibungen fürs Wörterbuch -> dict-namen.js   Aufruf (nach build.py und themen.cjs): node tools/register/schreibungen.cjs
// Nur vorhandene Daten: Stichwörter der mitgelieferten Lexika, Register, Themen, Gelehrte, Zeitleiste, englische Namen der Lemmata und der Kartenorte
const fs = require('fs'), path = require('path'), zlib = require('zlib'), APP = path.join(__dirname, '../..'), { fold } = require(path.join(APP, 'dict-schreibung.js'));
global.window = {}; for (const f of ['register-data.js', 'register-themen.js', 'rabbis-data.js', 'chronologie-data.js', 'chronologie-spaet.js', 'chronologie-verweise.js', 'oshb-lemmas.js', 'map/places.js']) require(path.join(APP, f));
const W = window, { norm } = require(path.join(APP, 'dsl.js')), man = JSON.parse(fs.readFileSync(path.join(APP, 'bundled/dict/manifest.json'), 'utf8')).items;
const ID = { e: '0a08d56b8c91', j: '4c0e72b934f4', 1: '400f4b85d271', 2: '81da38b78f57', 3: 'f8c81259efeb' }, D = {}, have = new Set(), lines = new Set(), known = new Map();
for (const it of man) { const d = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(APP, 'bundled/dict', it.id + '.json.gz')))); for (const [k, v] of Object.entries(ID)) if (v === it.id) D[k] = d; d.heads.forEach((h, i) => (d.keys?.[i] || h).forEach(x => have.add(norm(x)))); }
const add = (alias, head) => { const k = fold(alias); if (!k || !head || /[=\n]/.test(alias + head)) return; const l = known.get(k) || known.set(k, new Set()).get(k); if (l.has(head)) return; l.add(head); lines.add(alias === head ? head : alias + '=' + head); };
for (const k of 'ej123') D[k].heads.forEach((h, i) => { for (const x of D[k].keys?.[i] || h) if (/^[\p{Script=Latin}\d\s,.'’·()\-–\u0300-\u036f]{2,60}$/u.test(x)) add(x, have.has(norm(h[0])) ? h[0] : x); });
// Stichwort des Registereintrags: so, wie es ein Lexikon führt
const kopf = n => { const o = n[3]; for (const [w, k] of [...(o.e || []).map(k => ['e', k]), ...(o.j || []).map(a => ['j', a[0]]), ...(o.h || []).map(a => [a[0], a[1]])]) { const h = D[w].heads[k][0]; if (have.has(norm(h))) return h; } return ''; };
const byId = new Map(W.REGISTER.map(n => [n[0], n])), R = Array.isArray(W.RABBIS) ? W.RABBIS : [], places = W.BMAP.places, n0 = lines.size;
const alias = (n, l) => { const h = n && kopf(n); if (h) for (const a of l) if (a && String(a).length > 1 && !have.has(norm(a))) add(String(a), h); };
for (const n of W.REGISTER) { const o = n[3], r = o.r != null && R[o.r], L = o.l && W.OSHB_LEMMAS[String(o.l).replace(/\D/g, '')]; alias(n, [n[1], ...n[2], ...(o.a || []), ...(o.s || []), r && r[1], r && r[2], L && /^[A-Z][a-z]+$/.test(L[1]) && L[1], L && L[1] !== L[2] && /^[A-Z][a-z]+$/.test(L[1]) && L[0], o.p != null && places[o.p]?.[0]]); }
for (const T of W.REGISTER_THEMEN) if (T[4]) alias(byId.get(T[4]), [T[1], T[2], T[3]]);
const it = new Map(W.CHRONOLOGIE.it.map(x => [x[0], x])); for (const [id, l] of Object.entries(W.CHRONOLOGIE_VERWEISE.rg)) if (l.length === 1) { const x = it.get(l[0][0]); if (x && !'ev'.includes(x[1])) alias(byId.get(id), [x[5], x[6], x[7]]); }
fs.writeFileSync(path.join(APP, 'dict-namen.js'), '// Stichwörter der Lexika und andere Schreibungen (tools/register/schreibungen.cjs), eine je Zeile: „Stichwort“ oder „Schreibung=Stichwort“\nwindow.DICT_NAMEN=' + JSON.stringify([...lines].join('\n')) + ';\n');
console.log(n0, 'Stichwörter,', lines.size - n0, 'andere Schreibungen');
