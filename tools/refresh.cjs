// Re-fetch the upstream files this sandbox vendors, then rebuild style.css.
// Chunk filenames are content-hashed, so discover them from the live page.
// The achievements chunk is lazy (the page never links it), so it is found by
// following the chunk names the linked chunks mention.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "site");   // the static front end
const SITE = "https://www.rngdle.com";

const get = async url => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
};

(async () => {
  const html = await get(SITE);
  const urls = [...html.matchAll(/\/_next\/static\/chunks\/[\w.-]+\.(?:js|css)/g)].map(m => SITE + m[0]);

  // The engine chunk is the one defining BADGE_DEFINITIONS; the style bundle is
  // the CSS file carrying the theme tokens.
  let engine = null, css = null;
  for (const url of urls) {
    const body = await get(url);
    if (!engine && url.endsWith(".js") && body.includes("BADGE_DEFINITIONS")) engine = body;
    if (!css && url.endsWith(".css") && body.includes("--site-bg")) css = body;
  }
  if (!engine) throw new Error("no chunk defining BADGE_DEFINITIONS — did rngdle restructure?");
  if (!css) throw new Error("no stylesheet defining --site-bg");

  // The Achievements tab: the chunk exporting ACHIEVEMENTS, and the Noto emoji
  // art rngdle serves for every achievement drawn with an emoji.
  const seen = new Set(urls);
  const lazy = [];
  for (const url of urls.filter(u => u.endsWith(".js"))) {
    for (const m of (await get(url)).matchAll(/static\/chunks\/([\w.-]+\.js)/g)) {
      const u = `${SITE}/_next/static/chunks/${m[1]}`;
      if (!seen.has(u)) { seen.add(u); lazy.push(u); }
    }
  }
  let achievements = null;
  for (const url of [...urls.filter(u => u.endsWith(".js")), ...lazy]) {
    const body = await get(url);
    if (body.includes('"ACHIEVEMENTS",0,')) { achievements = body; break; }
  }
  if (!achievements) throw new Error("no chunk exporting ACHIEVEMENTS — did rngdle restructure its achievements?");
  fs.writeFileSync(path.join(ROOT, "vendor/rngdle-achievements.js"), achievements);
  const emojiDir = path.join(ROOT, "vendor/achievement-emoji");
  fs.mkdirSync(emojiDir, { recursive: true });
  const cps = [...new Set([...achievements.matchAll(/symbol:"([^"]+)",symbolFont:"emoji"/g)].map(m => m[1].codePointAt(0).toString(16)))];
  for (const cp of cps) {
    const r = await fetch(`${SITE}/achievement-emoji/${cp}.svg`);
    if (!r.ok) throw new Error(`${r.status} achievement-emoji/${cp}.svg`);
    fs.writeFileSync(path.join(emojiDir, `${cp}.svg`), Buffer.from(await r.arrayBuffer()));
  }
  for (const f of fs.readdirSync(emojiDir)) if (!cps.includes(f.replace(/\.svg$/, ""))) fs.rmSync(path.join(emojiDir, f));

  fs.writeFileSync(path.join(ROOT, "vendor/rngdle-engine.js"), engine);
  fs.writeFileSync(path.join(ROOT, "vendor/rngdle.css"), css);
  fs.writeFileSync(
    path.join(ROOT, "style.css"),
    fs.readFileSync(path.join(ROOT, "extra.css"), "utf8") + css
  );
  console.log(`vendor/rngdle-engine.js  ${engine.length}b`);
  console.log(`vendor/rngdle.css        ${css.length}b`);
  console.log(`vendor/rngdle-achievements.js  ${achievements.length}b, ${cps.length} emoji stickers`);
  console.log("(the two Noto Sans Symbols 2 subsets in vendor/fonts/ are not re-fetched; check.cjs fails if a glyph loses its font)");
  console.log("style.css rebuilt.\n");
  console.log("The EP index is derived from the engine, so it is now stale:");
  console.log("  node tools/build-ep-table.cjs   # ~3 min");
  console.log("  node tools/check.cjs            # verifies the two agree");
})();
