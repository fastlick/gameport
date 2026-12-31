import {execFileSync} from 'node:child_process';
import {writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {source,westernTrailer} from './footage.mjs';
import {western} from './studio.mjs';

export async function cut(item,work){
 const run=args=>execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y',...args],{cwd:work,timeout:110000});
 const list=[],sources=[];
 function segment(src,start,length,crop){
  const name='take'+list.length+'.mp4';
  run(['-ss',String(start),'-i',src,'-an','-vf',
   'setpts=PTS-STARTPTS,fps=60,'+crop+'scale=1080:1320:force_original_aspect_ratio=increase,crop=1080:1320,setsar=1,eq=contrast=1.045:saturation=1.14:brightness=0.015,fade=in:n=4:color=0x51131b,fade=out:s='+(Math.round(length*60)-5)+':n=5',
   '-frames:v',String(Math.round(length*60)),'-threads','4','-preset','ultrafast','-crf','15','-pix_fmt','yuv420p',name]);
  list.push("file '"+name+"'");
 }
 if(item.id===western && !existsSync(resolve('clips',item.id+'.mp4'))){
  sources.push(await westernTrailer(work));
  for(const [s,d] of [[31.95,2.25],[3,3.75],[35.8,3],[14.4,3],[22,2.25],[17.4,3],[20.4,1.5],[29.6,2.25],[44,3.75],[23.8,1.65]])
   segment('raw.mp4',s,d,'crop=1280:432:0:108,');
 }else{
  for(const ratio of [.14,.39,.64]){
   try{
    const m=await source(item,work,[ratio]);
    if(sources.some(s=>s.offset===m.offset))continue;
    segment('clip.mp4',0,8.8,'');sources.push(m);
    if(m.kind==='local')break;
   }catch(err){console.warn(err.message.split('\n')[0].slice(0,150))}
  }
 }
 if(!list.length)throw Error('No approved clip or unambiguous gameplay found');
 writeFileSync(join(work,'list'),list.join('\n')+'\n');
 run(['-f','concat','-i','list','-c','copy','movie.mp4']);
 return {kind:sources[0].kind,source:sources[0].source,sources};
}
