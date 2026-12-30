'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const c = {window: {}}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../library-interlinear.js'), 'utf8'), c);
const key = c.window.LibraryInterlinear.lemmaKey;
test('Dasselbe Lemma trotz anderer Form und Vorsilbe, Homonyme getrennt', () => {
  assert.equal(key('w', 'l/3654', 'HR/Ncmpa'), key('w', 'd/3654', 'HTd/Ncmsa')); // לְכִנִּם, הַכִּנָּם
  assert.notEqual(key('w', '3654', 'HNcmpa'), key('w', '1254 a', 'HVqp3ms'));
  assert.equal(key('w', '3651 c', 'HD'), null); // כֵּן „so“
});
test('Partikeln und Wörter ohne Bestimmung werden nicht markiert', () => {
  assert.equal(key('w', '853', 'HTo'), null); assert.equal(key('w', 'l', 'HR/Sp3ms'), null); assert.equal(key('w', 'sp:405427', ''), null);
  assert.equal(key('wt', '7', 'conj.-.-.-.-'), null); assert.equal(key('wt', '3', 'verb.G.-.-.-'), 'wt:3');
});
