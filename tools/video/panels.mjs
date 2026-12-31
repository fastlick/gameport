import puppeteer from 'puppeteer-core';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {writeFileSync} from 'node:fs';

// Sample the HyperFrames timeline sparsely between caption transitions.
// The underlying game footage is decoded separately at the output frame rate.
export async function panels(work,brief){
 const browser=await puppeteer.launch({executablePath:process.env.HYPERFRAMES_BROWSER_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 try {
  const page=await browser.newPage();
  await page.setViewport({width:1080,height:1920});
  await page.goto(pathToFileURL(join(work,'scene/index.html')).href);
  await page.evaluate(async()=>{await document.fonts.ready});
  const list=[];
  for(let n=0;n<1800;){
   const t=n/60;
   const dynamic=t<3.25 || t>=26.3&&t<26.8 || brief.words.some(([s])=>t>=s-.23&&t<s+.12);
   const step=Math.min(dynamic?2:12,1800-n);
   await page.evaluate(t=>window.frame(t),t);
   await page.screenshot({path:join(work,n+'.png'),omitBackground:true,optimizeForSpeed:true});
   list.push("file '"+n+".png'","option framerate 60","duration "+(step/60));
   n+=step;
  }
  writeFileSync(join(work,'layers'),list.join('\n')+'\n');
 }finally{await browser.close()}
}
