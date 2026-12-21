/* --- Achievements ------------------------------------------------------------
   Every achievement rngdle can award, every tier of each, and the title a tier
   unlocks. rngdle itself only shows these one player at a time, on a profile;
   this is the whole catalogue in one place, with nothing counted against you.

   The catalogue is rngdle's own: vendor/rngdle-achievements.js is the chunk it
   lazy-loads for achievements, byte-for-byte, and module 874439 in it exports
   ACHIEVEMENTS and the helpers its own pages use (tier titles, per-tier
   wording, tones). Nothing here retypes a name, tier or title, so the tab
   follows rngdle on the next `npm run refresh`.

   The stickers are rngdle's too: its sticker markup and classes (styled by
   vendor/rngdle.css), its SVG edge filters, its Noto emoji art
   (vendor/achievement-emoji/) and, for the symbol glyphs, the Noto Sans
   Symbols 2 subsets it serves (extra.css). Its sticker component is React, so
   that part is redrawn here from its source; tools/check.cjs pins the values
   that were copied out of it.
   --------------------------------------------------------------------------- */

// lucide's createLucideIcon (module 475254) lives in a React chunk we do not
// vendor. The icon modules only hand it a name and the SVG nodes, so a stand-in
// that gives those back is enough to draw them without React.
factories.set(475254, e => e.s(["default", 0, (name, nodes) => ({ name, nodes })]));
const ACH = load(874439);   // ACHIEVEMENTS, SPECIALIST_TIERS, RARITY_SCOPES, describeAchievement, achievementTierTitle, ...

// From rngdle's AchievementSymbol (module 321150): the eight achievements drawn
// with a lucide icon instead of their text symbol ...
const ACH_ICONS = {
  "when-you-see-it": () => load(286536).Eye,
  "bottom-of-the-barrel": () => load(728480).ArrowDownToLine,
  "double-trash": () => load(727612).Trash2,
  "double-mythic": () => load(283086).Sparkles,
  "step-by-step": () => load(522562).Footprints,
  "spot-the-difference": () => load(555436).Search,
  "million-together": () => load(254360).Sigma,
  "same-old-ending": () => load(996781).Repeat,
};
// ... the optical corrections for the ones drawn as a text glyph ...
const ACH_GLYPH_FIX = {
  poet: { scale: .97, y: "0.054em" },
  remix: { scale: .9, y: "0.055em" },
  "badge-specialist": { scale: .83, y: "0.12em" },
  whiplash: { scale: 1.36, y: "0.06em" },
  yearbook: { scale: .74, y: "0.150em" },
};
// ... and the font stack those glyphs are set in.
const ACH_GLYPH_FONT = `'Noto Sans Symbols 2', 'Noto Sans Math', 'Noto Sans Symbols', "Apple Symbols", "Segoe UI Symbol", sans-serif`;

// From its AchievementMark (module 545535): the sizes, as art px / box px / edge.
const ACH_SIZES = { sm: { art: 32, box: 48, edge: "s" }, md: { art: 48, box: 56, edge: "m" } };

// rngdle's sticker edges, as its page renders them: a white die-cut outline, or
// a gold one with a glint once an achievement is complete. Only the two edge
// sizes this tab uses.
const ACH_EDGES = { s: { dilate: 1, blur: 1.5, rim: 0.4 }, m: { dilate: 1.25, blur: 2, rim: 0.5 } };
const ACH_GOLD = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" preserveAspectRatio="none"><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b8"/><stop offset="0.3" stop-color="#ffd44d"/><stop offset="0.52" stop-color="#e8a614"/><stop offset="0.72" stop-color="#ffd65a"/><stop offset="1" stop-color="#c48a0e"/></linearGradient><rect width="10" height="10" fill="url(#g)"/></svg>');

function achFilters() {
  const outline = e => `<feMorphology in="SourceAlpha" operator="dilate" radius="${e.dilate}" result="dilated"></feMorphology><feGaussianBlur in="dilated" stdDeviation="${e.blur}" result="blurred"></feGaussianBlur><feComponentTransfer in="blurred" result="outline"><feFuncA type="linear" slope="28" intercept="-6.03"></feFuncA></feComponentTransfer>`;
  const head = id => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">`;
  const merge = `<feMerge><feMergeNode in="edge"></feMergeNode><feMergeNode in="SourceGraphic"></feMergeNode></feMerge></filter>`;
  let defs = "";
  for (const [k, e] of Object.entries(ACH_EDGES)) {
    defs += head(`achievement-sticker-cut-${k}`) + outline(e)
      + `<feFlood flood-color="#ffffff" result="paper"></feFlood><feComposite in="paper" in2="outline" operator="in" result="edge"></feComposite>` + merge;
    defs += head(`achievement-sticker-gold-${k}`) + outline(e)
      + `<feImage href="${ACH_GOLD}" preserveAspectRatio="none" result="gold"></feImage><feComposite in="gold" in2="outline" operator="in" result="metal"></feComposite>`
      + `<feGaussianBlur in="outline" stdDeviation="${e.rim}" result="rim"></feGaussianBlur><feSpecularLighting in="rim" surfaceScale="0.6" specularConstant="1.2" specularExponent="44" lighting-color="#fffdf4" result="light"><feDistantLight azimuth="235" elevation="40"></feDistantLight></feSpecularLighting>`
      + `<feComposite in="light" in2="outline" operator="in" result="glint"></feComposite><feComposite in="metal" in2="glint" operator="arithmetic" k1="0" k2="1" k3="0.45" k4="0" result="edge"></feComposite>` + merge;
  }
  return `<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;overflow:hidden"><defs>${defs}</defs></svg>`;
}

const achEl = id => document.getElementById(id);
const achNode = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const achCap = s => s.charAt(0).toUpperCase() + s.slice(1);

// A lucide icon from its nodes, at the size and weight rngdle draws it in a glyph.
function achIcon({ nodes }) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  for (const [k, v] of Object.entries({ xmlns: NS, width: "1.09em", height: "1.09em", viewBox: "0 0 24 24", fill: "none",
    stroke: "var(--metal-mid)", "stroke-width": "2.6", "stroke-linecap": "round", "stroke-linejoin": "round" })) svg.setAttribute(k, v);
  for (const [tag, attrs] of nodes) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (k !== "key") el.setAttribute(k, v);
    svg.append(el);
  }
  return svg;
}

// The season coin: the season number knocked out of a metal disc.
let achCoinSeq = 0;
function achCoin(season) {
  const id = ++achCoinSeq, n = season.length;
  return `<svg viewBox="0 0 32 32" width="1em" height="1em" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="ach-metal-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--metal-low)"></stop><stop offset="0.35" stop-color="var(--metal-mid)"></stop><stop offset="0.48" stop-color="var(--metal-high)"></stop><stop offset="0.65" stop-color="var(--metal-mid)"></stop><stop offset="1" stop-color="var(--metal-low)"></stop></linearGradient>
    <mask id="ach-number-${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32"><circle cx="16" cy="16" r="13" fill="white"></circle>
      <text x="${season === "1" ? 15.1 : 16}" y="16" text-anchor="middle" dominant-baseline="central" font-family="var(--font-ui), sans-serif" font-size="${n === 1 ? 20 : n === 2 ? 18 : n === 3 ? 14 : 11}" font-weight="700" fill="black">${season}</text></mask></defs>
    <circle cx="16" cy="16" r="13" fill="url(#ach-metal-${id})" mask="url(#ach-number-${id})"></circle></svg>`;
}

// rngdle's AchievementMark for one achievement. `tone` is a rarity, for the
// two achievements that carry one (Badge Specialist, Rank); `complete` swaps the
// white edge for the gold one.
function achSticker(def, { size = "md", tone, complete = false } = {}) {
  const { art, box, edge } = ACH_SIZES[size];
  const el = achNode(`
    <span aria-hidden="true" class="achievement-sticker" style="font-size:${art / 1.25}px;width:${box}px;height:${box}px">
      <span class="achievement-sticker-frame"><span class="achievement-sticker-pose"><span class="achievement-sticker-art"></span></span></span>
    </span>`);
  const slot = el.querySelector(".achievement-sticker-art");
  slot.style.setProperty("--sticker-filter", `url(#achievement-sticker-${complete ? "gold" : "cut"}-${edge}) var(--achievement-sticker-shadow-sm)`);
  const cp = ACH.achievementEmojiCodepoint(def.id);
  if (cp) {
    slot.append(achNode(`<img src="/vendor/achievement-emoji/${cp}.svg" width="${art}" height="${art}" alt="" draggable="false" decoding="async" loading="lazy">`));
    return el;
  }
  const coin = def.id === "season-rank";
  const glyph = achNode(`<span class="achievement-glyph ${coin ? "achievement-sticker-coin" : "achievement-sticker-glyph"}" aria-hidden="true"></span>`);
  glyph.dataset.achievement = def.id;
  if (tone) glyph.dataset.tone = tone;
  const fix = coin ? {} : ACH_GLYPH_FIX[def.id] || {};
  glyph.style.fontFamily = ACH_GLYPH_FONT;
  glyph.style.setProperty("--glyph-scale", fix.scale ?? 1);
  glyph.style.setProperty("--glyph-y", fix.y ?? "0em");
  const icon = ACH_ICONS[def.id];
  if (icon) glyph.append(achIcon(icon()));
  else if (coin) glyph.innerHTML = achCoin("1");
  else {
    const ink = document.createElement("span");
    ink.className = "achievement-glyph-ink";
    ink.textContent = def.symbol + "\uFE0E";   // text presentation, as rngdle asks for
    glyph.append(ink);
  }
  if (!coin && complete) slot.dataset.complete = "true";
  slot.append(glyph);
  return el;
}

// The scope rngdle stores a tier under: most are "lifetime"; Yearbook is the
// year, Badge Specialist a rarity, Rank a season.
const ACH_YEAR = String(new Date().getUTCFullYear());
const achScope = def => def.rule === "year" ? ACH_YEAR : def.rule === "ranked-season" ? "season-1" : "lifetime";
const achAward = (def, tier, scope = achScope(def)) => ({ definitionId: def.id, tier, scope, rolls: [] });

const ACH_SECTIONS = [
  { key: "rolls", title: "Daily rolls", blurb: "Earned from the numbers you roll each day: how many, how high, and what lands next to what." },
  { key: "profile", title: "Collection", blurb: "Earned from your profile: badge levels, sets and friends." },
  { key: "ranked", title: "Ranked", blurb: "Earned in rated duels and at the end of each ranked season." },
];
const achSection = def => def.source === "profile" ? "profile" : def.source === "ranked" ? "ranked" : "rolls";

// One rung of a ladder: the tier, what it takes, and the title it unlocks.
function achTierRow(def, tier, index, count, scope) {
  const last = index === count - 1 && count > 1;
  const row = achNode(`
    <li class="ach-tier">
      <span class="ach-step type-data text-prose-3"></span>
      <span class="ach-label text-prose"></span>
      <span class="ach-title"></span>
    </li>`);
  row.querySelector(".ach-step").textContent = count > 1 ? String(index + 1) : "·";
  row.querySelector(".ach-label").textContent = tier.label;
  const title = ACH.achievementTierTitle(def.id, tier.value, scope);
  const t = row.querySelector(".ach-title");
  if (title) {
    t.className = "ach-title type-meta";
    t.textContent = title;
    t.title = `Unlocks the title ${title}`;
  }
  if (last) {
    const done = achNode(`<span class="ach-done type-label text-achievement-gold">Complete</span>`);
    row.querySelector(".ach-label").append(done);
  }
  row.title = ACH.describeAchievement(achAward(def, tier.value, scope)).description;
  return row;
}

function achLadder(def, tiers, scope) {
  const ol = achNode(`<ol class="ach-ladder"></ol>`);
  tiers.forEach((t, i) => ol.append(achTierRow(def, t, i, tiers.length, scope)));
  return ol;
}

function achCard(def) {
  const card = achNode(`
    <article class="ach-card rounded-lg border border-outline bg-surface shadow-sm">
      <header class="ach-head">
        <a class="ach-mark achievement-mark"></a>
        <div class="ach-heading">
          <h3 class="ach-name text-prose"><a class="hover:underline"></a></h3>
          <div class="ach-meta type-meta normal-case text-prose-3"></div>
        </div>
      </header>
      <p class="ach-desc type-meta normal-case text-prose-2"></p>
    </article>`);
  card.id = `ach-${def.id}`;
  const href = `/achievements/${def.id}`;
  const mark = card.querySelector(".ach-mark");
  mark.href = href;
  mark.setAttribute("aria-label", def.name);
  mark.append(achSticker(def));
  const name = card.querySelector(".ach-name a");
  name.href = href;
  name.textContent = def.name;
  card.querySelector(".ach-desc").textContent = ACH.achievementRuleText(def.id);

  const meta = card.querySelector(".ach-meta");
  const specialist = def.rule === "badge-level";
  const tierCount = specialist ? Object.values(ACH.SPECIALIST_TIERS).reduce((s, t) => s + t.length, 0) : def.tiers.length;
  meta.append(tierCount === 1 ? "One tier" : `${tierCount} tiers`);
  if (specialist) meta.append(" · one ladder per rarity");
  if (def.rule === "ranked-season") meta.append(" · every season");
  if (def.deferred) {
    // rngdle keeps these defined but does not award them yet, and says why.
    const soon = achNode(`<span class="ach-soon type-label"></span>`);
    soon.textContent = "Not awarded yet";
    soon.title = def.deferred;
    meta.append(" ", soon);
  }

  if (specialist) {
    // Badge Specialist is six ladders, one per rarity, each with its own sticker;
    // the card takes the whole row and sets them side by side.
    card.classList.add("ach-card-wide");
    const box = achNode(`<div class="ach-rarities"></div>`);
    for (const rarity of ACH.RARITY_SCOPES) {
      const tiers = ACH.SPECIALIST_TIERS[rarity];
      const pill = RARITY.getRarityTailwindByTier(rarity);
      const block = achNode(`
        <div class="ach-rarity">
          <div class="ach-rarity-head">
            <span class="ach-rarity-pill type-label ${pill.bgClass} ${pill.textClass} ${pill.borderClass}"></span>
          </div>
        </div>`);
      block.querySelector(".ach-rarity-head").prepend(achSticker(def, { size: "sm", tone: rarity }));
      block.querySelector(".ach-rarity-pill").textContent = `${achCap(rarity)} Badge Specialist`;
      block.title = ACH.achievementRuleText(def.id, rarity);
      block.append(achLadder(def, tiers, rarity));
      box.append(block);
    }
    card.append(box);
  } else if (def.rule === "ranked-season") {
    // Rank: one tier per rarity, the coin in that rarity's colour.
    const ol = achLadder(def, def.tiers, "season-1");
    [...ol.children].forEach((li, i) => {
      li.querySelector(".ach-step").replaceChildren(achSticker(def, { size: "sm", tone: ACH.RARITY_SCOPES[i] }));
      li.classList.add("ach-tier-coin");
    });
    card.append(ol);
  } else {
    card.append(achLadder(def, def.tiers, achScope(def)));
  }
  if (def.rule === "year") {
    card.append(achNode(`<p class="ach-note type-meta normal-case text-prose-3">The title carries the year: rolling it this year earns Class of ${ACH_YEAR}.</p>`));
  }
  if (def.rule === "ranked-season") {
    card.append(achNode(`<p class="ach-note type-meta normal-case text-prose-3">The title carries the season too, as in Mythic · S1.</p>`));
  }
  card.dataset.search = [def.name, ACH.achievementRuleText(def.id), def.id,
    ...(specialist ? Object.values(ACH.SPECIALIST_TIERS).flat() : def.tiers).flatMap(t => [t.label, t.title || ""])].join(" ").toLowerCase();
  return card;
}

let achBuilt = false;
function buildAchievements() {
  if (achBuilt) return;
  achBuilt = true;
  // The filters go on <body>: inside the view they would count as a section of
  // its stack and push the heading down by a gap.
  document.body.append(achNode(achFilters()));

  const defs = ACH.ACHIEVEMENTS;
  let tiers = 0, titles = new Set();
  const list = achEl("ach-sections");
  for (const sec of ACH_SECTIONS) {
    const mine = defs.filter(d => achSection(d) === sec.key);
    if (!mine.length) continue;
    const section = achNode(`
      <section class="ach-section">
        <h2 class="type-subsection-title text-prose"></h2>
        <p class="type-meta normal-case text-prose-3 mt-1 mb-3"></p>
        <div class="ach-grid"></div>
      </section>`);
    section.dataset.section = sec.key;
    section.querySelector("h2").textContent = `${sec.title} · ${mine.length}`;
    section.querySelector("p").textContent = sec.blurb;
    const grid = section.querySelector(".ach-grid");
    for (const def of mine) grid.append(achCard(def));
    list.append(section);
  }
  for (const def of defs) {
    const ladder = def.rule === "badge-level" ? Object.entries(ACH.SPECIALIST_TIERS) : [[achScope(def), def.tiers]];
    for (const [scope, ts] of ladder) for (const t of ts) {
      tiers++;
      const title = ACH.achievementTierTitle(def.id, t.value, scope);
      if (title) titles.add(title);
    }
  }
  achEl("ach-total").textContent = fmt(defs.length);
  achEl("ach-summary").textContent = `${fmt(tiers)} tiers across them, unlocking ${fmt(titles.size)} titles.`;

  const search = achEl("ach-search");
  search.addEventListener("input", () => achFilter(search.value));
}

function achFilter(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const sec of document.querySelectorAll("#ach-sections .ach-section")) {
    let n = 0;
    for (const card of sec.querySelectorAll(".ach-card")) {
      const hit = words.every(w => card.dataset.search.includes(w));
      card.hidden = !hit;
      if (hit) n++;
    }
    sec.hidden = !n;
    shown += n;
  }
  achEl("ach-count").textContent = words.length ? `${shown} of ${ACH.ACHIEVEMENTS.length} achievements` : "";
  achEl("ach-empty").hidden = shown > 0;
}

// showView (ep.js) calls this for /achievements and /achievements/<id>; a known
// id scrolls its card into view and flashes it, as the Badges index does.
function showAchievements(id) {
  buildAchievements();
  const card = id && achEl(`ach-${id}`);
  if (!card) { scrollTo(0, 0); return; }
  if (card.hidden) { achEl("ach-search").value = ""; achFilter(""); }
  requestAnimationFrame(() => {
    card.scrollIntoView({ block: "start" });
    card.classList.add("is-target");
    setTimeout(() => card.classList.remove("is-target"), 1600);
  });
}

// ep.js has already routed by the time this file runs, so a cold load of
// /achievements starts itself.
if (!achEl("view-achievements").hidden) showAchievements((/^\/achievements\/([a-z0-9-]+)\/?$/.exec(location.pathname) || [])[1]);
