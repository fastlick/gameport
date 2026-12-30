import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, select, copy } from './catalog.mjs';
import { readFileSync } from 'node:fs';

const data = games => catalog('const ITEMS = '+JSON.stringify(games)+'; let activeType = "all";');
const game = { id:'racing', title:'Racing', category:'games' };
const extra = { ...game,id:'two', category:'online' };
const app = { ...game,id:'app', category:'apps' };
test('parse production data and ignore unchanged site',()=>{
  const list=catalog(readFileSync('../../index.html','utf8'));
  assert.ok(list.size>0);
  assert.deepEqual(select(list,list),[]);
});
test('ignore edits, reordering, deletion and apps',()=>{
  assert.deepEqual(select(data([app,{...game,title:'New title'}]),data([extra,game])),[]);
});
test('multiple additions and online category',()=>{
  assert.deepEqual(select(data([game,app,extra]),data([])),['racing','two']);
});
test('single manual ID only',()=>{
  assert.deepEqual(select(data([extra,game]),null,'two'),['two']);
  assert.throws(()=>select(data([app]),null,'app'));
  assert.throws(()=>select(data([game]),null));
});
test('reject malformed HTML, code and unsafe IDs',()=>{
  assert.throws(()=>catalog('const ITEMS = [alert(1)]; let activeType;'));
  assert.throws(()=>data([{...game,id:'../../dir'}]));
  assert.throws(()=>data([game,game]));
});
test('use recorded metadata only',()=>{
  const brief=copy({...game,size:'Chưa rõ',actions:[{label:'Tải IPA'},{label:'Data'}]});
  assert.deepEqual(brief.info,[['Tệp tải','IPA + Data']]);
  assert.equal(brief.url,'https://fastlick.github.io/gameport/#racing');
});
test('show both game and data sizes from download labels',()=>{
 const result=copy({...game,actions:[{label:'Tải game (866 MB)'},{label:'Tải data (5,2 GB)'}]});
 assert.deepEqual(result.info,[['Dung lượng','Game 866 MB · Data 5,2 GB']]);
});
