// Photographs the real start page while an email is typed into the waitlist field, for src/keys (nothing is sent).
// Start the site first (npx next start -p 3177 in the repo root); run in video/: node scripts/keys-waitlist.cjs
const {chromium}=require('playwright'),fs=require('fs');(async()=>{
const D='./public/keysui',T='you@email.com';fs.mkdirSync(D,{recursive:true});
const b=await chromium.launch();const c=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:3,locale:'en-US'});const p=await c.newPage();
await p.goto('http://localhost:3177/en');await p.waitForTimeout(6000);
await p.addStyleTag({content:'input{caret-color:transparent!important} *,*::before,*::after{transition:none!important}'});
const q=o=>({type:'jpeg',quality:95,...o}),clip={x:140,y:600,width:640,height:180};
await p.screenshot(q({path:D+'/home.jpg'}));
const carets=[];await p.focus('#hero-email');
for(let n=0;n<=T.length;n++){await p.fill('#hero-email',T.slice(0,n));await p.waitForTimeout(80);
 carets.push(await p.evaluate(()=>{const t=document.querySelector('#hero-email'),s=getComputedStyle(t),r=t.getBoundingClientRect(),x=document.createElement('canvas').getContext('2d');x.font=s.font;return[r.x+parseFloat(s.paddingLeft)+parseFloat(s.borderLeftWidth)+x.measureText(t.value).width+[...t.value].length*(parseFloat(s.letterSpacing)||0),r.y+r.height/2]}));
 await p.screenshot(q({path:`${D}/w${String(n).padStart(2,'0')}.jpg`,clip}))}
await p.check('#hero-age');await p.waitForTimeout(200);await p.screenshot(q({path:D+'/w-ok.jpg',clip}));
const box=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.x,r.y,r.width,r.height]},s);
fs.writeFileSync('./src/keys/waitlist.json',JSON.stringify({clip,email:T,carets,button:await box('form button[type=submit]'),check:await box('#hero-age')}));
console.log(carets.at(-1));await b.close()})()
