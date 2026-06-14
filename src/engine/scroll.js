// ============================================================
//  SCROLL DRIVER
//  Page scroll position drives the player's progress through the
//  level (0..1). Keyboard ←/→ also nudge the scroll so the game
//  and the page stay in sync. Touch = native scroll.
// ============================================================

let driverEl = null;
let active = false;

export function initScrollDriver(heightVh = 700) {
  driverEl = document.getElementById("scroll-driver");
  driverEl.style.height = heightVh + "vh";
  active = true;
}

export function setDriverActive(on) {
  active = on;
  if (driverEl) driverEl.style.display = on ? "block" : "none";
}

// Raw progress 0..1 from the window scroll position.
export function getProgress() {
  if (!active) return 0;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max <= 0) return 0;
  return Math.min(1, Math.max(0, window.scrollY / max));
}

// Nudge the page scroll (used by keyboard controls).
export function nudgeScroll(deltaPx) {
  window.scrollBy({ top: deltaPx, left: 0, behavior: "auto" });
}

// Smoothly scroll to a target progress (used by "back to top", warps).
export function scrollToProgress(p) {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  window.scrollTo({ top: max * p, behavior: "smooth" });
}
