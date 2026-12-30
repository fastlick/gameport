import { readFileSync,writeFileSync,copyFileSync,mkdirSync,mkdtempSync,rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve,join } from 'node:path';
import { tmpdir } from 'node:os';
import chromium from '@sparticuz/chromium';
import QRCode from 'qrcode';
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
 run('ffmpeg',['-v','error','-y','-i','video.mp4','-i','beat.wav','-map','0:v','-map','1:a','-c:v','copy',
  '-af','volume=-1dB','-c:a','aac','-b:a','224k','-movflags','+faststart',out]);
 const stats=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',out]));
 const v=stats.streams.find(s=>s.codec_type==='video');
 if(v?.codec_name!=='h264'||v.width!==1080||v.height!==1920||+v.nb_frames!==480||
   !stats.streams.some(s=>s.codec_name==='aac'&&+s.duration>=15.95)) throw Error('Unexpected media format');
 run('ffmpeg',['-xerror','-v','error','-i',out,'-f','null','-']);
 console.log('Verified '+out);
} finally {
 rmSync(work,{recursive:true,force:true});
}
