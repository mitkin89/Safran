const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const w={};new Function('window',fs.readFileSync(path.join(__dirname,'..','library-share.js'),'utf8'))(w);const S=w.LibraryShare;
test('Teilen: Link und Lesen des Links passen zusammen, alte Vers-Links gelten weiter',()=>{
 assert.equal(S.hash('Genesis 12:6',{k:'Urim',a:'warum-gerade-sichem'}),'#Genesis_12:6&k=Urim&a=warum-gerade-sichem');
 for(const [ref,x] of [['Genesis 12:6',{k:'Urim',a:'x-y'}],['I Samuel 17:4',{k:'Rav Hirsch',a:''}],["Mishneh Torah, Repentance 1:1",{k:"Ben Isch Chai & Co",a:''}],['Genesis 12:6',{k:'',a:''}]])assert.deepEqual(S.parse(S.hash(ref,x)),{ref,...x});
 assert.deepEqual(S.parse('#Isaiah_7:14'),{ref:'Isaiah 7:14',k:'',a:''});assert.deepEqual(S.parse('#Urim_(KI-Entwurf)_on_Genesis_12:6'),{ref:'Urim (KI-Entwurf) on Genesis 12:6',k:'',a:''});assert.equal(S.parse('#%E0%A4%A').ref,'');
 assert.ok(S.same('Urim (KI-Entwurf)','Urim')&&S.same('Rashi','Rashi')&&!S.same('Rashbam','Rash'));
});
test('Teilen: Kürzel der Absätze sind lesbar, eindeutig und überstehen kleine Änderungen',()=>{
 assert.deepEqual(S.ids([['Warum gerade Sichem?','…'],['Für Größe (וַיַּעֲבֹר)','…'],['Warum gerade Sichem?','…'],['','Sein Zug durch das ganze Land kommt einer …']]),['warum-gerade-sichem','fuer-groesse','warum-gerade-sichem-2','sein-zug-durch-das-ganze-land']);
 const all=['warum-gerade-sichem','zum-hintergrund'];assert.equal(S.find(all,'zum-hintergrund'),1);assert.equal(S.find(all,'warum-gerade'),0);assert.equal(S.find(all,'gibt-es-nicht'),-1);assert.equal(S.find(all,'wa'),-1);
});
