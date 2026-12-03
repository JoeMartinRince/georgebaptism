// Minimal static server for the Amorette export. Usage: node serve.mjs <rootDir> [port]
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] || ".");
const port = Number(process.argv[3] || 4173);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".mp4": "video/mp4",
  ".map": "application/json", ".txt": "text/plain; charset=utf-8",
};

http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const file = path.join(root, rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  // Test-only injection (never written to disk): ?rm=1 fakes prefers-reduced-motion, ?probe=1 records appear timeline.
  const q = new URL(req.url, "http://x").searchParams;
  if (rel === "/index.html" && (q.has("rm") || q.has("probe") || q.has("nointercept"))) {
    let html = fs.readFileSync(file, "utf8");
    if (q.has("nointercept")) html = html.replace(/<script>\(function\(\)\{document\.addEventListener\("click".*?<\/script>/s, "<!-- diag: copier click interceptor removed in memory -->");
    let inj = "";
    if (q.has("rm")) inj += `<script>(()=>{const o=window.matchMedia.bind(window);window.matchMedia=function(m){if(/prefers-reduced-motion/.test(m)){const r=!/no-preference/.test(m);return{matches:r,media:m,onchange:null,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){},dispatchEvent(){return false}}}return o(m)};window.__rm=true})()</script>`;
    if (q.has("probe")) inj += `<script>(()=>{const t0=performance.now(),out=[];window.__probe=out;function s(){const els=[...document.querySelectorAll('[data-framer-appear-id]')];out.push({t:Math.round(performance.now()-t0),n:els.length,vis:els.filter(e=>+getComputedStyle(e).opacity>0.95).length,mid:els.filter(e=>{const o=+getComputedStyle(e).opacity;return o>0.05&&o<=0.95}).length,anims:document.getAnimations().length,letters:(()=>{const h=[...document.querySelectorAll('h1,h2,h3')].filter(x=>/^(Charlotte|Oliver)$/.test(x.textContent.trim())&&x.getBoundingClientRect().width>0);const sp=h.flatMap(x=>[...x.querySelectorAll('span')]).filter(s=>s.textContent.trim().length===1);return sp.length+':'+sp.filter(s=>+getComputedStyle(s).opacity>0.95).length+':'+sp.filter(s=>{const f=getComputedStyle(s).filter;return f&&f!=='none'&&f!=='blur(0px)'}).length})(),day:((document.querySelector('[data-framer-name="Date day"]')||{}).textContent||'').trim()});if(performance.now()-t0<6000)setTimeout(s,100)}document.addEventListener('DOMContentLoaded',s)})()</script>`;
    html = html.replace("<head>", "<head>" + inj);
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }).end(html);
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      console.log(`404 ${req.method} ${req.url}`);
      res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
      return;
    }
    res.writeHead(200, {
      "content-type": types[path.extname(file).toLowerCase()] || "application/octet-stream",
      "content-length": st.size,
      "cache-control": "no-store",
      "service-worker-allowed": "/",
    });
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, "127.0.0.1", () => console.log(`Serving ${root} at http://localhost:${port}/`));
