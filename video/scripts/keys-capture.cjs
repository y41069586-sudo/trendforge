// Photographs the real website letter by letter for src/keys (start it first: npm run build && npx next start -p 3177 in the repo root).
// Needs playwright; run in video/: node scripts/keys-capture.cjs
const {chromium}=require('playwright'),fs=require('fs');(async()=>{
const D='./public/keysui';fs.mkdirSync(D,{recursive:true});
const T='Build a keyboard empire where every key is a machine that makes coins';
const b=await chromium.launch();const c=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:3,locale:'en-US'});const p=await c.newPage();
await p.clock.install();await p.goto('http://localhost:3177/en/dashboard/idea');await p.clock.runFor(1500);await p.waitForTimeout(1200);
await p.click('#idea');await p.clock.runFor(800);await p.waitForTimeout(500);
await p.addStyleTag({content:'textarea{caret-color:transparent!important} *,*::before,*::after{transition:none!important}'});
const q=o=>({type:'jpeg',quality:95,...o});
const box=await p.evaluate(()=>{const r=document.querySelector('.composer').getBoundingClientRect();return[r.x,r.y,r.width,r.height]});
const pad=22,clip={x:Math.floor(box[0]-pad),y:Math.floor(box[1]-pad),width:Math.ceil(box[2]+2*pad),height:Math.ceil(box[3]+2*pad+26)};
await p.screenshot(q({path:D+'/page.jpg'}));
const carets=[];
for(let n=0;n<=T.length;n++){await p.fill('#idea',T.slice(0,n));await p.clock.runFor(700);
 carets.push(await p.evaluate(()=>{const t=document.querySelector('#idea'),s=getComputedStyle(t),m=document.createElement('div'),r=t.getBoundingClientRect();
  for(const k of['font','letterSpacing','lineHeight','padding','width','boxSizing','whiteSpace','wordWrap'])m.style[k]=s[k];m.style.whiteSpace='pre-wrap';m.style.position='fixed';m.style.left=r.x+'px';m.style.top=r.y+'px';m.style.visibility='hidden';
  m.textContent=t.value;const i=document.createElement('span');i.textContent='\u200b';m.append(i);document.body.append(m);const a=i.getBoundingClientRect();m.remove();return[a.x,a.y,a.height]}));
 await p.screenshot(q({path:`${D}/c${String(n).padStart(2,'0')}.jpg`,clip}))}
await p.screenshot(q({path:D+'/full.jpg'}));
await p.focus('#idea');await p.keyboard.press('Enter');await p.waitForTimeout(150);await p.clock.runFor(60);await p.waitForTimeout(200);await p.screenshot(q({path:D+'/run0.jpg'}));
await p.clock.runFor(1500);await p.waitForTimeout(200);await p.screenshot(q({path:D+'/run1.jpg'}));
fs.writeFileSync('./src/keys/ui.json',JSON.stringify({clip,box,carets}));console.log(box,clip,carets.at(-1),fs.readdirSync(D).length);await b.close()})()
