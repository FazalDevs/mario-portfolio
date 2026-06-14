# 🍄 Mario-style Portfolio

An interactive **retro side-scroller portfolio**. Scroll the page and your
pixel hero walks through your career — About, Experience, Projects, Skills,
and a flagpole Contact finale. Built to be a *wow-factor* landing page that
still gives recruiters every fact fast.

Ships with **zero asset files**: all sprites are generated from pixel-grids at
runtime, and all sound is synthesized 8-bit WebAudio. Nothing to download,
nothing copyrighted.

## Controls

| Input | Action |
|------|--------|
| **Scroll** | Walk through the world (the whole site is playable by scrolling) |
| **← / →  or  A / D** | Walk (also nudges the page scroll) |
| **Space / ↑ / W** | Jump (hit `?` blocks, grab coins) |
| **Click / Tap** | Open project cards, dialogs, buttons |
| **📄 RESUME** button | Skip the game → clean, accessible plain-text resume |
| **Konami code** | ↑↑↓↓←→←→ B A → secret party mode |

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run dev -- --open   # and open a browser
```

Tip: append `?autostart` to the URL to skip the title screen.

## Build & Deploy (Vercel)

```bash
npm run build      # -> dist/
npm run preview    # preview the production build locally
```

It's a static site. On Vercel: import the repo, framework **Vite**, build
`npm run build`, output `dist` (already set in `vercel.json`). Or:

```bash
npm i -g vercel && vercel
```

## Make it yours

**All content lives in one file:** [`src/data/portfolio.js`](src/data/portfolio.js).
Edit your name, role, jobs, projects, skills, and contact links there — both the
game and the plain resume read from it. No game code to touch.

To swap the hero art, edit the pixel grids in
[`src/engine/pixelart.js`](src/engine/pixelart.js).

## Structure

```
index.html              shell: CRT frame, HUD, overlay, scroll driver
src/
  main.js               kaplay boot, scenes (title/level), input, Konami
  data/portfolio.js     ← SINGLE SOURCE OF TRUTH (your content)
  styles.css            CRT/scanlines, HUD, modals, plain-resume theme
  engine/
    pixelart.js         runtime pixel-sprite generator (data-URL textures)
    audio.js            procedural 8-bit SFX + looping chiptune
    scroll.js           page-scroll -> level-progress driver
  ui/ui.js              HUD, dialogs, project modals, plain-resume hatch
  game/level.js         the world: parallax, player, sections, triggers, finale
```
