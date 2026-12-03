// Compare baseline vs in-memory variant at 3 viewports: hero name metrics, schedule/FAQ, console errors, screenshots.
// Usage: node cdp-variant.mjs <edgePath> <outDir> <baseUrl> <variantUrl>
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const [edge, outDir, baseUrl, varUrl] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const port = 9334;
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "cdpvar-"));
const proc = spawn(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 50 && !wsUrl; i++) { try { const t = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); wsUrl = t.find((x) => x.type === "page")?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(200); }
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") logs.push("EXCEPTION " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0]);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning", "assert"].includes(m.params.type)) logs.push(m.params.type.toUpperCase() + " " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400) logs.push(`HTTP${m.params.response.status} ${m.params.response.url.slice(0, 120)}`);
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description; };
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
const shot = async (f) => fs.writeFileSync(path.join(outDir, f), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).result.data, "base64"));

const heroMetrics = `(()=>{
  const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),cx:Math.round(b.x+b.width/2)}};
  const names=[...document.querySelectorAll('.framer-k4W48')].find(e=>e.getBoundingClientRect().width>0);
  if(!names) return {error:'no Names'};
  const parts=['.framer-1lcfsaf','.framer-12r4tpl','.framer-1l4szhr'].map(s=>{const e=names.querySelector(s);const h=e&&e.querySelector('h2');let ink=null;if(h&&h.textContent){const rg=document.createRange();rg.selectNodeContents(h);ink=r(rg)}return {sel:s,text:h?h.textContent:null,box:r(e),ink}});
  const letters=[...names.querySelectorAll('.framer-1lcfsaf h2 span span')];
  const lettersDone=letters.filter(s=>+getComputedStyle(s).opacity>0.99&&['none','blur(0px)'].includes(getComputedStyle(s).filter)).length;
  const eyebrow=[...document.querySelectorAll('p')].find(p=>/ceremony of|baptism of/i.test(p.textContent)&&p.getBoundingClientRect().width>0);
  const date=[...document.querySelectorAll('[data-framer-name="Date and place"]')].find(e=>e.getBoundingClientRect().width>0);
  const parent=names.parentElement;
  return {viewportW:innerWidth,names:r(names),namesParent:r(parent),parts,letters:letters.length,lettersDone,eyebrow:r(eyebrow),date:r(date),
    gapEyebrowToNames:eyebrow?Math.round(names.getBoundingClientRect().top-eyebrow.getBoundingClientRect().bottom):null,
    gapNamesToDate:date?Math.round(date.getBoundingClientRect().top-names.getBoundingClientRect().bottom):null};
})()`;
const listMetrics = `(()=>{
  const sch=[...document.querySelectorAll('[data-framer-name="Content"]')].filter(e=>/^[1-7]$/.test(e.firstElementChild?.dataset?.framerName||''));
  const c=sch[0];const items=c?[...c.children].map(x=>({name:x.dataset.framerName,h:Math.round(x.getBoundingClientRect().height),txt:x.innerText.replace(/\\s+/g,' ').slice(0,40),op:[...x.querySelectorAll('[data-framer-component-type]')].map(t=>(+getComputedStyle(t).opacity).toFixed(2)).join('/')})):[];
  const schedSec=document.getElementById('schedule');const faqSec=document.getElementById('faq');
  const faqs=[...document.querySelectorAll('[data-framer-name="Deffault"],[data-framer-name="Opened"]')].filter(e=>e.getBoundingClientRect().width>0);
  return {scheduleItems:items,scheduleSectionH:schedSec?Math.round(schedSec.getBoundingClientRect().height):null,faqCount:faqs.length,faqH:faqs.map(f=>Math.round(f.getBoundingClientRect().height)),faqText:faqs.map(f=>f.innerText.split('\\n')[0]),faqSectionH:faqSec?Math.round(faqSec.getBoundingClientRect().height):null,docH:document.documentElement.scrollHeight};
})()`;

const views = [["desktop", 1440, 1024, false], ["tablet", 1024, 768, false], ["mobile", 390, 844, true]];
const report = {};
for (const [label, url] of [["base", baseUrl], ["variant", varUrl]]) {
  for (const [name, w, h, mobile] of views) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
    await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 0 });
    logs.length = 0;
    await evalJs("try{sessionStorage.clear()}catch(e){};scrollTo(0,0)");
    await send("Page.navigate", { url: `${url}?v=${label}-${name}` });
    await sleep(300); await evalJs("scrollTo(0,0)");
    await sleep(900);
    const early = await evalJs(heroMetrics);
    await sleep(6000);
    const key = `${label}-${name}`;
    report[key] = { heroAt1200ms: { lettersDone: early?.lettersDone, letters: early?.letters }, hero: await evalJs(heroMetrics) };
    await shot(`${key}-1-hero.png`);
    for (const s of ["schedule", "faq"]) {
      await evalJs(`document.getElementById(${JSON.stringify(s)})?.scrollIntoView({block:"start"})`);
      await sleep(3000);
      await shot(`${key}-${s}.png`);
      if (s === "schedule") { await evalJs("scrollBy(0, innerHeight*0.8)"); await sleep(2500); await shot(`${key}-schedule-b.png`); }
    }
    report[key].lists = await evalJs(listMetrics);
    // FAQ toggle test on 1st and 2nd item with real mouse events
    const faqSel = `[...document.querySelectorAll('[data-framer-name="Deffault"],[data-framer-name="Opened"]')].filter(e=>e.getBoundingClientRect().width>0)`;
    const click = async (x, y) => { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
    const tog = [];
    for (const i of [0, 1, 0]) {
      const pos = await evalJs(`(()=>{const e=${faqSel}[${i}];if(!e)return null;e.scrollIntoView({block:'center'});const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+Math.min(25,b.height/2),h:Math.round(b.height),v:e.dataset.framerName}})()`);
      if (!pos) { tog.push("missing"); continue; }
      await sleep(800);
      const p2 = await evalJs(`(()=>{const b=${faqSel}[${i}].getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+Math.min(25,b.height/2)}})()`);
      await click(p2.x, p2.y); await sleep(1600);
      const after = await evalJs(`(()=>{const e=${faqSel}[${i}];return Math.round(e.getBoundingClientRect().height)+'('+e.dataset.framerName+')'})()`);
      tog.push(`#${i + 1} ${pos.h}(${pos.v}) -> ${after}`);
      if (i === 1) await shot(`${key}-faq-open.png`);
    }
    report[key].faqToggle = tog;

    await evalJs(`scrollTo(0, document.documentElement.scrollHeight)`); await sleep(2500); await shot(`${key}-footer.png`);
    report[key].logs = [...new Set(logs)];
  }
}
fs.writeFileSync(path.join(outDir, "variant-run.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
ws.close(); proc.kill();
