'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;require('../mishnah-german-case.js');
const {recaseGroups}=require('../mishnah-german-interlinear.js');
const show=gs=>recaseGroups(gs.map(de=>({de,he:[]}))).map(g=>g.de).join(' ');
test('Goldschmidt capitals are shown in normal German case in the interlinear line',()=>{
 assert.equal(show(['DEN','ZWEITEN','ZEHNTEN','DARF MAN','WEDER','VERKAUFEN,']),'Den zweiten Zehnten darf man weder verkaufen,');
 assert.equal(show(['SO','R. ELIE͑ZER.','DIE WEISEN','SAGEN']),'So R. Elie͑zer. Die Weisen sagen');
 assert.equal(show(['R. MEÍR','SAGT']),'R. Meír sagt');
});
test('text that is not set in capitals is left alone',()=>{
 assert.equal(show(['Den','zweiten','Zehnten']),'Den zweiten Zehnten');
});
