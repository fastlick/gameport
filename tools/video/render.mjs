import { readFileSync,writeFileSync,copyFileSync,mkdirSync,mkdtempSync,rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve,join } from 'node:path';
import { tmpdir } from 'node:os';
import chromium from '@sparticuz/chromium';
import QRCode from 'qrcode';
import {cut} from './cut.mjs';
import {script,western,intro} from './studio.mjs';
import {panels} from './panels.mjs';
import { appendFileSync } from 'node:fs';
import { catalog,copy } from './catalog.mjs';

const item=catalog(readFileSync('../../index.html','utf8')).get(process.env.GAME_ID);
if(!item) throw Error('Game ID not found');
const brief=copy(item);
const work=mkdtempSync(join(tmpdir(),'gameport-'));
const project=join(work,'scene');
mkdirSync(project);
mkdirSync(resolve('out'),{recursive:true});
const out=resolve('out',item.id+'.mp4');
const run=(bin,args)=>execFileSync(bin,args,{cwd:work,stdio:'inherit'});
try {
 let media;
 try { media=await cut(item,work); }
 catch(err){
  const reason=err.message.split('\n')[0].slice(0,210);
  console.warn('Using text version:',reason);
  media={kind:'fallback',reason};
 }
 const gameplay=media.kind!=='fallback';
 brief.footage=media.kind;
 console.log('Footage',JSON.stringify(media));
 brief.west=item.id===western;
 brief.opening=intro(brief);
 const python=process.env.MUSIC_PYTHON||'python3';
 writeFileSync(join(work,'lines.json'),JSON.stringify(brief.west?script(item.id,brief):[brief.opening.hook,...script(item.id,brief)]));
 run(python,[resolve('speech.py')]);
 run(python,[resolve('music.py')]);
 brief.words=JSON.parse(readFileSync(join(work,'words.json')));
 brief.videoSeconds=gameplay?Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',join(work,'movie.mp4')])):0;
 if(gameplay)run('ffmpeg',['-v','error','-i','movie.mp4','-t','3.2','-vf','fps=30,scale=810:990','-q:v','2','-start_number','0','scene/shot%d.jpg']);
 const text=JSON.stringify(brief).replaceAll('<','\\u003c').replaceAll('>','\\u003e');
 writeFileSync(join(project,'index.html'),readFileSync('template.html','utf8').replace('__GAME_JSON__',()=>text));
 copyFileSync('../../avatar.webp',join(project,'avatar.webp'));
 copyFileSync('node_modules/gsap/dist/gsap.min.js',join(project,'gsap.min.js'));
 let css='';
 for(const [font,weights] of [['be-vietnam-pro',[600,800]],['space-grotesk',[700]]]){
  for(const weight of weights) for(const subset of ['latin','latin-ext','vietnamese']){
   const base='node_modules/@fontsource/'+font;
   css+=readFileSync(base+'/'+subset+'-'+weight+'.css','utf8').replace(/\.\/files\/([\w-]+\.woff2)/g,(_,file)=>{
    copyFileSync(base+'/files/'+file,join(project,file));return file;
   })+'\n';
  }
 }
 writeFileSync(join(project,'fonts.css'),css);
 await QRCode.toFile(join(project,'link.png'),brief.url,{scale:18,margin:4,errorCorrectionLevel:'M',color:{dark:'#070921'}});
 process.env.HYPERFRAMES_BROWSER_PATH=await chromium.executablePath();
 process.env.DO_NOT_TRACK='1';
 await panels(work,brief);
 const footage=gameplay?['-i','movie.mp4']:[];
 const bg=gameplay?'[0:v][3:v]overlay=0:30:eof_action=pass:repeatlast=0[canvas];[canvas]':'[0:v]';
 run('ffmpeg',['-v','error','-y','-f','lavfi','-i','color=0x191325:s=1080x1920:r=60:d=30',
  '-f','concat','-safe','0','-i','layers','-i','mix.wav',...footage,
  '-filter_complex',bg+'[1:v]overlay=0:0:format=auto,format=yuv420p,tpad=stop_mode=clone:stop_duration=0.3,fps=60:start_time=0[v]','-map','[v]','-map','2:a',
  '-threads','4','-c:v','libx264','-preset','veryfast','-crf','17','-t','30','-c:a','aac','-b:a','224k','-movflags','+faststart',out]);
 const stats=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',out]));
 const v=stats.streams.find(s=>s.codec_type==='video');
 if(v?.codec_name!=='h264'||v.width!==1080||v.height!==1920||+v.nb_frames!==1800||
   !stats.streams.some(s=>s.codec_name==='aac'&&+s.duration>=29.95)) throw Error('Unexpected media format');
 run('ffmpeg',['-xerror','-v','error','-i',out,'-f','null','-']);
 writeFileSync(resolve('out',item.id+'.json'),JSON.stringify({
  game:item.id,...media,seconds:brief.videoSeconds,studio:2.1,voice:"Piper vi_VN-vais1000-medium, VAIS 1000 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ https://huggingface.co/rhasspy/piper-voices/tree/main/vi/vi_VN/vais1000/medium",captions:brief.words,sourceAudio:false,
  review:'Check source, edition, footage and reuse rights before publishing. No iPhone performance claim.'
 },null,2));
 if(process.env.GITHUB_STEP_SUMMARY){
  const note=gameplay ? (media.kind!=='local' ? 'Steam • '+media.source : 'Clip GamePort') : 'Không có clip phù hợp, đã dựng bản chữ.';
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### '+item.id+'\n'+note+'\n');
 }
 console.log('Verified '+out);
} finally {
 rmSync(work,{recursive:true,force:true});
}
