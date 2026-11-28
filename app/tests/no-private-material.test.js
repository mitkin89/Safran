'use strict';
// Kommerzielle Accordance-Module (MISH-T) und davon abgeleitete Texte/Analysen dürfen nicht im öffentlichen Repository liegen.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../..');
test('tracked files contain no Accordance-derived Mishnah data',()=>{
 let files;try{files=cp.execFileSync('git',['ls-files','-z'],{cwd:root,maxBuffer:1<<28}).toString().split('\0').filter(Boolean);}catch(e){if(process.env.CI)throw e;return;}
 const bad=files.filter(f=>/accordance/i.test(path.basename(f)));
 assert.deepEqual(bad,[]);
 const data=files.filter(f=>/^app\/(mishnah-[^/]*data\.js|bundled\/manifest\.json|tools\/mishnah-morph\/[^/]*\.json)$/.test(f));
 const hits=data.filter(f=>fs.existsSync(path.join(root,f))&&/accordance-context-review|"driveId"|Mishna-Tagged \(Kaufmann\)|provisional Accordance pointing|"accordanceMorphology"/.test(fs.readFileSync(path.join(root,f),'utf8')));
 assert.deepEqual(hits,[]);
});
