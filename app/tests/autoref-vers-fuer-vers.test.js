'use strict';
// Kommentar „Vers für Vers“: Stellen ohne Buchnamen („9,15“, „V. 4“, „Kap. 11“) gehören zum kommentierten Buch und Kapitel (Angabe home)
const assert = require('node:assert/strict'), A = require('../autoref.js');
const refs = (s, home = 'Joshua 2') => [...A.link(s, { last: '', home }).matchAll(/data-sref="([^"]+)"/g)].map(m => m[1]);
for (const [s, want] of [
  ['wie in 9,15 und V. 4', ['Joshua 9:15', 'Joshua 2:4']],
  ['siehe Dtn 20,10–18; 7,2 und Ri 1,8', ['Deuteronomy 20:10-18', 'Deuteronomy 7:2', 'Judges 1:8']],
  ['V. 2, 4 und 6–7.', ['Joshua 2:2', 'Joshua 2:4', 'Joshua 2:6-7']],
  ['Ex 15,22–16,3', ['Exodus 15:22', 'Exodus 16:3']],
  ['(2,10–11.20–23; 3,9.11)', ['Joshua 2:10-11', 'Joshua 2:20-23', 'Joshua 3:9', 'Joshua 3:11']],
  ['Ex 3,5.9', ['Exodus 3:5', 'Exodus 3:9']],
  ['Kap. 12–13, Num 20', ['Joshua 12:1', 'Numbers 20:1']],
  ['bei Jirmejahu (48,45)', ['Jeremiah 48:45']],
  ['Mischna (Sota 7,3; 8,1) und 6,4', ['Mishnah Sotah 7:3', 'Mishnah Sotah 8:1', 'Joshua 6:4']],
  ['um 1550 v.; 2,5 Meter hoch, etwa 2,5 mal 2,5 m; (Josephus, Altertümer 5,1,14); Bereschit Rabba 1,4', []],
]) assert.deepEqual(refs(s), want, s);
assert.deepEqual(refs('V. 3', 'Vers für Vers (KI-Entwurf) on Joshua 9:4'), ['Joshua 9:3']);
assert.deepEqual(refs('9,15 und V. 4', ''), []); // ohne home bleibt alles wie bisher
const h = 'Text <i>x</i> (9,15), <b>V. 7</b>'; assert.equal(A.link(h, { last: '', home: 'Joshua 2' }).replace(/<\/?a\b[^>]*>/g, ''), h); // der Text selbst ändert sich nicht
