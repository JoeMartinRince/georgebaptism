import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const [edge, outDir, ...urls] = process.argv.slice(2); const port = 9338; fs.mkdirSync(outDir,{recursive:true});
const proc = spawn(edge, ["--headless=new","--disable-gpu","--hide-scrollbars",`--remote-debugging-port=${port}`,`--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(),"ms-"))}`,"about:blank"],{stdio:"ignore"});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); let wsUrl;
for (let i=0;i<50&&!wsUrl;i++){try{wsUrl=(await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x=>x.type==="page")?.webSocketDebuggerUrl}catch{} if(!wsUrl) await sleep(200);}
const ws=new WebSocket(wsUrl); await new Promise(r=>ws.addEventListener("open",r)); let id=0; const pend=new Map();
ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
const ev=async e=>(await send("Runtime.evaluate",{expression:e,returnByValue:true})).result?.result?.value;
await send("Page.enable");
for (const u of urls) for (const [n,w,h] of [["desktop",1440,1024],["tablet",1024,768],["mobile",390,844]]) {
  await send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:2,mobile:w<500});
  await send("Page.navigate",{url:u+"?m="+n}); await sleep(5500);
  const m=await ev(`(()=>{const L=[...document.querySelectorAll('.framer-0SFJA')].find(e=>e.getBoundingClientRect().width>0);const b=L.getBoundingClientRect();const ink=[...L.querySelectorAll('h3,p')].filter(e=>e.textContent.trim()).map(e=>{const r=document.createRange();r.selectNodeContents(e);const q=r.getBoundingClientRect();return {t:e.textContent,x:Math.round(q.x),w:Math.round(q.width),h:Math.round(q.height),cx:+(q.x+q.width/2).toFixed(1)}});return {box:{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),cx:+(b.x+b.width/2).toFixed(1)},ink,viewCx:innerWidth/2}})()`);
  console.log(u,n,JSON.stringify(m));
  const r=await send("Page.captureScreenshot",{format:"png",clip:{x:w/2-110,y:0,width:220,height:110,scale:1}});
  fs.writeFileSync(path.join(outDir,`${new URL(u).port}-${n}-mono.png`),Buffer.from(r.result.data,"base64"));
}
ws.close(); proc.kill();
