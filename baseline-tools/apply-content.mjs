// Applies the approved George-baptism text changes, one checklist step at a time.
// Usage (from the project root):
//   node baseline-tools/apply-content.mjs <step 1-10> --dry-run   # report counts, write nothing
//   node baseline-tools/apply-content.mjs <step 1-10>             # apply (only if every count matches)
// Every edit is anchored and has an expected match count. If any count differs, the step aborts and
// NO file is written. Edits are applied to in-memory copies; files are written only after all edits
// and post-checks (JSON parse, node --check, <div> balance) pass.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/";
const FILES = {
  page: SITE + "y6ZSYUymxHaXEGQZQAdkJUU8Pwrj7YxmbhgV8rxKmXA.Dh-FeRnD.mjs",
  nav: SITE + "toplevel-deps.BHJFF_M1.mjs",
  shared: SITE + "shared-lib.I8Ksv-Dq.mjs",
  html: "index.html",
  search: SITE + "searchIndex-q02POgHq65cG.json",
};

// ---------- text helpers ----------
const escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const LETTER = '<span style="display:inline-block;opacity:0.001;filter:blur(10px);transform:translateX(0px) translateY(10px) scale(1) rotate(0deg) skewX(0deg) skewY(0deg)">';
const EMPTY_WORD = '<span style="white-space:nowrap"></span>'; // required for React hydration of empty text
// Letter-split snapshot form used by Framer text effects (one nowrap span per word, one span per character).
const split = (text) => text === "" ? EMPTY_WORD
  : text.split(" ").map((w) => `<span style="white-space:nowrap">${[...w].map((c) => LETTER + escHtml(c) + "</span>").join("")}</span>`).join(" ");
const flatten = (h) => h.replace(/<span style="display:inline-block;[^"]*">([^<]*)<\/span>/g, "$1").replace(/<span style="white-space:nowrap">([^<]*)<\/span>/g, "$1");
const J = (s) => JSON.stringify(s); // JSON string literal (keeps UTF-8 characters literal)

// ---------- edit primitives ----------
// rep: exact replacement of every occurrence, inside an optional [startAnchor, endAnchor) region.
const rep = (f, old, neu, n, region) => ({ kind: "rep", f, old, neu, n, region });
// rx: regex replacement with expected count.
const rx = (f, re, neu, n, region, label) => ({ kind: "rx", f, re, neu, n, region, label });
// heading: letter-split heading in the html snapshot.
const heading = (old, neu, n = 1, region) => ({ ...rep("html", split(old), split(neu), n, region), label: `split "${old}" -> "${neu}"` });
// jdel: delete a string entry from a JSON array in the search index (all occurrences inside region, expected n).
const jdel = (str, n = 1, region) => ({ kind: "jdel", f: "search", str, n, region });
const cutJs = (firstAnchor, lastAnchor, callPrefix, label) => ({ kind: "cutJs", f: "page", firstAnchor, lastAnchor, callPrefix, label });
const cutHtml = (startFn, endFn, label) => ({ kind: "cutHtml", f: "html", startFn, endFn, label });
const custom = (label, fn) => ({ kind: "custom", label, fn });
// cutExpr: remove `startStr` + the rest of the call it opens (bracket-matched), located as the last
// occurrence of startStr before a unique anchor. Used for conditional/child expressions in the nav module.
const cutExpr = (f, startStr, anchor, label) => custom(label, (T, log) => {
  const t = T[f];
  if (countOf(t, anchor) !== 1) throw new Error(`cutExpr anchor must be unique: ${label}`);
  const s = t.lastIndexOf(startStr, t.indexOf(anchor));
  if (s < 0 || countOf(t, startStr) !== 1) throw new Error(`cutExpr start must occur exactly once: ${label}`);
  const e = matchParen(t, t.lastIndexOf("(", s + startStr.length));
  const ai = t.indexOf(anchor); // the cut must contain the anchor, or end immediately before it (same parent call)
  if (!(e > ai || (ai - e >= 0 && ai - e <= 20))) throw new Error(`cutExpr range is not next to the anchor: ${label}`);
  T[f] = t.slice(0, s) + t.slice(e);
  log.push(`ok   ${f.padEnd(6)} cut ${e - s} chars  ${label}`);
});
// cutTag: remove one whole html element (any tag) that starts with a unique opening string.
const cutTag = (tag, open, label) => custom(label, (T, log) => {
  const h = T.html;
  if (countOf(h, open) !== 1) throw new Error(`cutTag opening must be unique: ${label}`);
  const a = h.indexOf(open); let d = 0; const re = new RegExp("<" + tag + "(?=[ >])|</" + tag + ">", "g"); re.lastIndex = a; let b = -1;
  for (let m; (m = re.exec(h));) { d += m[0].startsWith("</") ? -1 : 1; if (d === 0) { b = re.lastIndex; break; } }
  if (b < 0) throw new Error(`cutTag unbalanced: ${label}`);
  T.html = h.slice(0, a) + h.slice(b);
  log.push(`ok   html   cut ${b - a} chars  ${label}`);
});

function regionOf(text, region) {
  if (!region) return [0, text.length];
  const [a, b] = region;
  const s = text.indexOf(a);
  if (s < 0 || text.indexOf(a, s + 1) >= 0) throw new Error(`region start anchor must occur exactly once: ${a}`);
  const e = text.indexOf(b, s + a.length);
  if (e < 0) throw new Error(`region end anchor not found: ${b}`);
  return [s, e];
}
const countOf = (hay, needle) => needle === "" ? 0 : hay.split(needle).length - 1;

// Bracket matcher for minified JS (handles template literals with ${...}, quotes).
function matchParen(s, i) {
  const st = [];
  for (; i < s.length; i++) {
    const ch = s[i], top = st[st.length - 1];
    if (top === "`") {
      if (ch === "\\") { i++; continue; }
      if (ch === "`") { st.pop(); continue; }
      if (ch === "$" && s[i + 1] === "{") { st.push("${"); i++; }
      continue;
    }
    if (ch === "`") { st.push("`"); continue; }
    if (ch === '"' || ch === "'") { const q = ch; i++; while (s[i] !== q) { if (s[i] === "\\") i++; i++; } continue; }
    if (ch === "(" || ch === "[" || ch === "{") { st.push(ch); continue; }
    if (ch === ")" || ch === "]" || ch === "}") { st.pop(); if (st.length === 0) return i + 1; }
  }
  throw new Error("unbalanced brackets");
}
function matchDiv(h, i) {
  let d = 0; const re = /<div\b|<\/div>/g; re.lastIndex = i;
  for (let m; (m = re.exec(h));) { d += m[0] === "</div>" ? -1 : 1; if (d === 0) return re.lastIndex; }
  throw new Error("unbalanced div");
}
const PURE = "/*#__PURE__*/ ";

function applyOp(T, op, log) {
  if (op.kind === "custom") { op.fn(T, log); return; }
  const t = T[op.f];
  if (op.kind === "rep" || op.kind === "rx") {
    const [s, e] = regionOf(t, op.region);
    const seg = t.slice(s, e);
    let found, out;
    if (op.kind === "rep") { found = countOf(seg, op.old); out = seg.split(op.old).join(op.neu); }
    else { const re = new RegExp(op.re.source, op.re.flags.includes("g") ? op.re.flags : op.re.flags + "g"); found = (seg.match(re) || []).length; out = seg.replace(re, op.neu); }
    const label = op.label || (op.kind === "rep" ? `"${op.old.slice(0, 70)}" -> "${op.neu.slice(0, 50)}"` : op.re.source.slice(0, 70));
    log.push(`${found === op.n ? "ok  " : "FAIL"} ${op.f.padEnd(6)} x${found}/${op.n}  ${label}${op.region ? "  [region]" : ""}`);
    if (found !== op.n) throw new Error(`count mismatch in ${op.f}: expected ${op.n}, found ${found} for ${label}`);
    T[op.f] = t.slice(0, s) + out + t.slice(e);
    return;
  }
  if (op.kind === "jdel") {
    const [s, e] = regionOf(t, op.region);
    let seg = t.slice(s, e); const lit = J(op.str); let found = 0;
    for (let k; (k = seg.indexOf(lit)) >= 0;) {
      const before = seg[k - 1], after = seg[k + lit.length] ?? (op.region && op.region[1] === "]" ? "]" : undefined); // region ends at the array's "]"
      if (!((before === "[" || before === ",") && (after === "," || after === "]"))) throw new Error(`jdel: ${lit} is not a whole array entry`);
      if (after === ",") seg = seg.slice(0, k) + seg.slice(k + lit.length + 1);
      else if (before === ",") seg = seg.slice(0, k - 1) + seg.slice(k + lit.length);
      else seg = seg.slice(0, k) + seg.slice(k + lit.length);
      found++;
    }
    log.push(`${found === op.n ? "ok  " : "FAIL"} search x${found}/${op.n}  delete ${lit.slice(0, 70)}`);
    if (found !== op.n) throw new Error(`jdel count mismatch for ${lit}`);
    T[op.f] = t.slice(0, s) + seg + t.slice(e);
    return;
  }
  if (op.kind === "cutJs") {
    const a = t.lastIndexOf(PURE + op.callPrefix, t.indexOf(op.firstAnchor));
    const bStart = t.lastIndexOf(PURE + op.callPrefix, t.indexOf(op.lastAnchor));
    if (countOf(t, op.firstAnchor) !== 1 || countOf(t, op.lastAnchor) !== 1) throw new Error(`cutJs anchors must be unique: ${op.label}`);
    if (!(a > 0 && bStart >= a && t[a - 1] === ",")) throw new Error(`cutJs anchors invalid: ${op.label}`);
    const b = matchParen(t, t.indexOf("(", bStart + PURE.length));
    const removed = t.slice(a - 1, b);
    T.__removedJs = (T.__removedJs || "") + removed;
    T[op.f] = t.slice(0, a - 1) + t.slice(b);
    log.push(`ok   page   cut ${removed.length} chars  ${op.label}`);
    return;
  }
  if (op.kind === "cutHtml") {
    const a = op.startFn(t), bStart = op.endFn(t);
    if (!(a > 0 && bStart >= a)) throw new Error(`cutHtml anchors invalid: ${op.label}`);
    const b = matchDiv(t, bStart);
    T[op.f] = t.slice(0, a) + t.slice(b);
    log.push(`ok   html   cut ${b - a} chars  ${op.label}`);
    return;
  }
  throw new Error("unknown op " + op.kind);
}

// ---------- approved content ----------
const FAQ_REGION = ["className:`framer-135u6u7`", "className:`framer-1rywi6a`,\"data-framer-name\":`RSVP`"]; // FAQ list -> start of the RSVP section
const MSG_OLD = "It would mean so much to have you beside us as we begin this new chapter together. Join us in Rome for a day filled with love, laughter, beautiful moments, and the people who have shaped our story.";
const MSG_NEW = "Dr. Maria & Matts joyfully invite you to share in the Holy Baptism of their beloved George on Sunday, 3 January 2027 at St. Thomas Church, Arunapuram, Pala. Please join the family for lunch afterwards at Elite Hall, Sunstar Convention Centre, Arunapuram, Pala.";
const STORY_OLD = "Some stories begin with a grand gesture. Ours began with an ordinary conversation that neither of us wanted to end.";
const FAMILY_NEW = "George is the beloved son of Dr. Maria & Matts, and the cherished grandson of Mrs. Elizabeth Jojo & Col. Jojo Mathews and Late Mrs. Mini Varghese & Dr. P. D. Varghese.";
const C1_OLD = "Join us as we exchange our vows surrounded by timeless architecture, peaceful gardens, and the warm Roman sun.";
const C1_NEW = "Join us as George receives the Sacrament of Holy Baptism, welcomed into the family of faith.";
const C2_OLD = "Following the ceremony, we invite you to enjoy dinner, music, heartfelt toasts, and an evening of celebration beneath the lights.";
const C2_NEW = "Following the baptism, please join us for lunch as we celebrate this blessed day together.";
const S1_OLD = "Arrive, enjoy a welcome drink, and take your seat before the ceremony begins.";
const S1_NEW = "The Sacrament of Holy Baptism at St. Thomas Church, Arunapuram, Pala.";
const S2_OLD = "Join us as we exchange our vows and begin our next chapter together.";
const S2_NEW = "Lunch with family and friends at Elite Hall, Sunstar Convention Centre, Arunapuram, Pala.";
const Q1_OLD = "When should I RSVP?", Q1_NEW = "What time does the baptism begin?";
const A1_OLD = "Please confirm your attendance by 15 June 2027. If we have not received your response by this date, we may be unable to reserve your place.";
const A1_NEW = "The Holy Baptism begins at 11:30 AM at St. Thomas Church, Arunapuram, Pala.";
const Q2_OLD = "Can I bring a plus one?", Q2_NEW = "Where is the reception?";
const A2_OLD = "Your invitation will indicate whether a plus one has been reserved for you. Please include their name when completing the RSVP form.";
const A2_NEW = "The Reception & Lunch begins at 12:45 PM at Elite Hall, Sunstar Convention Centre, Arunapuram, Pala.";
const DESC_OLD = "An elegant wedding website with engraved illustrations, subtle animations, ceremony details, schedule, FAQ, and a customizable RSVP form.";
const DESC_NEW = "Dr. Maria & Matts invite you to the Holy Baptism of George on Sunday, 3 January 2027 at St. Thomas Church, Arunapuram, Pala.";
const TITLE_NEW = "The Holy Baptism of George";
const H4 = ['"h4":[', "]"], H2 = ['"h2":[', "]"], H5 = ['"h5":[', "]"], P = ['"p":[', "]"];
const tick = (s) => "`" + s + "`";
// Placeholder site URL (RFC 2606 reserved TLD, never a real site) until the production domain is known.
const SITE_URL = "https://george-baptism.invalid/";
const MSG_FINAL = MSG_NEW.replace("Dr. Maria & Matts", "Maria & Matts");
const DESC_FINAL = DESC_NEW.replace("Dr. Maria & Matts", "Maria & Matts");
const FAMILY_FINAL = "George is the beloved son of Maria & Matts, and the cherished grandson of Mrs. Elizabeth Jojo & Col. Jojo Mathews, Koipuram and Late Mrs. Mini Varghese & Dr. P. D. Varghese, Pananchikkal.";
const CREDIT = "Best Complements from Joseph Koipuram";
const INVITE_OLD = "With grateful hearts, we invite you to celebrate the Holy Baptism of George";
const INVITE_NEW = "With grateful hearts, we invite you to celebrate the Holy Mass and Baptism of George.";
const PROD_URL ="https://georgebaptism.vercel.app/";
const MAP_CHURCH = "https://www.google.com/maps/search/?api=1&query=St.+Thomas+Syro-Malabar+Church+Arunapuram+Pala+Kerala";
const MAP_RECEPTION = "https://www.google.com/maps/search/?api=1&query=Sunstar+Convention+Centre+Pala+Arunapuram+Kerala";
const OG_ALT ="The Holy Baptism of George, Sunday, 3 January 2027, St. Thomas Church, Arunapuram, Pala";

const STEPS = {
  1: { title: "Remove schedule items 3-7 and FAQ items 3-10", ops: [
    cutJs("className:`framer-dppvpa`", "className:`framer-8tnlhl`", "c(`div`", "schedule items 3-7 (page)"),
    cutJs("uGe95M7kl:`Are children invited?`", "uGe95M7kl:`Is parking available?`", "l(A,{breakpoint:w", "FAQ instances 3-10 (page)"),
    custom("page keeps exactly 2 schedule items and 2 FAQ instances", (T, log) => {
      const p = T.page;
      const ok = !p.includes("`Aperitivo`") && !p.includes("`Farewell`") && p.includes("`Guest Arrival`") && p.includes("className:`framer-vu9sru`") && (p.match(/uGe95M7kl:`/g) || []).length === 2;
      log.push(`${ok ? "ok  " : "FAIL"} page   2 schedule items + 2 FAQ instances remain`); if (!ok) throw new Error("page structure check failed");
    }),
    cutHtml((h) => { const i = h.indexOf('<div class="framer-dppvpa"'); return countOf(h, '<div class="framer-dppvpa"') === 1 && h.slice(i - 6, i) === "</div>" ? i : -1; },
      (h) => countOf(h, '<div class="framer-8tnlhl"') === 1 ? h.indexOf('<div class="framer-8tnlhl"') : -1, "schedule items 3-7 (html)"),
    cutHtml((h) => h.lastIndexOf('<div class="ssr-variant">', h.indexOf(">Are children invited?<")),
      (h) => h.lastIndexOf('<div class="ssr-variant">', h.indexOf(">Is parking available?<")), "FAQ wrappers 3-10 (html)"),
    custom("html keeps exactly 2 schedule items and 2 FAQ wrappers", (T, log) => {
      const h = T.html;
      const ok = !h.includes(">Aperitivo<") && !h.includes(">Farewell<") && !h.includes(">Is parking available?<") && !h.includes(">Are children invited?<") && h.includes(">Can I bring a plus one?<") && h.includes(">Guest Arrival<");
      log.push(`${ok ? "ok  " : "FAIL"} html   removed nodes gone, kept nodes present`); if (!ok) throw new Error("html structure check failed");
    }),
    custom("search: drop strings that only existed in the removed entries", (T, log) => {
      const strs = new Set([...T.__removedJs.matchAll(/(?:children|uGe95M7kl|KlqxaNTDe):`([^`]+)`/g)].map((m) => m[1]));
      let n = 0;
      for (const s of strs) {
        if (T.page.includes("`" + s + "`")) continue; // still used elsewhere
        const lit = J(s); if (!T.search.includes(lit)) continue;
        applyOp(T, jdel(s, countOf(T.search, lit)), log); n++;
      }
      log.push(`ok   search removed ${n} strings of hidden entries`);
      if (n !== 31) throw new Error(`expected 31 search strings (5 schedule items x 3 + 8 FAQ x 2), got ${n}`);
    }),
  ] },

  2: { title: "Navigation label and M3 monogram", ops: [
    rep("nav", "children:`our story`", "children:`our family`", 2),
    rep("html", ">our story<", ">our family<", 1), // checklist said 2: the 2nd plain match is inside the message paragraph (step 4); the mobile menu is not in the snapshot
    rep("search", J("our story"), J("our family"), 1),
    rep("nav", "QTM4KHL8i:`C`,style:{width:`100%`},width:`100%`,Y2sDvEbzH:`O`", "QTM4KHL8i:``,style:{width:`100%`},width:`100%`,Y2sDvEbzH:``", 1),
    custom("M3: centred slot uses the monogram letter preset (nav)", (T, log) => {
      const amp = "children:`&`})}),className:`framer-1lkw8dk`";
      if (countOf(T.nav, amp) !== 1) throw new Error("Letters & literal not unique");
      const k = T.nav.indexOf(amp);
      const pre = 'l(g.p,{className:`framer-styles-preset-12rdmci`,"data-styles-preset":`SamHtlHSL`';
      const j = T.nav.lastIndexOf(pre, k);
      if (!(j > 0 && k - j < 400)) throw new Error("M3 preset anchor not found next to the & slot");
      T.nav = T.nav.slice(0, j) + 'l(g.h3,{className:`framer-styles-preset-194cf46`,"data-styles-preset":`QkoqPr4eB`' + T.nav.slice(j + pre.length, k) + "children:`G`})}),className:`framer-1lkw8dk`" + T.nav.slice(k + amp.length);
      log.push("ok   nav    x1/1  centred slot: p/12rdmci/SamHtlHSL '&' -> h3/194cf46/QkoqPr4eB 'G'");
    }),
    custom("monogram snapshot copies (html)", (T, log) => {
      let n = 0, ok = true;
      T.html = T.html.replace(/(<div class="framer-0SFJA [^"]*"[^>]*>)([\s\S]*?)(<\/div><\/div><\/div>)/g, (m, a, body, z) => {
        n++;
        const c1 = countOf(body, '">C</h3>'), c2 = countOf(body, '">O</h3>');
        const re = /<p class="framer-text framer-styles-preset-12rdmci" data-styles-preset="SamHtlHSL"([^>]*)>&amp;<\/p>/g;
        const c3 = (body.match(re) || []).length;
        if (c1 !== 1 || c2 !== 1 || c3 !== 1) ok = false;
        return a + body.replace('">C</h3>', '"></h3>').replace('">O</h3>', '"></h3>')
          .replace(re, '<h3 class="framer-text framer-styles-preset-194cf46" data-styles-preset="QkoqPr4eB"$1>G</h3>') + z;
      });
      log.push(`${ok && n === 2 ? "ok  " : "FAIL"} html   x${n}/2  monogram blocks: C,O emptied; & -> G in letter preset`);
      if (!ok || n !== 2) throw new Error("monogram html check failed");
    }),
    rep("search", '"h3":["C","O"]', '"h3":["G"]', 1),
    jdel("&", 1, P),
  ] },

  3: { title: "Hero content and counter", ops: [
    rep("page", "children:`the weeding ceremony of`", "children:`the holy baptism of`", 1),
    rep("html", ">the weeding ceremony of<", ">the holy baptism of<", 1),
    rep("page", "l(Ln,{bbbuTblhc:`Oliver`,cJ84uTV9l:`Charlotte`,", "l(Ln,{bbbuTblhc:``,cJ84uTV9l:`George`,", 1),
    rep("page", "children:`&`})}),className:`framer-1l4szhr`", "children:``})}),className:`framer-1l4szhr`", 1),
    { ...rep("html", split("Charlotte"), split("George"), 1, ['class="framer-k4W48 ', "framer-1gijzdp-container"]), label: "hero name split Charlotte -> George" },
    { ...rep("html", split("Oliver"), EMPTY_WORD, 1, ['class="framer-k4W48 ', "framer-1gijzdp-container"]), label: "hero name 2 split Oliver -> empty nowrap span" },
    rep("html", ">&amp;</h2>", "></h2>", 1, ['class="framer-k4W48 ', "framer-1gijzdp-container"]),
    rep("page", "children:`rome`", "children:`sunday`", 3),
    rep("html", ">rome<", ">sunday<", 3),
    rep("page", "children:`Aug`", "children:`jan`", 1),
    rep("html", ">Aug<", ">jan<", 1),
    rep("page", "end:`21`", "end:`3`", 1),
    rep("page", "value:`21`", "value:`3`", 1),
    rep("html", 'user-select:none">21</span>', 'user-select:none">3</span>', 2),
    rep("page", "children:`italy`", "children:`pala`", 3),
    rep("html", ">italy<", ">pala<", 3),
    jdel("&", 1, H2),
    rep("search", J("Charlotte"), J("George"), 1, H2),
    jdel("Oliver", 1, H2),
    rep("search", J("the weeding ceremony of"), J("the holy baptism of"), 1),
    rep("search", J("rome"), J("sunday"), 1),
    rep("search", J("Aug"), J("jan"), 1),
    rep("search", J("211"), J("31"), 1),
    rep("search", J("italy"), J("pala"), 1),
  ] },

  4: { title: "Invitation message", ops: [
    rep("page", tick("Together with our families we invite you to celebrate our wedding day"), tick("With grateful hearts, we invite you to celebrate the Holy Baptism of George"), 1),
    heading("Together with our families we invite you to celebrate our wedding day", "With grateful hearts, we invite you to celebrate the Holy Baptism of George"),
    rep("page", tick(MSG_OLD), tick(MSG_NEW), 1),
    rep("html", ">" + escHtml(MSG_OLD) + "<", ">" + escHtml(MSG_NEW) + "<", 1),
    rep("search", J("Together with our families we invite you to celebrate our wedding day"), J("With grateful hearts, we invite you to celebrate the Holy Baptism of George"), 1),
    rep("search", J(MSG_OLD), J(MSG_NEW), 1),
  ] },

  5: { title: "Our Family section", ops: [
    rep("page", "children:`Our Story`", "children:`Our Family`", 1),
    rep("html", ">Our Story<", ">Our Family<", 1),
    rep("page", tick("A beautiful beginning to our forever"), tick("Surrounded by love and blessings"), 1),
    heading("A beautiful beginning to our forever", "Surrounded by love and blessings"),
    rep("page", tick(STORY_OLD), tick(FAMILY_NEW), 1),
    rep("html", ">" + escHtml(STORY_OLD) + "<", ">" + escHtml(FAMILY_NEW) + "<", 1),
    rep("search", J("Our Story"), J("Our Family"), 1),
    rep("search", J("A beautiful beginning to our forever"), J("Surrounded by love and blessings"), 1),
    rep("search", J(STORY_OLD), J(FAMILY_NEW), 1),
  ] },

  6: { title: "Baptism cards and non-navigating map buttons", ops: [
    rep("page", "children:`The Wedding`", "children:`The Baptism`", 1),
    rep("html", ">The Wedding<", ">The Baptism<", 1),
    rep("page", tick("A celebration in the heart of Rome"), tick("A celebration of faith in Pala"), 1),
    heading("A celebration in the heart of Rome", "A celebration of faith in Pala"),
    rep("page", "children:`Ceremony`})}),className:`framer-pgi8jq`", "children:`Holy Baptism`})}),className:`framer-pgi8jq`", 1),
    rep("html", ">Ceremony</p>", ">Holy Baptism</p>", 1),
    rep("page", "children:`Villa Aurelia`", "children:`St. Thomas Church`", 1),
    rep("html", ">Villa Aurelia</h4>", ">St. Thomas Church</h4>", 1),
    rep("page", tick(C1_OLD), tick(C1_NEW), 1),
    rep("html", ">" + C1_OLD + "<", ">" + C1_NEW + "<", 1),
    rep("page", "children:`4.00 pm`", "children:`11:30 AM`", 3),
    rep("html", ">4.00 pm<", ">11:30 AM<", 2),
    rep("page", "children:`Largo di Porta San Pancrazio, Rome, Italy`", "children:`Arunapuram, Pala`", 1),
    rep("html", ">Largo di Porta San Pancrazio, Rome, Italy<", ">Arunapuram, Pala<", 1),
    rep("page", "children:`Reception`})}),className:`framer-1y3yu8m`", "children:`Reception & Lunch`})}),className:`framer-1y3yu8m`", 1),
    rep("html", ">Reception</p>", ">Reception &amp; Lunch</p>", 1),
    rep("page", "children:`The Garden Terrace`", "children:`Elite Hall`", 1),
    rep("html", ">The Garden Terrace<", ">Elite Hall<", 1),
    rep("page", tick(C2_OLD), tick(C2_NEW), 1),
    rep("html", ">" + C2_OLD + "<", ">" + C2_NEW + "<", 1),
    rep("page", "children:`5.30 pm`", "children:`12:45 PM`", 3),
    rep("html", ">5.30 pm<", ">12:45 PM<", 2),
    rep("page", "children:`Villa Aurelia, Rome, Italy`", "children:`Sunstar Convention Centre, Arunapuram, Pala`", 1),
    rep("html", ">Villa Aurelia, Rome, Italy<", ">Sunstar Convention Centre, Arunapuram, Pala<", 1),
    // Map buttons: remove only the destination. Framer's Link returns no href/target/onClick when href is empty,
    // so the styled <a> stays exactly as it is but does not navigate.
    rep("page", "l(ie,{href:`https://www.google.com/maps`,motionChild:!0,", "l(ie,{motionChild:!0,", 2),
    rep("html", ' href="https://www.google.com/maps" target="_blank" rel>View on Map</a>', ">View on Map</a>", 2),
    rep("search", J("The Wedding"), J("The Baptism"), 1),
    rep("search", J("A celebration in the heart of Rome"), J("A celebration of faith in Pala"), 1),
    rep("search", J("Ceremony"), J("Holy Baptism"), 1, P),
    rep("search", J("Villa Aurelia"), J("St. Thomas Church"), 1, H4),
    rep("search", J("4.00 pm"), J("11:30 AM"), 1, H4),
    rep("search", J("The Garden Terrace"), J("Elite Hall"), 1, H4),
    rep("search", J("5.30 pm"), J("12:45 PM"), 1, H4),
    rep("search", J(C1_OLD), J(C1_NEW), 1),
    rep("search", J("Largo di Porta San Pancrazio, Rome, Italy"), J("Arunapuram, Pala"), 1),
    rep("search", J("Reception"), J("Reception & Lunch"), 1, P),
    rep("search", J(C2_OLD), J(C2_NEW), 1),
    rep("search", J("Villa Aurelia, Rome, Italy"), J("Sunstar Convention Centre, Arunapuram, Pala"), 1),
  ] },

  7: { title: "Schedule entries 1-2", ops: [
    rep("page", tick("Our Wedding Day"), tick("George’s Baptism Day"), 1),
    heading("Our Wedding Day", "George’s Baptism Day"),
    rep("page", "children:`3:30 PM`", "children:`11:30 AM`", 1),
    rep("html", ">3:30 PM<", ">11:30 AM<", 1),
    rep("page", "children:`Guest Arrival`", "children:`Holy Baptism`", 1),
    rep("html", ">Guest Arrival<", ">Holy Baptism<", 1),
    rep("page", tick(S1_OLD), tick(S1_NEW), 1),
    rep("html", ">" + S1_OLD + "<", ">" + S1_NEW + "<", 1),
    rep("page", "children:`4:00 PM`", "children:`12:45 PM`", 1),
    rep("html", ">4:00 PM<", ">12:45 PM<", 1),
    rep("page", "children:`Ceremony`})}),className:`framer-1by9wxf`", "children:`Reception & Lunch`})}),className:`framer-1by9wxf`", 1),
    rep("html", ">Ceremony</h4>", ">Reception &amp; Lunch</h4>", 1),
    rep("page", tick(S2_OLD), tick(S2_NEW), 1),
    rep("html", ">" + S2_OLD + "<", ">" + S2_NEW + "<", 1),
    rep("search", J("Our Wedding Day"), J("George’s Baptism Day"), 1),
    rep("search", J("Guest Arrival"), J("Holy Baptism"), 1, H4),
    rep("search", J("Ceremony"), J("Reception & Lunch"), 1, H4),
    rep("search", J("3:30 PM"), J("11:30 AM"), 1, P),
    rep("search", J(S1_OLD), J(S1_NEW), 1),
    rep("search", J("4:00 PM"), J("12:45 PM"), 1, P),
    rep("search", J(S2_OLD), J(S2_NEW), 1),
  ] },

  8: { title: "The two FAQ entries", ops: [
    rep("page", "id:`jKrFVjr7u`,KlqxaNTDe:" + tick(A1_OLD), "id:`jKrFVjr7u`,KlqxaNTDe:" + tick(A1_NEW), 1),
    rep("page", "uGe95M7kl:" + tick(Q1_OLD), "uGe95M7kl:" + tick(Q1_NEW), 1, FAQ_REGION),
    rep("page", "id:`pFcZMdf7H`,KlqxaNTDe:" + tick(A2_OLD), "id:`pFcZMdf7H`,KlqxaNTDe:" + tick(A2_NEW), 1),
    rep("page", "uGe95M7kl:" + tick(Q2_OLD), "uGe95M7kl:" + tick(Q2_NEW), 1, FAQ_REGION),
    rep("html", ">" + Q1_OLD + "</h5>", ">" + Q1_NEW + "</h5>", 1),
    rep("html", ">" + A1_OLD + "</p>", ">" + A1_NEW + "</p>", 1),
    rep("html", ">" + Q2_OLD + "</h5>", ">" + Q2_NEW + "</h5>", 1),
    rep("html", ">" + A2_OLD + "</p>", ">" + escHtml(A2_NEW) + "</p>", 1),
    rep("search", J(Q1_OLD), J(Q1_NEW), 1, H5),
    rep("search", J(A1_OLD), J(A1_NEW), 1, P),
    rep("search", J(Q2_OLD), J(Q2_NEW), 1, H5),
    rep("search", J(A2_OLD), J(A2_NEW), 1, P),
  ] },

  9: { title: "Footer", ops: [
    rep("page", "children:`Charlotte`", "children:`George`", 2, ['className:`framer-1gkz7as`,"data-framer-name":`Names`,children:[', "className:`framer-ru7es1`"]),
    rep("page", "children:`Oliver`", "children:``", 2, ['className:`framer-1gkz7as`,"data-framer-name":`Names`,children:[', "className:`framer-ru7es1`"]),
    rep("page", "children:`&`", "children:``", 1, ['className:`framer-1gkz7as`,"data-framer-name":`Names`,children:[', "className:`framer-ru7es1`"]),
    { ...rep("html", split("Charlotte"), split("George"), 2, ['class="framer-1gkz7as" data-framer-name="Names"', 'class="framer-1ib0qp9"']), label: "footer split Charlotte -> George" },
    { ...rep("html", split("Oliver"), EMPTY_WORD, 2, ['class="framer-1gkz7as" data-framer-name="Names"', 'class="framer-1ib0qp9"']), label: "footer split Oliver -> empty nowrap span" },
    rx("html", /(class="framer-jv8uhp"[^>]*><h2[^>]*>)&amp;(<\/h2>)/g, "$1$2", 2, ['class="framer-1gkz7as" data-framer-name="Names"', 'class="framer-1ib0qp9"'], "footer & -> empty"),
    rep("page", "children:`Largo di Porta San Pancrazio, Rome, Italy.`", "children:`St. Thomas Church, Arunapuram, Pala.`", 1),
    rep("html", ">Largo di Porta San Pancrazio, Rome, Italy.<", ">St. Thomas Church, Arunapuram, Pala.<", 1),
    rep("page", "children:`27 august, 2027`", "children:`3 january, 2027`", 1),
    rep("html", ">27 august, 2027<", ">3 january, 2027<", 1),
    rep("search", J("Largo di Porta San Pancrazio, Rome, Italy."), J("St. Thomas Church, Arunapuram, Pala."), 1),
    rep("search", J("27 august, 2027"), J("3 january, 2027"), 1),
  ] },

  10: { title: "Metadata and flower accessibility label", ops: [
    rep("html", "<title>Amorette</title>", `<title>${TITLE_NEW}</title>`, 1),
    rep("html", 'content="Amorette"', `content="${TITLE_NEW}"`, 2),
    rep("html", `content="${DESC_OLD}"`, `content="${escHtml(DESC_NEW)}"`, 3),
    rep("shared", "title:`Amorette`", "title:" + tick(TITLE_NEW), 1),
    rep("shared", "description:" + tick(DESC_OLD), "description:" + tick(DESC_NEW), 1),
    rep("shared", '"aria-label":B?`Catch bouquet`', '"aria-label":B?`Catch a flower`', 1),
    rep("html", 'aria-label="Catch bouquet"', 'aria-label="Catch a flower"', 7),
    rep("search", '"title":"Amorette"', '"title":' + J(TITLE_NEW), 1),
    rep("search", '"description":' + J(DESC_OLD), '"description":' + J(DESC_NEW), 1),
  ] },

  11: { title: "Remove unused gallery (Our Family photo collage) and RSVP sections", ops: [
    // Page module: the collage is the last child of the Story section; the RSVP section is a sibling of the Footer.
    cutJs("\"data-framer-name\":`Story Images`", "\"data-framer-name\":`Story Images`", "c(`div`", "Story Images collage (id images)"),
    cutJs("\"data-framer-name\":`RSVP`,id:Fe", "\"data-framer-name\":`RSVP`,id:Fe", "c(h.section", "RSVP section (id rsvp, form, title)"),
    // Navigation: sticky bottom RSVP button (desktop/tablet) and the mobile header rsvp link.
    cutExpr("nav", ",w(h!==!1)&&" + PURE + "l(Rn,", "className:b(`framer-sp0s0o`", "sticky bottom RSVP button (framer-sp0s0o)"),
    cutExpr("nav", ",children:" + PURE + "l(M,{href:{hash:`:Q4VJ7vhbL`", "className:`framer-w09ev`", "mobile header rsvp link (slot kept empty so the G stays centred)"),
    // HTML snapshot: the matching SSR elements.
    cutHtml((h) => h.indexOf('<div class="framer-1maaxam" data-framer-name="Story Images" id="images">'), (h) => h.indexOf('<div class="framer-1maaxam" data-framer-name="Story Images" id="images">'), "SSR Story Images collage"),
    cutTag("section", '<section class="framer-1rywi6a" data-framer-name="RSVP" id="rsvp">', "SSR RSVP section"),
    cutHtml((h) => h.indexOf('<div class="framer-sp0s0o hidden-10vvk7w" data-framer-name="RSVP"'), (h) => h.indexOf('<div class="framer-sp0s0o hidden-10vvk7w" data-framer-name="RSVP"'), "SSR sticky RSVP button"),
    rep("html", '<!--$--><a class="framer-text framer-styles-preset-119gaip" data-styles-preset="KLzZr1Rea" href="./">rsvp</a><!--/$--></p></div></div></div></div></div><style', '</p></div></div></div></div></div><style', 1),
    // Collage image paths added in the image phase: restore the copier map to the template's own files (no longer rendered).
    rep("html", "assets/framerusercontent.com/images/church-story.", "assets/framerusercontent.com/images/JTp0WFz7UdctC8dZzp2pVZJZQ.", 3),
    rep("html", "assets/framerusercontent.com/images/george-story-portrait.", "assets/framerusercontent.com/images/E5zYfkAueBi58JKCgwZ7nLqd44.", 2),
    rep("html", "assets/framerusercontent.com/images/george-story-full.", "assets/framerusercontent.com/images/hOogA1HdEM1KiE5kkH3xJp84BFg.", 2),
    rep("html", "assets/framerusercontent.com/images/hall-story.", "assets/framerusercontent.com/images/Q9wOGVh6ZdEf3Sy0aCbRF6FsSQ.", 3),
    // Search index: RSVP text only.
    jdel("Will you be joining us?", 1, H2),
    ...["rsvp", "Confirm Attendance", "full Name*", "email*", "phone", "Will You Be Attending?*", "Number of Guests*", "Dietary Requirements", "Additional Message", "Submit", "Enable JavaScript to submit this form.", "RSVP"].map((s) => jdel(s, 1, P)),
    custom("no references to the removed sections remain", (T, log) => {
      const left = [["page", "`Story Images`"], ["page", "className:`framer-1rywi6a`"], ["nav", "Q4VJ7vhbL"], ["nav", "framer-sp0s0o`,`hidden"], ["html", 'id="rsvp"'], ["html", 'id="images"'], ["html", 'id="rsvp-title"'], ["html", "framer-sp0s0o hidden-10vvk7w"], ["html", ">rsvp<"], ["html", "-story."]].filter(([f, s]) => T[f].includes(s));
      if (left.length) throw new Error("still present: " + JSON.stringify(left));
      log.push("ok   no Story Images / RSVP section / RSVP links / collage image paths left");
    }),
  ] },

  13: { title: "Baptism favicon set and social sharing image metadata", ops: [
    // Favicons (files at the site root, next to index.html).
    rep("html", '<link href="assets/framerusercontent.com/images/SUT7D3JJSAketkSFAvOi4FMcPU.png" rel="icon" media="(prefers-color-scheme: light)">',
      '<link rel="icon" href="favicon.ico" sizes="48x48">\n    <link rel="icon" href="favicon.svg" type="image/svg+xml">\n    <link rel="icon" href="favicon-32x32.png" type="image/png" sizes="32x32">\n    <link rel="icon" href="favicon-16x16.png" type="image/png" sizes="16x16">\n    <link rel="apple-touch-icon" href="apple-touch-icon.png" sizes="180x180">', 1),
    rx("html", /\r?\n[ \t]*<link href="assets\/framerusercontent\.com\/images\/NNtPEIURzOI3SVruHpQ5PeK8EGM\.png" rel="icon" media="\(prefers-color-scheme: dark\)">/, "", 1, null, "remove dark-mode C&O favicon link"),
    // Open Graph / Twitter. SITE_URL placeholder (reserved .invalid TLD) until the production URL is known:
    // run `node baseline-tools/branding/set-site-url.mjs https://<real-domain>/` before deploying.
    rep("html", '<meta property="og:url" content="https://joyous-employee-115604.framer.app/">', `<meta property="og:url" content="${SITE_URL}">`, 1),
    rep("html", '<meta property="og:image" content="https://framerusercontent.com/images/L8bBWuQRCKQjOMBi2shHI0faE.png">',
      `<meta property="og:image" content="${SITE_URL}og-george-baptism.jpg">\n    <meta property="og:image:secure_url" content="${SITE_URL}og-george-baptism.jpg">\n    <meta property="og:image:type" content="image/jpeg">\n    <meta property="og:image:width" content="1200">\n    <meta property="og:image:height" content="630">\n    <meta property="og:image:alt" content="${OG_ALT}">`, 1),
    rep("html", '<meta name="twitter:image" content="https://framerusercontent.com/images/L8bBWuQRCKQjOMBi2shHI0faE.png">',
      `<meta name="twitter:image" content="${SITE_URL}og-george-baptism.jpg">\n    <meta name="twitter:image:alt" content="${OG_ALT}">`, 1),
    // Copier URL-map entries that pointed at the template's share image and C&O favicons.
    ...["/images/L8bBWuQRCKQjOMBi2shHI0faE.png", "/assets/L8bBWuQRCKQjOMBi2shHI0faE.png", "/images/SUT7D3JJSAketkSFAvOi4FMcPU.png", "/assets/SUT7D3JJSAketkSFAvOi4FMcPU.png", "/images/NNtPEIURzOI3SVruHpQ5PeK8EGM.png"]
      .map((k) => rx("html", new RegExp(`"${k.replace(/[.\/]/g, (c) => "\\" + c)}":"[^"]*",`), "", 1, null, `remove map entry ${k}`)),
    // Runtime site metadata (not read by the page, kept consistent).
    rep("shared", "favicon:`https://framerusercontent.com/assets/SUT7D3JJSAketkSFAvOi4FMcPU.png`", "favicon:`" + SITE_URL + "favicon.svg`", 1),
    rep("shared", "socialImage:`https://framerusercontent.com/assets/L8bBWuQRCKQjOMBi2shHI0faE.png`", "socialImage:`" + SITE_URL + "og-george-baptism.jpg`", 1),
    custom("no template favicon / share-image references remain", (T, log) => {
      const left = ["L8bBWuQRCKQjOMBi2shHI0faE", "SUT7D3JJSAketkSFAvOi4FMcPU", "NNtPEIURzOI3SVruHpQ5PeK8EGM", "content=\"https://joyous-employee"].flatMap((s) => ["html", "shared", "page", "nav"].filter((f) => T[f].includes(s)).map((f) => f + ":" + s));
      if (left.length) throw new Error("still present: " + left.join(", "));
      log.push("ok   no template favicon / share image / template URL references left");
    }),
  ] },

  14: { title: "Production share URL and working View on Map links", ops: [
    // Share metadata: the .invalid placeholder from step 13 -> the live Vercel URL (og:url, og:image, og:image:secure_url, twitter:image; runtime favicon/socialImage).
    rep("html", SITE_URL, PROD_URL, 4),
    rep("shared", SITE_URL, PROD_URL, 2),
    // View on Map: give each Framer Link its Google Maps destination (step 6 had removed the template's href).
    // Framer's Link renders an external href as href + target="_blank" + rel=relValues.join(" "), so the SSR HTML gets the same three attributes.
    rep("page", "l(ie,{motionChild:!0,nodeId:`XJoam8ibS`,openInNewTab:!0,relValues:[],", "l(ie,{href:`" + MAP_CHURCH + "`,motionChild:!0,nodeId:`XJoam8ibS`,openInNewTab:!0,relValues:[`noopener`,`noreferrer`],", 1),
    rep("page", "l(ie,{motionChild:!0,nodeId:`bbfnr7FDf`,openInNewTab:!0,relValues:[],", "l(ie,{href:`" + MAP_RECEPTION + "`,motionChild:!0,nodeId:`bbfnr7FDf`,openInNewTab:!0,relValues:[`noopener`,`noreferrer`],", 1),
    rx("html", /(framer-5mnjvk"[^]*?)<a class="framer-text framer-styles-preset-119gaip" data-styles-preset="KLzZr1Rea">View on Map<\/a>/,
      (m, pre) => pre + `<a class="framer-text framer-styles-preset-119gaip" data-styles-preset="KLzZr1Rea" href="${MAP_CHURCH.replace(/&/g, "&amp;")}" target="_blank" rel="noopener noreferrer">View on Map</a>`, 1, null, "church card map link (SSR)"),
    rx("html", /(framer-9g0t93"[^]*?)<a class="framer-text framer-styles-preset-119gaip" data-styles-preset="KLzZr1Rea">View on Map<\/a>/,
      (m, pre) => pre + `<a class="framer-text framer-styles-preset-119gaip" data-styles-preset="KLzZr1Rea" href="${MAP_RECEPTION.replace(/&/g, "&amp;")}" target="_blank" rel="noopener noreferrer">View on Map</a>`, 1, null, "reception card map link (SSR)"),
    custom("no placeholder URL left; both map links set", (T, log) => {
      if (["html", "shared"].some((f) => T[f].includes(SITE_URL))) throw new Error("placeholder URL still present");
      if (countOf(T.html, ">View on Map</a>") !== 2 || countOf(T.html, 'rel="noopener noreferrer">View on Map</a>') !== 2) throw new Error("expected 2 linked View on Map anchors in html");
      log.push("ok   placeholder gone; 2 View on Map links with href/target/rel in html and page");
    }),
  ] },

  15: { title: "Hero invitation heading: Holy Mass and Baptism", ops: [
    rep("page", tick(INVITE_OLD), tick(INVITE_NEW), 1),
    heading(INVITE_OLD, INVITE_NEW),
    rep("search", J(INVITE_OLD), J(INVITE_NEW), 1),
  ] },

  16: { title: "Final content corrections: Maria & Matts, grandparents' house names, Best Complements credit", ops: [
    // 1. "Dr. Maria" -> "Maria" (whole sentences, so Dr. P. D. Varghese is untouched).
    rep("page", tick(MSG_NEW), tick(MSG_FINAL), 1),
    rep("html", ">" + escHtml(MSG_NEW) + "<", ">" + escHtml(MSG_FINAL) + "<", 1),
    rep("search", J(MSG_NEW), J(MSG_FINAL), 1),
    rep("html", `content="${escHtml(DESC_NEW)}"`, `content="${escHtml(DESC_FINAL)}"`, 3), // description, og:description, twitter:description
    rep("shared", "description:`" + DESC_NEW + "`", "description:`" + DESC_FINAL + "`", 1),
    rep("search", J(DESC_NEW), J(DESC_FINAL), 1),
    // 1 + 2. Our Family sentence: Maria, plus house names after each grandfather.
    rep("page", tick(FAMILY_NEW), tick(FAMILY_FINAL), 1),
    rep("html", ">" + escHtml(FAMILY_NEW) + "<", ">" + escHtml(FAMILY_FINAL) + "<", 1),
    rep("search", J(FAMILY_NEW), J(FAMILY_FINAL), 1),
    // 3. Footer credit: one more line under the date, cloned from the date block (same preset, colour, appear effect),
    //    with the address block's class (max-width 300px, balanced wrapping) and its own data-framer-name.
    custom("footer credit after the date (page module)", (T, log) => {
      const end = "children:`3 january, 2027`})}),className:`framer-wbl8pu`,\"data-framer-name\":`date`,fonts:[`Inter`],verticalAlignment:`top`,withExternalLayout:!0})})";
      if (countOf(T.page, end) !== 1) throw new Error("date block end not found once");
      const e = T.page.indexOf(end) + end.length;
      const s = T.page.lastIndexOf("/*#__PURE__*/ l(A,{breakpoint:w,", T.page.indexOf(end));
      const block = T.page.slice(s, e);
      if (!block.startsWith("/*#__PURE__*/ l(A,{breakpoint:w,overrides:{tcfpqura_:{__framer__threshold:1},XxbHIhLz6:{__framer__threshold:1}},children:/*#__PURE__*/ l(U,{__framer__animate:{transition:Rr}")) throw new Error("unexpected date block start");
      const clone = block.replace("children:`3 january, 2027`", "children:`" + CREDIT + "`").replace("className:`framer-wbl8pu`,\"data-framer-name\":`date`", "className:`framer-1ib0qp9`,\"data-framer-name\":`credit`");
      if (!T.page.slice(e).startsWith("]")) throw new Error("date block is not the last child");
      T.page = T.page.slice(0, e) + "," + clone + T.page.slice(e);
      log.push(`ok   page   footer credit block inserted (${clone.length} chars)`);
    }),
    custom("footer credit after the date (html)", (T, log) => {
      // Each breakpoint-override block (l(A,{breakpoint:w,...})) is server-rendered inside its own <div class="ssr-variant">,
      // so the credit gets its own wrapper after the date's wrapper (inside it would be a hydration mismatch).
      const re = /(<div class="ssr-variant"><div class="framer-wbl8pu" data-framer-name="date" data-framer-component-type="RichTextContainer" style="([^"]*)">(<p [^>]*>)3 january, 2027<\/p><\/div><\/div>)/g;
      const m = [...T.html.matchAll(re)];
      if (m.length !== 1) throw new Error(`date block found ${m.length}x in html`);
      const [all, , style, p] = m[0];
      const add = `<div class="ssr-variant"><div class="framer-1ib0qp9" data-framer-name="credit" data-framer-component-type="RichTextContainer" style="${style}">${p}${escHtml(CREDIT)}</p></div></div>`;
      T.html = T.html.replace(all, all + add);
      log.push("ok   html   footer credit (own ssr-variant wrapper) inserted after the date");
    }),
    rep("search", J("3 january, 2027") + ",", J("3 january, 2027") + "," + J(CREDIT) + ",", 1),
    custom("final content checks", (T, log) => {
      const bad = ["html", "page", "search", "shared"].filter((f) => T[f].includes("Dr. Maria"));
      if (bad.length) throw new Error("Dr. Maria still in " + bad.join(","));
      for (const [f, n] of [["html", 1], ["page", 1], ["search", 1]]) {
        if (countOf(T[f], "Dr. P. D. Varghese, Pananchikkal") !== n || countOf(T[f], "Col. Jojo Mathews, Koipuram") !== n || countOf(T[f], CREDIT) !== n) throw new Error("expected text count mismatch in " + f);
      }
      log.push("ok   no 'Dr. Maria' left; Koipuram, Pananchikkal (Dr. kept) and the credit appear once in html/page/search");
    }),
  ] },

  12: { title: "Our Family section: drop the 200vh scroll height that only existed for the removed collage", ops: [
    // Same value the template already uses for this section on mobile (max-width 809.98px): height min-content.
    rep("page", ".framer-l5my5 .framer-bgi981 { align-content: center; align-items: center; display: flex; flex: none; flex-direction: column; flex-wrap: nowrap; gap: 0px; height: 200vh;",
      ".framer-l5my5 .framer-bgi981 { align-content: center; align-items: center; display: flex; flex: none; flex-direction: column; flex-wrap: nowrap; gap: 0px; height: min-content;", 1),
    rep("html", ".framer-l5my5 .framer-bgi981{height:200vh;", ".framer-l5my5 .framer-bgi981{height:min-content;", 1),
  ] },
};

// ---------- run ----------
const step = Number(process.argv[2]);
const dry = process.argv.includes("--dry-run");
if (!STEPS[step]) { console.error("usage: node baseline-tools/apply-content.mjs <1-10> [--dry-run]"); process.exit(2); }
const T = {}; for (const [k, f] of Object.entries(FILES)) T[k] = fs.readFileSync(path.join(root, f), "utf8");
const before = { ...T };
const log = [];
console.log(`Step ${step}: ${STEPS[step].title}${dry ? "  (DRY RUN)" : ""}`);
try {
  for (const op of STEPS[step].ops) applyOp(T, op, log);
  // post-checks on the in-memory result
  JSON.parse(T.search); log.push("ok   search parses as JSON");
  const divBal = (h) => countOf(h, "<div") - countOf(h, "</div>");
  if (divBal(T.html) !== divBal(before.html)) throw new Error("html <div> balance changed"); log.push("ok   html <div> balance unchanged");
  if (T.html.includes("�") || T.page.includes("�")) throw new Error("replacement character found (encoding problem)");
  for (const k of ["page", "nav", "shared"]) {
    if (T[k] === before[k]) continue;
    const tmp = path.join(root, "baseline-tools", `.check-${k}.mjs`);
    fs.writeFileSync(tmp, T[k]);
    try { execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" }); log.push(`ok   ${k} passes node --check`); }
    finally { fs.unlinkSync(tmp); }
  }
} catch (e) {
  console.log(log.join("\n"));
  console.log(`\nABORTED: ${e.message}\nNo files were written.`);
  process.exit(1);
}
console.log(log.join("\n"));
const changed = Object.keys(FILES).filter((k) => T[k] !== before[k]);
console.log(`\nFiles ${dry ? "that would change" : "changed"}: ${changed.map((k) => FILES[k]).join(", ") || "(none)"}`);
if (!dry) for (const k of changed) fs.writeFileSync(path.join(root, FILES[k]), T[k], "utf8");
console.log(dry ? "Dry run: nothing written." : "Written.");
