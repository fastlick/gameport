import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, lstatSync, writeFileSync } from 'node:fs';
import { join,resolve } from 'node:path';

const call=promisify(execFile);
export const seconds=9.5;
const check=(ok,msg)=>{ if(!ok) throw Error(msg); };
const norm=s=>s.replace(/[™®©]/gu,'').normalize('NFKD').toLowerCase()
  .replace(/\p{Mark}/gu,'').replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim();

export function exact(title,items){
 const target=norm(title);
 const matches=items.filter(x=>x.type==='app' && Number.isSafeInteger(x.id) && target && norm(x.name)===target);
 check(matches.length===1,'No unique exact Steam title');
 return matches[0];
}

export function selectMovie(app,data,allowTrailer=false){
 check(data?.type==='game' && data.steam_appid===app.id && norm(data.name)===norm(app.name),'Steam detail mismatch');
 const options=(data.movies||[]).filter(m=>m.hls_h264 && Number.isSafeInteger(m.id)
  && /\bgame\s*play\b/i.test(norm(m.name))
  && !/\b(cinematic|teaser|interview|soundtrack|behind the scenes|dlc|live action|non gameplay|review)\b/.test(norm(m.name)));
 const movie=options.find(m=>/walkthrough|demo|in action|extended/i.test(m.name))||options[0];
 if(!movie && allowTrailer){
  const trailers=(data.movies||[]).filter(m=>m.hls_h264 && Number.isSafeInteger(m.id)
    && /\btrailer\b/i.test(norm(m.name))
    && !/\b(interview|soundtrack|dlc|behind the scenes|live action|teaser|review)\b/.test(norm(m.name)));
  const trailer=trailers.find(m=>/launch|official/i.test(m.name))||trailers[0];
  check(trailer,'No matching trailer');
  checkCDN(trailer,app);
  return trailer;
 }
 check(movie,'No labelled gameplay');
 return checkCDN(movie,app);
}
function checkCDN(movie,app){
 const u=new URL(movie.hls_h264);
 check(u.protocol==='https:' && !u.username && !u.password && !u.port &&
  /^(video|video\.akamai|video\.fastly|video\.cloudflare)\.steamstatic\.com$/.test(u.hostname) &&
  u.pathname.startsWith('/store_trailers/'+app.id+'/') && u.pathname.endsWith('.m3u8'),'Unexpected Steam CDN');
 return movie;
}

async function get(url,max=2000000){
 const {stdout}=await call('curl',['-q','-fsS','--proto','=https','--connect-timeout','6',
  '--max-time','19','--max-filesize',String(max),'--',url],
  {encoding:'buffer',timeout:22000,maxBuffer:max});
 return stdout;
}
const api=async path=>JSON.parse((await get('https://store.steampowered.com/api/'+path)).toString());

export function relative(master,file){
 check(/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.(?:m3u8|m4s)$/i.test(file),'Unexpected playlist path');
 return new URL(file,master).href;
}
export function variant(master){
 const lines=master.split(/\r?\n/);
 const streams=lines.flatMap((line,i)=>{
  const height=Number(line.match(/RESOLUTION=\d+x(\d+)/)?.[1]);
  return line.startsWith('#EXT-X-STREAM-INF:') && height>=360 && height<=1080
    ? [{h:height,path:lines[i+1]}] : [];
 });
 check(streams.length,'No video variant');
 return streams.sort((a,b)=>Math.abs(a.h-720)-Math.abs(b.h-720))[0].path;
}
export function windowAt(playlist,ratio){
 check(!/#EXT-X-(KEY|BYTERANGE|DISCONTINUITY)/.test(playlist),'Unsupported stream');
 const init=playlist.match(/#EXT-X-MAP:URI="([^"]+)"/)?.[1];
 const parts=[...playlist.matchAll(/#EXTINF:([\d.]+)[^\r\n]*\r?\n([^\r\n]+)/g)];
 check(init && parts.length && parts.reduce((a,p)=>a+Number(p[1]),0)>=16,'Insufficient footage');
 const first=Math.floor(parts.length*ratio);
 const names=[init];
 let duration=0;
 for(let i=first;i<parts.length && duration<seconds+.3;i++){
  names.push(parts[i][2]); duration+=Number(parts[i][1]);
 }
 check(duration>=seconds && names.length<=12,'Not enough contiguous segments');
 return {names,offset:parts.slice(0,first).reduce((n,p)=>n+Number(p[1]),0)};
}

// Decode only local files. Sample luminance and movement to reject black or still clips.
export function moving(raw){
 const area=96*54;
 let good=0,changes=0;
 for(let i=0;i+area<=raw.length;i+=area){
  let light=0,delta=0;
  for(let j=i;j<i+area;j++){
   light+=raw[j];
   if(i) delta+=Math.abs(raw[j]-raw[j-area]);
  }
  if(light/area>10 && light/area<244) good++;
  if(delta/area>2.5) changes++;
 }
 return good>=31 && changes>=18;
}
function prepare(input,work){
 const clip=join(work,'clip.mp4');
 const ff=args=>execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-y',...args],
  {timeout:45000,maxBuffer:1024*1024});
 ff(['-protocol_whitelist','file','-format_whitelist','mov,matroska,webm','-i',input,
  '-map','0:v:0','-an','-sn','-dn','-map_metadata','-1','-vf',
  'setpts=PTS-STARTPTS,fps=30,scale=1024:576:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=1024:576:(ow-iw)/2:(oh-ih)/2,setsar=1',
  '-frames:v','285','-pix_fmt','yuv420p','-c:v','libx264','-threads','2','-preset','veryfast','-crf','16',clip]);
 const frames=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
  'stream=nb_frames','-of','csv=p=0',clip],{timeout:8000});
 check(Number(frames)===285,'Clip shorter than 9.5 seconds');
 check(moving(ff(['-i',clip,'-vf','fps=4,scale=96:54,format=gray','-f','rawvideo','-'])),'Dark or static segment');
}
export async function source(item,work,ratios=[.59,.28]){
 const file=resolve('clips',item.id+'.mp4');
 if(existsSync(file)){
  check(lstatSync(file).isFile(),'Local clip must be a regular file');
  prepare(file,work);
  return {kind:'local',source:'clips/'+item.id+'.mp4',offset:0};
 }
 const term=item.title.trim().replace(/\s*\((?:ps[345]|appstore|ios port)\)\s*$/i,'').trim();
 const search=await api('storesearch/?term='+encodeURIComponent(term)+'&l=english&cc=US');
 const app=exact(term,search.items);
 const details=(await api('appdetails?appids='+app.id))[app.id]?.data;
 let movie,kind='steam';
 try { movie=selectMovie(app,details); }
 catch(e){ movie=selectMovie(app,details,true);kind='trailer'; }
 const base=movie.hls_h264;
 const media=relative(base,variant((await get(base)).toString()));
 const playlist=(await get(media)).toString();
 let failure;
 for(const ratio of ratios){
  try{
   const {names,offset}=windowAt(playlist,ratio);
   const urls=names.map(n=>relative(media,n));
   const chunks=[];
   for(let i=0;i<urls.length;i+=3)
    chunks.push(...await Promise.all(urls.slice(i,i+3).map(u=>get(u,6000000))));
   const input=join(work,'raw.mp4');
   writeFileSync(input,Buffer.concat(chunks));
   prepare(input,work);
   return {kind,source:'https://store.steampowered.com/app/'+app.id+'/',
     title:app.name,movie:movie.name,movieId:movie.id,offset,playlist:base};
  }catch(e){failure=e;}
 }
 throw failure;
}

// Editorial cut of the 60 FPS trailer identified by Steam movie 256768270.
export async function westernTrailer(work){
 const root='https://video.akamai.steamstatic.com/store_trailers/1174180/254597/faa95c66c77c5e0c75488d220c73e90ef869399b/1750634152/dash_h264/';
 const chunks=[await get(root+'init-stream1.m4s')];
 for(let n=1;n<=16;n+=4){
  chunks.push(...await Promise.all([0,1,2,3].map(k=>get(root+'chunk-stream1-'+String(n+k).padStart(5,'0')+'.m4s',6000000))));
 }
 writeFileSync(join(work,'raw.mp4'),Buffer.concat(chunks));
 return {kind:'trailer',source:'https://store.steampowered.com/app/1174180/',movieId:256768270};
}
