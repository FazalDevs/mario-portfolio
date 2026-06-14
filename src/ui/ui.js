// ============================================================
//  DOM UI LAYER
//  Rich, accessible interface drawn on top of the game canvas:
//  HUD, NPC dialog, project/section modals, help, and the
//  plain-resume escape hatch for recruiters in a hurry.
// ============================================================

import { sfx } from "../engine/audio.js";

const $ = (id) => document.getElementById(id);
const overlay = () => $("overlay");

let modalOpen = false;
export const isModalOpen = () => modalOpen;

// ---------------------------- HUD -----------------------------
export function showChrome() {
  $("hud").classList.remove("hidden");
  $("progress").classList.remove("hidden");
  $("controls").classList.remove("hidden");
}
export function setScore(n) {
  $("hud-score").textContent = String(n).padStart(6, "0");
}
export function setCoins(n) {
  $("hud-coins").textContent = "×" + String(n).padStart(2, "0");
}
export function setWorld(w) { $("hud-world").textContent = w; }
export function setSection(s) { $("hud-section").textContent = s; }
export function setProgressRail(p) {
  $("progress-fill").style.width = Math.round(p * 100) + "%";
}
export function showScrollHint() { $("scroll-hint").classList.remove("hidden"); }
export function hideScrollHint() { $("scroll-hint").classList.add("hidden"); }

// --------------------------- Dialog ---------------------------
// Shows NPC speech, advancing on click / Space / Enter.
// Returns a handle { close } so the caller can dismiss it externally
// (e.g. when the player keeps scrolling). onDone() fires when fully
// read or skipped — but NOT when closed externally.
export function showDialog(speaker, lines, onDone) {
  let i = 0;
  let typing = false;
  let typeTimer = null;
  let dead = false;

  const box = document.createElement("div");
  box.className = "dialog";
  box.innerHTML = `
      <div class="dlg-row">
        <div class="portrait">🍄</div>
        <div class="dlg-body">
          <span class="speaker"></span>
          <div class="dtext"></div>
        </div>
      </div>
      <div class="dlg-foot">
        <span class="more">▶ click / space / scroll</span>
        <button class="dlg-skip">SKIP ⏭</button>
      </div>`;
  overlay().appendChild(box);
  const spk = box.querySelector(".speaker");
  const txt = box.querySelector(".dtext");
  spk.textContent = speaker;

  function type(line) {
    typing = true;
    txt.textContent = "";
    let c = 0;
    clearInterval(typeTimer);
    typeTimer = setInterval(() => {
      txt.textContent = line.slice(0, ++c);
      if (c >= line.length) {
        clearInterval(typeTimer);
        typing = false;
      }
    }, 18);
  }

  function close() {
    if (dead) return;
    dead = true;
    clearInterval(typeTimer);
    box.remove();
    window.removeEventListener("keydown", onKey);
  }
  function finish() {
    close();
    onDone && onDone();
  }
  function advance() {
    if (typing) {
      clearInterval(typeTimer);
      txt.textContent = lines[i];
      typing = false;
      return;
    }
    i++;
    if (i >= lines.length) {
      finish();
      return;
    }
    sfx.select();
    type(lines[i]);
  }
  function onKey(e) {
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      advance();
    }
  }

  box.querySelector(".dlg-skip").addEventListener("click", (e) => {
    e.stopPropagation();
    finish();
  });
  box.addEventListener("click", advance);
  window.addEventListener("keydown", onKey);
  type(lines[0]);
  return { close };
}

// ----------------------- Checkpoint ---------------------------
// A compact "stop and read" banner — a soft speed-bump. Returns a
// handle { close } so the caller can dismiss it when the player keeps
// scrolling. onDone() fires on CONTINUE / Space / Enter (not on close()).
export function checkpoint(title, sub, btnLabel = "CONTINUE ▶", onDone) {
  let dead = false;
  const el = document.createElement("div");
  el.className = "checkpoint";
  el.innerHTML = `
      <div class="cp-flag">⚑</div>
      <div class="cp-title">${title}</div>
      <div class="cp-sub">${sub}</div>
      <button class="cp-btn">${btnLabel}</button>`;
  overlay().appendChild(el);

  function close() {
    if (dead) return;
    dead = true;
    el.remove();
    window.removeEventListener("keydown", onKey);
  }
  function done() {
    if (dead) return;
    close();
    sfx.coin();
    onDone && onDone();
  }
  function onKey(e) {
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      done();
    }
  }
  el.querySelector(".cp-btn").addEventListener("click", done);
  window.addEventListener("keydown", onKey);
  return { close };
}

// ----------------------- Info card ----------------------------
// A richer checkpoint popup: title + arbitrary HTML body + optional
// link/action buttons. Soft speed-bump — returns a handle { close }.
// onDone() fires on CONTINUE / Space / Enter (not on external close()).
export function infoCard(title, bodyHtml, opts = {}) {
  const {
    buttons = [],
    btnLabel = "CONTINUE ▶ (scroll)",
    onDone,
    accent = "#ffd23f",
  } = opts;
  let dead = false;
  const el = document.createElement("div");
  el.className = "checkpoint infocard";
  const btnHtml = buttons
    .map((b, i) =>
      b.url
        ? `<a class="cp-link" href="${b.url}" target="_blank" rel="noopener">${b.label}</a>`
        : `<button class="cp-link" data-act="${i}">${b.label}</button>`
    )
    .join("");
  el.innerHTML = `
    <div class="cp-title" style="color:${accent}">${title}</div>
    <div class="cp-body">${bodyHtml}</div>
    ${buttons.length ? `<div class="cp-links">${btnHtml}</div>` : ""}
    <button class="cp-btn">${btnLabel}</button>`;
  overlay().appendChild(el);

  buttons.forEach((b, i) => {
    if (!b.url && b.action) {
      const node = el.querySelector(`[data-act="${i}"]`);
      if (node)
        node.addEventListener("click", (e) => {
          e.stopPropagation();
          b.action();
        });
    }
  });

  function close() {
    if (dead) return;
    dead = true;
    el.remove();
    window.removeEventListener("keydown", onKey);
  }
  function done() {
    if (dead) return;
    close();
    sfx.coin();
    onDone && onDone();
  }
  function onKey(e) {
    if (e.code === "Space" || e.code === "Enter") {
      e.preventDefault();
      done();
    }
  }
  el.querySelector(".cp-btn").addEventListener("click", done);
  window.addEventListener("keydown", onKey);
  return { close };
}

// ----------------------- Mini toast ---------------------------
// Non-blocking clickable card (used so scroll-only players still
// "unlock" projects without forced modals). Auto-dismisses.
let toastStack = 0;
export function miniToast(title, sub, onClick) {
  const card = document.createElement("div");
  card.className = "dialog";
  card.style.bottom = "auto";
  card.style.top = 70 + toastStack * 96 + "px";
  card.style.width = "min(420px, 80vw)";
  card.style.cursor = "pointer";
  card.innerHTML = `<span class="speaker">${title}</span><div style="font-size:0.9em">${sub}</div><div class="more">▶ click to view</div>`;
  overlay().appendChild(card);
  toastStack++;
  const slot = toastStack;
  let alive = true;
  const kill = () => {
    if (!alive) return;
    alive = false;
    card.remove();
    toastStack = Math.max(0, toastStack - 1);
  };
  card.addEventListener("click", () => {
    onClick && onClick();
    kill();
  });
  setTimeout(kill, 5000);
  // keep stack tidy if it lingered
  if (slot > 3) kill();
}

// ------------------------ Generic modal -----------------------
function openModalNode(node) {
  closeModal();
  const scrim = document.createElement("div");
  scrim.className = "modal-scrim";
  scrim.appendChild(node);
  scrim.addEventListener("click", (e) => {
    if (e.target === scrim) closeModal();
  });
  overlay().appendChild(scrim);
  modalOpen = true;
  const onKey = (e) => {
    if (e.code === "Escape") closeModal();
  };
  scrim._onKey = onKey;
  window.addEventListener("keydown", onKey);
}
export function closeModal() {
  const scrim = overlay().querySelector(".modal-scrim");
  if (scrim) {
    if (scrim._onKey) window.removeEventListener("keydown", scrim._onKey);
    scrim.remove();
  }
  modalOpen = false;
}

// ------------------------ Project modal -----------------------
export function openProject(p) {
  sfx.powerup();
  const m = document.createElement("div");
  m.className = "modal";
  m.style.borderColor = "#000";
  m.innerHTML = `
    <button class="close">✕ CLOSE</button>
    <h2 style="color:${p.accent || "#ff4757"}">▸ ${p.name}</h2>
    <div class="project-card">
      <p><strong>${p.blurb}</strong></p>
      <div class="badge-row">${p.stack.map((s) => `<span class="badge">${s}</span>`).join("")}</div>
      <h3>HIGHLIGHTS</h3>
      <ul>${p.details.map((d) => `<li>${d}</li>`).join("")}</ul>
      <div class="links">
        ${p.live ? `<a class="btn" href="${p.live}" target="_blank" rel="noopener">▶ LIVE DEMO</a>` : ""}
        ${p.repo ? `<a class="btn ghost" href="${p.repo}" target="_blank" rel="noopener">⌥ SOURCE</a>` : ""}
      </div>
    </div>`;
  m.querySelector(".close").addEventListener("click", closeModal);
  openModalNode(m);
}

// ------------------- Generic section modal --------------------
export function openSection(title, innerHTML, accent = "#ff4757") {
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<button class="close">✕ CLOSE</button>
    <h2 style="color:${accent}">${title}</h2>${innerHTML}`;
  m.querySelector(".close").addEventListener("click", closeModal);
  openModalNode(m);
}

// ----------------------------- Help ---------------------------
export function showHelp() {
  openSection(
    "HOW TO PLAY",
    `<p><strong>SCROLL</strong> to walk through my world — that's all you need. Each flag, ? block and sign pauses to show its details.</p>
     <h3>WANT TO PLAY?</h3>
     <ul>
       <li><strong>← →</strong> &nbsp;walk</li>
       <li><strong>SPACE / ↑</strong> &nbsp;jump &amp; grab coins</li>
       <li><strong>OPEN PROJECT</strong> &nbsp;button on a project card opens its full details</li>
       <li><strong>📄 RESUME</strong> &nbsp;skip the game, read everything plainly</li>
     </ul>
     <p style="margin-top:12px">Reach the <strong>flag</strong> for contact info. ★ Secret: try the Konami code.</p>`,
    "#2ecc71"
  );
}

// --------------------- Plain resume view ----------------------
export function buildPlainResume(data) {
  const el = $("plain-resume");
  const p = data.player;
  const exp = data.experience.jobs
    .map(
      (j) => `<div class="pr-item">
        <div><strong>${j.role}</strong> — ${j.company}</div>
        <div class="pr-meta">${j.period}</div>
        <div class="pr-badges">${j.stack.map((s) => `<span>${s}</span>`).join("")}</div>
        <ul>${j.points.map((x) => `<li>${x}</li>`).join("")}</ul>
      </div>`
    )
    .join("");
  const proj = data.projects.items
    .map(
      (pr) => `<div class="pr-item">
        <div><strong>${pr.name}</strong> — ${pr.blurb}</div>
        <div class="pr-badges">${pr.stack.map((s) => `<span>${s}</span>`).join("")}</div>
        <ul>${pr.details.map((x) => `<li>${x}</li>`).join("")}</ul>
        <div>${pr.live ? `<a href="${pr.live}" target="_blank" rel="noopener">Live</a> · ` : ""}${pr.repo ? `<a href="${pr.repo}" target="_blank" rel="noopener">Source</a>` : ""}</div>
      </div>`
    )
    .join("");
  const skills = data.skills.groups
    .map((g) => `<div class="pr-item"><strong>${g.label}:</strong> ${g.items.join(", ")}</div>`)
    .join("");
  const comp = data.competitive
    ? `<div class="pr-item">${data.competitive.stats
        .map((s) => `<div><strong>${s.label}:</strong> ${s.value}</div>`)
        .join("")}</div>`
    : "";
  const socials = data.contact.socials
    .map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.label}</a>`)
    .join(" · ");

  el.innerHTML = `
    <h1>${p.fullName || p.name}</h1>
    <div class="tagline">${p.role} — ${p.tagline}</div>
    <div class="pr-meta">${p.location || ""}</div>
    <button class="back-to-game" id="pr-back">◀ BACK TO THE GAME</button>
    <h2>About</h2>
    <p>${data.about.lines.join(" ")}</p>
    <h2>Experience</h2>${exp}
    <h2>Projects</h2>${proj}
    <h2>Skills</h2>${skills}
    ${comp ? `<h2>Competitive Programming</h2>${comp}` : ""}
    <h2>Contact</h2>
    <p><a href="mailto:${data.contact.email}">${data.contact.email}</a></p>
    <p>${socials}</p>
    <p>${data.contact.resumeUrl && data.contact.resumeUrl !== "#" ? `<a href="${data.contact.resumeUrl}" target="_blank" rel="noopener">Download résumé (PDF)</a>` : ""}</p>
    <button class="back-to-game" id="pr-back-2">◀ BACK TO THE GAME</button>`;
}

export function setResumeView(show, onBack) {
  const el = $("plain-resume");
  if (show) {
    el.classList.remove("hidden");
    el.classList.add("show");
    el.setAttribute("aria-hidden", "false");
    document.getElementById("crt").style.display = "none";
    document.getElementById("scroll-driver").style.display = "none";
    window.scrollTo(0, 0);
    el.querySelectorAll("#pr-back, #pr-back-2").forEach((b) =>
      b.addEventListener("click", onBack)
    );
  } else {
    el.classList.add("hidden");
    el.classList.remove("show");
    el.setAttribute("aria-hidden", "true");
    document.getElementById("crt").style.display = "";
    document.getElementById("scroll-driver").style.display = "";
  }
}

// ----------------------- Button wiring ------------------------
export function wireControls({ onResume, onHelp }) {
  $("btn-resume").addEventListener("click", onResume);
  $("btn-help").addEventListener("click", () => onHelp());
}
