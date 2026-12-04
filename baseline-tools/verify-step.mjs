// Per-step verification at 1440x1024, 1024x768, 390x844 (headless Edge via the DevTools protocol).
// Loads the page, scrolls through it to trigger every in-view effect, and reports:
//  - console errors/warnings, exceptions, React hydration errors (#418/#422/#425), HTTP errors
//  - horizontal overflow
//  - a snapshot of the rendered content (hero, monogram, nav, section headings, cards, schedule, FAQ, footer, map links)
// Usage: node baseline-tools/verify-step.mjs <edgePath> <url> [outJson]
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const [edge, url, outJson] = process.argv.slice(2);
const port = 9340 + Math.floor(Math.random() * 50);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "vs-"));
const proc = spawn(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 150 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page")?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(200); }
const ws = new WebSocket(wsUrl); await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pend = new Map(); const logs = []; let icons = [];
// Baseline editor-bar 404. (favicon.ico used to 404 in the template export; it now exists, so its 404 is no longer ignored.)
const KNOWN = [/framer\.com\/edit\?framerSiteId/];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") logs.push("EXCEPTION " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0]);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning", "assert"].includes(m.params.type)) logs.push(m.params.type.toUpperCase() + " " + m.params.args.map((a) => a.value ?? a.description).join(" ").replace(/\s+/g, " ").slice(0, 400));
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400 && !KNOWN.some((k) => k.test(m.params.response.url))) logs.push(`HTTP${m.params.response.status} ${m.params.response.url}`);
  if (m.method === "Network.loadingFailed" && !/ERR_ABORTED/.test(m.params.errorText)) logs.push("NETFAIL " + m.params.errorText);
  if (m.method === "Network.responseReceived" && /favicon|apple-touch-icon|og-george/.test(m.params.response.url)) icons.push(m.params.response.status + " " + m.params.response.url.split("/").pop());
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => { const r = (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result; if (r?.exceptionDetails) return "EVAL-ERROR " + r.exceptionDetails.exception?.description; return r?.result?.value; };
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await send("Network.setCacheDisabled", { cacheDisabled: true });

const SNAP = `(()=>{
  const vis=e=>{if(!e)return false;const b=e.getBoundingClientRect();return b.width>0&&b.height>=0&&getComputedStyle(e).display!=='none'&&!e.closest('[class*="hidden-"]')?.matches?.('x')};
  const txt=e=>e?e.textContent.replace(/\\s+/g,' ').trim():null;
  const shown=sel=>[...document.querySelectorAll(sel)].filter(e=>e.getBoundingClientRect().width>0);
  const one=sel=>shown(sel)[0];
  const names=one('.framer-k4W48');
  const mono=one('.framer-0SFJA');
  const navLinks=shown('nav a, [data-framer-name] a').map(a=>txt(a)).filter(t=>/^(our|ceremony|schedule|questions|rsvp)/i.test(t||''));
  const h2=shown('h2').map(txt).filter(Boolean);
  const sched=one('.framer-pjfsbj'); const faq=one('.framer-135u6u7');
  const maps=[...document.querySelectorAll('a')].filter(a=>/View on Map/.test(a.textContent)).map(a=>({href:a.getAttribute('href'),target:a.getAttribute('target'),rel:a.getAttribute('rel'),reactHref:(()=>{const k=Object.keys(a).find(k=>k.startsWith('__reactProps'));return k?String(a[k].href):'no-react-props'})(),w:Math.round(a.getBoundingClientRect().width),h:Math.round(a.getBoundingClientRect().height)}));
  const card=sel=>{const e=one(sel);return e?[...e.querySelectorAll('[data-framer-component-type="RichTextContainer"]')].map(txt).filter(Boolean):null};
  return {
    title:document.title, description:document.querySelector('meta[name=description]')?.content,
    hero:{eyebrow:txt([...document.querySelectorAll('p')].find(p=>/ceremony of|baptism of/i.test(p.textContent)&&p.getBoundingClientRect().width>0)),
      names:names?[...names.querySelectorAll('h2')].map(txt):null,
      date:txt(one('[data-framer-name="Date and place"]'))},
    monogram:mono?[...mono.querySelectorAll('h3,p')].map(e=>e.tagName+':'+e.className.split(' ').pop()+':'+txt(e)):null,
    nav:navLinks,
    h2,
    ceremonyCard:card('.framer-1jnfyvl'), receptionCard:card('.framer-qfn5xo'),
    schedule:sched?[...sched.children].map(c=>txt(c)):null,
    faq:faq?[...faq.querySelectorAll('[tabindex]')].map(e=>txt(e)):null,
    footer:{names:shown('.framer-186a01u h2,.framer-jv8uhp h2,.framer-ru7es1 h2').map(txt),address:txt(one('.framer-1ib0qp9')),date:txt(one('.framer-wbl8pu'))},
    maps,
    flowerLabels:[...new Set([...document.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')).filter(l=>/catch/i.test(l)))],
    splitHeadings:shown('h2').filter(h=>h.querySelector('span[style*="white-space"]')||h.querySelector('span span')).map(h=>{const sp=[...h.querySelectorAll('span span')].filter(x=>x.textContent.length===1);const left=sp.filter(x=>+getComputedStyle(x).opacity<0.99||!['none','blur(0px)'].includes(getComputedStyle(x).filter)).length;return txt(h).slice(0,40)+' letters='+sp.length+' unrevealed='+left}),
    overflowX:document.documentElement.scrollWidth-innerWidth,
    docH:document.documentElement.scrollHeight
  }})()`;

const out = {};
for (const [name, w, h, mobile] of [["desktop", 1440, 1024, false], ["tablet", 1024, 768, false], ["mobile", 390, 844, true]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 0 });
  logs.length = 0; icons = [];
  await send("Page.navigate", { url: `${url}?vs=${name}-${Date.now()}` });
  await sleep(4500);
  const H = await ev("document.documentElement.scrollHeight");
  for (let y = 0; y <= H; y += Math.round(h * 0.6)) { await ev(`scrollTo(0,${y})`); await sleep(350); }
  await sleep(1500);
  out[name] = { logs: [...new Set(logs)], icons: [...new Set(icons)], snapshot: await ev(SNAP) };
}
const hyd = Object.values(out).flatMap((v) => v.logs).filter((l) => /#41[58]|#42[25]|recoverable error|hydrat/i.test(l));
const bad = Object.values(out).flatMap((v) => v.logs);
console.log(JSON.stringify(out, null, 1));
console.log(`\nSUMMARY: hydration issues=${hyd.length}, other console/network issues=${bad.length - hyd.length}, overflowX=${Object.values(out).map((v) => v.snapshot?.overflowX).join("/")}`);
if (outJson) fs.writeFileSync(outJson, JSON.stringify(out, null, 2));
ws.close(); proc.kill();
process.exit(bad.length ? 1 : 0);
