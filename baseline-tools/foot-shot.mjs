import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const [edge, outDir, ...urls] = process.argv.slice(2); const port = 9339; fs.mkdirSync(outDir,{recursive:true});
const proc = spawn(edge, ["--headless=new","--disable-gpu","--hide-scrollbars",`--remote-debugging-port=${port}`,`--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(),"fs-"))}`,"about:blank"],{stdio:"ignore"});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); let wsUrl;
for (let i=0;i<50&&!wsUrl;i++){try{wsUrl=(await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x=>x.type==="page")?.webSocketDebuggerUrl}catch{} if(!wsUrl) await sleep(200);}
const ws=new WebSocket(wsUrl); await new Promise(r=>ws.addEventListener("open",r)); let id=0; const pend=new Map();
ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
const ev=async e=>{const r=(await send("Runtime.evaluate",{expression:e,returnByValue:true})).result;if(r?.exceptionDetails)console.log("EXC",r.exceptionDetails.exception?.description?.slice(0,300));return r?.result?.value};
await send("Page.enable");
for (const u of urls) for (const [n,w,h] of [["desktop",1440,1024],["tablet",1024,768],["mobile",390,844]]) {
  await send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:w<500});
  await send("Page.navigate",{url:u+"?ft="+n}); await sleep(4000);
  await ev("scrollTo(0,document.documentElement.scrollHeight)"); await sleep(4500);
  const m=await ev(`(()=>{const sel=['.framer-186a01u','.framer-jv8uhp','.framer-ru7es1','.framer-1ib0qp9','.framer-wbl8pu'];return sel.map(s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getBoundingClientRect().width>0);if(!e)return s+':none';const t=e.querySelector('h2,p');let ink='';if(t&&t.textContent){const r=document.createRange();r.selectNodeContents(t);const q=r.getBoundingClientRect();ink=' ink cx='+Math.round(q.x+q.width/2)+' w='+Math.round(q.width)+' y='+Math.round(q.y)}const b=e.getBoundingClientRect();return s+' "'+(t?t.textContent:'')+'" box x='+Math.round(b.x)+' w='+Math.round(b.width)+' y='+Math.round(b.y)+' h='+Math.round(b.height)+ink+' op='+getComputedStyle(e).opacity}).join(' || ')+' || viewCx='+innerWidth/2})()`);
  console.log(new URL(u).port,n,"\n  "+m);
  await send("Page.captureScreenshot",{format:"png"}).then(r=>fs.writeFileSync(path.join(outDir,`${new URL(u).port}-${n}-footer.png`),Buffer.from(r.result.data,"base64")));
}
ws.close(); proc.kill();
