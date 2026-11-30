const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('leere he/en-Spalte bietet Nachladen von Sefaria an, nur nach Rückfrage im Hauptprozess', () => {
  const main = read('main.js'), pre = read('preload.js'), lib = read('library.js');
  assert.match(pre, /downloadWork:.*off:downloadWork/);
  const h = main.slice(main.indexOf("ipcMain.handle('off:downloadWork'"));
  assert.ok(h.indexOf('showMessageBox') > 0 && h.indexOf('showMessageBox') < h.indexOf('downloadEntries'), 'Rückfrage vor dem Download');
  assert.match(lib, /data-dlkind/);
  assert.match(lib, /O\.downloadWork\(/);
});

test('leere Spalte einer eigenen Teilfassung (z. B. Safran-Morphologie Berakhot 2a–10b): Knopf auch dort und in der Anordnung „je Sprache“', () => {
  const lib = read('library.js');
  const f = lib.slice(lib.indexOf('function missingBtn'), lib.indexOf('function missingBtn') + 1500);
  assert.doesNotMatch(f.split('\n')[2], /d\.entry\.own/, 'eigene Fassung schließt den Knopf nicht mehr grundsätzlich aus');
  assert.match(f, /data-altrels/, 'vorhandene andere Fassung wird zuerst angeboten');
  assert.match(lib, /g\.idx\.every\(i => !cols\[i\]\.length\) \? missingBtn/, 'auch im Kopf der Sprachgruppen');
});
