// LANTERN TIDE FISHING — 42 Named Fish, 9 Tide Pools, 3 Leviathan Bosses.
// A floating night-market fishing game: cast from the festival pier, hook on
// the flash, reel against the surge (hold SPACE / mouse, release when it runs),
// fill the day ledger, sell at the market stalls, unlock deeper tide pools and
// land the three bell leviathans. Keys: SPACE cast/hook/reel, 1-9 pools,
// L ledger, B shop, M map, P pause. Offline static files, no network.
//
// THE RULE (one sentence, banner in game): release through every surge to
// light a lantern — each lit lantern raises prices x1.10, snap the line and
// they all go dark. Intent cycle per fish: NEXT surge (release, light a
// lantern, price up) THEN dive (reel hard, x1.8 pull, tension already shed).
// The PLAN strip shows the live equation: base coins x size x storm-lantern
// x lit-lanterns = BANK +N, and the snap cost beside it.
import { FISH, POOLS, BOSSES, RARITY, RARITY_COLOR, SHOP, QUESTS } from "./data.js";

console.assert(FISH.length === 42 && POOLS.length === 9 && BOSSES.length === 3,
  "title numbers must sync with data.js");

const cv = document.getElementById("game"), ctx = cv.getContext("2d");
const W = 1280, H = 800, WATER_Y = 430, PANEL_X = 962;
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
let seed = Number(params.get("seed") || 7);
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function rr(a, b) { return a + rnd() * (b - a); }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }

const S = {
  mode: "fight", // idle | cast | wait | bite | fight | caught | dayend
  view: "water", // water | map | shop
  t: 0, day: 1, clock: 17 * 60 + 42, coins: 486, pool: 2,
  caught: [], collection: new Set(), soldToday: 0, totalCaught: 0,
  power: 0, powerDir: 1, bobber: null, biteIn: 0, biteWindow: 0,
  fish: null, fishKg: 0, fishCoins: 0, planMul: 1, lit: 0, dist: 0, tension: 0, stamina: 1,
  surge: 0, surgeIn: 2, dive: 0, reeledSurge: false, reeling: false, msg: "", msgT: 0, splash: [],
  owned: new Set(["lantern"]), bait: 7, paused: false, shake: 0,
  banner: "", bannerT: 0,
};
const rodPower = () => S.owned.has("rod3") ? 1.55 : S.owned.has("rod2") ? 1.25 : 1;
const tensionLimit = () => S.owned.has("line") ? 130 : 100;
const priceMul = () => (S.owned.has("lantern") ? 1.15 : 1) * Math.pow(1.10, S.lit); // storm lantern x lit lanterns
const catchCoins = () => Math.round(S.fish.coins * S.planMul * priceMul());

function say(text, secs = 3.2) { S.msg = text; S.msgT = secs; }
function banner(text) { S.banner = text; S.bannerT = 3.4; }

function rollFish() {
  const poolFish = FISH.filter((f) => f.pool === S.pool);
  const boss = poolFish.find((f) => f.boss);
  const bossChance = S.caught.filter((c) => c.pool === S.pool).length >= 4 ? 0.34 : 0.07;
  if (boss && rnd() < bossChance && !S.collection.has(boss.id)) return boss;
  const weights = poolFish.filter((f) => !f.boss).map((f) =>
    [f, [46, 30, 16, 7, 2.4][f.rarity] * (S.bait > 0 ? 1 + f.rarity * 0.35 : 1)]);
  let total = weights.reduce((a, w) => a + w[1], 0), x = rnd() * total;
  for (const [f, w] of weights) { x -= w; if (x <= 0) return f; }
  return weights[0][0];
}

function startCast() {
  if (S.mode !== "idle") return;
  S.mode = "cast"; S.power = 0; S.powerDir = 1;
  say("Hold SPACE to charge the cast — release to throw!");
}
function releaseCast() {
  const reach = 300 + S.power * 430;
  S.bobber = { x: 300 + reach, y: WATER_Y + 26 + S.power * 90, t: 0 };
  S.mode = "wait";
  S.biteIn = rr(1.2, 3.6) / (S.bait > 0 ? 1.9 : 1);
  if (S.bait > 0) S.bait--;
  splashAt(S.bobber.x, S.bobber.y, 14);
  say(`Cast ${Math.round(8 + S.power * 26)} m into ${POOLS[S.pool].name}…`);
}
function hookFish() {
  const f = rollFish();
  S.fish = f;
  S.fishKg = +(f.kg * rr(0.78, 1.42)).toFixed(1);
  S.planMul = S.fishKg / f.kg;
  S.lit = 0; S.dive = 0;
  S.fishCoins = catchCoins();
  S.dist = rr(16, 26) + f.fight * 9;
  S.tension = 34; S.stamina = 1; S.surge = 0; S.surgeIn = rr(1.4, 2.6);
  S.mode = "fight";
  banner(f.boss ? `⚠ LEVIATHAN — ${f.name} · ${S.fishKg} kg ⚠` : `${f.name} on the line · ${S.fishKg} kg`);
  splashAt(S.bobber.x, S.bobber.y, f.boss ? 46 : 22);
}
const bucketCap = () => 10 + (S.owned.has("boat") ? 20 : 0); // Market Boat Deck: hold +20 fish
function landFish() {
  const f = S.fish;
  const entry = { id: f.id, name: f.name, kg: S.fishKg, coins: S.fishCoins, pool: S.pool, rarity: f.rarity };
  if (S.caught.length >= bucketCap()) { banner(`Bucket full (${bucketCap()}) — sell at the market (B) or buy the Market Boat Deck (+20 hold)`); S.mode = "idle"; S.fish = null; S.lit = 0; return; }
  S.caught.push(entry); S.totalCaught++;
  const isNew = !S.collection.has(f.id);
  S.collection.add(f.id);
  S.mode = "caught"; S.bannerT = 0;
  banner(`${f.boss ? "🏮 LEVIATHAN LANDED" : "LANDED"}: ${f.name} · ${S.fishKg} kg · ${S.fishCoins} coins${isNew ? " · NEW 42-COLLECTION!" : ""}`);
  say(`Catch #${S.totalCaught} counted in today's ledger. Press SPACE to cast again, B to sell.`, 4.5);
  splashAt(430, WATER_Y + 10, 30);
  S.fish = null;
}
function loseFish(why) {
  banner(why === "snap" ? "💥 LINE SNAPPED — it took the lantern bait!" : "It shook the hook and vanished into the tide…");
  S.mode = "idle"; S.fish = null; S.shake = 0.5; S.lit = 0; S.dive = 0; // snap/escape: all lanterns dark
}
function sellAll() {
  if (!S.caught.length) { say("Ledger is empty — catch something first!"); return; }
  const sum = S.caught.reduce((a, c) => a + c.coins, 0);
  S.coins += sum; S.soldToday += sum; S.caught = [];
  banner(`Market stalls paid ${sum} coins — day total ${S.soldToday} / ${QUESTS[S.day - 1].goal}`);
  const next = POOLS.findIndex((p, i) => i > S.pool && S.coins >= p.unlock);
  if (next > 0) say(`New tide pool affordable: ${POOLS[next].name} (key ${next + 1})`, 4.5);
}
function buy(item) {
  if (S.owned.has(item.id) && item.id !== "bait") { say("Already owned."); return; }
  if (S.coins < item.price) { say(`Need ${item.price} coins — sell fish first (B).`); return; }
  S.coins -= item.price;
  if (item.id === "bait") S.bait += 10; else S.owned.add(item.id);
  banner(`Bought ${item.name} for ${item.price} coins`);
}
function splashAt(x, y, n) {
  for (let i = 0; i < n; i++) S.splash.push({ x, y, vx: rr(-90, 90), vy: rr(-190, -40), life: rr(0.35, 0.8) });
}

function update(dt) {
  if (S.paused) return;
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  if (S.bannerT > 0) S.bannerT -= dt;
  if (S.shake > 0) S.shake -= dt;
  S.splash = S.splash.filter((p) => (p.life -= dt) > 0);
  for (const p of S.splash) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; }
  if (!SHOT) {
    S.clock += dt * 1.6; // a festival evening, ~25 min of play per day
    if (S.clock >= (S.owned.has("boat") ? 24 : 23) * 60) { S.mode = "dayend"; } // boat deck: day +60 min
  }
  if (S.mode === "cast") {
    S.power += S.powerDir * dt * 1.15;
    if (S.power > 1) { S.power = 1; S.powerDir = -1; }
    if (S.power < 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.mode === "wait") {
    S.bobber.t += dt; S.biteIn -= dt;
    if (S.biteIn <= 0) { S.mode = "bite"; S.biteWindow = 0.85; banner("❗ BITE — press SPACE NOW!"); }
  } else if (S.mode === "bite") {
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) { S.mode = "idle"; say("Too slow — it stole the bait. Cast again."); }
  } else if (S.mode === "fight" && S.fish) {
    const f = S.fish;
    S.surgeIn -= dt;
    if (S.surgeIn <= 0 && S.dive <= 0) { S.surge = rr(0.9, 1.7); S.reeledSurge = false; S.surgeIn = rr(1.8, 3.4) / f.fight; }
    if (S.surge > 0) {
      if (S.reeling) S.reeledSurge = true;
      S.surge -= dt;
      if (S.surge <= 0) { // THEN dive; clean release lights a lantern (+10% price)
        S.dive = 1.2;
        if (!S.reeledSurge && S.lit < 5) {
          S.lit++; S.fishCoins = catchCoins();
          say(`Lantern ${S.lit}/5 lit — price x1.10, now ${S.fishCoins} coins. Reel the dive x1.8!`, 2.6);
        }
      }
    }
    if (S.dive > 0) S.dive -= dt;
    const surging = S.surge > 0;
    if (S.reeling) {
      S.dist -= dt * 3.4 * rodPower() * (surging ? 0.25 : S.dive > 0 ? 1.8 : 1); // dive: x1.8 pull
      S.tension += dt * (surging ? 46 : 17) * f.fight;
      S.stamina -= dt * 0.045 * rodPower();
    } else {
      S.tension -= dt * 30;
      S.dist += dt * (surging ? 2.6 * f.fight : 0.35);
      S.stamina -= dt * 0.012;
    }
    if (surging && Math.random() < dt * 6) splashAt(fishX(), fishY(), 5);
    S.tension = Math.max(0, S.tension);
    if (S.tension >= tensionLimit()) loseFish("snap");
    else if (S.dist >= 46) loseFish("escape");
    else if (S.dist <= 0 || S.stamina <= 0) landFish();
  }
}
function fishX() { return 360 + S.dist * 13.5; }
function fishY() { return WATER_Y + 66 + Math.sin(S.t * 2.1) * 16 + (S.surge > 0 ? -26 : 0); }

// ---------- drawing helpers ----------
function rrPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(x, y, w, h, fill = "rgba(10,32,47,0.88)", stroke = "#e9c46a") {
  rrPath(x, y, w, h, 12); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(str, x, y, size = 15, color = "#fdf6e3", align = "left", bold = false) {
  ctx.font = `${bold ? "800 " : "600 "}${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(str, x, y);
}
const fmt = (n) => n.toLocaleString("en-US");
function bigText(str, x, y, size, color, align = "center") {
  ctx.font = `800 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(6,24,36,0.92)"; ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function bar(x, y, w, h, frac, color, bg = "rgba(255,255,255,0.16)") {
  rrPath(x, y, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
  if (frac > 0) { rrPath(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fillStyle = color; ctx.fill(); }
}
function lantern(x, y, r, color, glow = 0.5) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r * 4.2);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(255,180,80,0)");
  ctx.globalAlpha = glow; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 4.2, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(120,40,20,0.55)"; ctx.lineWidth = 1;
  for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(x, y, r * 0.82 * Math.abs(k) + 1.5, r, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = "#7a2e1d"; ctx.fillRect(x - r * 0.4, y - r - 3, r * 0.8, 4); ctx.fillRect(x - r * 0.4, y + r - 1, r * 0.8, 4);
  ctx.strokeStyle = "#e63946"; ctx.beginPath(); ctx.moveTo(x, y + r + 3); ctx.lineTo(x, y + r + 13); ctx.stroke();
}
function drawFishShape(x, y, len, body, fin, flip = 1, boss = false, name = "") {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  const hgt = len * (boss ? 0.30 : 0.32);
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath(); ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * 0.85, -len * 0.66, -hgt * 0.2);
  ctx.quadraticCurveTo(-len * 0.6, 0, -len * 0.66, hgt * 0.2);
  ctx.quadraticCurveTo(-len * 0.72, hgt * 0.85, -len * 0.42, 0); ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -hgt, 0, hgt);
  g.addColorStop(0, fin); g.addColorStop(0.45, body); g.addColorStop(1, "#10384a");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt, len * 0.34, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.52, 0, len * 0.34, hgt * 0.42);
  ctx.quadraticCurveTo(-len * 0.1, hgt, -len * 0.46, 0); ctx.fill();
  // scales arcs
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) for (let j = -1; j <= 1; j++) {
    ctx.beginPath(); ctx.arc(-len * 0.28 + i * len * 0.13, j * hgt * 0.34, len * 0.07, -0.9, 0.9); ctx.stroke();
  }
  // dorsal + pectoral fins
  ctx.fillStyle = fin;
  ctx.beginPath(); ctx.moveTo(-len * 0.18, -hgt * 0.72);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 1.35, len * 0.2, -hgt * 0.55);
  ctx.quadraticCurveTo(0, -hgt * 0.5, -len * 0.18, -hgt * 0.72); ctx.fill();
  ctx.beginPath(); ctx.moveTo(len * 0.08, hgt * 0.3);
  ctx.quadraticCurveTo(-len * 0.08, hgt * 0.95, len * 0.22, hgt * 0.62); ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = "rgba(10,30,40,0.5)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(len * 0.26, 0, hgt * 0.52, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.18, len * 0.028 + 1.5, 0, 7); ctx.fill();
  ctx.fillStyle = "#10222e"; ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.18, len * 0.015 + 1, 0, 7); ctx.fill();
  ctx.strokeStyle = "#10222e"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.1, len * 0.05, 0.4, 2.4); ctx.stroke();
  if (boss) { // bell crown + lantern lure
    ctx.fillStyle = "#ffd166";
    for (let i = -1; i <= 1; i++) {
      const bx = len * 0.3 + i * len * 0.13, by = -hgt * 0.78 - Math.abs(i) * -4;
      ctx.beginPath(); ctx.arc(bx, by, len * 0.045, Math.PI, 0); ctx.fill();
      ctx.fillRect(bx - len * 0.045, by, len * 0.09, 3);
    }
    lantern(len * 0.55, -hgt * 0.85, len * 0.07, "#ffb703", 0.85);
    ctx.strokeStyle = "rgba(255,209,102,0.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(len * 0.4, -hgt * 0.5);
    ctx.quadraticCurveTo(len * 0.58, -hgt * 1.05, len * 0.55, -hgt * 0.85); ctx.stroke();
  }
  ctx.restore();
  if (name) bigText(name, x, y - hgt - 16, boss ? 25 : 13, "#ffd166");
}

function drawScene() {
  const pool = POOLS[S.pool];
  // dusk sky
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, "#2b2d5c"); sky.addColorStop(0.45, "#7b3f6d");
  sky.addColorStop(0.78, "#e76f51"); sky.addColorStop(1, "#f4a261");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_X, WATER_Y);
  // sun + moon + stars
  const sunG = ctx.createRadialGradient(790, 392, 4, 790, 392, 130);
  sunG.addColorStop(0, "rgba(255,220,150,0.95)"); sunG.addColorStop(1, "rgba(255,160,80,0)");
  ctx.fillStyle = sunG; ctx.beginPath(); ctx.arc(790, 392, 130, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffe8b3"; ctx.beginPath(); ctx.arc(790, 392, 34, 0, 7); ctx.fill();
  ctx.fillStyle = "#fdf6e3"; ctx.beginPath(); ctx.arc(120, 86, 21, 0, 7); ctx.fill();
  ctx.fillStyle = "#3a3568"; ctx.beginPath(); ctx.arc(132, 80, 18, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 46; i++) { const x = (i * 173) % PANEL_X, y = (i * 67) % 210; ctx.fillRect(x, y, 2, 2); }
  // far hills + pagoda silhouette
  ctx.fillStyle = "#4a3260";
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= PANEL_X; x += 60) ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.011 + S.pool) * 34 - (x > 560 && x < 760 ? 42 : 0));
  ctx.lineTo(PANEL_X, WATER_Y); ctx.fill();
  ctx.fillStyle = "#37264c";
  for (let i = 0; i < 4; i++) { const w = 74 - i * 14, y = 318 - i * 26; ctx.fillRect(648 - w / 2, y, w, 9); ctx.fillRect(648 - w / 4, y + 9, w / 2, 17); }
  lantern(648, 300, 7, "#ffd166", 0.8);
  // water
  const wat = ctx.createLinearGradient(0, WATER_Y, 0, H);
  wat.addColorStop(0, "#1d7a8c"); wat.addColorStop(0.35, "#14607a"); wat.addColorStop(1, "#0a2e44");
  ctx.fillStyle = wat; ctx.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  // sun path + light rays
  ctx.fillStyle = "rgba(255,190,110,0.20)";
  ctx.beginPath(); ctx.moveTo(748, WATER_Y); ctx.lineTo(832, WATER_Y); ctx.lineTo(900, H); ctx.lineTo(680, H); ctx.fill();
  ctx.fillStyle = "rgba(160,230,255,0.07)";
  for (let i = 0; i < 5; i++) {
    const x = 180 + i * 170 + Math.sin(S.t * 0.4 + i) * 8;
    ctx.beginPath(); ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 46, WATER_Y); ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H); ctx.fill();
  }
  // waves
  ctx.strokeStyle = "rgba(220,245,255,0.5)"; ctx.lineWidth = 2;
  for (let r = 0; r < 6; r++) {
    ctx.beginPath();
    for (let x = 0; x <= PANEL_X; x += 14) {
      const y = WATER_Y + 12 + r * 52 + Math.sin(x * 0.045 + S.t * 1.7 + r * 1.7) * 3.4;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.globalAlpha = 0.55 - r * 0.07; ctx.stroke(); ctx.globalAlpha = 1;
  }
  // ambient fish silhouettes
  for (let i = 0; i < 7; i++) {
    const fx = ((i * 211 + S.t * (14 + i * 3)) % (PANEL_X + 160)) - 80;
    const fy = WATER_Y + 120 + (i % 4) * 62 + Math.sin(S.t + i * 2) * 7;
    ctx.globalAlpha = 0.4;
    drawFishShape(fx, fy, 54 + (i % 3) * 22, "#0e4258", "#17617d", i % 2 ? -1 : 1);
    ctx.globalAlpha = 1;
  }
  // seaweed + coral + treasure chest on the bed
  for (let i = 0; i < 12; i++) {
    const x = 40 + i * 82, sway = Math.sin(S.t * 1.3 + i) * 9;
    ctx.strokeStyle = i % 3 ? "#1e7a5a" : "#e76f8a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, H - 6);
    ctx.quadraticCurveTo(x + sway, H - 108, x + sway * 1.7, H - 104 - (i % 4) * 18); ctx.stroke();
  }
  ctx.fillStyle = "#6b4226"; rrPath(846, H - 52, 62, 40, 6); ctx.fill();
  ctx.fillStyle = "#8a5a33"; rrPath(846, H - 110, 62, 18, 8); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.fillRect(870, H - 98, 14, 16);
  lantern(877, H - 84, 8, "#ffd166", 0.55);
  drawMarketPier();
  drawBoatAndAngler();
  // line + bobber + hooked fish
  const rodTip = { x: 478, y: 238 };
  if (S.mode === "fight" && S.fish) {
    const fx = fishX(), fy = fishY();
    const f = S.fish, len = f.boss ? 285 : 120 + f.kg * 16;
    drawFishShape(fx, fy, len, f.body, f.fin, -1, f.boss, f.boss ? f.name : "");
    // Hooked fish faces left (flip -1): head/mouth at fx - len*0.47, tail at
    // the right. The line must end at the MOUTH, drawn over the fish so the
    // hook point stays visible.
    const mouthX = fx - len * 0.40, mouthY = fy + len * 0.015;
    ctx.strokeStyle = S.surge > 0 ? "#ff5964" : "#fdf6e3"; ctx.lineWidth = S.surge > 0 ? 3 : 2.2;
    ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + mouthX) / 2, Math.min(rodTip.y, mouthY) - 30 - S.tension * 0.3, mouthX, mouthY);
    ctx.stroke();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(mouthX + 3, mouthY + 4, 6, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
    // splash crown
    ctx.strokeStyle = "rgba(240,252,255,0.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(fx, WATER_Y + 16, len * 0.34, 12, 0, 0, 7); ctx.stroke();
  } else if (S.bobber && (S.mode === "wait" || S.mode === "bite")) {
    const bobY = S.bobber.y + Math.sin(S.t * 3) * 4 + (S.mode === "bite" ? 10 : 0);
    ctx.strokeStyle = "#fdf6e3"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + S.bobber.x) / 2, rodTip.y + 90, S.bobber.x, bobY); ctx.stroke();
    ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(S.bobber.x, bobY, 9, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(S.bobber.x, bobY - 4, 5.5, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(240,252,255,0.75)";
    ctx.beginPath(); ctx.ellipse(S.bobber.x, WATER_Y + 14, 34 + Math.sin(S.t * 4) * 6, 8, 0, 0, 7); ctx.stroke();
    if (S.mode === "bite") text("❗", S.bobber.x, bobY - 34, 34, "#ffd166", "center", true);
  }
  // splash particles
  ctx.fillStyle = "rgba(240,252,255,0.92)";
  for (const p of S.splash) { ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, 7); ctx.fill(); }
  // pool name plate
  if (S.view === "water") {
    panel(18, WATER_Y + 196, 212, 56, "rgba(8,30,44,0.82)");
    text(`POOL ${S.pool + 1}/9 · ${pool.name}`, 30, WATER_Y + 220, pool.name.length > 18 ? 11.5 : 13.5, "#ffd166", "left", true);
    text(`${pool.depth} deep · boss pool`, 30, WATER_Y + 241, 12, "#cfe3ea");
  }
}

function drawMarketPier() {
  // wooden pier with floating night-market stalls (left)
  ctx.fillStyle = "#5d3a22";
  for (const x of [26, 96, 166, 236, 306]) ctx.fillRect(x, WATER_Y + 26, 14, 190);
  ctx.fillStyle = "#7a4b2a"; ctx.fillRect(0, WATER_Y + 8, 352, 20);
  ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 2;
  for (let x = 8; x < 352; x += 34) { ctx.beginPath(); ctx.moveTo(x, WATER_Y + 8); ctx.lineTo(x, WATER_Y + 28); ctx.stroke(); }
  // stalls with striped awnings + goods
  const stalls = [[8, "#e63946", "FISH"], [118, "#2a9d8f", "BAIT"], [228, "#f4a261", "TEA"]];
  for (const [x, color, label] of stalls) {
    ctx.fillStyle = "#4a2e1b"; ctx.fillRect(x + 6, WATER_Y - 62, 8, 70); ctx.fillRect(x + 88, WATER_Y - 62, 8, 70);
    ctx.fillStyle = "#6b4226"; ctx.fillRect(x, WATER_Y - 26, 102, 34);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "#fdf6e3" : color; ctx.beginPath(); ctx.moveTo(x - 4 + i * 18, WATER_Y - 62); ctx.lineTo(x + 14 + i * 18, WATER_Y - 62); ctx.lineTo(x + 8 + i * 18, WATER_Y - 88); ctx.lineTo(x + 2 + i * 18, WATER_Y - 88); ctx.fill(); }
    
    for (let i = 0; i < 4; i++) drawFishShape(x + 20 + i * 22, WATER_Y - 14, 26, ["#e8873a", "#4f86c6", "#e76f51", "#8ecae6"][i], "#ffd166", 1);
    lantern(x + 14, WATER_Y - 104, 10, "#ffb703", 0.6);
    lantern(x + 88, WATER_Y - 104, 10, "#ff8fa3", 0.6);
  }
  // Stall labels are drawn last (end of drawMarketPier) so crates/boat-side
  // props can never clip them — FISH must read whole, not "SH".
  // lantern strings across the sky
  for (const [y0, sag] of [[120, 54], [176, 66]]) {
    ctx.strokeStyle = "rgba(20,16,40,0.75)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, y0);
    ctx.quadraticCurveTo(PANEL_X / 2, y0 + sag * 2, PANEL_X, y0 - 26); ctx.stroke();
    const cols = ["#ffb703", "#ff8fa3", "#ffd166", "#90e0ef", "#ff9e5e"];
    for (let i = 1; i < 13; i++) {
      const u = i / 13;
      const x = u * PANEL_X, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (y0 + sag * 2) + u * u * (y0 - 26);
      lantern(x, y + 15 + Math.sin(S.t * 1.6 + i * 1.3) * 2.4, 10.5, cols[i % 5], 0.5);
    }
  }
  // crates, barrels, cat
  ctx.fillStyle = "#8a5a33"; rrPath(14, WATER_Y - 34, 40, 26, 3); ctx.fill(); rrPath(22, WATER_Y - 58, 34, 24, 3); ctx.fill();
  ctx.fillStyle = "#5d3a22"; ctx.beginPath(); ctx.ellipse(330, WATER_Y - 12, 15, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#2b2d42";
  ctx.beginPath(); ctx.ellipse(286, WATER_Y - 2, 17, 10, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(272, WATER_Y - 14, 9, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(266, WATER_Y - 20); ctx.lineTo(264, WATER_Y - 30); ctx.lineTo(272, WATER_Y - 22); ctx.fill();
  ctx.beginPath(); ctx.moveTo(276, WATER_Y - 22); ctx.lineTo(280, WATER_Y - 31); ctx.lineTo(282, WATER_Y - 20); ctx.fill();
  ctx.strokeStyle = "#2b2d42"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(302, WATER_Y - 4); ctx.quadraticCurveTo(318, WATER_Y - 22, 312, WATER_Y - 34); ctx.stroke();
  // stall labels on top of everything on the pier
  for (const [x, , label] of stalls) { panel(x + 18, WATER_Y - 52, 66, 20, "rgba(8,26,40,0.95)", "#ffd166"); text(label, x + 51, WATER_Y - 37, 13, "#ffd166", "center", true); }
}

function drawBoatAndAngler() {
  // big festival fishing boat center-left, angler leaning into the fight
  const bx = 292, by = WATER_Y + 34 + Math.sin(S.t * 1.4) * 3;
  ctx.fillStyle = "#7a2e1d";
  ctx.beginPath(); ctx.moveTo(bx - 128, by - 26); ctx.lineTo(bx + 140, by - 26);
  ctx.quadraticCurveTo(bx + 108, by + 34, bx + 40, by + 42);
  ctx.lineTo(bx - 70, by + 42); ctx.quadraticCurveTo(bx - 118, by + 30, bx - 128, by - 26); ctx.fill();
  ctx.fillStyle = "#a44a2a"; ctx.fillRect(bx - 128, by - 34, 268, 12);
  ctx.fillStyle = "#ffd166"; ctx.font = "800 15px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText("🏮 NINE BELLS 🏮", bx + 4, by + 12);
  // mast + sail lanterns
  ctx.strokeStyle = "#4a2e1b"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(bx - 66, by - 30); ctx.lineTo(bx - 66, by - 196); ctx.stroke();
  ctx.fillStyle = "rgba(253,246,227,0.92)";
  ctx.beginPath(); ctx.moveTo(bx - 60, by - 192); ctx.quadraticCurveTo(bx + 2, by - 150, bx - 60, by - 96); ctx.fill();
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(bx - 34, by - 146, 15, 0, 7); ctx.fill();
  text("魚", bx - 34, by - 140, 17, "#fdf6e3", "center", true);
  for (let i = 0; i < 4; i++) lantern(bx - 110 + i * 66, by - 58 - (i % 2) * 12, 11, ["#ffb703", "#ff8fa3", "#ffd166", "#90e0ef"][i], 0.65);
  // angler: big, hat, leaning back against tension
  const lean = S.mode === "fight" ? Math.min(0.34, S.tension / 320) : 0.06;
  const ax = bx + 62, ay = by - 34;
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(-lean); ctx.scale(1.22, 1.22);
  ctx.strokeStyle = "#264653"; ctx.lineWidth = 13; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-16, -52); ctx.stroke();       // legs
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(20, -50); ctx.stroke();
  ctx.fillStyle = "#c1121f";                                                    // torso coat
  ctx.beginPath(); ctx.moveTo(-13, -44); ctx.lineTo(17, -44); ctx.lineTo(24, -108);
  ctx.quadraticCurveTo(10, -118, -4, -108); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fdf6e3"; ctx.beginPath(); ctx.moveTo(2, -108); ctx.lineTo(14, -108); ctx.lineTo(8, -84); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.fillRect(-4, -66, 26, 8);                      // sash
  ctx.strokeStyle = "#f2c19b"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(10, -98); ctx.lineTo(48, -118); ctx.stroke();     // arms to rod
  ctx.beginPath(); ctx.moveTo(10, -92); ctx.lineTo(40, -104); ctx.stroke();
  ctx.fillStyle = "#f2c19b"; ctx.beginPath(); ctx.arc(14, -122, 15, 0, 7); ctx.fill(); // head
  ctx.fillStyle = "#e9c46a"; ctx.beginPath(); ctx.ellipse(14, -134, 30, 8, -0.12, 0, 7); ctx.fill(); // straw hat
  ctx.beginPath(); ctx.arc(14, -136, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#e63946"; ctx.fillRect(-2, -142, 32, 6);
  // rod, bent by tension
  const bend = S.mode === "fight" ? 26 + S.tension * 0.55 : 8;
  ctx.strokeStyle = "#4a2e1b"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(34, -110);
  ctx.quadraticCurveTo(96, -168 - bend * 0.4, 62 + 62, -216 + bend * 0.55); ctx.stroke();
  ctx.restore();
  // bucket of caught fish on deck
  ctx.fillStyle = "#38618c"; rrPath(bx + 96, by - 58, 36, 26, 4); ctx.fill();
  if (S.caught.length) drawFishShape(bx + 114, by - 62, 40, S.caught[S.caught.length - 1].rarity >= 3 ? "#d18cff" : "#e8873a", "#ffd166", 1);
  panel(bx + 62, by - 96, 104, 20, "rgba(8,26,40,0.92)", "#ffd166"); text(`${S.caught.length}/${bucketCap()} in bucket`, bx + 114, by - 82, 12, "#fdf6e3", "center", true);
}

// Unique lane rule, topmost in every frame. It is the real priceMul mechanic:
// owning the Storm Lantern multiplies every fish price by 1.15 (see priceMul),
// and a snapped line loses the fish, so the payout is 0.
const RULE_BANNER = "RELEASE THROUGH EVERY SURGE TO LIGHT A LANTERN: +10% PRICE EACH \u2014 SNAP = ALL DARK, PAYS 0";
function drawRuleBanner() {
  panel(0, 0, W, 38, "rgba(58,16,32,0.97)", "#ffd166");
  text(RULE_BANNER, W / 2, 26, 19.5, "#ffe8b3", "center", true);
}
// Content counts, derived from data.js so the footer can never drift:
// FISH 42, BOSSES 3, POOLS 9, SHOP 6, QUESTS (days) 3.
function drawFooter() {
  panel(0, H - 42, PANEL_X, 42, "rgba(8,24,38,0.97)", "#e9c46a");
  text(`${FISH.length} SPECIES \u00b7 ${BOSSES.length} BOSSES \u00b7 ${POOLS.length} POOLS \u00b7 ${SHOP.length} SHOP ITEMS \u00b7 ${QUESTS.length} DAYS`,
    PANEL_X / 2, H - 14, 20, "#ffd166", "center", true);
}
// Counted PLAN for the fish on the line. The equation uses the exact factors
// that produced fishCoins: base coins x size multiplier x lantern priceMul.
// Cover check: 2,400 x (44.6/38) x 1.15 x 1.10^2 = 3,920 coins.
function drawPlanStrip() {
  const f = S.fish;
  panel(18, 144, PANEL_X - 36, 58, "rgba(8,26,40,0.94)", "#ffd166");
  text(`PLAN: ${S.fishKg} KG \u00b7 ${fmt(f.coins)}c \u00d7 ${S.planMul.toFixed(3)} SIZE \u00d7 1.15 STORM \u00d7 ${Math.pow(1.10, S.lit).toFixed(2)} LIT\u00d7${S.lit} = ${fmt(S.fishCoins)}c`,
    PANEL_X / 2, 170, 24, "#fdf6e3", "center", true);
  text(`TENSION ${Math.round(S.tension)}% \u2192 BANK +${fmt(S.fishCoins)}c IF LANDED \u00b7 LINE SNAPS = LOSE 0c`,
    PANEL_X / 2, 194, 18.5, "#8ee6a0", "center", true);
}
// Giant counted numbers on the fish body + NEXT/THEN intent under it.
function drawFightOverlay() {
  const fx = fishX(), fy = fishY();
  bigText(`${S.fishKg} KG`, fx, fy - 6, 47, "#ffffff");
  bigText(`+${fmt(S.fishCoins)}c`, fx, fy + 42, 43, "#ffd166");
  panel(330, 578, 602, 44, "rgba(58,16,32,0.94)", "#ff5964");
  text(`NEXT \u25b8 SURGE: TENSION ${Math.round(S.tension)}% \u2192 ${tensionLimit()}% IF YOU HOLD`,
    631, 596, 17.5, "#ffb4a2", "center", true);
  text(`THEN \u25b8 RELEASE = LIT +10% \u00b7 REEL DIVE x1.8 \u00b7 HOLD = SNAP 0`,
    631, 616, 17.5, "#8ee6a0", "center", true);
}
// Chain strip for map/shop frames, numbers synced to the cover/boss shots:
// cover boss 44.6 kg lit x2, next boss 74.9 kg lit x3; exact planMul = kg/base kg.
function drawChainStrip() {
  const cover = Math.round(BOSSES[0].coins * (44.6 / BOSSES[0].kg) * 1.15 * Math.pow(1.10, 2));
  const next = Math.round(BOSSES[1].coins * (74.9 / BOSSES[1].kg) * 1.15 * Math.pow(1.10, 3));
  panel(90, 660, 800, 42, "rgba(8,26,40,0.94)", "#ffd166");
  text(`CHAIN: CATCH 44.6 KG \u2192 BANK +${fmt(cover)}c \u2192 UPGRADE ROD/BAIT \u2192 BOSS 74.9 KG +${fmt(next)}c`,
    490, 687, 18.5, "#fdf6e3", "center", true);
}
function drawHUD() {
  drawRuleBanner();
  panel(0, 38, W, 56, "rgba(8,24,38,0.94)", "#e9c46a");
  text("🏮 LANTERN TIDE FISHING", 18, 68, 20, "#ffd166", "left", true);
  text("42 fish \u00b7 9 pools \u00b7 3 leviathans", 18, 86, 12, "#9fc6d8");
  const hh = Math.floor(S.clock / 60), mm = Math.floor(S.clock % 60);
  const items = [
    [`Day ${S.day} \u00b7 ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`, "#fdf6e3"],
    [`🪙 ${S.coins} coins`, "#ffd166"],
    [`🎣 Caught ${S.totalCaught} \u00b7 bucket ${S.caught.length}`, "#8ee6a0"],
    [`📖 Collection ${S.collection.size}/42`, "#6ec6ff"],
    [`🪱 Bait \u00d7${S.bait}`, "#ffb4a2"],
  ];
  let x = 352;
  for (const [s, c] of items) { text(s, x, 72, 16.5, c, "left", true); x += ctx.measureText(s).width + 34; }
  const fighting = S.view === "water" && S.mode === "fight" && S.fish;
  if (S.view === "water") {
    // quest strip
    panel(18, 102, 560, 34, "rgba(8,30,44,0.85)");
    const bucketNow = S.caught.reduce((a2, c) => a2 + c.coins, 0);
    text(`\u2b50 Day ${S.day} target ${QUESTS[S.day - 1].goal}c \u00b7 sold ${S.soldToday} + bucket ${bucketNow} = ${S.soldToday + bucketNow}c${S.soldToday + bucketNow >= QUESTS[S.day - 1].goal ? " \u2713 WINNING DAY" : ""}`, 32, 124, 15, "#fdf6e3", "left", true);
  }
  if (fighting) {
    drawPlanStrip();
    drawFightOverlay();
  } else if (S.view === "water" && S.bannerT > 0) {
    ctx.font = "800 21px Georgia, serif";
    const w = ctx.measureText(S.banner).width + 44;
    panel((PANEL_X - w) / 2, 144, w, 42, "rgba(58,16,32,0.92)", "#ffd166");
    text(S.banner, PANEL_X / 2, 172, 21, "#ffe8b3", "center", true);
    if (S.msgT > 0) {
      panel(238, 194, 500, 32, "rgba(8,30,44,0.85)", "#6ec6ff");
      text(S.msg, 488, 215, 14.5, "#dff3ff", "center");
    }
  }
  if (S.view === "water") {
    drawFightBar();
    drawPoolChips();
  } else {
    drawChainStrip();
  }
  drawFooter();
}
function drawFightBar() {
  panel(238, 626, 700, 84, "rgba(8,26,40,0.92)");
  if (S.mode === "fight" && S.fish) {
    const f = S.fish, surging = S.surge > 0;
    text(surging ? "⚠ IT SURGES — RELEASE THE REEL!" : "HOLD SPACE / MOUSE TO REEL — ease off on the surge",
      588, 652, 17, surging ? "#ff5964" : "#8ee6a0", "center", true);
    text(`LINE TENSION ${Math.round(S.tension)}%`, 262, 678, 14, "#fdf6e3", "left", true);
    bar(430, 666, 330, 16, S.tension / tensionLimit(),
      S.tension > 78 ? "#ff5964" : S.tension > 52 ? "#ffb703" : "#2a9d8f");
    text(`limit ${tensionLimit()}%`, 770, 678, 13, "#9fc6d8");
    text(`${f.name} · ${S.fishKg} kg · ${fmt(S.fishCoins)}c`, 262, 700, 14.5, RARITY_COLOR[f.rarity], "left", true);
    text(`distance ${S.dist.toFixed(1)} m`, 596, 700, 14, "#fdf6e3");
    text("fish stamina", 700, 700, 13, "#9fc6d8");
    bar(792, 688, 120, 12, S.stamina, "#6ec6ff");
  } else if (S.mode === "cast") {
    text("CAST POWER — release SPACE to throw!", 588, 654, 18, "#ffd166", "center", true);
    bar(330, 666, 516, 20, S.power, S.power > 0.82 ? "#ff5964" : "#ffb703");
    text(`reach ≈ ${Math.round(8 + S.power * 26)} m`, 588, 700, 14, "#fdf6e3", "center");
  } else if (S.mode === "bite") {
    text("❗ BITE! PRESS SPACE TO HOOK IT ❗", 588, 664, 24, "#ffd166", "center", true);
    bar(380, 680, 416, 14, S.biteWindow / 0.85, "#ff5964");
  } else if (S.mode === "wait") {
    text("Bobber out… watch the lantern ripple. Glowworm bait bites faster.", 588, 662, 16, "#dff3ff", "center");
    text(`Pool ${S.pool + 1}: ${POOLS[S.pool].name} · ${FISH.filter((f) => f.pool === S.pool).length} species here`, 588, 690, 14, "#9fc6d8", "center");
  } else if (S.mode === "dayend") {
    text("🌙 The festival closes. Press SPACE for the next day — ledger sells itself.", 588, 670, 17, "#ffd166", "center", true);
  } else {
    text("SPACE cast · 1–9 tide pools · M map · B market shop · L ledger", 588, 658, 17, "#fdf6e3", "center", true);
    text("Land 4 fish in a boss pool to draw its leviathan out. Sell the bucket before 23:00.", 588, 686, 14, "#9fc6d8", "center");
  }
}
function drawPoolChips() {
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 105, y = 718;
    const unlocked = S.coins >= POOLS[i].unlock || i <= S.pool;
    panel(x, y, 100, 34, i === S.pool ? "rgba(122,46,29,0.95)" : "rgba(8,30,44,0.88)",
      i === S.pool ? "#ffd166" : "#3d6b7a");
    text(`${i + 1} ${POOLS[i].name.split(" ")[0]}${FISH.some((f) => f.pool === i && f.boss) ? " 👹" : ""}`,
      x + 50, y + 16, 12.5, unlocked ? "#fdf6e3" : "#7d99a8", "center", true);
    text(unlocked ? POOLS[i].depth : `🔒 ${POOLS[i].unlock}🪙`, x + 50, y + 31, 11.5, "#ffd166", "center");
  }
}

function drawLedger() {
  panel(PANEL_X + 10, 102, W - PANEL_X - 20, 612, "rgba(253,246,227,0.97)", "#b08968");
  const x = PANEL_X + 28;
  text("📒 TODAY'S LEDGER", x, 132, 19, "#5d3a22", "left", true);
  text(`Day ${S.day} · ${POOLS[S.pool].name}`, x, 152, 12.5, "#8a6d4b");
  const bucketValue = S.caught.reduce((a, c) => a + c.coins, 0);
  text(`${S.caught.length} fish in bucket`, x, 176, 15, "#264653", "left", true);
  text(`${bucketValue} 🪙`, W - 28, 176, 16, "#b5651d", "right", true);
  let y = 202;
  const rows = S.caught.slice(-9);
  if (!rows.length) text("— nothing yet, cast! —", x, y + 8, 14, "#8a6d4b");
  for (const c of rows) {
    const f = FISH[c.id];
    drawFishShape(x + 24, y + 2, 44, f.body, f.fin, 1, f.boss);
    text(c.name.length > 24 ? c.name.slice(0, 23) + "…" : c.name, x + 54, y - 2, 13.5, "#264653", "left", true);
    text(`${c.kg} kg · ${RARITY[c.rarity]}`, x + 54, y + 14, 11.5, "#8a6d4b");
    text(`${c.coins}🪙`, W - 28, y + 6, 14, "#b5651d", "right", true);
    y += 40;
  }
  y = Math.min(Math.max(y + 6, 554), 582);
  ctx.strokeStyle = "#d9c7a7"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(W - 28, y); ctx.stroke();
  text("MARKET PRICES TODAY", x, y + 24, 14.5, "#5d3a22", "left", true);
  const here = FISH.filter((f) => f.pool === S.pool).slice(0, 4);
  here.forEach((f, i) => {
    const yy = y + 48 + i * 27;
    drawFishShape(x + 18, yy - 4, 34, f.body, f.fin, 1, f.boss);
    text(f.name.length > 22 ? f.name.slice(0, 21) + "…" : f.name, x + 42, yy, 12.5, "#264653");
    text(`~${Math.round(f.coins * priceMul())}🪙`, W - 28, yy, 12.5, "#b5651d", "right", true);
  });
  panel(x - 4, 722, W - PANEL_X - 44, 56, "#7a2e1d", "#ffd166");
  text(`B — SELL BUCKET · ${bucketValue} 🪙`, (PANEL_X + W) / 2, 757, 16, "#ffe8b3", "center", true);
}

function drawMap() {
  panel(90, 108, 800, 540, "rgba(8,30,44,0.96)", "#e9c46a");
  text("🗺 THE NINE TIDE POOLS", 490, 138, 27, "#ffd166", "center", true);
  text("Keys 1–9 travel · 👹 = leviathan boss pool · land 4 fish there to draw it out", 490, 164, 14.5, "#cfe3ea", "center");
  POOLS.forEach((p, i) => {
    const x = 128 + (i % 3) * 258, y = 190 + Math.floor(i / 3) * 148;
    const unlocked = S.coins >= p.unlock || i <= S.pool;
    const species = FISH.filter((f) => f.pool === i);
    const got = species.filter((f) => S.collection.has(f.id)).length;
    panel(x, y, 238, 132, i === S.pool ? "rgba(122,46,29,0.95)" : "rgba(16,56,74,0.95)",
      i === S.pool ? "#ffd166" : "#3d6b7a");
    text(`${i + 1}. ${p.name}`, x + 14, y + 28, 15.5, "#fdf6e3", "left", true);
    text(`${p.depth} · ${species.length} species · caught ${got}/${species.length}`, x + 14, y + 50, 12.5, "#9fc6d8");
    text(p.note, x + 14, y + 70, 12, "#cfe3ea");
    species.slice(0, 5).forEach((f, j) =>
      drawFishShape(x + 30 + j * 44, y + 100, 40, f.body, f.fin, 1, f.boss));
    text(unlocked ? (i === S.pool ? "● YOU ARE HERE" : "press " + (i + 1) + " to sail") : `🔒 unlock ${p.unlock} 🪙`,
      x + 14, y + 124, 12.5, unlocked ? "#8ee6a0" : "#ffb4a2", "left", true);
  });
  text("M / ESC — back to the water", 490, 638, 14, "#9fc6d8", "center");
}
function drawShop() {
  panel(90, 108, 800, 540, "rgba(253,246,227,0.98)", "#b08968");
  text("🏮 FLOATING NIGHT MARKET", 490, 140, 28, "#7a2e1d", "center", true);
  text(`You hold ${S.coins} 🪙 · bucket worth ${S.caught.reduce((a, c) => a + c.coins, 0)} 🪙 (press B in shop to sell first)`,
    490, 168, 15, "#5d3a22", "center");
  SHOP.forEach((item, i) => {
    const x = 128 + (i % 2) * 392, y = 196 + Math.floor(i / 2) * 128;
    const owned = S.owned.has(item.id) && item.id !== "bait";
    panel(x, y, 372, 112, owned ? "rgba(217,237,146,0.55)" : "rgba(255,255,255,0.75)", "#b08968");
    text(`${i + 1}. ${item.name}`, x + 16, y + 32, 16.5, "#264653", "left", true);
    text(item.desc, x + 16, y + 56, 13.5, "#8a6d4b");
    text(owned ? "✓ OWNED" : `${item.price} 🪙 — press ${i + 1} to buy`, x + 16, y + 88, 15,
      owned ? "#2a7a3a" : "#b5651d", "left", true);
    lantern(x + 336, y + 44, 15, ["#ffb703", "#ff8fa3", "#90e0ef", "#ffd166", "#ff9e5e", "#8ee6a0"][i], 0.5);
  });
  text("B / ESC — back to the water · selling is free, prices +15% with the Storm Lantern", 490, 638, 14, "#8a6d4b", "center");
}

function draw() {
  ctx.save();
  if (S.shake > 0) ctx.translate(rr(-5, 5), rr(-4, 4));
  drawScene();
  drawLedger();
  drawHUD();
  if (S.view === "map") drawMap();
  if (S.view === "shop") drawShop();
  if (S.paused) {
    ctx.fillStyle = "rgba(6,20,32,0.6)"; ctx.fillRect(0, 0, W, H);
    text("⏸ PAUSED — P to resume", W / 2, H / 2, 34, "#ffd166", "center", true);
  }
  ctx.restore();
}

// ---------- input ----------
function pressAction() {
  if (S.view !== "water") return;
  if (S.mode === "idle" || S.mode === "caught") startCast();
  else if (S.mode === "bite") hookFish();
  else if (S.mode === "fight") S.reeling = true;
  else if (S.mode === "dayend") {
    sellAll(); S.day = Math.min(3, S.day + 1); S.clock = 17 * 60; S.soldToday = 0; S.mode = "idle";
    banner(`Day ${S.day} — the lanterns light again`);
  }
}
function releaseAction() {
  if (S.mode === "cast") releaseCast();
  S.reeling = false;
}
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === " ") { e.preventDefault(); pressAction(); }
  else if (k === "p") S.paused = !S.paused;
  else if (k === "m") S.view = S.view === "map" ? "water" : "map";
  else if (k === "b") { if (S.view === "shop") sellAll(); else S.view = "shop"; }
  else if (k === "l") S.view = "water";
  else if (k === "escape") S.view = "water";
  else if (/^[1-9]$/.test(k)) {
    const i = Number(k) - 1;
    if (S.view === "shop" && i < SHOP.length) buy(SHOP[i]);
    else if (S.coins >= POOLS[i].unlock || i <= S.pool) {
      S.pool = i; S.view = "water"; S.mode = "idle"; S.fish = null;
      banner(`⛵ ${POOLS[i].name} · ${POOLS[i].depth}`);
    } else say(`🔒 ${POOLS[i].name} needs ${POOLS[i].unlock} coins — sell fish at the market (B).`);
  }
});
addEventListener("keyup", (e) => { if (e.key === " ") releaseAction(); });
cv.addEventListener("mousedown", pressAction);
addEventListener("mouseup", releaseAction);

// ---------- screenshot states (real renders of this same code) ----------
function seedLedger() {
  const demo = [13, 11, 10, 3, 4, 7, 1];
  S.caught = demo.map((id) => {
    const f = FISH[id], kg = +(f.kg * 1.18).toFixed(1);
    return { id, name: f.name, kg, coins: Math.round(f.coins * 1.18 * priceMul()), pool: f.pool, rarity: f.rarity };
  });
  demo.forEach((id) => S.collection.add(id));
  [0, 2, 5, 6, 15, 16, 19, 20].forEach((id) => S.collection.add(id));
  S.totalCaught = 15; S.soldToday = 212;
}
if (SHOT === "cover" || SHOT === "boss") {
  seedLedger();
  S.pool = SHOT === "boss" ? 5 : 2;
  const boss = BOSSES[SHOT === "boss" ? 1 : 0];
  S.fish = boss; S.fishKg = SHOT === "boss" ? 74.9 : 44.6; // 64.0 x 1.17 = 74.9, 38.0 x 1.17 = 44.6
  S.planMul = S.fishKg / boss.kg;
  S.lit = SHOT === "boss" ? 3 : 2;
  S.coins = 1640;
  S.fishCoins = catchCoins();
  S.dist = SHOT === "boss" ? 34.5 : 21; S.tension = SHOT === "boss" ? 83 : 71; S.stamina = 0.58; S.surge = 1; S.mode = "fight";
  S.banner = `⚠ LEVIATHAN — ${boss.name} · ${S.fishKg} kg · worth ${S.fishCoins} coins ⚠`;
  S.bannerT = 99; S.msg = "It rings the bell buoy as it runs — release on the surge or the line snaps!";
  S.msgT = 99; S.t = 2.4;
  for (let i = 0; i < 26; i++) S.splash.push({ x: fishX() + rr(-90, 90), y: WATER_Y + rr(-6, 20), vx: rr(-70, 70), vy: rr(-160, -30), life: 0.7 });
} else if (SHOT === "map") {
  seedLedger(); S.view = "map"; S.mode = "idle"; S.coins = 1640; S.t = 1.2;
} else if (SHOT === "shop") {
  seedLedger(); S.view = "shop"; S.mode = "idle"; S.coins = 1640; S.t = 1.2;
} else {
  S.mode = "idle";
  say("Welcome to the floating night market — SPACE to cast at Bell Buoy Reef!", 6);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!SHOT) update(dt); else { S.t += dt * 0.25; }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
