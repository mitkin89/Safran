'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('Hell/Dunkel aus einem anderen Tab: Seite und Auswahlfeld stimmen überein',()=>{
 const store={theme:'dark'},on={},select={value:'auto'},root={dataset:{}};
 const ctx={localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v;},removeItem:k=>{delete store[k];}},document:{documentElement:root,getElementById:()=>select},setTimeout:f=>f(),window:{addEventListener:(n,f)=>{on[n]=f;}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../theme.js'),'utf8'),ctx);
 assert.equal(root.dataset.theme,'dark');
 on.pageshow();assert.equal(select.value,'dark');
 store.theme='light';on.storage({key:'theme',newValue:store.theme});assert.deepEqual([root.dataset.theme,select.value],['light','light']);
 store.theme='auto';on.storage({key:'theme',newValue:store.theme});assert.deepEqual([root.dataset.theme,select.value],[undefined,'auto']);
 store.theme='dark';on.storage({key:'andere'});assert.equal(select.value,'auto');
});
