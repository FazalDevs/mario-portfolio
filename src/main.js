// ============================================================
//  MAIN  — boots kaplay, wires scenes, audio, UI, easter eggs.
// ============================================================

import kaplay from "kaplay";
import { portfolio } from "./data/portfolio.js";
import { loadSprites } from "./engine/pixelart.js";
import * as ui from "./ui/ui.js";
import {
  initScrollDriver,
  setDriverActive,
  getProgress,
} from "./engine/scroll.js";
import { startLevel, VW, VH } from "./game/level.js";

const k = kaplay({
  width: VW,
  height: VH,
  letterbox: true,
  background: [10, 12, 30],
  global: false,
  crisp: true,
  pixelDensity: Math.min(2, window.devicePixelRatio || 1),
  root: document.getElementById("game-root"),
  touchToMouse: true,
});

loadSprites(k);

// Build the plain-resume escape hatch up front.
ui.buildPlainResume(portfolio);

let started = false;
let levelApi = null;

// ---------------------- TITLE SCENE ----------------------
k.scene("title", () => {
  setDriverActive(false);
  let t = 0;
  k.onUpdate(() => (t += k.dt()));

  k.onDraw(() => {
    // backdrop
    k.drawRect({ pos: k.vec2(0, 0), width: VW, height: VH, color: k.rgb(12, 14, 34) });
    for (let i = 0; i < 40; i++) {
      const x = (i * 173 + ((t * 30) % VW)) % VW;
      const y = (i * 97) % VH;
      k.drawCircle({ pos: k.vec2(x, y), radius: 2, color: k.rgb(255, 255, 255), opacity: 0.5 });
    }
    // title
    k.drawText({
      text: portfolio.player.name,
      pos: k.vec2(VW / 2, VH / 2 - 90 + Math.sin(t * 2) * 6),
      anchor: "center",
      size: 72,
      font: "monospace",
      color: k.rgb(255, 210, 63),
      outline: { width: 8, color: k.rgb(0, 0, 0) },
    });
    k.drawText({
      text: portfolio.player.role,
      pos: k.vec2(VW / 2, VH / 2 + 10),
      anchor: "center",
      size: 26,
      font: "monospace",
      color: k.rgb(255, 255, 255),
    });
    if (Math.floor(t * 2) % 2 === 0) {
      k.drawText({
        text: "▼ TAP or SCROLL to START ▼",
        pos: k.vec2(VW / 2, VH / 2 + 130),
        anchor: "center",
        size: 24,
        font: "monospace",
        color: k.rgb(46, 204, 113),
      });
    }
    k.drawText({
      text: portfolio.player.fullName + " — WORLD 1-1",
      pos: k.vec2(VW / 2, VH - 40),
      anchor: "center",
      size: 16,
      font: "monospace",
      color: k.rgb(180, 180, 200),
    });
  });

  const begin = () => {
    if (started) return;
    started = true;
    k.go("level");
  };
  k.onKeyPress("space", begin);
  k.onKeyPress("enter", begin);
  // Canvas is pointer-events:none, so listen for taps/clicks/scroll at the window.
  window.addEventListener("click", begin, { once: true });
  window.addEventListener("wheel", begin, { once: true });
  window.addEventListener("touchstart", begin, { once: true });
  window.addEventListener("touchmove", begin, { once: true });
});

// ---------------------- LEVEL SCENE ----------------------
k.scene("level", () => {
  initScrollDriver(700);
  setDriverActive(true);
  ui.showChrome();
  ui.showScrollHint();
  window.scrollTo(0, 0);

  levelApi = startLevel(k);

  // hide the scroll hint once the player actually moves
  const hideHint = () => {
    if (getProgress() > 0.02) {
      ui.hideScrollHint();
      window.removeEventListener("scroll", hideHint);
    }
  };
  window.addEventListener("scroll", hideHint);
});

// ---------------------- UI WIRING ----------------------
ui.wireControls({
  onResume: () => ui.setResumeView(true, () => ui.setResumeView(false)),
  onHelp: () => ui.showHelp(),
});

// ---------------------- KONAMI CODE ----------------------
const KON = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
  "b", "a",
];
let konIdx = 0;
window.addEventListener("keydown", (e) => {
  const want = KON[konIdx];
  if (e.key.toLowerCase() === want.toLowerCase() || e.key === want) {
    konIdx++;
    if (konIdx === KON.length) {
      konIdx = 0;
      partyMode();
    }
  } else {
    konIdx = e.key === KON[0] ? 1 : 0;
  }
});

function partyMode() {
  if (levelApi) {
    levelApi.state.coins += 30;
    levelApi.state.score += 5000;
    ui.setCoins(levelApi.state.coins);
    ui.setScore(levelApi.state.score);
    k.shake(10);
  }
  // rainbow flash on the CRT
  const crt = document.getElementById("crt");
  crt.style.transition = "filter 0.2s";
  let n = 0;
  const iv = setInterval(() => {
    crt.style.filter = `hue-rotate(${(n * 40) % 360}deg) saturate(1.6)`;
    if (++n > 30) {
      clearInterval(iv);
      crt.style.filter = "";
    }
  }, 80);
}

// ---------------------- GO ----------------------
k.go("title");

// Dev shortcut: ?autostart skips the title screen and boots the level.
if (new URLSearchParams(location.search).has("autostart")) {
  started = true;
  k.go("level");
}
