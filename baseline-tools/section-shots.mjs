// Screenshot chosen sections at 1440x1024, 1024x768, 390x844 after their scroll effects settle.
// Usage: node baseline-tools/section-shots.mjs <edgePath> <url> <outDir> <prefix> <section ids, comma separated>
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const [edge, url, outDir, prefix, ids] = process.argv.slice(2); const port = 9480 + Math.floor(Math.random() * 30);
fs.mkdirSync(outDir, { recursive: true });
const proc = spawn(edge, ["--headless=new","--disable-gpu","--hide-scrollbars",`--remote-debugging-port=${port}`,`--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(),"ss-"))}`,"about:blank"],{stdio:"ignore"});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); let wsUrl;
for (let i=0;i<150&&!wsUrl;i++){try{wsUrl=(await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x=>x.type==="page")?.webSocketDebuggerUrl}catch{} if(!wsUrl) await sleep(200);}
const ws=new WebSocket(wsUrl); await new Promise(r=>ws.addEventListener("open",r)); let id=0; const pend=new Map();
ws.addEventListener("message",ev=>{const m=JSON.parse(ev.data); if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}});
const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
const ev=async e=>(await send("Runtime.evaluate",{expression:e,returnByValue:true})).result?.result?.value;
await send("Page.enable"); await send("Network.setCacheDisabled",{cacheDisabled:true});
for (const [n,w,h,mob] of [["desktop",1440,1024,false],["tablet",1024,768,false],["mobile",390,844,true]]) {
  await send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:mob});
  await send("Page.navigate",{url:`${url}?ss=${n}-${Date.now()}`}); await sleep(13000);
  for (const s of ids.split(",")) {
    if (s === "top") await ev("scrollTo(0,0)"); else if (s === "bottom") await ev("scrollTo(0,document.documentElement.scrollHeight)");
    else await ev(`(()=>{const e=document.getElementById(${JSON.stringify(s.split("+")[0])});e.scrollIntoView({block:"start"});${s.includes("+")?`scrollBy(0,innerHeight*${Number(s.split("+")[1])})`:""}})()`);
    await sleep(3500);
    const r = await send("Page.captureScreenshot",{format:"png"});
    fs.writeFileSync(path.join(outDir,`${prefix}-${n}-${s.replace("+","-plus")}.png`),Buffer.from(r.result.data,"base64"));
  }
}
ws.close(); proc.kill(); console.log("done");
