import { readFileSync,writeFileSync,copyFileSync,mkdirSync,mkdtempSync,rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve,join } from 'node:path';
import { tmpdir } from 'node:os';
import chromium from '@sparticuz/chromium';
import QRCode from 'qrcode';
import { source,seconds } from './footage.mjs';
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
 try { media=await source(item,work); }
 catch(err){
  const reason=err.message.split('\n')[0].slice(0,210);
  console.warn('Using text version:',reason);
  media={kind:'fallback',reason};
 }
 const gameplay=media.kind!=='fallback';
 brief.footage=media.kind;
 console.log('Footage',JSON.stringify(media));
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
 run(process.env.MUSIC_PYTHON || 'python3',[resolve('music.py')]);
 const cli=resolve('node_modules/.bin/hyperframes');
 run(cli,['render',project,'--strict','--no-browser-gpu','--workers','2','--fps','30','--output',join(work,'video.mp4')]);
 const video=gameplay ? ['-i','clip.mp4','-filter_complex',
  "[2:v]fade=t=in:d=0.17,fade=t=out:st=9.3:d=0.2,setpts=PTS-STARTPTS+3/TB[play];[0:v][play]overlay=x=28:y=418:eof_action=pass:repeatlast=0:enable='gte(t,3)*lt(t,12.5)'[v]",
  '-map','[v]','-c:v','libx264','-preset','veryfast','-threads','3','-crf','17','-pix_fmt','yuv420p']
  : ['-map','0:v','-c:v','copy'];
 run('ffmpeg',['-v','error','-y','-i','video.mp4','-i','beat.wav',...video,'-map','1:a',
  '-af','volume=-1dB','-c:a','aac','-b:a','224k','-movflags','+faststart',out]);
 const stats=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',out]));
 const v=stats.streams.find(s=>s.codec_type==='video');
 if(v?.codec_name!=='h264'||v.width!==1080||v.height!==1920||+v.nb_frames!==480||
   !stats.streams.some(s=>s.codec_name==='aac'&&+s.duration>=15.95)) throw Error('Unexpected media format');
 run('ffmpeg',['-xerror','-v','error','-i',out,'-f','null','-']);
 writeFileSync(resolve('out',item.id+'.json'),JSON.stringify({
  game:item.id,...media,seconds:gameplay?seconds:0,sourceAudio:false,
  review:'Check source, edition, footage and reuse rights before publishing. No iPhone performance claim.'
 },null,2));
 if(process.env.GITHUB_STEP_SUMMARY){
  const note=gameplay ? (media.kind==='steam' ? 'Steam • '+media.source : 'Clip GamePort') : 'Không có clip phù hợp, đã dựng bản chữ.';
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### '+item.id+'\n'+note+'\n');
 }
 console.log('Verified '+out);
} finally {
 rmSync(work,{recursive:true,force:true});
}
