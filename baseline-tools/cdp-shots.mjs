// Real-time screenshots + reduced-motion check via Chrome DevTools Protocol (Edge headless).
// Usage: node cdp-shots.mjs <edgePath> <outDir> <url>
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const [edge, outDir, url] = process.argv.slice(2);
const port = 9333;
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "cdpprof-"));
const proc = spawn(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let wsUrl;
for (let i = 0; i < 50 && !wsUrl; i++) {
  try { const t = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); wsUrl = t.find((x) => x.type === "page")?.webSocketDebuggerUrl; } catch {}
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const logs = [];
ws.addEventListener("message", (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  if (m.method === "Runtime.exceptionThrown") logs.push("EXCEPTION " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split("\n")[0]);
  if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) logs.push(m.params.type.toUpperCase() + " " + m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
  if (m.method === "Network.loadingFailed") logs.push("NETFAIL " + m.params.errorText + " " + (m.params.requestId));
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400) logs.push(`HTTP${m.params.response.status} ${m.params.response.url.slice(0, 160)}`);
});
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });

async function shot(file) {
  const r = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(outDir, file), Buffer.from(r.result.data, "base64"));
}

const views = [["desktop", 1440, 1024, false], ["tablet", 1024, 768, false], ["mobile", 390, 844, true]];
const report = {};
for (const [name, w, h, mobile] of views) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 0 });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  logs.length = 0;
  await evalJs("try{sessionStorage.clear()}catch(e){};scrollTo(0,0)");
  await send("Page.navigate", { url: url + "?v=" + name });
  await sleep(300); await evalJs("scrollTo(0,0)");
  await sleep(6700);
  report[name] = { heroScrollY: await evalJs("scrollY") };
  await shot(`${name}-${w}x${h}-1-hero.png`);
  const sections = ["message", "story", "ceremony", "schedule", "faq", "rsvp"];
  let n = 2;
  for (const s of sections) {
    await evalJs(`document.getElementById(${JSON.stringify(s)})?.scrollIntoView({block:"start"})`);
    await sleep(3200);
    await shot(`${name}-${w}x${h}-${n++}-${s}.png`);
  }
  Object.assign(report[name], { logs: [...new Set(logs)], bp: await evalJs(`JSON.parse(__framer__breakpoints.text).filter(b=>matchMedia(b.mediaQuery).matches).map(b=>b.hash).join(",")`) });

  // True reduced-motion (media emulation) check at this viewport
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await evalJs("try{sessionStorage.clear()}catch(e){};scrollTo(0,0)");
  await send("Page.navigate", { url: url + "?rm-" + name });
  await sleep(400);
  const early = await evalJs(`(()=>{const e=[...document.querySelectorAll('[data-framer-appear-id]')];return {n:e.length,visible:e.filter(x=>+getComputedStyle(x).opacity>0.95).length,mm:matchMedia('(prefers-reduced-motion: reduce)').matches}})()`);
  await sleep(6000);
  const late = await evalJs(`({flowerAnims:document.getAnimations().filter(a=>/weddingFlower/.test(a.animationName||'')).length})`);
  report[name].reducedMotion = { at400ms: early, after6s: late };
}
fs.writeFileSync(path.join(outDir, "cdp-run.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); proc.kill();
