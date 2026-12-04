// Interaction and animation tests at 1440x1024, 1024x768, 390x844 with real (CDP) mouse and keyboard input.
// Usage: node baseline-tools/interactions.mjs <edgePath> <url> [outJson]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const [edge, url, outJson] = process.argv.slice(2);
const port = 9400 + Math.floor(Math.random() * 50);
const proc = spawn(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "ia-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 150 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page")?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(200); }
const ws = new WebSocket(wsUrl); await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pend = new Map(); const logs = []; let navEvents = 0;
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") logs.push("EXCEPTION " + (m.params.exceptionDetails.exception?.description || "").split("\n")[0]);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) logs.push(m.params.type + " " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
  if (m.method === "Page.frameNavigated" && !m.params.frame.parentId) navEvents++;
  if (m.method === "Page.windowOpen") logs.push("WINDOW-OPEN " + m.params.url);
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; if (r?.exceptionDetails) return { evalError: r.exceptionDetails.exception?.description?.slice(0, 300) }; return r?.result?.value; };
const click = async (x, y) => { for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
const refocus = async () => { try { for (const t of await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) if (t.type === "page" && t.webSocketDebuggerUrl !== wsUrl) await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`); } catch {} await send("Page.bringToFront"); };
const key = async (k, code, kc) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: kc, text: k === " " ? " " : k === "Enter" ? "\r" : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: kc }); };
await send("Page.enable"); await send("Runtime.enable"); await send("Network.setCacheDisabled", { cacheDisabled: true });

const SHOWN = `((s)=>[...document.querySelectorAll(s)].filter(e=>e.getBoundingClientRect().width>0))`;
const inkCx = `(e)=>{const r=document.createRange();r.selectNodeContents(e);const b=r.getBoundingClientRect();return Math.round((b.x+b.width/2)*10)/10}`;
const out = {};
for (const [name, w, h, mobile] of [["desktop", 1440, 1024, false], ["tablet", 1024, 768, false], ["mobile", 390, 844, true]]) {
  const R = (out[name] = {});
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: false });
  logs.length = 0;
  await refocus();
  await send("Page.navigate", { url: `${url}?ia=${name}-${Date.now()}` });
  // --- hero letter reveal + counter, sampled from load ---
  const samples = [];
  for (let t = 0; t < 60; t++) {
    await sleep(150);
    samples.push(await ev(`(()=>{const S=${SHOWN};const n=S('.framer-k4W48')[0];const sp=n?[...n.querySelectorAll('.framer-1lcfsaf h2 span span')]:[];
      const done=sp.filter(s=>+getComputedStyle(s).opacity>0.99&&['none','blur(0px)'].includes(getComputedStyle(s).filter)).length;
      const day=S('[data-framer-name="Date day"] [data-visible]')[0];return {t:Math.round(performance.now()),letters:sp.length,done,text:n?n.querySelector('.framer-1lcfsaf h2').textContent:null,day:day?day.textContent:null}})()`));
  }
  R.heroLetters = { text: samples.at(-1)?.text, letters: samples.at(-1)?.letters, firstDoneAtMs: samples.find((s) => s.letters && s.done === s.letters)?.t ?? null, progression: [...new Set(samples.map((s) => s.done))].join("→") };
  R.counter = { sequence: samples.map((s) => s.day).filter((v, i, a) => v != null && v !== a[i - 1]).join("→") };
  await sleep(1500);
  R.heroCentre = await ev(`(()=>{const S=${SHOWN};const n=S('.framer-k4W48')[0];const h=n.querySelector('.framer-1lcfsaf h2');const b=n.getBoundingClientRect();return {nameInkCx:(${inkCx})(h),blockCx:Math.round((b.x+b.width/2)*10)/10,blockH:Math.round(b.height)}})()`);
  R.date = await ev(`(()=>{const e=${SHOWN}('[data-framer-name="Date and place"]')[0];return e?e.innerText.replace(/\\s+/g,' ').trim():null})()`);
  R.monogram = await ev(`(()=>{const S=${SHOWN};const L=S('.framer-0SFJA')[0];const g=[...L.querySelectorAll('h3,p')].find(e=>e.textContent.trim());const b=L.getBoundingClientRect();return {text:g&&g.textContent,tag:g&&g.tagName,preset:g&&g.dataset.stylesPreset,inkCx:g?(${inkCx})(g):null,viewCx:innerWidth/2,boxH:Math.round(b.height),fontSize:g&&getComputedStyle(g).fontSize}})()`);
  // --- mobile menu ---
  if (mobile) {
    const m = await ev(`(()=>{const e=[...document.querySelectorAll('p,a,div')].filter(x=>x.children.length===0&&/^menu$/i.test(x.textContent.trim())&&x.getBoundingClientRect().width>0)[0];if(!e)return null;const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);
    if (m) {
      await click(m.x, m.y); await sleep(1500);
      R.mobileMenu = await ev(`(()=>{const L=[...document.querySelectorAll('a')].filter(a=>a.getBoundingClientRect().width>0&&/^(our|ceremony|schedule|questions)/i.test(a.textContent.trim()));return {labels:L.map(a=>a.textContent.trim()),hrefs:L.map(a=>a.getAttribute('href'))}})()`);
      const link = await ev(`(()=>{const a=[...document.querySelectorAll('a')].find(a=>a.getBoundingClientRect().width>0&&/^schedule$/i.test(a.textContent.trim()));if(!a)return null;const b=a.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`);
      if (link) {
        const nav0 = navEvents; await click(link.x, link.y); await sleep(2500);
        R.mobileMenu.afterScheduleClick = await ev(`({scrollY:Math.round(scrollY),scheduleTop:Math.round(document.getElementById('schedule').getBoundingClientRect().top)})`);
        R.mobileMenu.reloaded = navEvents > nav0;
      }
    } else R.mobileMenu = "MENU button not found";
  } else {
    R.navLabels = await ev(`${SHOWN}('a').map(a=>a.textContent.trim()).filter(t=>/^(our|ceremony|schedule|questions|rsvp)/i.test(t))`);
  }
  // --- schedule items animate in ---
  await ev(`document.getElementById('schedule').scrollIntoView()`); await sleep(400);
  await ev(`scrollBy(0, innerHeight*0.5)`); await sleep(2500);
  R.schedule = await ev(`(()=>{const c=${SHOWN}('.framer-pjfsbj')[0];return [...c.children].map(x=>({text:x.innerText.replace(/\\s+/g,' ').trim(),opacity:[...x.querySelectorAll('[data-framer-component-type]')].map(t=>(+getComputedStyle(t).opacity).toFixed(2)).join('/')}))})()`);
  // --- FAQ real clicks ---
  await ev(`document.getElementById('faq').scrollIntoView()`); await sleep(2500);
  const F = `${SHOWN}('.framer-135u6u7 [tabindex]')`;
  R.faq = [];
  for (const i of [0, 1]) {
    const p = await ev(`(()=>{const e=${F}[${i}];e.scrollIntoView({block:'center'});return 1})()`); await sleep(700);
    const pos = await ev(`(()=>{const e=${F}[${i}];const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+20,h:Math.round(b.height),q:e.innerText.split('\\n')[0]}})()`);
    await click(pos.x, pos.y); await sleep(1600);
    const open = await ev(`(()=>{const e=${F}[${i}];return {h:Math.round(e.getBoundingClientRect().height),v:e.dataset.framerName}})()`);
    const pos2 = await ev(`(()=>{const e=${F}[${i}];const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+20}})()`);
    await click(pos2.x, pos2.y); await sleep(1600);
    const closed = await ev(`(()=>{const e=${F}[${i}];return {h:Math.round(e.getBoundingClientRect().height),v:e.dataset.framerName}})()`);
    R.faq.push(`${pos.q} | ${pos.h} -> ${open.h} (${open.v}) -> ${closed.h} (${closed.v})`);
  }
  // --- map buttons: a real mouse click must open the Google Maps URL in a new tab and leave this page in place (touch taps: baseline-tools/click-maps.mjs) ---
  await ev(`document.getElementById('ceremony').scrollIntoView()`); await sleep(1500);
  const maps = await ev(`[...document.querySelectorAll('a')].filter(a=>/View on Map/.test(a.textContent)&&a.getBoundingClientRect().width>0).map(a=>{a.scrollIntoView({block:'center'});const b=a.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,href:a.getAttribute('href'),target:a.getAttribute('target'),cursor:getComputedStyle(a).cursor,w:Math.round(b.width),h:Math.round(b.height),color:getComputedStyle(a).color}})`);
  R.maps = [];
  for (const m of maps || []) {
    await ev(`(()=>{const a=[...document.querySelectorAll('a')].filter(a=>/View on Map/.test(a.textContent)&&a.getBoundingClientRect().width>0)[${R.maps.length}];a.scrollIntoView({block:'center'});return 1})()`);
    await sleep(2500); // let the card's scroll-in animation settle before measuring
    const pos = (await ev(`(()=>{const a=[...document.querySelectorAll('a')].filter(a=>/View on Map/.test(a.textContent)&&a.getBoundingClientRect().width>0)[${R.maps.length}];const b=a.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`));
    const href0 = await ev("location.href"); const nav0 = navEvents; const lc = logs.length;
    await click(pos.x, pos.y);
    await sleep(1500);
    const opened = logs.slice(lc).filter((l) => l.startsWith("WINDOW-OPEN")).map((l) => l.slice(12));
    await refocus();
    R.maps.push({ ...m, x: undefined, y: undefined, navigated: navEvents > nav0 || (await ev("location.href")) !== href0, windowOpened: opened.length > 0, openedUrl: opened[0] ?? null });
  }
  // --- flowers: falling + catching by mouse, Enter, Space ---
  await ev("scrollTo(0,0)"); await sleep(1500);
  R.flowers = { fallingAnimations: await ev(`document.getAnimations().filter(a=>/weddingFlower(Fall|Rotate)/.test(a.animationName||'')).length`) };
  const caught = `document.getAnimations().filter(a=>/Caught/i.test(a.animationName||'')).length`;
  const grab = async (how) => {
    // pause falling so the target stays put, as a person aiming at one would see it
    const t = await ev(`(()=>{document.getAnimations().forEach(a=>{if(/weddingFlower(Fall|Rotate)/.test(a.animationName||''))a.pause()});
      const fl=[...document.querySelectorAll('[aria-label^="Catch"]')].map(e=>({e,b:e.getBoundingClientRect()})).filter(o=>{const cx=o.b.x+o.b.width/2,cy=o.b.y+o.b.height/2;return o.b.width>0&&cy>90&&cy<innerHeight-90&&cx>20&&cx<innerWidth-20&&!o.e.dataset.iaUsed});
      if(!fl.length)return null;const o=fl[0];o.e.dataset.iaUsed='1';o.e.dataset.iaTarget='${how}';return {x:o.b.x+o.b.width/2,y:o.b.y+o.b.height/2,label:o.e.getAttribute('aria-label'),tag:o.e.tagName,tabIndex:o.e.tabIndex}})()`);
    if (!t) { await ev(`document.getAnimations().forEach(a=>{if(a.playState==='paused')a.play()})`); return null; }
    const own = `(()=>{const e=document.querySelector('[data-ia-target="${how}"]');return e?e.getAnimations({subtree:true}).filter(a=>/Caught/i.test(a.animationName||'')).length:-1})()`;
    const before = await ev(own);
    if (how === "mouse") await click(t.x, t.y);
    else { await ev(`document.querySelector('[data-ia-target="${how}"]').focus()`); if (how === "Enter") await key("Enter", "Enter", 13); else await key(" ", "Space", 32); }
    await sleep(250);
    const during = await ev(own);
    await ev(`document.getAnimations().forEach(a=>{if(a.playState==='paused')a.play()})`);
    await sleep(400);
    return { how, label: t.label, focusable: t.tabIndex >= 0, caughtAnimsBefore: before, caughtAnimsAfter: during, caught: during > before };
  };
  R.flowers.catches = [];
  for (const how of ["mouse", "Enter", "Space"]) {
    let r = null;
    for (let tries = 0; tries < 12 && !r; tries++) { r = await grab(how); if (!r) await sleep(700); }
    R.flowers.catches.push(r || { how, result: "no flower near the centre of the screen in 12 tries" });
  }
  await sleep(3000);
  R.flowers.after3s = await ev(`JSON.stringify(document.getAnimations().filter(a=>/weddingFlower/.test(a.animationName||'')).map(a=>a.animationName+':'+a.playState).reduce((o,k)=>(o[k]=(o[k]||0)+1,o),{}))`);
  // --- footer ---
  await ev("scrollTo(0,document.documentElement.scrollHeight)"); await sleep(4000);
  R.footer = await ev(`(()=>{const S=${SHOWN};const n=S('.framer-186a01u h2')[0];const a=S('.framer-1ib0qp9')[0],d=S('.framer-wbl8pu')[0];return {name:n&&n.textContent,nameInkCx:n?(${inkCx})(n):null,viewCx:innerWidth/2,address:a&&a.innerText.trim(),date:d&&d.innerText.trim(),visibleAmpersand:S('.framer-jv8uhp h2').map(e=>e.textContent).join(''),visibleName2:S('.framer-ru7es1 h2').map(e=>e.textContent).join('')}})()`);
  R.overflowX = await ev("document.documentElement.scrollWidth-innerWidth");
  R.logs = [...new Set(logs)];
}
console.log(JSON.stringify(out, null, 1));
if (outJson) fs.writeFileSync(outJson, JSON.stringify(out, null, 2));
ws.close(); proc.kill();
