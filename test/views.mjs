// The quick menu's views: normal, playing with and without a variable frame rate, and what the info line says.
import {chromium} from 'playwright'; const b=await chromium.launch(); let bad=0; const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};
const url='file://'+new URL('../app/index.html',import.meta.url).pathname;
const HDR={hdrType:'HDR10',allmEnabled:1}, V=(h,hz,i)=>({sink:'MAIN',connected:true,connectedSource:'HDMI',width:h*16/9,height:h,frameRate:hz,videoInfo:i});
const CASES={
 film:{fg:1,video:V(2160,60,{hdrType:'dolbyVision'}),audio:'AUDIO_CODEC_MAT_ATMOS',mode:'cinema',line:'4K 60Hz|Dolby Vision|Dolby Atmos',rows:'Backlight,Picture,Sound,Screen off,Sleep timer'},
 sdr:{fg:1,video:V(2160,60,{hdrType:'none'}),mode:'expert1',line:'4K 60Hz|SDR|PCM',rows:'Backlight,Picture,Sound,Screen off,Sleep timer'},
 vrr:{fg:2,video:V(2160,120,HDR),vrr:'vrr',fps:119,mode:'hdrGame',range:'hdrALLM',line:'4K|HDR10|VRR|Low latency',hero:'119/120',rows:'Tone mapping,Dark areas,Brightness,Game genre,Input delay,FPS counter,Sound,Screen off'},
 novrr:{fg:2,video:V(2160,60,HDR),mode:'hdrGame',range:'hdrALLM',line:'4K 60Hz|HDR10|Low latency',rows:'Tone mapping,Dark areas,Brightness,Game genre,Input delay,FPS counter,Sound,Screen off'},
 switch1:{fg:4,video:V(1080,60,{hdrType:'none'}),mode:'game',line:'1080p 60Hz|SDR',rows:'Dark areas,Brightness,Game genre,Input delay,FPS counter,Sound,Screen off'},
 switch2:{fg:4,video:V(1440,120,HDR),vrr:'freesync',fps:104,mode:'hdrGame',range:'hdrALLM',line:'1440p|HDR10|FreeSync|Low latency',hero:'104/120',rows:'Tone mapping,Dark areas,Brightness,Game genre,Input delay,FPS counter,Sound,Screen off'}
};
for(const lang of ['en','pt']) for(const pins of [0,3]) for(const [n,o] of Object.entries(CASES)){
 const p=await b.newPage({viewport:{width:1920,height:1080}}); p.on('pageerror',e=>{bad++;console.log('ERR',n,e.stack.slice(0,300))});
 await p.addInitScript(([lang,pins,o])=>{localStorage.quickMenu=JSON.stringify({language:lang,pins:['picture.contrast','picture.colorTemperature','picture.localDimming'].slice(0,pins)});let D;Object.defineProperty(window,'DEMO',{get:()=>D,set:v=>{D=v;v.fg='com.webos.app.hdmi'+o.fg;v.video=o.video;v.vrr=o.vrr||'off';v.fps=o.fps||60;v.audio=o.audio||'AUDIO_CODEC_PCM';v.range=o.range||'sdr';v.every=30;if(v.settings.picture.pictureMode){v.settings.picture.pictureMode.v=o.mode;delete v.settings.picture.hdrDynamicToneMapping.off}}})},[lang,pins,o]);
 await p.goto(url); await p.addStyleTag({content:'html{background:linear-gradient(120deg,#e8b070,#7a4a68 45%,#23405e)!important}'}); await p.waitForTimeout(1300);
 const s=await p.evaluate(()=>{const t=e=>e.textContent,m=document.querySelector('#main'),h=document.querySelector('#hero');return{line:[...document.querySelector('#line').children].map(e=>t(e)||e.querySelector('img').alt).join('|'),hero:h.hidden?undefined:[...h.querySelectorAll('b')].map(t).join('/'),rows:[...m.querySelectorAll('.row:not([hidden]) .name')].map(t).join(),h:m.scrollHeight-m.clientHeight,line_gap:document.querySelector('#line').getBoundingClientRect().top-Math.max(...[...m.querySelectorAll('.row:not([hidden])')].map(e=>e.getBoundingClientRect().bottom)),over:[...m.querySelectorAll('.name,.value')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(t),wide:[...m.querySelectorAll('#line')].filter(e=>e.scrollWidth>e.clientWidth).length,time:t(document.querySelector('.time'))}});
 const id=[lang,n,pins+' pins'].join(' ');
 if(lang==='en'&&!pins){ok(id+' line',s.line===o.line,s.line);ok(id+' readout',s.hero===o.hero,s.hero);ok(id+' rows',s.rows===o.rows,s.rows)}
 ok(id+' fits',s.h<=0&&s.line_gap>=0&&!s.over.length&&!s.wide,s); ok(id+' clock',/^\d\d:\d\d/.test(s.time),s.time);
 if(process.env.SHOTS)await p.screenshot({path:`${process.env.SHOTS}/v-${lang}-${n}-${pins}.png`,clip:{x:0,y:0,width:540,height:1080}}); 
 const cut=[]; for(let i=0;i<14;i++){await p.keyboard.press('ArrowDown'); cut.push(...await p.evaluate(()=>[...document.querySelectorAll('#main .focus .name,#main .focus .value')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)))}
 ok(id+' fits when selected',!cut.length,[...new Set(cut)]); await p.close();
}
console.log(bad?bad+' PROBLEMS':'VIEWS OK'); await b.close();
