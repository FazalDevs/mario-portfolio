// ============================================================
//  LEVEL  — the playable world.
//  Scroll drives the player's X along a single long side-scroll.
//  Sections are progress-bands; everything is reachable by
//  scrolling alone, with jump / click as bonus juice.
// ============================================================

import { portfolio, SECTIONS } from "../data/portfolio.js";
import { sfx } from "../engine/audio.js";
import * as ui from "../ui/ui.js";
import { getProgress, nudgeScroll } from "../engine/scroll.js";

export const VW = 1280; // virtual width
export const VH = 720; // virtual height
const GROUND_Y = 600; // top of ground band
const WORLD_W = 13000; // total world width in px
const START_X = 220;
const END_X = WORLD_W - 320;
const SPAN = END_X - START_X;

// progress (0..1) -> world X
const px = (p) => START_X + p * SPAN;

// Section progress bands (single continuous level).
const BANDS = {
  about: [0.06, 0.2],
  experience: [0.24, 0.46],
  projects: [0.5, 0.71],
  skills: [0.72, 0.85],
  competitive: [0.86, 0.93],
  contact: [0.94, 1.0],
};

// Day -> dusk -> night sky keyframes [topColor, bottomColor] at progress.
const SKY = [
  { p: 0.0, top: [92, 148, 252], bot: [165, 205, 255] },
  { p: 0.5, top: [255, 153, 102], bot: [255, 204, 153] }, // dusk
  { p: 0.8, top: [60, 40, 110], bot: [180, 90, 130] },
  { p: 1.0, top: [10, 12, 40], bot: [40, 30, 80] }, // night
];

function lerp(a, b, t) {
  return a + (b - a) * t;
}
function skyAt(p) {
  let a = SKY[0],
    b = SKY[SKY.length - 1];
  for (let i = 0; i < SKY.length - 1; i++) {
    if (p >= SKY[i].p && p <= SKY[i + 1].p) {
      a = SKY[i];
      b = SKY[i + 1];
      break;
    }
  }
  const t = (p - a.p) / Math.max(0.0001, b.p - a.p);
  const mix = (i) => [
    lerp(a.top[i], b.top[i], t),
    lerp(a.bot[i], b.bot[i], t),
  ];
  const r = mix(0),
    g = mix(1),
    bl = mix(2);
  return { top: [r[0], g[0], bl[0]], bot: [r[1], g[1], bl[1]] };
}

export function startLevel(k) {
  // ---- gravity / camera helpers (API-name tolerant) ----
  (k.setGravity || k.gravity).call(k, 2000);
  const setCam = (x, y) =>
    k.setCamPos ? k.setCamPos(k.vec2(x, y)) : k.camPos(k.vec2(x, y));
  const getCamX = () =>
    (k.getCamPos ? k.getCamPos() : k.camPos()).x;

  // ---- shared state ----
  const state = {
    score: 0,
    coins: 0,
    smoothP: 0,
    camX: VW / 2,
    section: "",
    skillsTotal: portfolio.skills.groups.reduce((n, g) => n + g.items.length, 0),
    activeStop: null,
    activeUI: null,
  };
  const flatSkills = portfolio.skills.groups.flatMap((g) =>
    g.items.map((s) => ({ label: s, group: g.label }))
  );

  const addScore = (n) => {
    state.score += n;
    ui.setScore(state.score);
  };

  // =====================================================
  //  BACKGROUND  (sky gradient + parallax, screen-space)
  // =====================================================
  const clouds = Array.from({ length: 14 }, (_, i) => ({
    x: (i * 920) % (WORLD_W),
    y: 60 + ((i * 137) % 220),
    s: 0.7 + ((i * 53) % 60) / 100,
  }));
  const hills = Array.from({ length: 24 }, (_, i) => ({
    x: i * 700,
    r: 180 + ((i * 91) % 160),
  }));

  const bg = k.add([k.z(-100)]);
  bg.onDraw(() => {
    const p = state.smoothP;
    const sky = skyAt(p);
    const bands = 16;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const c = [
        lerp(sky.top[0], sky.bot[0], t),
        lerp(sky.top[1], sky.bot[1], t),
        lerp(sky.top[2], sky.bot[2], t),
      ];
      k.drawRect({
        pos: k.vec2(0, (VH / bands) * i),
        width: VW,
        height: VH / bands + 1,
        color: k.rgb(c[0], c[1], c[2]),
        fixed: true,
      });
    }
    // sun/moon
    const night = Math.min(1, Math.max(0, (p - 0.55) / 0.35));
    k.drawCircle({
      pos: k.vec2(VW - 200, 150),
      radius: 56,
      color: night > 0.5 ? k.rgb(230, 230, 210) : k.rgb(255, 241, 168),
      opacity: 0.9,
      fixed: true,
    });

    // far hills (parallax 0.25)
    const camX = state.camX;
    for (const h of hills) {
      const sx = h.x - camX * 0.25;
      const wrapped = ((sx % (WORLD_W)) + WORLD_W) % WORLD_W;
      if (wrapped > VW + 200 || wrapped < -400) continue;
      k.drawCircle({
        pos: k.vec2(wrapped, GROUND_Y + 40),
        radius: h.r,
        color: k.rgb(
          lerp(76, 40, night),
          lerp(160, 70, night),
          lerp(90, 110, night)
        ),
        fixed: true,
      });
    }
    // clouds (parallax 0.5)
    for (const c of clouds) {
      const sx = c.x - camX * 0.5;
      const wrapped = ((sx % (WORLD_W)) + WORLD_W) % WORLD_W;
      if (wrapped > VW + 200 || wrapped < -200) continue;
      const cy = c.y;
      const col = k.rgb(255, 255, 255);
      const op = 0.85 - night * 0.5;
      [[0, 0, 34], [34, 8, 26], [-30, 8, 26], [10, -14, 22]].forEach(
        ([dx, dy, r]) =>
          k.drawCircle({
            pos: k.vec2(wrapped + dx * c.s, cy + dy * c.s),
            radius: r * c.s,
            color: col,
            opacity: op,
            fixed: true,
          })
      );
    }
  });

  // =====================================================
  //  GROUND  (world-space, only visible window drawn)
  // =====================================================
  const ground = k.add([k.z(-10)]);
  ground.onDraw(() => {
    const camX = state.camX;
    const left = camX - VW / 2 - 64;
    const right = camX + VW / 2 + 64;
    const tile = 64;
    const startTile = Math.floor(left / tile) * tile;
    for (let x = startTile; x < right; x += tile) {
      const top = (x / tile) % 2 === 0;
      k.drawRect({
        pos: k.vec2(x, GROUND_Y),
        width: tile,
        height: VH - GROUND_Y,
        color: top ? k.rgb(120, 72, 36) : k.rgb(140, 84, 44),
      });
      k.drawRect({
        pos: k.vec2(x, GROUND_Y),
        width: tile,
        height: 14,
        color: k.rgb(72, 180, 72),
      });
      // brick seams
      k.drawRect({
        pos: k.vec2(x, GROUND_Y + 14),
        width: 2,
        height: VH - GROUND_Y,
        color: k.rgb(80, 48, 24),
      });
    }
  });

  // collider so the player can stand / jump
  k.add([
    k.rect(WORLD_W, VH - GROUND_Y),
    k.pos(0, GROUND_Y),
    k.area(),
    k.body({ isStatic: true }),
    k.opacity(0),
    "ground",
  ]);

  // =====================================================
  //  PLAYER
  // =====================================================
  const player = k.add([
    k.sprite("hero", { anim: "idle" }),
    k.pos(START_X, GROUND_Y - 70),
    k.anchor("bot"),
    k.area({ scale: 0.7 }),
    k.body({ jumpForce: 720 }),
    k.scale(3),
    k.z(5),
    "player",
  ]);

  let lastX = player.pos.x;
  let facing = 1;

  player.onUpdate(() => {
    // freeze the world while a details modal is open (so nothing covers it)
    if (ui.isModalOpen()) return;
    // progress -> smoothed -> X  (player follows the scroll directly)
    const raw = getProgress();
    state.rawP = raw;
    state.smoothP = lerp(state.smoothP, raw, 0.2);
    const targetX = px(state.smoothP);
    player.pos.x = targetX;

    // facing + walk anim
    const dx = player.pos.x - lastX;
    if (Math.abs(dx) > 0.4) {
      facing = dx > 0 ? 1 : -1;
      if (player.isGrounded() && player.curAnim() !== "walk")
        player.play("walk");
    } else if (player.isGrounded() && player.curAnim() !== "idle") {
      player.play("idle");
    }
    player.flipX = facing < 0;
    lastX = player.pos.x;

    // camera follows, clamped to world
    const camX = Math.min(WORLD_W - VW / 2, Math.max(VW / 2, player.pos.x));
    state.camX = camX;
    setCam(camX, VH / 2 - 40);

    // HUD progress + drip score
    ui.setProgressRail(state.smoothP);
    if (k.time() % 0.5 < k.dt()) addScore(1);

    updateSectionLabel(state.smoothP);
    runTriggers();
  });

  // jump (cosmetic + juice). Space / Up / W
  function doJump() {
    if (player.isGrounded()) {
      player.jump(720);
      player.play("jump");
      sfx.jump();
      squash(player, 0.7, 1.3);
    }
  }
  k.onKeyPress("space", doJump);
  k.onKeyPress("up", doJump);
  k.onKeyPress("w", doJump);
  player.onGround(() => {
    if (player.curAnim() === "jump") player.play("idle");
    squash(player, 1.25, 0.78);
    dustPuff(player.pos.x, GROUND_Y);
  });

  // keyboard walk -> nudges the page scroll so game + page stay synced
  k.onKeyDown("right", () => nudgeScroll(14));
  k.onKeyDown("d", () => nudgeScroll(14));
  k.onKeyDown("left", () => nudgeScroll(-14));
  k.onKeyDown("a", () => nudgeScroll(-14));

  // =====================================================
  //  ENTITIES per section
  // =====================================================
  // -- ABOUT: NPC guide --
  const npcX = px(0.13);
  k.add([
    k.sprite("npc"),
    k.pos(npcX, GROUND_Y - 4),
    k.anchor("bot"),
    k.scale(3),
    k.area(),
    k.z(4),
    "npc",
    { kind: "about" },
  ]);
  floatLabel(k, npcX, GROUND_Y - 200, "HELLO!", "#fff");

  // -- EXPERIENCE: checkpoint flags with clear titles --
  portfolio.experience.jobs.forEach((job, i) => {
    const p = 0.3 + i * 0.07;
    const x = px(p);
    makeFlag(k, x, "#ff4757");
    // big role + tag on the flag so it reads at a glance
    floatLabel(k, x, GROUND_Y - 262, job.tag || job.company, "#ffd23f", 1.3);
    floatLabel(k, x, GROUND_Y - 230, job.role, "#ffffff");
    job._x = x;
    job._p = p;
  });

  // -- PROJECTS: ? blocks --
  portfolio.projects.items.forEach((proj, i) => {
    const p = 0.54 + i * 0.05;
    const x = px(p);
    const block = makeQBlock(k, x, GROUND_Y - 190, proj.accent);
    block.onClick(() => hitBlock(block, proj));
    proj._x = x;
    proj._p = p;
    proj._block = block;
    floatLabel(k, x, GROUND_Y - 280, "? PROJECT", "#fff");
  });

  // -- SKILLS: collectible coins (each one is a skill) --
  flatSkills.forEach((sk, i) => {
    const p = 0.745 + (i / Math.max(1, flatSkills.length - 1)) * 0.1;
    makeCoin(k, px(p), GROUND_Y - 150 - (i % 3) * 60, sk);
  });

  // -- Decorative coin trails across the whole level (all count) --
  const trails = [0.16, 0.2, 0.24, 0.47, 0.49, 0.69, 0.71, 0.9, 0.93];
  trails.forEach((p0) => {
    for (let i = 0; i < 6; i++) {
      const x = px(p0) + i * 46;
      const y = GROUND_Y - 110 - Math.sin((i / 5) * Math.PI) * 130;
      makeCoin(k, x, y, null);
    }
  });

  // -- COMPETITIVE: arcade high-score cabinet --
  makeArcade(k, px(0.9));
  floatLabel(k, px(0.9), GROUND_Y - 290, "HI-SCORES", "#ffd23f", 1.2);

  // -- CONTACT: finale flagpole + castle --
  const poleX = px(0.965);
  makeFlagpole(k, poleX);
  makeCastle(k, px(0.99));

  // =====================================================
  //  CHECKPOINT GATES — a soft speed-bump per section.
  //  The player pauses briefly to show the section's content, then
  //  ANY further scroll / key / button release them. Nobody is trapped,
  //  but fast-scrollers still get a beat to register each section.
  //  Each gate's `show(done)` returns a UI handle { close }.
  // =====================================================
  const badges = (arr) =>
    `<div class="badge-row">${arr.map((s) => `<span class="badge">${s}</span>`).join("")}</div>`;

  const stops = [];
  // ABOUT — typewriter dialog
  stops.push({
    p: 0.13,
    show: (done) =>
      ui.showDialog(
        portfolio.about.npc,
        [...portfolio.about.lines, "Fun fact: " + portfolio.about.funFacts[0]],
        done
      ),
  });
  // EXPERIENCE — each flag shows the full role + all bullet points
  portfolio.experience.jobs.forEach((job) => {
    stops.push({
      p: job._p,
      show: (done) =>
        ui.infoCard(
          `${job.tag} · ${job.role}`,
          `<div class="cp-period">${job.company} · ${job.period}</div>
           <ul>${job.points.map((pt) => `<li>${pt}</li>`).join("")}</ul>
           ${badges(job.stack)}`,
          { accent: "#ff4757", onDone: done }
        ),
    });
  });
  // PROJECTS — each ? block shows a card with links + a DETAILS modal
  portfolio.projects.items.forEach((proj) => {
    stops.push({
      p: proj._p,
      show: (done) =>
        ui.infoCard(`▸ ${proj.name}`, `<p>${proj.blurb}</p>${badges(proj.stack)}`, {
          accent: proj.accent || "#ffd23f",
          buttons: [
            { label: "▶ OPEN PROJECT", action: () => ui.openProject(proj) },
            proj.live ? { label: "LIVE", url: proj.live } : null,
            proj.repo ? { label: "SOURCE", url: proj.repo } : null,
          ].filter(Boolean),
          onDone: done,
        }),
    });
  });
  // SKILLS intro
  stops.push({
    p: 0.735,
    show: (done) =>
      ui.infoCard(
        "WORLD 1-4 · SKILLS",
        "Grab the coins ahead — every coin is a skill I bring to the table.",
        { accent: "#2ecc71", onDone: done }
      ),
  });
  // COMPETITIVE CODING — arcade high-score board
  const cp = portfolio.competitive;
  stops.push({
    p: 0.9,
    show: (done) =>
      ui.infoCard(
        "★ " + cp.headline + " ★",
        `<table class="cp-stats">${cp.stats
          .map((s) => `<tr><td>${s.label}</td><td>${s.value}</td></tr>`)
          .join("")}</table>`,
        { accent: "#ffd23f", buttons: cp.links.map((l) => ({ label: l.label, url: l.url })), onDone: done }
      ),
  });
  // CONTACT finale
  const c = portfolio.contact;
  let fxFired = false;
  stops.push({
    p: 0.96,
    onEnter: () => {
      if (fxFired) return;
      fxFired = true;
      contactFire();
    },
    show: (done) =>
      ui.infoCard(
        c.headline,
        `<p>${c.sub}</p>
         <div class="cp-period">FINAL SCORE ${String(state.score).padStart(6, "0")} · COINS ×${state.coins}</div>
         <p><a class="cp-link" href="mailto:${c.email}">✉ ${c.email}</a></p>`,
        {
          accent: "#2ecc71",
          buttons: [
            ...c.socials.map((s) => ({ label: s.label, url: s.url })),
            ...(c.resumeUrl && c.resumeUrl !== "#"
              ? [{ label: "📄 RÉSUMÉ", url: c.resumeUrl }]
              : []),
          ],
          btnLabel: "↺ scroll up to replay",
          onDone: done,
        }
      ),
  });
  stops.forEach((s) => (s.armed = true));
  stops.sort((a, b) => a.p - b.p);

  // ---- Stop manager: smooth scroll, no hijacking. When the player walks into
  // a stop's zone its popup appears; it stays while you're there, closes when
  // you scroll past, and re-opens if you come back. ----
  function closeActive() {
    const u = state.activeUI;
    state.activeUI = null;
    state.activeStop = null;
    if (u && u.close) u.close();
  }
  function releaseActive() {
    // dismiss the current popup; it re-arms once the player leaves the zone
    if (state.activeStop) closeActive();
  }
  // Pressing a "move forward" key also dismisses the active popup.
  ["right", "down", "d", "s"].forEach((key) =>
    k.onKeyPress(key, () => releaseActive())
  );

  const ENTER = 0.015; // resting this close (in progress) counts as "at" a stop
  const LEAVE = 0.03; // moved this far past -> close the popup / re-arm

  function updateStops() {
    const p = state.smoothP;
    const prev = state.prevP == null ? p : state.prevP;
    // re-arm stops once the player has left their zone (in either direction),
    // so scrolling BACK to them re-opens the popup
    for (const s of stops) {
      if (!s.armed && Math.abs(p - s.p) > LEAVE) s.armed = true;
    }
    // left the active stop's zone -> close its popup
    if (state.activeStop && Math.abs(p - state.activeStop.p) > LEAVE) {
      closeActive();
    }
    // activate the nearest armed stop we're resting at OR just crossed this
    // frame (crossing detection works even when fast scrolling skips the zone)
    if (!state.activeStop) {
      let best = null;
      let bestD = Infinity;
      for (const s of stops) {
        if (!s.armed) continue;
        const crossed = (prev - s.p) * (p - s.p) <= 0; // straddled the point
        const near = Math.abs(p - s.p) < ENTER;
        if (crossed || near) {
          const d = Math.abs(p - s.p);
          if (d < bestD) {
            bestD = d;
            best = s;
          }
        }
      }
      if (best) {
        state.activeStop = best;
        best.armed = false;
        ui.hideScrollHint();
        if (best.onEnter) best.onEnter();
        state.activeUI = best.show(releaseActive);
      }
    }
    state.prevP = p;
  }

  function contactFire() {
    sfx.fanfare();
    k.shake(6);
    for (let i = 0; i < 6; i++) {
      k.wait(i * 0.35, () => {
        fireworks(k, state.camX + (Math.random() - 0.5) * VW * 0.7, 150 + Math.random() * 150);
        sfx.coin();
      });
    }
  }

  // =====================================================
  //  TRIGGERS  (progress-driven, fire once)
  // =====================================================
  function updateSectionLabel(p) {
    let sec = "";
    for (const s of SECTIONS) {
      const [a, b] = BANDS[s];
      if (p >= a && p <= b) sec = s;
    }
    if (sec && sec !== state.section) {
      state.section = sec;
      ui.setSection(sec.toUpperCase());
      const idx = SECTIONS.indexOf(sec) + 1;
      ui.setWorld("1-" + idx);
    }
  }

  function runTriggers() {
    const x = player.pos.x;

    // checkpoint stops (about / flags / projects / skills / competitive / contact)
    updateStops();

    // SKILLS coin auto-collect on pass (coins are passive, always count)
    k.get("coin").forEach((coin) => {
      if (!coin.taken && x >= coin.pos.x - 24) {
        coin.taken = true;
        state.coins++;
        ui.setCoins(state.coins);
        addScore(100);
        sfx.coin();
        coinBurst(k, coin.pos.x, coin.pos.y);
        if (coin.sk)
          floatLabel(k, coin.pos.x, coin.pos.y - 20, coin.sk.label, "#fff", 1.4);
        coin.destroy();
      }
    });
  }

  // ? block hit: bump, coin pop, open project
  function hitBlock(block, proj) {
    if (block.used) {
      sfx.bump();
      return;
    }
    block.used = true;
    block.color = k.rgb(150, 120, 60);
    sfx.coin();
    addScore(250);
    bump(block);
    coinBurst(k, block.pos.x, block.pos.y - 30);
    k.wait(0.18, () => ui.openProject(proj));
  }

  // jump-hit detection for blocks (bonus path)
  player.onUpdate(() => {
    if (player.vel.y < 0) {
      portfolio.projects.items.forEach((proj) => {
        const b = proj._block;
        if (
          b &&
          !b.used &&
          Math.abs(player.pos.x - b.pos.x) < 50 &&
          Math.abs(player.pos.y - 36 - b.pos.y) < 40
        ) {
          hitBlock(b, proj);
        }
      });
    }
  });

  // expose for Konami / external use
  return { state, player };
}

// =====================================================
//  small visual helpers
// =====================================================
function squash(obj, sx, sy) {
  obj.scale.x = obj.scale.x * sx;
  obj.scale.y = obj.scale.y * sy;
}
function bump(obj) {
  const oy = obj.pos.y;
  obj.pos.y = oy - 16;
  // tween back
  obj.onUpdate(() => {
    obj.pos.y += (oy - obj.pos.y) * 0.2;
  });
}

function makeCoin(k, x, y, sk) {
  const coin = k.add([
    k.circle(13),
    k.pos(x, y),
    k.color(255, 210, 63),
    k.outline(3, k.rgb(150, 110, 10)),
    k.anchor("center"),
    k.area(),
    k.opacity(1),
    k.scale(1),
    k.z(4),
    "coin",
    { sk: sk || null, taken: false },
  ]);
  coin.onUpdate(() => {
    if (coin.taken) return; // collected this frame -> don't touch a dead object
    // spin: squash horizontally like a flipping coin
    coin.scale.x = Math.abs(Math.cos(k.time() * 5 + x)) * 0.7 + 0.3;
    coin.pos.y = y + Math.sin(k.time() * 3 + x) * 5;
  });
  return coin;
}

function makeQBlock(k, x, y, accent) {
  const b = k.add([
    k.rect(56, 56),
    k.pos(x, y),
    k.color(255, 198, 60),
    k.outline(4, k.rgb(0, 0, 0)),
    k.anchor("center"),
    k.area(),
    k.z(4),
    "qblock",
    { used: false },
  ]);
  b.add([
    k.text("?", { size: 36, font: "monospace" }),
    k.color(0, 0, 0),
    k.anchor("center"),
    k.pos(0, 0),
  ]);
  b.onUpdate(() => {
    b.pos.y += Math.sin(k.time() * 3 + x) * 0.15;
  });
  return b;
}

function makeFlag(k, x, col) {
  const pole = k.add([
    k.rect(6, 150),
    k.pos(x, 600),
    k.anchor("bot"),
    k.color(220, 220, 220),
    k.z(3),
  ]);
  k.add([
    k.rect(46, 30),
    k.pos(x + 6, 600 - 150),
    k.anchor("topleft"),
    k.color(k.Color.fromHex ? k.Color.fromHex(col) : k.rgb(255, 71, 87)),
    k.outline(2, k.rgb(0, 0, 0)),
    k.z(3),
  ]);
  return pole;
}

function makeFlagpole(k, x) {
  k.add([k.rect(8, 360), k.pos(x, 600), k.anchor("bot"), k.color(180, 180, 180), k.z(3)]);
  k.add([k.circle(12), k.pos(x + 4, 240), k.color(255, 210, 63), k.outline(3, k.rgb(0, 0, 0)), k.z(3)]);
  const flag = k.add([
    k.rect(60, 44),
    k.pos(x + 4, 260),
    k.anchor("topleft"),
    k.color(46, 204, 113),
    k.outline(2, k.rgb(0, 0, 0)),
    k.z(3),
  ]);
  flag.onUpdate(() => {
    flag.pos.x = x + 4 + Math.sin(k.time() * 4) * 3;
  });
}

function makeCastle(k, x) {
  const c = k.add([k.pos(x, 600), k.z(2)]);
  const brick = k.rgb(150, 60, 50);
  const dark = k.rgb(40, 40, 60);
  c.onDraw(() => {
    k.drawRect({ pos: k.vec2(0, -200), width: 280, height: 200, color: brick });
    // battlements
    for (let i = 0; i < 5; i++)
      k.drawRect({ pos: k.vec2(i * 60, -230), width: 36, height: 30, color: brick });
    // towers
    k.drawRect({ pos: k.vec2(-40, -260), width: 50, height: 260, color: brick });
    k.drawRect({ pos: k.vec2(270, -260), width: 50, height: 260, color: brick });
    // door
    k.drawRect({ pos: k.vec2(110, -100), width: 60, height: 100, color: dark });
    k.drawCircle({ pos: k.vec2(140, -100), radius: 30, color: dark });
  });
}

function dustPuff(x, y) {
  // lightweight: handled by coinBurst-style in level; no-op placeholder kept simple
}

// Retro arcade cabinet for the competitive-coding "high scores" stop.
function makeArcade(k, x) {
  const cab = k.add([k.pos(x, 600), k.z(3)]);
  cab.onDraw(() => {
    const body = k.rgb(40, 30, 70);
    const screen = k.rgb(20, 200, 180);
    // cabinet body
    k.drawRect({ pos: k.vec2(-55, -190), width: 110, height: 190, color: body, outline: { width: 4, color: k.rgb(0, 0, 0) } });
    // marquee
    k.drawRect({ pos: k.vec2(-55, -210), width: 110, height: 22, color: k.rgb(255, 71, 87), outline: { width: 3, color: k.rgb(0, 0, 0) } });
    // screen
    k.drawRect({ pos: k.vec2(-42, -176), width: 84, height: 64, color: screen, outline: { width: 3, color: k.rgb(0, 0, 0) } });
    // scanline blips on screen
    for (let i = 0; i < 5; i++)
      k.drawRect({ pos: k.vec2(-38, -170 + i * 12), width: 76, height: 2, color: k.rgb(10, 90, 90) });
    // control panel + joystick
    k.drawRect({ pos: k.vec2(-46, -104), width: 92, height: 18, color: k.rgb(70, 55, 110) });
    k.drawCircle({ pos: k.vec2(-20, -95), radius: 6, color: k.rgb(255, 210, 63) });
    k.drawCircle({ pos: k.vec2(6, -95), radius: 5, color: k.rgb(255, 71, 87) });
    k.drawCircle({ pos: k.vec2(22, -95), radius: 5, color: k.rgb(46, 204, 113) });
  });
  return cab;
}

function hexRgb(hex) {
  let h = (hex || "#ffffff").replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [
    parseInt(h.slice(0, 2), 16) || 0,
    parseInt(h.slice(2, 4), 16) || 0,
    parseInt(h.slice(4, 6), 16) || 0,
  ];
}

function floatLabel(k, x, y, text, color, scale = 1) {
  const [r, g, b] = hexRgb(color);
  k.add([
    k.text(text, { size: 22 * scale, font: "monospace", align: "center" }),
    k.pos(x, y),
    k.anchor("center"),
    k.color(r, g, b),
    k.outline(3, k.rgb(0, 0, 0)),
    k.z(6),
    {
      add() {
        this.baseY = y;
      },
      update() {
        this.pos.y = this.baseY + Math.sin(k.time() * 2 + x) * 6;
      },
    },
  ]);
}

function coinBurst(k, x, y) {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.add([
      k.circle(5),
      k.pos(x, y),
      k.color(255, 210, 63),
      k.anchor("center"),
      k.opacity(1),
      k.move(k.vec2(Math.cos(a), Math.sin(a)), 240),
      k.lifespan(0.5, { fade: 0.3 }),
      k.z(7),
    ]);
  }
}

function toast(k, x, y, text, badges) {
  const lines = text.split("\n");
  const card = k.add([
    k.pos(x, y),
    k.anchor("center"),
    k.opacity(1),
    k.z(8),
    k.lifespan(2.6, { fade: 0.6 }),
  ]);
  card.onDraw(() => {
    const w = 320,
      h = 130;
    k.drawRect({
      pos: k.vec2(-w / 2, -h / 2),
      width: w,
      height: h,
      color: k.rgb(253, 246, 227),
      outline: { width: 4, color: k.rgb(0, 0, 0) },
    });
    lines.forEach((ln, i) =>
      k.drawText({
        text: ln,
        pos: k.vec2(0, -h / 2 + 24 + i * 26),
        anchor: "center",
        size: 18,
        font: "monospace",
        color: k.rgb(20, 20, 30),
      })
    );
  });
  card.onUpdate(() => {
    card.pos.y -= 12 * k.dt();
  });
}

function fireworks(k, x, y) {
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const col = [k.rgb(255, 210, 63), k.rgb(255, 71, 87), k.rgb(46, 204, 113)][i % 3];
    k.add([
      k.circle(4),
      k.pos(x, y),
      k.color(col),
      k.anchor("center"),
      k.opacity(1),
      k.move(k.vec2(Math.cos(a), Math.sin(a)), 180 + Math.random() * 120),
      k.lifespan(0.9, { fade: 0.5 }),
      k.fixed(),
      k.z(9),
    ]);
  }
}
