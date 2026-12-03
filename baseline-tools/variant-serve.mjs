// TEST-ONLY server: serves the working copy but applies candidate edits IN MEMORY (never written to disk).
// Usage: node variant-serve.mjs <rootDir> <port> <flags>   flags: comma list of optA,hide
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2]);
const port = Number(process.argv[3] || 4174);
const flags = new Set((process.argv[4] || "").split(",").filter(Boolean));
const DEPS = "/assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/toplevel-deps.BHJFF_M1.mjs";
const PAGE = "/assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/y6ZSYUymxHaXEGQZQAdkJUU8Pwrj7YxmbhgV8rxKmXA.Dh-FeRnD.mjs";
const types = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".mp4": "video/mp4", ".ico": "image/x-icon" };
const log = [];
const must = (cond, msg) => { if (!cond) throw new Error("variant edit failed: " + msg); log.push("ok " + msg); };

// Balanced-call scanner for minified JS: from index of "(" return index after matching ")".
function matchParen(s, i) {
  const stack = []; // "(" "{" "[" or "`" (template) or "${"
  for (; i < s.length; i++) {
    const ch = s[i], top = stack[stack.length - 1];
    if (top === "`") {
      if (ch === "\\") { i++; continue; }
      if (ch === "`") { stack.pop(); continue; }
      if (ch === "$" && s[i + 1] === "{") { stack.push("${"); i++; }
      continue;
    }
    if (ch === "`") { stack.push("`"); continue; }
    if (ch === '"' || ch === "'") { const q = ch; i++; while (s[i] !== q) { if (s[i] === "\\") i++; i++; } continue; }
    if (ch === "(" || ch === "[" || ch === "{") { stack.push(ch); continue; }
    if (ch === ")" || ch === "]" || ch === "}") {
      stack.pop();
      if (stack.length === 0) return i + 1;
    }
  }
  throw new Error("unbalanced");
}
// Balanced <div> scanner for SSR HTML: from index of "<div" return index after its closing </div>.
function matchDiv(h, i) {
  let depth = 0; const re = /<div\b|<\/div>/g; re.lastIndex = i;
  for (let m; (m = re.exec(h));) { depth += m[0] === "</div>" ? -1 : 1; if (depth === 0) return re.lastIndex; }
  throw new Error("unbalanced div");
}
const PURE = "/*#__PURE__*/ ";
function cutJsRange(s, firstAnchor, lastAnchor, callPrefix, label) {
  const a = s.lastIndexOf(PURE + callPrefix, s.indexOf(firstAnchor));
  const bStart = s.lastIndexOf(PURE + callPrefix, s.indexOf(lastAnchor));
  must(a > 0 && bStart >= a && s[a - 1] === ",", label + " js anchors");
  const b = matchParen(s, s.indexOf("(", bStart + PURE.length));
  return s.slice(0, a - 1) + s.slice(b);
}

function editPage(s) {
  if (flags.has("optA")) {
    const inst = "l(Ln,{bbbuTblhc:`Oliver`,cJ84uTV9l:`Charlotte`,";
    must(s.split(inst).length === 2, "hero Names instance");
    s = s.replace(inst, "l(Ln,{bbbuTblhc:``,cJ84uTV9l:`George`,");
    const amp = "children:`&`})}),className:`framer-1l4szhr`";
    must(s.split(amp).length === 2, "Names ampersand literal");
    s = s.replace(amp, "children:``})}),className:`framer-1l4szhr`");
  }
  if (flags.has("hide")) {
    // schedule items 3..7 (contiguous siblings inside Content framer-pjfsbj)
    s = cutJsRange(s, "className:`framer-dppvpa`", "className:`framer-8tnlhl`", "c(`div`", "schedule items 3-7");
    must(!s.includes("`Aperitivo`") && !s.includes("`Farewell`") && s.includes("`Guest Arrival`"), "schedule 3-7 gone, 1-2 kept");
    // FAQ instances 3..10 (contiguous siblings inside Content framer-135u6u7)
    s = cutJsRange(s, "uGe95M7kl:`Are children invited?`", "uGe95M7kl:`Is parking available?`", "l(A,{breakpoint:w", "FAQ 3-10");
    must((s.match(/uGe95M7kl:`/g) || []).length === 2, "2 FAQ instances left");
  }
  if (flags.has("footA")) {
    const a = s.indexOf('"data-framer-name":`Names`,children:[');
    const z = s.indexOf("className:`framer-ru7es1`", a) + 200;
    must(a > 0 && z > a, "footer Names region");
    let seg = s.slice(a, z);
    must(seg.split("children:`Charlotte`").length === 3 && seg.split("children:`Oliver`").length === 3 && seg.split("children:`&`").length === 2, "footer strings x2/x2/x1");
    seg = seg.split("children:`Charlotte`").join("children:`George`").split("children:`Oliver`").join("children:``").replace("children:`&`", "children:``");
    s = s.slice(0, a) + seg + s.slice(z);
  }
  return s;
}



// monogram: mono1 = C->G, & and O empty ; mono2 = C and O empty, & -> G
const monoVals = () => (flags.has("mono2") || flags.has("mono3")) ? ["", "G", ""] : flags.has("mono1") ? ["G", "", ""] : null;
function editDeps(s) {
  const v = monoVals(); if (!v) return s;
  const inst = "QTM4KHL8i:`C`,style:{width:`100%`},width:`100%`,Y2sDvEbzH:`O`";
  must(s.split(inst).length === 2, "Letters instance");
  s = s.replace(inst, `QTM4KHL8i:\`${v[0]}\`,style:{width:\`100%\`},width:\`100%\`,Y2sDvEbzH:\`${v[2]}\``);
  const amp = "children:`&`})}),className:`framer-1lkw8dk`";
  must(s.split(amp).length === 2, "Letters & literal");
  if (flags.has("mono3")) {
    const k = s.indexOf(amp); const pre = "l(g.p,{className:`framer-styles-preset-12rdmci`,\"data-styles-preset\":`SamHtlHSL`";
    const j = s.lastIndexOf(pre, k); must(j > 0 && k - j < 400, "mono3 & preset");
    s = s.slice(0, j) + "l(g.h3,{className:`framer-styles-preset-194cf46`,\"data-styles-preset\":`QkoqPr4eB`" + s.slice(j + pre.length);
  }
  return s.replace(amp, `children:\`${v[1]}\`})}),className:\`framer-1lkw8dk\``);
}
function editHtmlMono(h) {
  const v = monoVals(); if (!v) return h;
  let n = 0;
  h = h.replace(/(<div class="framer-0SFJA [^"]*"[^>]*>)([\s\S]*?)(<\/div><\/div><\/div>)/g, (m, a, body, z) => {
    n++;
    const b2 = body.replace(/(dir="auto"[^>]*>)C(<\/h3>)/, `$1${v[0]}$2`).replace(/<p class="framer-text framer-styles-preset-12rdmci" data-styles-preset="SamHtlHSL"([^>]*)>&amp;<\/p>/, flags.has("mono3") ? `<h3 class="framer-text framer-styles-preset-194cf46" data-styles-preset="QkoqPr4eB"$1>${v[1]}</h3>` : `<p class="framer-text framer-styles-preset-12rdmci" data-styles-preset="SamHtlHSL"$1>${v[1]}</p>`).replace(/(dir="auto"[^>]*>)O(<\/h3>)/, `$1${v[2]}$2`);
    must(b2 !== body, "SSR Letters block " + n);
    return a + b2 + z;
  });
  must(n === 2, "2 SSR Letters blocks");
  return h;
}

function editHtml(h) {
  h = editHtmlMono(h);
  if (flags.has("optA")) {
    const k = h.indexOf('class="framer-k4W48 ');
    must(k > 0 && h.indexOf('class="framer-k4W48 ', k + 1) < 0, "single SSR Names block");
    const end = matchDiv(h, h.lastIndexOf("<div", k));
    let blk = h.slice(k, end);
    const letter = (c) => `<span style="display:inline-block;opacity:0.001;filter:blur(10px);transform:translateX(0px) translateY(10px) scale(1) rotate(0deg) skewX(0deg) skewY(0deg)">${c}</span>`;
    const word = (w) => `<span style="white-space:nowrap">${[...w].map(letter).join("")}</span>`;
    must(blk.includes(word("Charlotte")) && blk.includes(word("Oliver")) && blk.includes(">&amp;</h2>"), "SSR hero names text");
    blk = blk.replace(word("Charlotte"), word("George")).replace(word("Oliver"), `<span style="white-space:nowrap"></span>`).replace(">&amp;</h2>", "></h2>");
    h = h.slice(0, k) + blk + h.slice(end);
  }

  if (flags.has("footA")) {
    const a = h.indexOf('class="framer-186a01u"'); const z = h.indexOf('class="framer-1ib0qp9"', a);
    must(a > 0 && z > a, "SSR footer region");
    let seg = h.slice(a, z); let nC = 0, nO = 0, nA = 0;
    seg = seg.replace(/<span style="white-space:nowrap">((?:<span style="display:inline-block;[^"]*">.<\/span>)+)<\/span>/g, (m, inner) => {
      const word = inner.replace(/<[^>]+>/g, "");
      if (word === "Charlotte") { nC++; const tpl = inner.match(/<span style="display:inline-block;[^"]*">/)[0]; return `<span style="white-space:nowrap">${[..."George"].map(c => tpl + c + "</span>").join("")}</span>`; }
      if (word === "Oliver") { nO++; return '<span style="white-space:nowrap"></span>'; }
      return m;
    });
    seg = seg.replace(/(class="framer-jv8uhp"[^>]*><h2[^>]*>)&amp;(<\/h2>)/g, (m, x, y) => { nA++; return x + y; });
    log.push(`footer SSR: Charlotte ${nC}, Oliver ${nO}, & ${nA}`);
    must(nC >= 1 && nO >= 1 && nA >= 1, "SSR footer names replaced");
    h = h.slice(0, a) + seg + h.slice(z);
  }
  if (flags.has("hide")) {
    const a = h.indexOf('<div class="framer-dppvpa"'), b0 = h.indexOf('<div class="framer-8tnlhl"');
    must(a > 0 && b0 > a && h.slice(a - 6, a) === "</div>", "SSR schedule 3-7 anchors");
    h = h.slice(0, a) + h.slice(matchDiv(h, b0));
    const q3 = h.lastIndexOf('<div class="ssr-variant">', h.indexOf(">Are children invited?<"));
    const q10 = h.lastIndexOf('<div class="ssr-variant">', h.indexOf(">Is parking available?<"));
    must(q3 > 0 && q10 > q3, "SSR FAQ 3-10 anchors");
    h = h.slice(0, q3) + h.slice(matchDiv(h, q10));
    must(!h.includes("Is parking available?") && h.includes("Can I bring a plus one?") && !h.includes(">Aperitivo<"), "SSR removals");
  }
  return h;
}

http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (rel.endsWith("/")) rel += "index.html";
  const file = path.join(root, rel);
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  if (rel === "/index.html" || rel === PAGE || rel === DEPS) {
    try {
      let t = fs.readFileSync(file, "utf8");
      t = rel === PAGE ? editPage(t) : rel === DEPS ? editDeps(t) : editHtml(t);
      res.writeHead(200, { "content-type": types[path.extname(file)], "cache-control": "no-store" }).end(t);
    } catch (e) { console.log("EDIT ERROR", e.message); res.writeHead(500).end(e.message); }
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { console.log(`404 ${req.url}`); res.writeHead(404).end("Not found"); return; }
    res.writeHead(200, { "content-type": types[path.extname(file).toLowerCase()] || "application/octet-stream", "content-length": st.size, "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, "127.0.0.1", () => {
  // dry-run the edits once at startup so failures show immediately
  try { editHtml(fs.readFileSync(path.join(root, "index.html"), "utf8")); editPage(fs.readFileSync(path.join(root, PAGE), "utf8")); editDeps(fs.readFileSync(path.join(root, DEPS), "utf8")); console.log(log.join("\n")); }
  catch (e) { console.log("DRY-RUN ERROR", e.message); }
  console.log(`variant [${[...flags]}] serving ${root} at http://localhost:${port}/`);
});
