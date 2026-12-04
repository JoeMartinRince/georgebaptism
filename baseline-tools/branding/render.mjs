// Renders compose.html in headless Edge and saves exact-size PNG captures.
// Usage: node baseline-tools/branding/render.mjs <edgePath> <baseUrl e.g. http://localhost:4173> <outDir>
//   writes <outDir>/og-raw.png (1200x630) and <outDir>/glyph-raw.png (1024x1024)
import { spawn } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const [edge, base, outDir] = process.argv.slice(2); fs.mkdirSync(outDir, { recursive: true });
const port = 9640 + Math.floor(Math.random() * 30);
const proc = spawn(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-color-profile=srgb", `--remote-debugging-port=${port}`, `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "br-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let wsUrl;
for (let i = 0; i < 150 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((x) => x.type === "page")?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(200); }
const ws = new WebSocket(wsUrl); await new Promise((r) => ws.addEventListener("open", r)); let id = 0; const pend = new Map(); const errs = [];
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400) errs.push(m.params.response.status + " " + m.params.response.url); });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Page.enable"); await send("Network.enable"); await send("Runtime.enable");
for (const [mode, w, h] of [["og", 1200, 630], ["glyph", 1024, 1024]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `${base}/baseline-tools/branding/compose.html?mode=${mode}` }); await sleep(1500);
  const ok = (await send("Runtime.evaluate", { expression: "window.__ready", awaitPromise: true, returnByValue: true })).result?.result?.value;
  const fontOk = (await send("Runtime.evaluate", { expression: "document.fonts.check('400 40px CI')", returnByValue: true })).result?.result?.value;
  await sleep(500);
  const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  fs.writeFileSync(path.join(outDir, `${mode}-raw.png`), Buffer.from(r.result.data, "base64"));
  console.log(mode, "ready", ok, "font loaded", fontOk);
}
console.log("http errors:", errs); ws.close(); proc.kill();
