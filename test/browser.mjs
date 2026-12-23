// node test/browser.mjs en|pt   (needs playwright; SHOTS=folder saves pictures)
import {chromium} from 'playwright'; 
const b=await chromium.launch(); let bad=0; const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(x))};
for(const lang of [process.argv[2]]){
 const c=await b.newContext({viewport:{width:1920,height:1080}}), p=await c.newPage(); p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,300))});
 await p.addInitScript(l=>{ if(!localStorage.quickMenu) localStorage.quickMenu=JSON.stringify({language:l}) },lang);
 await p.goto('file://'+new URL('../app/index.html',import.meta.url).pathname); await p.addStyleTag({content:'html{background:linear-gradient(120deg,#e8b070,#7a4a68 45%,#23405e)!important}'}); await p.waitForTimeout(450);
 const K=async(...k)=>{for(const x of k)await p.keyboard.press(x);await p.waitForTimeout(170)}, shot=n=>process.env.SHOTS&&p.screenshot({path:`${process.env.SHOTS}/${lang}-${n}.png`,clip:{x:0,y:0,width:752,height:1080}});
 const F=()=>p.evaluate(()=>(document.querySelector('.focus .name')||document.querySelector('.focus input')||document.querySelector('.focus'))?.textContent.trim()), V=()=>p.evaluate(()=>document.querySelector('.focus .ctl')?.textContent.trim());
 const C=m=>p.evaluate(m=>DEMO.calls.filter(x=>x[0].includes(m)).map(x=>x[1]).slice(-1)[0],m);
 const over=()=>p.evaluate(()=>[...document.querySelectorAll('.row:not([hidden]) .name,.row:not([hidden]) .value,#help p,.option .name,.head span')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow==='hidden').map(e=>e.textContent));
 await shot('quick');
 await K('ArrowUp','ArrowUp'); for(let i=0;i<12&&!(await p.evaluate(()=>document.querySelector('.focus').classList.contains('gear')));i++)await K('ArrowDown');
 await K('Enter'); await K('Escape');
 const ids=await p.evaluate(()=>PAGES.map(x=>x.id));
 for(const id of ids){ await p.waitForTimeout(120); await K('ArrowRight'); await shot(id); const o=await over(); ok(lang+' '+id+' fits',!o.length,o);
   // every row: overflow of help text too
   const n=await p.evaluate(()=>document.querySelectorAll('.view:not([hidden]) .row:not([hidden])').length); for(let i=0;i<n;i++){await p.keyboard.press('ArrowDown');const h=await over();if(h.length){bad++;console.log('FAIL help',lang,id,h);}}
   const inRail=await p.evaluate(()=>document.querySelector('.focus').classList.contains('tab')); if(!inRail)await K('Escape'); await K('ArrowDown'); }
 if(lang==='en'){
  const go=async(id,row)=>{ for(let i=0;i<4&&!(await p.evaluate(()=>document.querySelector('.focus').classList.contains('tab')));i++)await K('Escape'); for(let i=0;i<12&&(await p.evaluate(()=>PAGES[document.querySelector('.focus').index].id))!==id;i++)await K('ArrowDown'); await K('ArrowRight'); for(let i=0;i<20&&row&&(await F())!==row;i++)await K('ArrowDown'); };
  await go('calibration','Red'); await K('ArrowRight','ArrowRight'); ok('2 point gain',(await C('setSystemSettings')).settings.whiteBalanceRedGain==='2',await C('setSystemSettings'));
  await go('calibration','White balance'); await K('ArrowRight','ArrowRight'); await K('ArrowDown'); ok('22 levels',(await V())==='100%',await V()); await K('ArrowLeft'); await K('ArrowDown'); await K('ArrowLeft'); await p.waitForTimeout(200);
  let w=(await C('setSystemSettings')).settings.whiteBalanceRed; ok('22 point writes one place',w&&w.length===22&&w[20]===-1&&w.filter(Boolean).length===1,w); await shot('cal22');
  await go('calibration','Color'); await K('ArrowRight'); await K('ArrowDown'); await K('ArrowRight'); await p.waitForTimeout(100); ok('green saturation',(await C('setSystemSettings')).settings.colorManagementSaturationGreen==='1',await C('setSystemSettings'));
  await go('calibration','Copy to all inputs'); await K('Enter'); ok('asks, Cancel first',(await F())==='Cancel',await F()); await shot('ask'); await K('Enter'); ok('cancel copies nothing',!(await p.evaluate(()=>DEMO.calls.some(x=>x[1]&&x[1].settings&&'applyToAllInput' in x[1].settings))));
  await K('Enter','ArrowDown','Enter'); ok('copy',(await C('setSystemSettings')).settings.applyToAllInput==='picture'); 
  await go('calibration','Reset this mode'); await K('Enter','ArrowDown','Enter'); await p.waitForTimeout(200); ok('reset only this mode',JSON.stringify((await C('resetSystemSettings'))?.dimension)==='{"input":"hdmi1","pictureMode":"expert1"}',await C('resetSystemSettings'));
  await go('network','Wi-Fi'); await K('ArrowRight'); await K('ArrowLeft'); ok('left on Wi-Fi goes to the icons',await p.evaluate(()=>document.querySelector('.focus').classList.contains('tab'))); ok('Wi-Fi untouched',!(await C('setstate')));
  ok('each network once',(await p.evaluate(()=>[...document.querySelectorAll('.view:not([hidden]) .row:not([hidden]) .name')].filter(e=>e.textContent==='Living room').length))===1);
  await go('network','Neighbour'); await K('Enter'); ok('password field focused',await p.evaluate(()=>document.activeElement.tagName==='INPUT')); await p.keyboard.type('longpassword'); await shot('password'); await K('Enter'); await shot('joining');
  ok('join call',(await C('wifi/connect')).security.simpleSecurity.passKey==='longpassword',await C('wifi/connect')); await p.waitForTimeout(1500); ok('connected',(await p.evaluate(()=>[...document.querySelectorAll('.row')].find(r=>/Neighbour/.test(r.textContent)).textContent)).includes('Connected'));
  await go('network','Cafe guest'); await K('Enter'); ok('open network joins at once',(await C('wifi/connect')).ssid==='Cafe guest'&&!(await C('wifi/connect')).security); await p.waitForTimeout(1300);
  await go('network','Keep the same address'); await K('Enter'); let ip=await C('setipv4'); await p.waitForTimeout(200); ok('address keeps DNS',!!(await C('setdns')),0); ok('keep address',ip.method==='manual'&&ip.address==='192.168.0.20',ip); await p.waitForTimeout(1700);
  await go('network','DNS'); await K('Enter','ArrowDown','ArrowDown','ArrowDown','Enter'); ok('dns',(await C('setdns')).dns[0]==='94.140.14.14',await C('setdns'));
  await go('sound','Bluetooth'); await K('Enter'); await p.waitForTimeout(400); await shot('bluetooth'); ok('car hidden',!(await p.evaluate(()=>document.body.innerText.includes('Car')))); await K('Enter'); await p.waitForTimeout(300); ok('bt connected',(await V())==='Bookshelf speakers',await V()); ok('search stopped',await p.evaluate(()=>DEMO.calls.some(x=>/#stop/.test(x[0]))));
  await go('picture','Picture mode'); await K('Enter'); await shot('modes'); await K('Escape');
  await p.evaluate(()=>{DEMO.settings.picture.pictureSettingModified.v={expert1:false,cinema:false}}); await K('Escape','Escape'); await p.waitForTimeout(150); await K('ArrowUp','ArrowDown'); await p.waitForTimeout(200); await K('Enter'); await go('picture','Contrast'); await K('ArrowLeft'); await p.waitForTimeout(150);
  ok('mode marked as adjusted',await p.evaluate(()=>{const v=DEMO.settings.picture.pictureSettingModified.v;return v.expert1===true&&v.cinema===false}));
  await p.evaluate(()=>{DEMO.refuse=true}); const was=await V(); await K('ArrowLeft'); await p.waitForTimeout(600); ok('a refused value goes back',(await V())===was,[was,await V()]); await p.evaluate(()=>{DEMO.refuse=false});
  await p.evaluate(()=>{DEMO.calls.length=0}); await K('Escape'); for(let i=0;i<20;i++)await p.keyboard.press('ArrowDown'); await p.waitForTimeout(400); ok('no scans while passing pages',await p.evaluate(()=>DEMO.calls.filter(x=>/findnetworks/.test(x[0])).length)<=1);
  for(let i=0;i<30;i++)await p.keyboard.press(['ArrowDown','ArrowRight','Enter','ArrowLeft','Escape','ArrowUp'][(i*7)%6]); await p.waitForTimeout(700);
  for(let i=0;i<6&&!(await p.evaluate(()=>!document.querySelector('#quick').classList.contains('away')));i++)await K('Escape'); await p.evaluate(()=>{Menu.isOpen()||Menu.open()}); await p.waitForTimeout(400); for(let i=0;i<12&&!(await p.evaluate(()=>document.querySelector('.focus').classList.contains('gear')));i++)await K('ArrowDown'); await K('Enter');
  await go('menu','Shrink while adjusting'); await K('Enter'); await go('picture','Contrast'); await K('ArrowLeft'); ok('shrinks',await p.evaluate(()=>document.querySelector('#full').classList.contains('solo'))); await shot('solo'); await p.waitForTimeout(1600); await K('ArrowRight');await p.waitForTimeout(1700);ok('grows back',!(await p.evaluate(()=>document.querySelector('#full').classList.contains('solo'))));
  await go('network','Living room'); await go('network','IP address'); await shot('fixed');
  await go('info','Restart the TV'); await K('Enter'); ok('restart asks',(await F())==='Cancel'); await K('Enter');
 }
 await c.close(); }
console.log(bad?bad+' PROBLEMS':'ALL OK'); await b.close();
