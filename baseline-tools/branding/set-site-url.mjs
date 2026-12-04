// Replaces the placeholder site URL (https://george-baptism.invalid/) with the real production URL
// in the share metadata, before deploying. Run once from the project root:
//   node baseline-tools/branding/set-site-url.mjs https://your-real-domain/           (add --dry-run to preview)
// Touches only og:url, og:image, og:image:secure_url, twitter:image (index.html) and the runtime
// favicon/socialImage values (shared-lib). Aborts without writing if any expected count differs.
import fs from "node:fs";
const PLACEHOLDER = "https://george-baptism.invalid/";
const FILES = { "index.html": 4, "assets/framerusercontent.com/sites/5CMV9AMZrRu4VNsXNosstL/shared-lib.I8Ksv-Dq.mjs": 2 };
const [url] = process.argv.slice(2); const dry = process.argv.includes("--dry-run");
if (!url || !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s"'`<>]*)?\/$/i.test(url) || url === PLACEHOLDER) {
  console.error("usage: node baseline-tools/branding/set-site-url.mjs https://<domain>/   (absolute HTTPS URL ending in /)"); process.exit(2);
}
const out = {};
for (const [f, n] of Object.entries(FILES)) {
  const t = fs.readFileSync(f, "utf8"); const found = t.split(PLACEHOLDER).length - 1;
  console.log(`${found === n ? "ok  " : "FAIL"} ${f}: ${found}/${n}`);
  if (found !== n) { console.log("Aborted, nothing written (already set, or the file changed)."); process.exit(1); }
  out[f] = t.split(PLACEHOLDER).join(url);
}
if (dry) { console.log("Dry run: nothing written."); process.exit(0); }
for (const [f, t] of Object.entries(out)) fs.writeFileSync(f, t, "utf8");
console.log(`Set site URL to ${url}`);
