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

import { exact, selectMovie, relative, variant, windowAt, moving } from './footage.mjs';
const steamApp={id:321,type:'app',name:'Road_Race™'};
const movie={id:99,name:'Gameplay Walkthrough',hls_h264:'https://video.akamai.steamstatic.com/store_trailers/321/1/hls.m3u8'};
const detail={name:steamApp.name,type:'game',steam_appid:steamApp.id,movies:[movie]};
test('exact title after punctuation, reject sequel and ambiguous search',()=>{
 assert.equal(exact('Road Race',[steamApp]),steamApp);
 assert.throws(()=>exact('Road Race 2',[steamApp]));
 assert.throws(()=>exact('Road Race',[steamApp,steamApp]));
});
test('require labelled gameplay and matching Steam app',()=>{
 assert.equal(selectMovie(steamApp,detail),movie);
 for(const name of ['Launch Trailer','Cinematic Trailer','Gameplay Interview','Teaser','Gameplay DLC'])
  assert.throws(()=>selectMovie(steamApp,{...detail,movies:[{...movie,name}]}));
 assert.throws(()=>selectMovie(steamApp,{...detail,steam_appid:222}));
 assert.throws(()=>selectMovie(steamApp,{...detail,movies:[{...movie,hls_h264:'https://example.org/movie.m3u8'}]}));
});
test('same-directory playlist only',()=>{
 assert.equal(relative(movie.hls_h264,'dash_h264/init.m4s'),'https://video.akamai.steamstatic.com/store_trailers/321/1/dash_h264/init.m4s');
 for(const path of ['file:///tmp/file','../foo.m4s','//example.com/a.m4s','https://example.com/a.m4s','%2e%2e/movie.m4s'])
  assert.throws(()=>relative(movie.hls_h264,path));
});
test('pick 720p, limit segments and reject short or encrypted video',()=>{
 assert.equal(variant('#EXT-X-STREAM-INF:RESOLUTION=1920x1080\nhd.m3u8\n#EXT-X-STREAM-INF:RESOLUTION=1280x720\nmid.m3u8'),'mid.m3u8');
 const list='#EXT-X-MAP:URI="init.m4s"\n'+'#EXTINF:3,\na.m4s\n'.repeat(20);
 assert.equal(windowAt(list,.59).names.length,5);
 assert.equal(windowAt(list,.59).offset,33);
 assert.throws(()=>windowAt(list.slice(0,60),.28));
 assert.throws(()=>windowAt('#EXT-X-KEY:abc\n'+list,.59));
});
test('reject blank or frozen samples',()=>{
 const frames=Buffer.alloc(96*54*38,0);
 assert.equal(moving(frames),false);
 assert.equal(moving(frames.fill(110)),false);
 for(let i=0;i<38;i++)frames.fill(55+i*3,i*5184,(i+1)*5184);
 assert.equal(moving(frames),true);
});

import {script,western} from './studio.mjs';
test('Studio v2 creates distinct narration for new titles and the western edit',()=>{
 const lines=script('racing',copy(game));
 assert.ok(lines.length>=4&&lines.length<=10);
 assert.equal(lines[0],game.title);
 assert.ok(!lines.join(' ').includes('1899'));
 assert.equal(script(western,{}).length,10);
});
test('fallback trailers require validated host and title, gameplay wins',()=>{
 const trailer={...movie,name:'Launch Trailer'};
 const data={...detail,movies:[trailer]};
 assert.equal(selectMovie(steamApp,data,true),trailer);
 assert.equal(selectMovie(steamApp,{...data,movies:[trailer,movie]},true),movie);
 assert.throws(()=>selectMovie(steamApp,{...data,name:'Another game'},true));
 assert.throws(()=>selectMovie(steamApp,{...data,movies:[{...trailer,hls_h264:'https://example.com/film.m3u8'}]},true));
});
test('keep long edition names intact and never cut download sizes',()=>{
 const title='NieR:Automata – The End of YoRHa Edition';
 const list=script('nier',{title,genre:'Nhập vai',summary:'Một cuộc phiêu lưu.',info:[['Dung lượng','IPA 93,3 MB · Data 10,8 GB']]});
 assert.ok(list.join(' ').startsWith(title));
 assert.ok(list.includes('Dung lượng • IPA 93,3 MB · Data 10,8 GB'));
});
import {intro} from './studio.mjs';
test('same brand hook with different color themes for different game genres',()=>{
 const race=intro({genre:'Đua xe'}),adventure=intro({genre:'Phiêu lưu'});
 assert.equal(race.hook,adventure.hook);
 assert.notEqual(race.tone,adventure.tone);
 assert.notEqual(intro({west:true,genre:'Thế giới mở'}).tone,adventure.tone);
});
