// Clicks both View on Map buttons (mouse on desktop, touch taps on mobile) and records the new-tab URL, plus screenshots.
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
// Usage: node baseline-tools/click-maps.mjs <edgePath> <url> <outDir>
const [edge, url, outDir] = process.argv.slice(2);
const port = 9500 + Math.floor(Math.random() * 50);
const proc = spawn(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "mp-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl; for (let i = 0; i < 150 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page")?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(200); }
const ws = new WebSocket(wsUrl); await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pend = new Map(); const opened = []; const logs = [];
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === "Page.windowOpen") opened.push(m.params.url);
  if (m.method === "Runtime.exceptionThrown") logs.push("EXC " + m.params.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) logs.push(m.params.type + " " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200)); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true })).result?.result?.value;
const closeOthers = async () => { for (const t of await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) if (t.type === "page" && t.webSocketDebuggerUrl !== wsUrl) await fetch(`http://127.0.0.1:${port}/json/close/${t.id}`); await send("Page.bringToFront"); };
await send("Page.enable"); await send("Runtime.enable");
const out = {};
for (const [name, w, h, mobile] of [["desktop", 1440, 1024, false], ["mobile", 390, 844, true]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 0 });
  if (mobile) await send("Emulation.setEmitTouchEventsForMouse", { enabled: false });
  await send("Page.navigate", { url: `${url}?mp=${name}-${Date.now()}` }); await sleep(4000);
  const H = await ev("document.documentElement.scrollHeight"); for (let y = 0; y <= H; y += 500) { await ev(`scrollTo(0,${y})`); await sleep(150); }
  out[name] = [];
  for (let i = 0; i < 2; i++) {
    await ev(`[...document.querySelectorAll('a')].filter(a=>/View on Map/.test(a.textContent)&&a.getBoundingClientRect().width>0)[${i}].closest('[data-framer-name]').scrollIntoView({block:'center'})`);
    await sleep(2500);
    const p = await ev(`(()=>{const a=[...document.querySelectorAll('a')].filter(a=>/View on Map/.test(a.textContent)&&a.getBoundingClientRect().width>0)[${i}];const b=a.getBoundingClientRect();const x=b.x+b.width/2,y=b.y+b.height/2;const e=document.elementFromPoint(x,y);return {x,y,sy:scrollY,hit:a===e||a.contains(e),card:a.closest('[data-framer-name]').getAttribute('data-framer-name')}})()`);
    if (name === "desktop" || i === 0) { const s = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: Math.max(0, p.sy + p.y - (mobile ? 560 : 520)), width: w, height: mobile ? 640 : 600, scale: 1 } }); fs.writeFileSync(path.join(outDir, `${name}-card${i + 1}.png`), Buffer.from(s.result.data, "base64")); }
    const href0 = await ev("location.href"); opened.length = 0;
    if (mobile) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await sleep(60); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    else for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: 1 });
    await sleep(2000);
    out[name].push({ card: p.card, input: mobile ? "touch tap" : "mouse click", hitTest: p.hit, openedNewTab: opened[0] ?? null, pageStayed: (await ev("location.href")) === href0 });
    await closeOthers();
  }
}
out.consoleLogs = logs;
console.log(JSON.stringify(out, null, 1)); fs.writeFileSync(path.join(outDir, "click-maps.json"), JSON.stringify(out, null, 2));
ws.close(); proc.kill(); process.exit(0);
