// ============================================================
//  PIXEL-ART GENERATOR
//  Builds sprite textures from string grids at runtime, so the
//  whole site ships with ZERO image files. Characters are drawn
//  as pixel grids; geometric props are drawn with shapes elsewhere.
// ============================================================

// Palette: single char -> rgba. "." (and " ") = transparent.
const PAL = {
  ".": null,
  " ": null,
  k: "#1a1423", // outline / black
  h: "#e8453c", // cap red
  H: "#b5271f", // cap shadow
  s: "#ffc, ".trim() && "#ffcc99", // skin
  S: "#e0a877", // skin shadow
  e: "#1a1423", // eye
  w: "#ffffff", // white
  b: "#3a86ff", // body blue
  B: "#2667cc", // body shadow
  p: "#2b2d42", // pants
  o: "#8d5524", // shoes
  g: "#3ddc84", // green (npc body)
  G: "#27ae60", // green shadow
  y: "#ffd23f", // yellow / coin
  Y: "#e0a000", // yellow shadow
  r: "#ff4757", // red accent (mushroom cap)
  R: "#c0392b",
  c: "#ffffff", // mushroom face / star outline shine
  t: "#5c3a21", // stem
};

// A 16x16 hero, 4 frames laid out horizontally => 64x16 strip.
// Frames: idle, walk-A, walk-B, jump.
const HERO = [
  // idle
  [
    "................",
    ".....kkkkkk.....",
    "....kHhhhhHk....",
    "...kHhhhhhhHk...",
    "...kssSssSssk...",
    "...ksewsewssk...",
    "...ksssssssk....",
    "....kSssssSk....",
    "...kbbbBBbbbk...",
    "..kbbbwbbwbbbk..",
    "..kBbbbbbbbBbk..",
    "..kppbbbbbbppk..",
    "...kppk..kppk...",
    "...koo....ook...",
    "..kooo....ookk..",
    "................",
  ],
  // walk-A
  [
    "................",
    ".....kkkkkk.....",
    "....kHhhhhHk....",
    "...kHhhhhhhHk...",
    "...kssSssSssk...",
    "...ksewsewssk...",
    "...ksssssssk....",
    "....kSssssSk....",
    "...kbbbBBbbbk...",
    "..kbbbwbbwbbbk..",
    "..kBbbbbbbbBbk..",
    "..kppbbbbbbppk..",
    "...kppk..kppk...",
    "..kook....kook..",
    ".kooo......ook..",
    "................",
  ],
  // walk-B
  [
    "................",
    ".....kkkkkk.....",
    "....kHhhhhHk....",
    "...kHhhhhhhHk...",
    "...kssSssSssk...",
    "...ksewsewssk...",
    "...ksssssssk....",
    "....kSssssSk....",
    "...kbbbBBbbbk...",
    "..kbbbwbbwbbbk..",
    "..kBbbbbbbbBbk..",
    "..kppbbbbbbppk..",
    "....kppkkppk....",
    "....kookook.....",
    "...kooo.ook.....",
    "................",
  ],
  // jump
  [
    "................",
    ".....kkkkkk.....",
    "....kHhhhhHk....",
    "..kkHhhhhhhHk...",
    ".kbkssSssSssk...",
    ".kbbksewsewsk...",
    "..kbbksssssk.kk.",
    "...kbbbSssSkbbk.",
    "...kbbbBBbbbbk..",
    "..kbbbwbbwbbbk..",
    "..kBbbbbbbbBbk..",
    "..kppbbbbbbppk..",
    "...kppk..kppk...",
    "..kooo....ook...",
    "..koo......ok...",
    "................",
  ],
];

// 16x16 friendly NPC guide (green mushroom-folk).
const NPC = [
  "................",
  "....kkkkkkk.....",
  "..kkgggggggkk...",
  ".kgggGGgGGgggk..",
  ".kgggggggggggk..",
  ".kggGgggggGggk..",
  ".kgggggggggggk..",
  "..kgggggggggk...",
  "...kkwwwwwkk....",
  "...kwwewwewk....",
  "...kwwwwwwwk....",
  "...kwwsssww k...".replace(" ", "w"),
  "...kwwsssswk....",
  "....kwwwwwk.....",
  ".....koook......",
  "................",
];

// 16x16 mushroom power-up.
const MUSHROOM = [
  "................",
  "....kkkkkkk.....",
  "..kkrrrwwrrkk...",
  ".krrwwrrwwrrk...",
  ".krrrrrrrrrrk...",
  ".kwrrrwwrrrwk...",
  ".krrrrrrrrrrk...",
  ".krwwrrrrwwrk...",
  "..krrrrrrrrk....",
  "...kkwwwwwkk....",
  "...kwwewwewk....",
  "...kwwwwwwwk....",
  "...kwwwwwwwk....",
  "....kwwwwwk.....",
  ".....kkkkk......",
  "................",
];

// 16x16 star power-up.
const STAR = [
  "................",
  ".......kk.......",
  "......kyyk......",
  "......kyyk......",
  ".kkkkkyyyykkkkk.",
  "..kyyyyyyyyyyk..",
  "...kyyyyyyyyk...",
  "....kyyyyyyk....",
  "....kyyeyyek....".replace("e", "y"),
  "...kyyyyyyyyk...",
  "..kyyyk..kyyyk..",
  "..kyyk....kyyk..",
  ".kyk........kyk",
  "................",
  "................",
  "................",
];

// Build a canvas texture from a grid of strings; returns a dataURL.
function gridToDataURL(grid, scale = 4) {
  const h = grid.length;
  const w = grid[0].length;
  const cv = document.createElement("canvas");
  cv.width = w * scale;
  cv.height = h * scale;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = grid[y][x] ?? ".";
      const col = PAL[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return cv.toDataURL();
}

// Join multiple equal-height grids side by side into one strip.
function stripToDataURL(frames, scale = 4) {
  const h = frames[0].length;
  const fw = frames[0][0].length;
  const cv = document.createElement("canvas");
  cv.width = fw * frames.length * scale;
  cv.height = h * scale;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  frames.forEach((grid, fi) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < fw; x++) {
        const col = PAL[grid[y][x] ?? "."];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect((fi * fw + x) * scale, y * scale, scale, scale);
      }
    }
  });
  return cv.toDataURL();
}

// Register all generated sprites with a kaplay instance.
export function loadSprites(k) {
  k.loadSprite("hero", stripToDataURL(HERO), {
    sliceX: 4,
    sliceY: 1,
    anims: {
      idle: { from: 0, to: 0 },
      walk: { from: 1, to: 2, loop: true, speed: 8 },
      jump: { from: 3, to: 3 },
    },
  });
  k.loadSprite("npc", gridToDataURL(NPC));
  k.loadSprite("mushroom", gridToDataURL(MUSHROOM));
  k.loadSprite("star", gridToDataURL(STAR));
}

export { gridToDataURL };
